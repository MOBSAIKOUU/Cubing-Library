# Architecture and implementation status

The browser reads public catalog and published history directly through Supabase RLS. Writes use explicit PostgreSQL RPCs. Browser validation is advisory. The Edge function authenticates the JWT with Auth, reads the frozen proposal with caller-scoped RLS, evaluates it with the shared JavaScript module, and writes through a service-role-only RPC.

Publication locks the proposal, rejects self-review, requires the latest validation to match its stored hash and supported validator version, verifies the base revision, serializes case-level duplicate checks, creates an immutable revision and source links, and updates the current revision within one transaction. A deferred composite foreign key makes the initial algorithm/revision insertion atomic. Composite relationships prevent a definition or base revision from belonging to the wrong case or algorithm.

## Data relationships

```text
auth.users ← profiles ← user_roles
puzzle_types ← events
puzzle_types ← methods ← case_sets ← cases ← case_definitions
cases ← algorithms ← algorithm_revisions
profiles ← submissions → case_definitions
submissions ← validation_runs
submissions ← reviews → profiles
submissions ← algorithm_revisions
submissions ← submission_sources → sources
algorithm_revisions ← revision_sources → sources
algorithms ← moderation_events → profiles
```

The migration is the exact schema specification, including keys, constraints, indexes, policies and grants. Private helper functions read role membership from the database, not mutable user metadata. Public profile reads exclude authentication identifiers. Auth account deletion clears its profile link and preserves contribution references. An actual account deletion/anonymization product flow remains to be built.

## Deliberate first-version choices

- Browser-local drafts reduce server mutation rules. Submitted content is immutable. Users should avoid writing sensitive personal data in local drafts on shared devices.
- One final reviewer decision per proposal; corrections create a fresh proposal. One independent reviewer is required even for administrators.
- Twenty-one case names but only one case definition. No invented setup data, reviews or published records.
- Source metadata is frozen with the proposal and linked to each published revision. Only RPCs can create application records; source corrections belong in new proposals.
- Role assignment and catalog curation use trusted SQL migrations or administrative SQL access. No general administration panel yet.
- Publication rejects exact normalized sequence/AUF duplicates for a case. Equivalent transformations with different sequences remain valid alternatives. No ergonomic ranking or aggressive sequence simplification.
- Repeated successful/failed validation requests reuse the existing result. Runtime errors may be retried; the database caps persisted runs at five per proposal. Ten submissions per account per hour are allowed, serialized with a profile lock. These are initial controls, not comprehensive resistance to coordinated abuse.
- Withdrawal records an immutable moderation event and preserves published history. Published data is readable even after withdrawal, with its withdrawal reason.

## Verification limits

Embedded PostgreSQL tests exercise real grants, policies, constraints and function transactions with a minimal Auth identity shim. They do not simulate network concurrency, PostgREST, Supabase email, or deployed Auth. Browser checks cover local fixture mode. Complete a two-account hosted acceptance run before production: submit, validate, deny self-approval, independently approve, browse anonymously, edit, reject stale edits, and inspect provenance.

## Remaining milestones

1. Curate and independently check the remaining 20 canonical definitions and broaden notation only with matching tests.
2. Configure a development Supabase project and run hosted acceptance tests.
3. Publish reviewed source-cleared algorithms for all cases; review definitions through a documented curator process.
4. Add password recovery, account deletion/anonymization, moderation UI and production operational checks.
5. Deploy to Vercel, then expand one case set or puzzle-specific validation policy at a time.
