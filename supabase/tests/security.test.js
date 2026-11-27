import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { T_PERM, T_DEFINITION, validateAlgorithm } from '../../packages/algorithm-core/index.js';

test('migrations, RLS and publication workflow on embedded PostgreSQL', async (t) => {
  const db = new PGlite();
  const owner = '11111111-1111-4111-8111-111111111111';
  const reviewer = '22222222-2222-4222-8222-222222222222';
  const outsider = '33333333-3333-4333-8333-333333333333';
  const query = async (sql, params = []) => (await db.query(sql, params)).rows;
  async function as(id, role, fn) {
    await query("select set_config('request.jwt.claim.sub',$1,false)", [id || '']);
    await db.exec(`set role ${role}`);
    try { return await fn(); } finally { await db.exec('reset role'); }
  }
  try {
    await db.exec(`
      create role anon; create role authenticated; create role service_role bypassrls;
      create schema auth;
      create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql stable as $$
        select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid
      $$;
      grant usage on schema public,auth to anon,authenticated,service_role;
      grant execute on function auth.uid() to anon,authenticated,service_role;
    `);
    await db.exec(await readFile(new URL('../migrations/202611210001_foundation.sql', import.meta.url), 'utf8'));
    const seed = await readFile(new URL('../seed.sql', import.meta.url), 'utf8');
    await db.exec(seed); await db.exec(seed);
    await t.test('idempotent seed has 21 cases, 17 events and no fake published records', async () => {
      assert.equal((await query('select count(*)::int n from public.cases'))[0].n, 21);
      assert.equal((await query('select count(*)::int n from public.events'))[0].n, 17);
      assert.equal((await query('select count(*)::int n from public.algorithms'))[0].n, 0);
    });
    for (const id of [owner, reviewer, outsider]) await query('insert into auth.users values($1)', [id]);
    const register = async (id, name) => as(id, 'authenticated', async () => (await query('select public.register_profile($1,$2) id', [name, name]))[0].id);
    const ownerProfile = await register(owner, 'owner');
    const reviewerProfile = await register(reviewer, 'reviewer');
    await register(outsider, 'outsider');
    await query("insert into public.user_roles values($1,'reviewer'),($2,'reviewer')", [reviewerProfile, ownerProfile]);
    const definition = (await query('select * from public.case_definitions'))[0];
    const source = { title: 'Test fixture', url: '', license: 'Test-only data', attribution: 'Local integration fixture' };
    async function submit(notation = T_PERM, target = null, base = null) {
      return as(owner, 'authenticated', async () => (await query(
        "select public.create_submission($1,$2,'','','',$3::jsonb,$4,$5) id",
        [definition.id, notation, JSON.stringify(source), target, base],
      ))[0].id);
    }
    const id = await submit();
    await t.test('anonymous and other contributors cannot read pending submissions', async () => {
      for (const [identity, role] of [[null, 'anon'], [outsider, 'authenticated']]) {
        await as(identity, role, async () => {
          assert.equal((await query('select * from public.submissions')).length, 0);
          assert.equal((await query('select * from public.sources')).length, 0);
          await assert.rejects(query("update public.submissions set status = 'approved'"), /permission denied/);
        });
      }
    });
    await t.test('private auth links and privileged writes are denied', async () => {
      await as(owner, 'authenticated', async () => {
        await assert.rejects(query('select auth_user_id from public.profiles'), /permission denied/);
        await assert.rejects(query("insert into public.user_roles values($1,'admin')", [ownerProfile]), /permission denied/);
        await assert.rejects(query("select public.record_validation($1,'fake','{}')", [id]), /permission denied/);
        await assert.rejects(query("update public.submissions set notation = 'R' where id = $1", [id]), /permission denied/);
      });
    });
    await t.test('self-review and publication without authoritative validation fail', async () => {
      await as(owner, 'authenticated', async () => {
        await assert.rejects(query("select public.review_submission($1,'approved','Self review')", [id]), /own submission/);
        await assert.rejects(query("select public.review_submission($1,'rejected','Self review')", [id]), /own submission/);
      });
      await as(reviewer, 'authenticated', async () => {
        await assert.rejects(query("select public.review_submission($1,'approved','Looks good')", [id]), /passing validation/);
      });
    });
    async function validate(id) {
      const submission = (await query('select * from public.submissions where id = $1', [id]))[0];
      const result = await validateAlgorithm(submission, T_DEFINITION);
      await as(null, 'service_role', async () => {
        await assert.rejects(query('select public.record_validation($1,$2,$3::jsonb)', [id, 'wrong-hash', JSON.stringify(result)]), /changed/);
        await query('select public.record_validation($1,$2,$3::jsonb)', [id, submission.input_hash, JSON.stringify(result)]);
      });
    }
    await validate(id);
    let revision;
    await t.test('independent approval atomically publishes attribution and history', async () => {
      revision = await as(reviewer, 'authenticated', async () => (await query("select public.review_submission($1,'approved','Fixture checked; source reviewed') id", [id]))[0].id);
      assert.ok(revision);
      assert.equal((await query('select count(*)::int n from public.revision_sources'))[0].n, 1);
      assert.equal((await query('select status from public.submissions where id = $1', [id]))[0].status, 'approved');
      await as(null, 'anon', async () => {
        assert.equal((await query('select * from public.algorithm_revisions')).length, 1);
        assert.equal((await query('select * from public.sources')).length, 1);
        assert.equal((await query('select * from public.reviews')).length, 1);
      });
      await as(reviewer, 'authenticated', async () => {
        await assert.rejects(query("select public.review_submission($1,'approved','Repeat')", [id]), /no longer pending/);
      });
    });
    const algorithm = (await query('select * from public.algorithms'))[0];
    await t.test('duplicate new algorithms cannot be published', async () => {
      const duplicate = await submit(); await validate(duplicate);
      await as(reviewer, 'authenticated', async () => {
        await assert.rejects(query("select public.review_submission($1,'approved','Duplicate')", [duplicate]), /already published/);
      });
      assert.equal((await query('select count(*)::int n from public.algorithms'))[0].n, 1);
    });
    await t.test('stale revision proposals cannot overwrite a newer revision', async () => {
      const edit1 = await submit(T_PERM, algorithm.id, revision);
      const edit2 = await submit(T_PERM, algorithm.id, revision);
      await validate(edit1); await validate(edit2);
      await as(reviewer, 'authenticated', async () => {
        await query("select public.review_submission($1,'approved','Clarified notes')", [edit1]);
        await assert.rejects(query("select public.review_submission($1,'approved','Stale proposal')", [edit2]), /revision changed/);
      });
      assert.equal((await query('select current_revision_number n from public.algorithms'))[0].n, 2);
      assert.equal((await query('select count(*)::int n from public.algorithm_revisions'))[0].n, 2);
    });
    await t.test('withdrawal is owner-only; deleted auth accounts preserve attribution', async () => {
      const pending = await submit();
      await as(outsider, 'authenticated', async () => {
        await assert.rejects(query('select public.withdraw_submission($1)', [pending]), /not found/);
      });
      await as(owner, 'authenticated', async () => { await query('select public.withdraw_submission($1)', [pending]); });
      await query('delete from auth.users where id = $1', [owner]);
      assert.equal((await query('select auth_user_id from public.profiles where id = $1', [ownerProfile]))[0].auth_user_id, null);
      assert.equal((await query('select count(*)::int n from public.algorithm_revisions'))[0].n, 2);
    });
  } finally { await db.close(); }
});
