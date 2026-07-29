# v0.1 Technical Specification — Geometry Core

Status: draft, not implemented.

v0.1 produces seam-line geometry for I and O. It deliberately produces nothing a sewer can
use: no seam allowance, no notches, no tiled printing. Those are v0.2 (`VERSION_MANIFEST.md`).

## 1. Scope

In scope:

- Contour closure and winding invariants
- Winding normalization by contour role
- Bézier flattening and arc-length measurement
- Front, back, and gusset piece generation at the seam line
- True-scale SVG export

Out of scope, and must not appear in v0.1 code: seam-allowance offsetting, notches, gusset
segmentation, turning openings, PDF, tiling, fonts, manufacturability diagnostics.

## 2. Module layout

The architecture boundary in `AGENTS.md` becomes the directory structure. Each stage may
import only from stages to its left.

```
src/
  types.ts                    existing; extended per §3
  tolerances.ts               existing; extended per §6
  geometry/
    vector.ts                 point arithmetic, hypot, lerp
    bezier.ts                 de Casteljau split, flatness test, flattening
    area.ts                   exact signed area (§4.2)
    polyline.ts               length, closure, point-in-polygon
  adapters/
    template.ts               hand-authored JSON -> RawShape
  normalize/
    normalize.ts              role-directed winding, closure check -> CanonicalShape
  compile/
    panels.ts                 front and back panels
    gusset.ts                 gusset strips
    compile.ts                orchestration -> PatternPiece[]
  invariants/
    rules.ts                  individual invariant functions
    validate.ts               runs rules over PatternPiece[] -> InvariantFinding[]
  export/
    svg.ts                    PatternPiece[] -> SVG documents
```

`tsconfig.json` settings that constrain the code:

- `verbatimModuleSyntax` — type-only imports must use `import type`
- `allowImportingTsExtensions` — intra-project imports carry the `.ts` extension
- `noUncheckedIndexedAccess` — `points[i]` has type `[number, number] | undefined`; polyline
  code must destructure or guard rather than index blindly
- `exactOptionalPropertyTypes` — an optional property may be absent but never set to
  `undefined`

## 3. Data model additions

Added to `src/types.ts`:

```ts
/** Flattened geometry in millimetres, canonical Cartesian y-up. */
export interface Polyline {
  /** For a closed polyline the last point repeats the first exactly. */
  points: readonly (readonly [number, number])[];
  closed: boolean;
}

export type PieceKind = "panel-front" | "panel-back" | "gusset";

export interface PatternPiece {
  id: string;
  kind: PieceKind;
  outline: Polyline;
  /** Empty for gussets; one entry per hole contour for panels. */
  holes: readonly Polyline[];
  /** Seam length re-derived from `outline`, never carried in from the source contour. */
  seamLengthMm: number;
  /** Gussets only: the canonical contour id this strip mates with. */
  matesContourId?: string;
}

export interface CompileResult {
  shapeId: string;
  parameters: PatternParameters;
  pieces: readonly PatternPiece[];
  findings: readonly InvariantFinding[];
}
```

`CanonicalContour` and `CanonicalShape` are unchanged. `PatternParameters` is unchanged, per
D-007.

## 4. Stage specifications

### 4.1 Adapter

`loadTemplate(path): CanonicalShape` parses the JSON and validates it structurally. It
performs no geometric correction. A template whose winding is wrong is passed through
unchanged so that normalization is the only place winding is decided.

### 4.2 Signed area — exact, no tolerance

Winding is determined from the sign of the signed area. Computing it on a flattened polyline
would make winding depend on the flattening tolerance, which is unacceptable for a
correctness decision. The signed area of a Bézier contour has a closed form via Green's
theorem, so v0.1 computes it exactly.

For a contour, `2A` is the sum of per-segment contributions. Writing `cross(Pᵢ, Pⱼ) = xᵢyⱼ − xⱼyᵢ`:

| Segment | Contribution to `2A` |
|---|---|
| line `P₀→P₁` | `cross(P₀,P₁)` |
| quadratic `P₀,P₁,P₂` | `⅔·cross(P₀,P₁) + ⅓·cross(P₀,P₂) + ⅔·cross(P₁,P₂)` |
| cubic `P₀,P₁,P₂,P₃` | `⅗·cross(P₀,P₁) + 3⁄10·cross(P₀,P₂) + 1⁄10·cross(P₀,P₃) + 3⁄10·cross(P₁,P₂) + 3⁄10·cross(P₁,P₃) + ⅗·cross(P₂,P₃)` |

The coefficients are `Cᵢⱼ = 2∫₀¹ bᵢ bⱼ′ dt` for the Bernstein basis. They were verified
against dense numerical integration of `∮(x dy − y dx)` on four cases, agreeing to 1e-9
absolute on coordinates of order 10², and reproducing the exact shoelace result for
degenerate straight-line Béziers.

`signedArea = 2A / 2`. Positive is counterclockwise, per D-008.

### 4.3 Normalization

Input: `CanonicalShape` from an adapter. Output: `CanonicalShape` with winding corrected.

1. For each contour, assert closure: `distance(lastSegment.to, start) ≤
   DIGITAL_CONTOUR_CLOSURE_TOLERANCE_MM`. Failure is an error finding, not a repair.
2. Compute exact signed area (§4.2).
3. Required sign by role, per D-008: `outer` positive, `hole` negative.
4. If the sign disagrees, reverse the contour: reverse segment order, swap `control1` and
   `control2` on cubics, and re-thread `start` and each `to`.
5. Reversal must not change `|signedArea|` or perimeter. Assert this.

Reversal is the only mutation normalization performs. It never moves a point.

### 4.4 Flattening

Cubic and quadratic segments are flattened by recursive de Casteljau subdivision at `t = 0.5`.

Cubic flatness test (Fischer/AGG form), flat when:

```
ux = 3x₁ − 2x₀ − x₃      vx = 3x₂ − x₀ − 2x₃
uy = 3y₁ − 2y₀ − y₃      vy = 3y₂ − y₀ − 2y₃
max(ux², vx²) + max(uy², vy²) ≤ 16 · BEZIER_FLATNESS_TOLERANCE_MM²
```

Quadratic flatness: flat when `|P₁ − (P₀+P₂)/2| / 2 ≤ BEZIER_FLATNESS_TOLERANCE_MM`, which is
the exact maximum deviation of a quadratic from its chord.

Recursion depth is capped at 24. Reaching the cap emits an error finding; it indicates
degenerate input, not a tolerance that needs loosening.

Because subdivision is binary, the point count per segment is always a power of two. Point
counts therefore change in steps, and tightening the tolerance may produce no change until a
threshold is crossed.

### 4.5 Arc length

**Length is defined as the length of the flattened polyline, not the analytic curve length**
(D-014). The fabric is cut along the drawn line, and the drawn line is the flattened
polyline. Using analytic length for the gusset and polyline length for the panel would make
the two pieces disagree by exactly the flattening deficit.

Analytic length still appears, but only as a test oracle: composite 16-node Gauss–Legendre
quadrature over 64 subintervals of `∫|B′(t)|dt`. The oracle is test-only code and must not be
reachable from the compiler.

### 4.6 Compiler

Input: normalized `CanonicalShape`, `PatternParameters`. Output: `PatternPiece[]`.

**Panels.** The front panel outline is the flattened outer contour; its `holes` are the
flattened hole contours. The back panel is the front reflected across the vertical axis
`x → (2·cx − x)` where `cx` is the bounding-box centre, then re-normalized so winding still
satisfies D-008 — reflection inverts the sign of every signed area, so every contour must be
reversed after mirroring.

**Gussets.** One gusset per contour, including one per hole. The cushion is a right prism, so
each gusset is a flat rectangle:

- length = the mating contour's seam perimeter
- width = `depthMm`

The strip is emitted as a closed 5-point rectangle with `matesContourId` set. Its start point
and the location of the joining seam are v0.2 concerns; v0.1 places the strip origin at
`(0, 0)` and records nothing about phase.

### 4.7 Invariants

Invariants run over the emitted `PatternPiece[]`, re-deriving every measurement from piece
geometry. They must not read the intermediate variables the compiler used to build the
pieces, or the checks become tautological.

| Code | Severity | Rule |
|---|---|---|
| `CONTOUR_IS_CLOSED` | error | last point equals first within `DIGITAL_CONTOUR_CLOSURE_TOLERANCE_MM` |
| `WINDING_MATCHES_ROLE` | error | outline signed area positive, each hole negative |
| `SINGLE_OUTER_CONTOUR` | error | exactly one outer contour per shape in v0.1 |
| `HOLE_INSIDE_OUTER` | error | every hole vertex lies inside the outline, by even-odd ray casting |
| `SEAM_LENGTHS_MATCH` | error | gusset strip length, measured from the strip's own points, equals the mating panel contour length, measured from the panel's own points |
| `GUSSET_WIDTH_MATCHES_DEPTH` | error | strip width equals `depthMm` |
| `PANELS_ARE_MIRRORED` | error | back panel signed area equals front's, with matching perimeter and mirrored bounding box |
| `CURVE_LENGTH_WITHIN_BUDGET` | error | per contour, `oracleLength − polylineLength ≤ CURVE_LENGTH_APPROXIMATION_TOLERANCE_MM` |

`SEAM_LENGTHS_MATCH` compares floats produced by two different summation orders, so it uses a
scale-relative comparison against `FLOATING_POINT_EPSILON`, not a millimetre threshold. It is
an arithmetic identity check, not a geometric one.

### 4.8 Export

`toSvg(piece): string`, one document per piece.

- `width="{w}mm" height="{h}mm" viewBox="0 0 {w} {h}"` — true scale, no scaling transform
- Canonical space is y-up; SVG is y-down. Export applies `y_svg = maxY − y_canonical`.
  **This reflection inverts winding in the output.** Anything reading an exported SVG back
  must flip again; v0.1 has no SVG import path, so nothing does.
- A 50 × 50 mm calibration mark drawn with 0.1 mm rules, matching the geometry
  `scripts/validate.ts` already checks in `reference/`
- The print warnings and the absence of unsupported-export claims that `tests/repository.test.ts`
  asserts for reference SVGs
- Coordinates rounded to 4 decimal places — 0.1 µm, three orders below the flattening
  tolerance, so rounding cannot dominate the length budget

`scripts/validate.ts` must be extended to apply its existing reference-SVG checks to generated
output, or the generated files will silently escape the checks that protect the hand-authored
ones.

## 5. Mirroring is unverifiable in v0.1

`PANELS_ARE_MIRRORED` is specified above and will pass on I and O regardless of whether the
mirroring code is correct, because both letters are mirror-symmetric. A missing mirror, a
doubled mirror, or a wrong axis produces byte-identical output on this letter set.

The y-flip in §4.8 is a second reflection, so a mirroring fault and an axis-convention fault
can cancel each other and still pass.

This is accepted, not solved. It is why L enters at v0.2 (D-012). Until then the mirroring
code carries a comment naming this specification section, and v0.2 is not complete until an L
panel pair has been compiled and physically checked.

## 6. Tolerance constants

`src/tolerances.ts` gains one constant and resolves another. D-009 requires each to describe
a separate concern with its own justification.

```ts
/** Maximum geometric deviation of a flattened polyline from its source curve. */
export const BEZIER_FLATNESS_TOLERANCE_MM = 0.002;

/** Maximum shortfall of a flattened contour's length against its analytic length. */
export const CURVE_LENGTH_APPROXIMATION_TOLERANCE_MM = 0.01;
```

`CURVE_LENGTH_APPROXIMATION_TOLERANCE_MM = 0.01 mm` is chosen on rendering grounds, not
physical ones: one dot at 1200 dpi is 21 µm, so the budget is under half a printer dot and
cannot express itself in any printed output. It is not derived from and must not be compared
to `MANUFACTURING_TOLERANCE`.

`BEZIER_FLATNESS_TOLERANCE_MM = 0.002 mm` is chosen to meet that budget with headroom, and
was calibrated by measurement rather than by a bound. Measured shortfall against the
Gauss–Legendre oracle on `fixtures/normalization/expected/letter-o.json`:

| Flatness | Points | Outer shortfall | Inner shortfall | Worst vs 0.01 budget |
|---:|---:|---:|---:|---|
| 0.05 | 256 | 8.28e-2 | 4.55e-2 | fails |
| 0.01 | 608 | 1.25e-2 | 1.14e-2 | fails |
| 0.005 | 912 | 5.18e-3 | 4.57e-3 | passes, 1.9× headroom |
| **0.002** | **1536** | **1.29e-3** | **2.85e-3** | **passes, 3.5× headroom** |
| 0.001 | 2048 | 1.29e-3 | 7.12e-4 | passes, 14× headroom |

0.002 is taken because the inner contour of O has a minimum radius of curvature of
`50²/90 ≈ 27.8 mm`, tighter than anything in the letter set except S, and it still clears the
budget by 3.5×. Tightening to 0.001 doubles the point count to buy headroom that no letter
currently needs. The constant is expected to be re-validated when S is added in v0.3.

Once v0.0 produces `MANUFACTURING_TOLERANCE`, a separate assertion should confirm the length
budget is at least an order of magnitude below it. That assertion is deferred, not assumed.

## 7. Golden values

Computed from the committed fixtures at `BEZIER_FLATNESS_TOLERANCE_MM = 0.002`. Regenerate if
that constant changes.

| Fixture | Contour | Signed area (mm²) | Perimeter (mm) | Points |
|---|---|---:|---:|---:|
| `templates/letter-i.json` | outer | +36000.0000 | 840.000000 | 5 |
| `normalization/expected/letter-o.json` | outer | +51850.7935 | 821.769486 | 1025 |
| `normalization/expected/letter-o.json` | inner | −14141.1255 | 448.907022 | 513 |

The dirty input fixture `normalization/input/letter-o.json` currently measures **+51850.7935
and +14141.1255** — both counterclockwise, exactly the fault D-006 describes. Normalization
must flip only the sign of the inner value. Perimeter and `|area|` must be unchanged by the
flip, which makes this a precise acceptance test rather than an approximate one.

Pieces at the Phase 0 baseline (`depthMm = 80`):

| Shape | Piece | Dimensions (mm) |
|---|---|---|
| I | panel front / back | 120 × 300 |
| I | gusset | 840.000000 × 80 |
| O | panel front / back | 220 × 300, one hole |
| O | gusset outer | 821.769486 × 80 |
| O | gusset inner | 448.907022 × 80 |

The I gusset is 840 mm long. No v0.1 output fits on any sheet this repository can print, which
is consistent with v0.1 not being a usable release.

## 8. Test plan

Added to `tests/`, run by the existing `npm test`.

Unit:

1. Signed area of a straight-line cubic equals the shoelace result exactly.
2. Signed area is invariant under contour reversal except for sign.
3. Signed area is invariant under translation.
4. Flattening a straight-line cubic emits exactly one point.
5. Flattened length is monotonically non-decreasing as the flatness tolerance tightens.
6. Reversal round-trips: reversing twice restores the original segment list.

Normalization:

7. The dirty O input normalizes to the expected fixture, comparing signed areas and
   perimeters rather than JSON text.
8. Normalizing an already-canonical shape is a no-op.
9. A contour with a 0.01 mm closure gap produces a `CONTOUR_IS_CLOSED` error rather than
   being snapped shut.

Compiler and invariants:

10. Every golden value in §7 is reproduced.
11. `SEAM_LENGTHS_MATCH` passes for I and O.
12. A deliberately corrupted gusset length fails `SEAM_LENGTHS_MATCH`. Without this the test
    cannot distinguish a working check from a check that always passes.
13. `HOLE_INSIDE_OUTER` fails on a hole translated outside the outline.
14. `CURVE_LENGTH_WITHIN_BUDGET` passes at 0.002 and fails at 0.05, pinning the calibration in
    §6 as an executable claim rather than a table in a document.

Export:

15. Generated SVGs declare `mm` dimensions and a `viewBox` matching them.
16. A round-trip of the exported coordinates back through the y-flip reproduces the canonical
    points within the 4-decimal rounding.
17. Generated SVGs pass the same reference-SVG checks in `scripts/validate.ts`.

## 9. Exit criteria

1. `npm run check` passes.
2. `fixtures/normalization/input/letter-o.json` normalizes to the expected fixture
   automatically, and the input fixture is still committed unmodified.
3. Generated I and O seam lines match `reference/*.svg` within
   `DIGITAL_CONTOUR_CLOSURE_TOLERANCE_MM`.
4. `CURVE_LENGTH_APPROXIMATION_TOLERANCE_MM` is no longer `null`, and test 14 demonstrates the
   value was chosen rather than assumed.
5. Every invariant in §4.7 has a test proving it fails on bad input, not only that it passes
   on good input.
