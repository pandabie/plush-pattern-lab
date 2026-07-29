# Version Manifest

Each phase lists its scope and the exit criteria that must be met before the next phase
begins. A phase is not complete because its code exists; it is complete when its exit
criteria are demonstrated.

Letter selection follows `docs/LETTER_CLASSES.md`.

## v0.0 — Physical domain discovery
Status: active — blocking

Nothing downstream can be calibrated until this phase produces evidence.

- Sew manual I reference
- Sew manual O reference
- Record construction order
- Record turning-opening decisions
- Measure seam mismatch tolerance
- Record useful notch locations

Exit criteria:
1. One I and one O are physically sewn and logged with `docs/PHYSICAL_TEST_LOG_TEMPLATE.md`.
2. `MANUFACTURING_TOLERANCE` in `src/tolerances.ts` is replaced with a measured value.
3. Sewing order, turning-opening location, and useful notch locations are documented.
4. Unresolved construction questions are listed.

## v0.1 — Geometry core
Status: planned — digital only, no new letters

Specified in `docs/SPEC_V0_1.md`.

Produces seam-line geometry. The output is not yet something a sewer can use.

- `CONTOUR_IS_CLOSED` invariant
- Winding normalization by contour role, so `fixtures/normalization/input/letter-o.json`
  compiles to `fixtures/normalization/expected/letter-o.json`
- Bézier flattening, with `CURVE_LENGTH_APPROXIMATION_TOLERANCE_MM` selected and validated
  independently of the closure threshold
- Arc-length measurement
- Front, back, and gusset piece generation at the seam line
- `SEAM_LENGTHS_MATCH` invariant: panel seam perimeter equals gusset seam length
- True-scale SVG export, seam line only

Letters: I, O

Exit criteria:
1. `npm run check` passes.
2. The dirty letter-O input normalizes to the expected fixture automatically.
3. Generated I and O seam lines match `reference/*.svg` within the digital closure tolerance.

## v0.2 — Sewable output
Status: planned

The first version a sewer can use without hand-drafting anything.

- Seam-allowance offsetting: outward on outer contours, into the hole on hole contours
- Mitre limit and self-intersection removal at reflex vertices
- `OFFSET_IS_SIMPLE` invariant: no cut line crosses itself
- Back-panel mirroring, with an invariant asserting the mirror axis and orientation
- Notch generation at semantic landmarks plus arc-length spacing, with identifiers paired
  across panel and gusset
- Gusset segmentation and turning-opening placement, from the v0.0 record
- Piece labels, piece identifiers, and grain lines
- Tiled A4 and US Letter PDF export with registration marks and a calibration square
- Both cut line and seam line drawn on every piece

Letters: I, O, L

L is included here rather than later because I and O are both mirror-symmetric. A
back-panel mirroring fault is invisible on either of them and visible on L.

Exit criteria:
1. A tiled PDF prints at actual size across multiple sheets and passes the calibration check.
2. An L cushion is sewn entirely from generated output, with no hand-drafted allowance,
   notches, or gusset.
3. Measured finished dimensions fall within the v0.0 manufacturing tolerance.

## v0.3 — Representative-letter prototype
Status: planned

The first genuinely usable release. Every geometric feature class is covered and physically
proven.

- Templates for A, B, and S
- Manufacturability diagnostics reported as `InvariantFinding` warnings, not silent output:
  - stroke width below twice the depth
  - convex vertex angle below the turnable limit
  - inner radius smaller than the seam allowance
  - hole too small to turn or stuff
  - gusset offset self-intersection
- W, X, and K compiled as digital stress cases; each must either compile clean or emit a
  diagnostic naming the specific reason

Letters: I, L, O, A, B, S sewn; W, X, K digital only

Exit criteria:
1. All six representative letters compile and are physically sewn.
2. Every physical failure observed was predicted by a diagnostic beforehand.
3. Every diagnostic raised was confirmed by a physical outcome. A diagnostic that never
   corresponds to a real failure is removed rather than kept as decoration.

## v0.4 — Font adapter
Status: planned

Tests the architecture boundary rather than adding features.

- One curated block font
- Glyph parsing
- Contour role detection from fill rule, replacing hand-declared `role` fields
- Bézier normalization into the canonical model

Letters: the same six, sourced from the font instead of hand-authored templates

Exit criteria:
1. Font-sourced output matches hand-authored template output within the manufacturing
   tolerance for all six letters.
2. The change diff shows no modification to the pattern compiler. If the compiler had to
   change, the boundary described in `AGENTS.md` did not hold, and that is the finding.

## v1.0 — Full charset
Status: planned

- A–Z and 0–9 batch compilation
- Per-glyph golden fixtures and regression snapshots
- A diagnostics gate: every glyph either compiles clean or carries a documented reason
- Batch export
- A published list of glyphs that are not manufacturable at given parameters, with the
  parameter ranges where they become manufacturable

Exit criteria:
1. The full charset compiles or is documented as excluded, with no silent failures.
2. At least three letters from the digital stress set are physically sewn.
3. Documented limits state which letters, at which finished heights and depths, cannot be
   produced.

## Mapping from the previous manifest

The earlier manifest listed four phases. The scope was retained and resequenced:

- Former v0.1 "Controlled template compiler" split into v0.1 (geometry core) and v0.2
  (sewable output), because seam allowance, notches, and tiled export are prerequisites for
  use, not enhancements.
- Former v0.2 "Stress shapes" became v0.3, widened from A and B to the full representative
  set derived in `docs/LETTER_CLASSES.md`.
- Former v0.3 "Font adapter experiment" became v0.4, unchanged in intent.
- v1.0 is new. The earlier manifest had no phase that produced a complete alphabet.
