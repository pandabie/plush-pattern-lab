# Plush Pattern Lab

Status: Phase 0 physical domain discovery and repository validation. The repository contains hand-authored geometry references for the letters I and O. No generated pattern compiler exists yet, and these references are not validated sewing patterns.

## Requirements and installation

- Node.js 24.12 or newer in the Node 24 line; `.node-version` pins 24.18.0 because the repository requires Node's built-in TypeScript stripping
- npm 11 or a compatible npm release

Install the exact dependency versions recorded in `package-lock.json`:

```sh
npm install
```

## Validation

```sh
npm test
npm run typecheck
npm run validate
npm run check
```

`npm run check` runs the complete Phase 0 repository baseline: TypeScript checking, automated tests, fixture validation, winding assertions, and SVG reference checks.

## Start here
1. Read `PROJECT_BRIEF.md`.
2. Follow the [Phase 0 protocol](docs/PHASE_0_PROTOCOL.md).
3. Print or redraw the I and O reference outlines.
4. Sew one physical I and one physical O.
5. Record results using `docs/PHYSICAL_TEST_LOG_TEMPLATE.md`.

## Supported reference shapes

- I: a clean, single-outer-contour rectangular template at 300 × 120 mm
- O: a 300 × 220 mm outer contour with one 180 × 100 mm opening

The O normalization input deliberately winds its outer and inner contours in the same direction. The expected canonical output records the opposite winding signs required by contour role; it is an acceptance fixture, not output from an implemented normalizer.

## Print limitations

Before cutting any fabric in Phase 0:
1. Print the reference SVGs at 100% / actual size with "fit to page" disabled.
2. These references are larger than one A4 or US Letter sheet, and this repository does not implement tiled-page export. Print on sufficiently large paper, or use a printer/application whose poster-tiling output you have verified at actual size.
3. Measure the calibration mark before using the pattern. Measure between the centerlines of opposite 0.1 mm rules; the horizontal and vertical distances must each be exactly 50 mm. If either is not, every measurement in the physical test log will be contaminated by an unknown scale error.
4. The printed outlines are seam lines only. Add 10 mm seam allowance by hand: outward on outer edges, toward the hole's center on the letter O's inner contour.

There is no native A4, US Letter, PDF, or tiled-page export. The reference SVGs are larger than common single sheets and must be printed on sufficiently large paper or through independently verified poster tiling.

## Folder map

- `docs/` — physical experiment and design decisions
- `fixtures/templates/` — clean, hand-authored template geometry
- `fixtures/normalization/input/` — deliberately dirty normalization acceptance-test inputs
- `fixtures/normalization/expected/` — canonical expected outputs, not generated artifacts
- `reference/` — simple SVG outlines for visual checking
- `src/types.ts` — initial source-neutral canonical model
- `src/tolerances.ts` — distinct digital numeric concepts and unresolved manufacturing tolerance
- `scripts/` and `tests/` — automated repository verification

Licensing has not yet been decided. No license is granted or implied by this repository baseline.
