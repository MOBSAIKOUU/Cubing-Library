-- Application writes are RPC-only. RLS protects direct reads as well.
create schema if not exists private;

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users(id) on delete set null,
  username text unique not null check (username ~ '^[a-z0-9_]{3,30}$'),
  display_name text not null check (length(display_name) between 1 and 80),
  created_at timestamptz not null default now()
);
create table public.user_roles (
  profile_id uuid references public.profiles(id),
  role text check (role in ('reviewer','admin')),
  primary key (profile_id, role)
);
create table public.puzzle_types (
  id uuid primary key default gen_random_uuid(), slug text unique not null,
  name text not null, cubing_puzzle_id text
);
create table public.events (
  id uuid primary key default gen_random_uuid(), wca_code text unique not null,
  name text not null, puzzle_type_id uuid not null references public.puzzle_types(id)
);
create table public.methods (
  id uuid primary key default gen_random_uuid(), puzzle_type_id uuid not null references public.puzzle_types(id),
  slug text not null, name text not null, unique(puzzle_type_id,slug)
);
create table public.case_sets (
  id uuid primary key default gen_random_uuid(), method_id uuid not null references public.methods(id),
  slug text not null, name text not null, unique(method_id,slug)
);
create table public.cases (
  id uuid primary key default gen_random_uuid(), case_set_id uuid not null references public.case_sets(id),
  slug text not null, name text not null, sort_order integer not null, unique(case_set_id,slug)
);
create table public.case_definitions (
  id uuid primary key default gen_random_uuid(), case_id uuid not null references public.cases(id),
  version integer not null check(version > 0), setup_alg text not null,
  orientation text not null, validation_spec jsonb not null,
  definition_format_version integer not null default 1,
  created_by uuid references public.profiles(id), created_at timestamptz not null default now(),
  unique(case_id,version), unique(id,case_id)
);
create table public.algorithms (
  id uuid primary key default gen_random_uuid(), case_id uuid not null references public.cases(id),
  current_revision_number integer not null default 1,
  status text not null default 'published' check(status in ('published','withdrawn')),
  withdrawal_reason text, created_at timestamptz not null default now(), unique(id,case_id)
);
create table public.submissions (
  id uuid primary key default gen_random_uuid(), submitter_id uuid not null references public.profiles(id),
  case_id uuid not null references public.cases(id),
  case_definition_id uuid not null,
  target_algorithm_id uuid, base_revision_id uuid,
  notation text not null check(length(notation) between 1 and 1500),
  pre_auf text not null default '' check(pre_auf in ('','U','U''','U2')),
  post_auf text not null default '' check(post_auf in ('','U','U''','U2')),
  notes text not null default '' check(length(notes) <= 4000),
  input_hash text not null,
  status text not null default 'pending' check(status in ('pending','approved','rejected','withdrawn')),
  created_at timestamptz not null default now(), submitted_at timestamptz not null default now(),
  foreign key(case_definition_id,case_id) references public.case_definitions(id,case_id),
  foreign key(target_algorithm_id,case_id) references public.algorithms(id,case_id),
  check((target_algorithm_id is null) = (base_revision_id is null))
);
create table public.algorithm_revisions (
  id uuid primary key default gen_random_uuid(), algorithm_id uuid not null,
  case_id uuid not null, revision_number integer not null check(revision_number > 0),
  case_definition_id uuid not null, notation text not null, normalized_notation text not null,
  pre_auf text not null, post_auf text not null, notes text not null,
  contributor_id uuid not null references public.profiles(id),
  origin_submission_id uuid not null unique references public.submissions(id),
  published_at timestamptz not null default now(),
  unique(algorithm_id,revision_number), unique(id,algorithm_id),
  foreign key(algorithm_id,case_id) references public.algorithms(id,case_id),
  foreign key(case_definition_id,case_id) references public.case_definitions(id,case_id)
);
alter table public.algorithms add foreign key(id,current_revision_number)
  references public.algorithm_revisions(algorithm_id,revision_number) deferrable initially deferred;
alter table public.submissions add foreign key(base_revision_id,target_algorithm_id)
  references public.algorithm_revisions(id,algorithm_id);
create table public.validation_runs (
  id uuid primary key default gen_random_uuid(), submission_id uuid not null references public.submissions(id),
  status text not null check(status in ('passed','failed','error')),
  validator_version text not null, cubing_version text not null, input_hash text not null,
  normalized_notation text, result_details jsonb not null, created_at timestamptz not null default now(),
  unique(id,submission_id)
);
create table public.reviews (
  id uuid primary key default gen_random_uuid(), submission_id uuid not null unique references public.submissions(id),
  reviewer_id uuid not null references public.profiles(id), validation_run_id uuid,
  decision text not null check(decision in ('approved','rejected')),
  reason text not null check(length(reason) between 1 and 4000), created_at timestamptz not null default now(),
  foreign key(validation_run_id,submission_id) references public.validation_runs(id,submission_id),
  check(decision <> 'approved' or validation_run_id is not null)
);
create table public.sources (
  id uuid primary key default gen_random_uuid(), title text not null, url text,
  author_or_organization text, license_identifier text not null, license_url text,
  license_notes text, accessed_at timestamptz not null default now()
);
create table public.submission_sources (
  submission_id uuid references public.submissions(id), source_id uuid references public.sources(id),
  attribution_text text not null, primary key(submission_id,source_id)
);
create table public.revision_sources (
  revision_id uuid references public.algorithm_revisions(id), source_id uuid references public.sources(id),
  attribution_text text not null, primary key(revision_id,source_id)
);
create table public.moderation_events (
  id uuid primary key default gen_random_uuid(), algorithm_id uuid not null references public.algorithms(id),
  actor_id uuid not null references public.profiles(id), reason text not null, created_at timestamptz not null default now()
);
create index submissions_queue on public.submissions(status,created_at);
create index submissions_owner on public.submissions(submitter_id,created_at);
create index algorithms_case on public.algorithms(case_id);
create index validation_submission on public.validation_runs(submission_id,created_at desc);
create index revision_case_notation on public.algorithm_revisions(case_id,normalized_notation);
create index methods_puzzle on public.methods(puzzle_type_id);
create index cases_set on public.cases(case_set_id);
create index definitions_case on public.case_definitions(case_id);
create index revision_sources_source on public.revision_sources(source_id);
create index submission_sources_source on public.submission_sources(source_id);

create function private.profile_id() returns uuid language sql stable security definer set search_path = ''
as $$ select id from public.profiles where auth_user_id = auth.uid() $$;
create function private.has_role(wanted text) returns boolean language sql stable security definer set search_path = ''
as $$ select exists(select 1 from public.user_roles where profile_id = private.profile_id() and role = wanted) $$;
create function private.reviewer() returns boolean language sql stable security definer set search_path = ''
as $$ select private.has_role('reviewer') or private.has_role('admin') $$;
create function private.can_read_submission(target uuid) returns boolean language sql stable security definer set search_path = ''
as $$ select exists(select 1 from public.submissions where id = target and (submitter_id = private.profile_id() or private.reviewer())) $$;

-- Default deny all mutations, including service_role direct writes. Privileged
-- operations below receive only explicit EXECUTE grants.
do $$ declare t text; begin
  foreach t in array array['profiles','user_roles','puzzle_types','events','methods','case_sets','cases','case_definitions','algorithms','submissions','algorithm_revisions','validation_runs','reviews','sources','submission_sources','revision_sources','moderation_events'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from anon, authenticated, service_role',t);
    execute format('grant select on public.%I to anon, authenticated',t);
  end loop;
  foreach t in array array['profiles','puzzle_types','events','methods','case_sets','cases','case_definitions','algorithms','algorithm_revisions','revision_sources','moderation_events'] loop
    execute format('create policy public_read on public.%I for select using (true)',t);
  end loop;
end $$;
-- Auth links are private even though public attribution profiles are readable.
revoke select on public.profiles from anon, authenticated;
grant select(id,username,display_name,created_at) on public.profiles to anon, authenticated;
create policy own_roles on public.user_roles for select using(profile_id = private.profile_id());
create policy submission_read on public.submissions for select using(submitter_id = private.profile_id() or private.reviewer());
create policy validation_read on public.validation_runs for select using(private.can_read_submission(submission_id));
create policy review_read on public.reviews for select using(
  private.can_read_submission(submission_id) or exists(select 1 from public.algorithm_revisions where origin_submission_id = submission_id));
create policy submission_source_read on public.submission_sources for select using(private.can_read_submission(submission_id));
create policy source_read on public.sources for select using(
  exists(select 1 from public.revision_sources where source_id = sources.id)
  or exists(select 1 from public.submission_sources where source_id = sources.id));
grant usage on schema private to anon, authenticated;
revoke all on all functions in schema private from public;
grant execute on function private.profile_id(), private.has_role(text), private.reviewer(), private.can_read_submission(uuid) to anon, authenticated;

create function public.register_profile(p_username text, p_display_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare result uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  select id into result from public.profiles where auth_user_id = auth.uid();
  if result is not null then return result; end if;
  insert into public.profiles(auth_user_id,username,display_name)
  values(auth.uid(),lower(p_username),p_display_name)
  on conflict(auth_user_id) do update set auth_user_id = excluded.auth_user_id returning id into result;
  return result;
end $$;

-- Drafts are browser-local in v0.1. Submission creates a frozen proposal.
create function public.create_submission(
  p_definition_id uuid, p_notation text, p_pre_auf text default '', p_post_auf text default '',
  p_notes text default '', p_source jsonb default null,
  p_target_algorithm_id uuid default null, p_base_revision_id uuid default null
) returns uuid language plpgsql security definer set search_path = '' as $$
declare who uuid := private.profile_id(); result uuid; source_id uuid; selected_case uuid; fingerprint text;
begin
  if who is null then raise exception 'Create a profile first'; end if;
  -- Serialize per contributor so concurrent requests cannot bypass the limit.
  perform 1 from public.profiles where id = who for update;
  if (select count(*) from public.submissions where submitter_id = who and created_at > now() - interval '1 hour') >= 10
    then raise exception 'Submission limit reached; try again later'; end if;
  select case_id into strict selected_case from public.case_definitions where id = p_definition_id;
  if p_source is null or length(coalesce(p_source->>'title','')) not between 1 and 300
    or length(coalesce(p_source->>'license','')) not between 1 and 300
    or length(coalesce(p_source->>'attribution','')) not between 1 and 2000
    or length(coalesce(p_source->>'url','')) > 2000
    or (coalesce(p_source->>'url','') <> '' and p_source->>'url' !~ '^https?://')
    then raise exception 'Provide source title, license information and attribution'; end if;
  fingerprint := encode(sha256(convert_to(jsonb_build_array(p_definition_id,p_notation,p_pre_auf,p_post_auf)::text,'UTF8')),'hex');
  insert into public.submissions(submitter_id,case_id,case_definition_id,notation,pre_auf,post_auf,notes,input_hash,target_algorithm_id,base_revision_id)
  values(who,selected_case,p_definition_id,p_notation,p_pre_auf,p_post_auf,p_notes,fingerprint,p_target_algorithm_id,p_base_revision_id) returning id into result;
  insert into public.sources(title,url,license_identifier) values(p_source->>'title',nullif(p_source->>'url',''),p_source->>'license') returning id into source_id;
  insert into public.submission_sources values(result,source_id,p_source->>'attribution');
  return result;
end $$;

create function public.withdraw_submission(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.submissions set status = 'withdrawn' where id = p_id and submitter_id = private.profile_id() and status = 'pending';
  if not found then raise exception 'Pending submission not found'; end if;
end $$;

-- Only the authenticated Edge validator may append authoritative results.
create function public.record_validation(p_id uuid,p_hash text,p_result jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare result uuid;
begin
  perform 1 from public.submissions where id = p_id and input_hash = p_hash and status = 'pending' for update;
  if not found then raise exception 'Submission changed or is no longer pending'; end if;
  if (select count(*) from public.validation_runs where submission_id = p_id) >= 5 then raise exception 'Validation retry limit reached'; end if;
  insert into public.validation_runs(submission_id,input_hash,status,validator_version,cubing_version,normalized_notation,result_details)
  values(p_id,p_hash,p_result->>'status',p_result->>'validator_version',p_result->>'cubing_version',p_result->>'normalized_notation',p_result) returning id into result;
  return result;
end $$;

create function public.review_submission(p_id uuid,p_decision text,p_reason text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare s public.submissions; v public.validation_runs; a public.algorithms; published uuid; rev uuid; num integer;
begin
  if not private.reviewer() then raise exception 'Reviewer permission required'; end if;
  select * into strict s from public.submissions where id = p_id for update;
  if s.submitter_id = private.profile_id() then raise exception 'You cannot review your own submission'; end if;
  if s.status <> 'pending' then raise exception 'Submission is no longer pending'; end if;
  if p_decision not in ('approved','rejected') or p_decision is null then raise exception 'Invalid decision'; end if;
  if p_decision = 'approved' then
    select * into v from public.validation_runs where submission_id = p_id order by created_at desc,id desc limit 1;
    if v.id is null or v.status <> 'passed' or v.input_hash <> s.input_hash
      or v.validator_version <> 'pll-strict-v1' or v.cubing_version <> '0.63.3'
      or v.normalized_notation is null then raise exception 'A current passing validation is required'; end if;
    if s.target_algorithm_id is null then
      -- One case lock prevents concurrent duplicate new entries.
      perform 1 from public.cases where id = s.case_id for update;
      published := gen_random_uuid(); num := 1;
    else
      select * into strict a from public.algorithms where id = s.target_algorithm_id for update;
      if a.status <> 'published' or not exists(select 1 from public.algorithm_revisions where id = s.base_revision_id and algorithm_id = a.id and revision_number = a.current_revision_number)
        then raise exception 'Published revision changed; submit a fresh proposal'; end if;
      published := a.id; num := a.current_revision_number + 1;
      perform 1 from public.cases where id = s.case_id for update;
    end if;
    if exists(select 1 from public.algorithm_revisions r join public.algorithms x on x.id = r.algorithm_id and x.current_revision_number = r.revision_number
      where x.case_id = s.case_id and x.status = 'published' and x.id <> published
      and r.normalized_notation = v.normalized_notation and r.pre_auf = s.pre_auf and r.post_auf = s.post_auf)
      then raise exception 'This exact sequence and AUFs are already published'; end if;
    if s.target_algorithm_id is null then insert into public.algorithms(id,case_id) values(published,s.case_id); end if;
    insert into public.algorithm_revisions(algorithm_id,case_id,revision_number,case_definition_id,notation,normalized_notation,pre_auf,post_auf,notes,contributor_id,origin_submission_id)
    values(published,s.case_id,num,s.case_definition_id,s.notation,v.normalized_notation,s.pre_auf,s.post_auf,s.notes,s.submitter_id,s.id) returning id into rev;
    insert into public.revision_sources select rev,source_id,attribution_text from public.submission_sources where submission_id = p_id;
    update public.algorithms set current_revision_number = num where id = published;
  end if;
  insert into public.reviews(submission_id,reviewer_id,validation_run_id,decision,reason)
  values(p_id,private.profile_id(),case when p_decision = 'approved' then v.id else null end,p_decision,p_reason);
  update public.submissions set status = p_decision where id = p_id;
  return rev;
end $$;

create function public.withdraw_algorithm(p_id uuid,p_reason text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.has_role('admin') then raise exception 'Administrator permission required'; end if;
  if length(coalesce(p_reason,'')) not between 1 and 4000 then raise exception 'Provide a reason'; end if;
  update public.algorithms set status = 'withdrawn',withdrawal_reason = p_reason where id = p_id and status = 'published';
  if not found then raise exception 'Published algorithm not found'; end if;
  insert into public.moderation_events(algorithm_id,actor_id,reason) values(p_id,private.profile_id(),p_reason);
end $$;

revoke all on function public.register_profile(text,text), public.create_submission(uuid,text,text,text,text,jsonb,uuid,uuid), public.withdraw_submission(uuid), public.record_validation(uuid,text,jsonb), public.review_submission(uuid,text,text), public.withdraw_algorithm(uuid,text) from public,anon,authenticated,service_role;
grant execute on function public.register_profile(text,text), public.create_submission(uuid,text,text,text,text,jsonb,uuid,uuid), public.withdraw_submission(uuid), public.review_submission(uuid,text,text), public.withdraw_algorithm(uuid,text) to authenticated;
grant execute on function public.record_validation(uuid,text,jsonb) to service_role;
