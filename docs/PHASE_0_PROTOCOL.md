# Phase 0 — Physical Domain Discovery

## Purpose
Learn the construction rules before encoding them. Geometry can tell us what edges exist; sewing determines whether the object can actually be assembled, turned, stuffed, and closed.

## Baseline dimensions

### Letter I
- Finished height: 300 mm
- Finished width: 120 mm
- Cushion depth: 80 mm
- Seam allowance: 10 mm

### Letter O
- Finished height: 300 mm
- Finished width: 220 mm
- Inner opening height: 180 mm
- Inner opening width: 100 mm
- Cushion depth: 80 mm
- Seam allowance: 10 mm

These are starting values, not validated manufacturing constants.

## Experiment A — Letter I
1. Draft front and back panels.
2. Draft one outer gusset from the measured seam-line perimeter.
3. Mark quarter points and all corners.
4. Leave one turning opening on a low-curvature gusset segment.
5. Sew, turn, stuff, and close.
6. Record where alignment drift begins.

## Experiment B — Letter O
1. Draft front and back panels with one inner contour.
2. Draft separate outer and inner gussets.
3. Try an inner-first construction order.
4. Record whether the inner ring can be turned cleanly.
5. Record whether the opening size permits stuffing and hand closure.
6. Document any construction step that geometry alone cannot determine.

## Tolerance study
Do not choose one tolerance by guesswork.

For each seam pair, record:
- nominal seam length
- actual cut length
- mismatch before sewing
- whether the mismatch was absorbed without visible distortion
- whether easing was required
- final dimensional error

Use separate terms and thresholds for separate concerns:

- **Floating-point epsilon** handles scale-aware comparisons against arithmetic round-off. It is an implementation detail, not a physical distance or sewing allowance.
- **Digital contour closure tolerance** determines whether a fixture's final segment endpoint is digitally coincident with its declared start. The repository check uses `DIGITAL_CONTOUR_CLOSURE_TOLERANCE_MM` (`0.000001 mm`) from `src/tolerances.ts`. This is a strict data-integrity threshold, not a snap distance or physical tolerance.
- **Curve-length approximation tolerance** controls the numerical error allowed when approximating Bézier arc length. It must be selected and validated independently when curve-length code is implemented; it must not reuse the closure threshold by default.
- **Manufacturing tolerance** describes acceptable physical cutting and sewing variation. It remains `TBD_FROM_PHASE_0` and must be derived from the recorded physical tests below, not from a software epsilon or geometry threshold.

## Notch study
Observe where marks are useful rather than spacing them blindly.

Record:
- corners and curvature transitions
- contour quarter points
- gusset start/end junction
- locations where fabric begins drifting
- whether tighter curves need denser marks
- whether inner and outer contours need different strategies

Candidate v0.1 strategy:
1. Mandatory notches at semantic landmarks.
2. Add arc-length notches so spacing does not exceed a configurable maximum.
3. Add extra notches around high-curvature segments.
4. Keep notch identifiers paired across panel and gusset.

## Sewing-order policy
For v0.1, instructions are human-authored per template.

The system may store:
- seam pairings
- recommended assembly order
- turning-opening location
- stuffing order
- cautions

It must not claim to infer a general construction plan yet.

## Exit criteria
Phase 0 is complete when:
- one I and one O have been sewn
- the exact sewing order is documented
- turning-opening decisions are documented
- useful notch locations are recorded
- at least one seam mismatch observation is measured
- unresolved construction questions are listed
