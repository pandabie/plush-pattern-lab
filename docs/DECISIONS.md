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
