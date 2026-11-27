# Architecture

The browser uses Firebase Auth for email/password sessions and reads public catalog, profile and publication collections from Firestore. All client writes are denied by Firestore rules. Callable Cloud Functions authenticate the caller and perform mutations using the Admin SDK. Submission and validation details are exposed only through owner/reviewer checked functions.

Profiles use Firebase Auth UIDs. Private username reservations enforce unique usernames; private role documents are managed through trusted console or Admin SDK access. Public profiles contain usernames and display names only.

Proposals embed frozen source attribution and validation history. The server validates bounded notation against an independently stored case definition. Validation results are linked to the proposal input hash and validator versions. Successful/failed results are reused, runtime errors can be retried, and persisted runs are capped at five. Submission creation enforces ten proposals per account per rolling hour within a transaction.

Approval checks the reviewer role inside the publication transaction, rejects self-review, requires a matching passing validation, and checks the target/base revision. A private per-case sequence registry prevents concurrent duplicate approvals. Publication atomically creates an immutable revision, its source record and review, updates the current algorithm pointer and marks the submission approved. Withdrawal and rejection preserve the proposal.

Collections: public cases, case_definitions, profiles, algorithms, algorithm_revisions, revision_sources; private roles, usernames, submissions, submission_limits, sequence_registry and reviews. Validation runs and source metadata are embedded in private submissions rather than exposed as separate collections. Only the PLL catalog is seeded. Use trusted Admin SDK access for catalog curation; definitions must be versioned, never edited in place once referenced.

The browser currently fetches public publication collections and filters them for PLL. Queue reads are capped at 100 records, then sorted by creation date; pagination and broader catalog query scaling remain future work. No live Supabase migration or remote Firebase deployment is performed by editing this repository. Legacy Supabase files remain as migration reference only.

Run the algorithm tests, Firestore emulator security/workflow tests, production build and fixture browser checks. A deployed two-account acceptance run remains necessary before public launch. Password recovery, account deletion, moderation UI, abuse monitoring and full PLL definition curation remain outstanding.
