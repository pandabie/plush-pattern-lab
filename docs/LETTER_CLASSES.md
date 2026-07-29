# Letter Geometry Classes

## Purpose
Select the smallest letter set that exercises every distinct compiler and manufacturing
behaviour, so a prototype can be validated without sewing thirty-six cushions.

A letter is not difficult because of how it looks. It is difficult because of the geometric
features that change what the compiler must compute and what the sewer must physically do.
Two letters that share a feature set teach nothing new.

## Feature axes

| Code | Feature | Why it changes behaviour |
|---|---|---|
| `H1` / `H2` | one / two hole contours | each hole needs its own gusset ring, its own turning access, and an inward seam-allowance offset |
| `CV` | Bézier segments present | requires flattening, an arc-length algorithm, and a resolved `CURVE_LENGTH_APPROXIMATION_TOLERANCE_MM` |
| `RX` | reflex (concave) vertex | the outward offset self-intersects there and must be clipped; the sewer must clip the gusset allowance to let it spread |
| `AC` | acute convex vertex | the mitre spikes past any usable limit, the point accumulates bulk, and it may not turn or stuff |
| `IR` | inner radius smaller than the seam allowance | the inward hole offset collapses or inverts, producing a cut line that crosses itself |
| `NW` | stroke narrower than twice the depth | the cushion cannot reach nominal depth there; opposite gusset walls meet |
| `AS` | not mirror-symmetric | back-panel mirroring errors become visible instead of silently cancelling |

## Representative set

Six letters cover every axis above. Each one is the cheapest carrier of at least one feature
the previous letters do not have.

| Letter | Adds | Why this letter |
|---|---|---|
| `I` | — (baseline) | rectilinear, convex-only, no hole; the control case. Already in `fixtures/templates/` |
| `L` | `RX`, `AS` | fewest vertices that introduce one reflex corner and asymmetry, with no curves to confound the result |
| `O` | `H1`, `CV` | first hole and first curve; the second gusset ring. Already in `fixtures/normalization/` |
| `A` | `AC` | acute apex plus a straight-edged hole with sharp inner corners |
| `B` | `H2`, `IR`, `NW` | two independent hole rings, tight inner radii, and the narrow waist between the bowls |
| `S` | `CV` inflection | curvature reversal, tight outer radius, high easing demand, strongly asymmetric |

## Digital stress set

Not sewn during the prototype phase. The compiler must still produce output or a documented
diagnostic for each. These carry feature combinations the representative set omits:

| Letter | Uncovered feature |
|---|---|
| `W` | acute *reflex* vertex — the offset clip and the mitre problem occur at the same point |
| `X` | four reflex vertices meeting at one junction |
| `K` | three strokes converging at a single point |

## Full charset feature map

Assumes an uppercase geometric-sans letterform. A different typeface changes these
assignments, which is why the font adapter phase re-derives them rather than trusting
this table.

| | Features | | | Features |
|---|---|---|---|---|
| `A` | `H1` `AC` `RX` | | `S` | `CV` `RX` `AS` |
| `B` | `H2` `CV` `RX` `IR` `NW` `AS` | | `T` | `RX` |
| `C` | `CV` `RX` `AS` | | `U` | `CV` `RX` |
| `D` | `H1` `CV` `AS` | | `V` | `AC` `RX` |
| `E` | `RX` `AS` | | `W` | `AC` `RX` |
| `F` | `RX` `AS` | | `X` | `RX` |
| `G` | `CV` `RX` `NW` `AS` | | `Y` | `RX` `AC` `AS` |
| `H` | `RX` | | `Z` | `RX` `AS` |
| `I` | — | | `0` | `H1` `CV` |
| `J` | `CV` `RX` `AS` | | `1` | `RX` `AS` |
| `K` | `RX` `AC` `AS` | | `2` | `CV` `RX` `AS` |
| `L` | `RX` `AS` | | `3` | `CV` `RX` `AS` |
| `M` | `RX` `AC` | | `4` | `H1` `AC` `RX` `AS` |
| `N` | `RX` `AS` | | `5` | `CV` `RX` `AS` |
| `O` | `H1` `CV` | | `6` | `H1` `CV` `RX` `AS` |
| `P` | `H1` `CV` `RX` `AS` | | `7` | `RX` `AS` |
| `Q` | `H1` `CV` `RX` `AS` | | `8` | `H2` `CV` `IR` `NW` |
| `R` | `H1` `CV` `RX` `AS` | | `9` | `H1` `CV` `RX` `AS` |

`IR` and `NW` are parameter-dependent, not intrinsic: they depend on the requested finished
height, depth, and seam allowance. They are reported by manufacturability diagnostics at
compile time, not fixed per letter. The assignments above mark letters where they are
expected at the Phase 0 baseline dimensions.
