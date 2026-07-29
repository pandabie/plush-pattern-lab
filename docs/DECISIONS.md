# Decision Log

## D-001: Controlled templates first
Use hand-authored I and O shapes in v0.1.

Reason:
They isolate compiler behavior while the architecture still preserves an input-adapter and normalization boundary.

## D-002: Canonical geometry is source-neutral
The compiler accepts canonical contours, not raw font objects.

## D-003: Validation begins with each feature
Core invariants are developer tools and automated tests, not a later UI feature.

## D-004: Sewing instructions remain human-authored
Automatic construction planning is deferred until physical evidence supports generalization.

## D-005: Minimal parameter surface
v0.1 exposes only letter, height, depth, seam allowance, and paper size.

## D-006: The letter-O fixture is a deliberate normalization test case
`fixtures/normalization/input/letter-o.json` has its outer and inner contours wound in the SAME direction. This is intentional dirty input and must not be "cleaned up" by hand or treated as normalized canonical output.

Reason:
The normalization stage is required to enforce winding by contour role (outer vs hole). This input fixture is the future acceptance test for that behavior: v0.1 normalization is not complete until it corrects the winding automatically. Hand-fixing the input fixture would silently delete the test. A future normalized result belongs in `fixtures/normalization/expected/`, clearly separated from this input.

## D-007: `letter` and `paperSize` are intentionally absent from PatternParameters
`PatternParameters` contains only geometry-affecting values (height, depth, seam allowance).

Reason:
- `letter` is shape selection — an input-adapter concern, resolved before the compiler runs.
- `paperSize` is an export/tiling setting — applied after the compiler runs.

Neither changes pattern geometry, so neither belongs in the compiler's parameter surface. This keeps the combinatorial surface of the compiler minimal.

## D-008: Canonical winding uses Cartesian y-up orientation
Canonical outer contours wind counterclockwise and have positive signed area. Canonical hole contours wind clockwise and have negative signed area.

Reason:
This convention is source-neutral and explicit. `fixtures/normalization/expected/letter-o.json` records the expected result, while the same-direction source in `fixtures/normalization/input/letter-o.json` remains intentionally dirty. The expected file does not imply that normalization has been implemented.

## D-009: Numeric tolerances describe separate concerns
`src/tolerances.ts` separates floating-point epsilon, digital contour closure tolerance, future curve-length approximation tolerance, and manufacturing tolerance. Curve-length tolerance stays unset until an approximation algorithm exists. Manufacturing tolerance remains `TBD_FROM_PHASE_0` until physical evidence supports a value.

## D-010: Letters are selected by geometric feature coverage, not by alphabet order
The prototype letter set is I, L, O, A, B, S, derived in `docs/LETTER_CLASSES.md`.

Reason:
Letters sharing a feature set teach nothing new, and every added letter costs a physically sewn cushion. Six letters cover every axis that changes compiler or manufacturing behaviour: holes, curves, reflex vertices, acute vertices, inner radius against seam allowance, stroke width against depth, and asymmetry. W, X, and K are compiled but not sewn during the prototype phase; they carry combinations the six omit and are deferred to v1.0.

## D-011: Seam allowance, notches, and tiled export are prerequisites for use
They belong in v0.2, before any new letter beyond L is added.

Reason:
Seam-line-only output requires the user to hand-draft the allowance, mark their own notches, and solve their own printing. That is the same manual work the project exists to remove, so a release without them is not a usable release regardless of how many letters it supports. Feature breadth added before this point would be built on output nobody can cut.

## D-012: L enters at v0.2 because I and O cannot detect a mirroring fault
The back panel is a mirror of the front. I and O are both mirror-symmetric, so an incorrect mirror axis, a missing mirror, or a double mirror produces identical output either way and passes every test.

Reason:
The first asymmetric letter is a correctness instrument, not a feature. Deferring asymmetry until the stress-shape phase means the mirroring code would be exercised for the first time by A, B, and S simultaneously, where a fault would be attributed to curve or hole handling instead. L is the cheapest carrier: one reflex corner, no curves, no holes, no confounds.

## D-013: A diagnostic that never predicts a physical failure is removed
Manufacturability diagnostics must be validated in both directions during v0.3: every observed physical failure must have been predicted, and every diagnostic raised must correspond to a real physical outcome.

Reason:
An unvalidated warning threshold is a guess with an authoritative interface. Keeping one that never fires against reality trains users to ignore the warnings that matter, and encodes an invented constant into the system — the same failure mode D-009 guards against for manufacturing tolerance.

## D-014: Seam length is the flattened polyline length, not the analytic curve length
Every length in the system — panel perimeter, gusset strip length, future notch spacing — is measured on the flattened polyline. Analytic Bézier arc length exists only as a test oracle and is unreachable from the compiler.

Reason:
The fabric is cut along the drawn line, and the drawn line is the flattened polyline. If the panel were measured as a polyline and the gusset sized from analytic length, the two pieces would disagree by exactly the flattening deficit — a defect that is invisible in the geometry and appears only after cutting. One definition also makes `SEAM_LENGTHS_MATCH` an arithmetic identity rather than an approximate comparison. See `docs/SPEC_V0_1.md` §4.5.

## D-015: Winding is decided from exact signed area, never from flattened geometry
Signed area is computed in closed form from the Bézier control points via Green's theorem, so contour role assignment has no dependency on any tolerance.

Reason:
Winding is a correctness decision, not a measurement. Computing it on a flattened polyline would make the canonical winding rule in D-008 depend on `BEZIER_FLATNESS_TOLERANCE_MM`, meaning a rendering-quality constant could silently change which contour is treated as a hole. The closed form removes the coupling entirely. See `docs/SPEC_V0_1.md` §4.2.

## D-016: Invariants re-measure the emitted pieces
Invariant rules read only the exported `PatternPiece` geometry. They may not read the intermediate values the compiler used to construct the pieces.

Reason:
A gusset built as `length = perimeter` and then checked with `length === perimeter` proves nothing; it restates an assignment. Re-deriving both sides from the emitted points makes the check cover the compiler and the export path instead of the assignment statement. Each invariant additionally requires a test proving it fails on corrupted input, since a check that cannot fail is indistinguishable from no check.
