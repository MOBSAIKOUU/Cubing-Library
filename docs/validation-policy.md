# PLL strict validation v1

Policy: `pll-strict-v1`. Puzzle: `3x3x3`. Orientation: `UF`. cubing.js is pinned to 0.63.3 in the shared package and Firebase Functions package; update both, synchronize the deployment copy, and update the server approval requirement together when upgrading.

The canonical setup starts from solved. Apply setup, explicit pre-AUF, submitted sequence, explicit post-AUF. The resulting transformation must be identity, including centers and all cubies. Arbitrary orientation equivalence and implicit AUFs are not accepted.

The T-perm setup is stored as a literal independent of candidate input. Its solved result is tested against a known T-perm algorithm. It is still development fixture data requiring independent case identification review before a production launch; do not advertise mathematical testing as community review.

Inputs contain 1–1,500 characters and at most 200 whitespace-separated outer-face moves. Allowed tokens are U/R/F/D/L/B with an optional prime or 2. No repeated groups, comments, rotations, wide moves, slice moves or commutators. This intentionally small language avoids expansion attacks and orientation ambiguity. Broaden it only by defining bounds and center/orientation semantics first.

Normalization parses and serializes whitespace-separated moves; it does not claim shortest form or deduplicate equivalent transformations. AUFs are empty, U, U' or U2. Unsupported definitions and runtime problems return `error`; invalid input and incorrect results return `failed`.

The database hashes the frozen definition ID, notation and AUFs. Definitions are immutable application records. Validation results store this hash plus library/policy versions. Notes and provenance are frozen too, but do not affect the mathematical input hash. Only the Firebase server validator may record results. A client cannot select its own authoritative result.

Any policy change requires a new version, regression fixtures, and an explicit revalidation plan. Existing revisions keep their historic provenance; withdrawing an entry records a reason rather than rewriting history.
