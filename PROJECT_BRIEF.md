# Plush Pattern Lab — Project Brief

## Working title
Parametric Letter Cushion Pattern Generator

## v0.1 goal
Generate dimensionally consistent sewing-pattern geometry for a small, controlled set of letter cushions.

## Initial supported shapes
- I: one outer contour, no hole
- O: one outer contour, one inner contour

## User-controlled parameters
- letter
- finished height
- cushion depth
- seam allowance
- paper size for export

## Explicitly out of scope for v0.1
- arbitrary fonts
- arbitrary user-uploaded SVGs
- automatic corner rounding
- editable width ratio
- automatic sewing-order generation
- cloth or stuffing simulation
- AI image-to-pattern conversion

## Architecture boundary
Input Adapter → Normalization → Canonical Shape → Pattern Compiler → Invariant Validation → Export

The Pattern Compiler must not know whether a shape came from a hand-authored template, a font glyph, or a future user upload.

## Definition of done
v0.1 is complete when:
1. I and O can be compiled into front, back, and gusset pattern pieces.
2. Core seam-length invariants are tested automatically.
3. True-scale SVG/PDF export works.
4. At least three physical cushions are sewn from generated output.
5. Measured manufacturing error and construction limitations are documented.
