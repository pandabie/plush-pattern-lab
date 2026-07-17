# Repository Instructions

This repository is in Phase 0: physical domain discovery and automated verification of hand-authored I and O references. Repository setup, fixtures, documentation, physical test evidence, and validation are in scope. Application development is not.

Preserve this architecture boundary:

Input Adapter → Normalization → Canonical Shape → Pattern Compiler → Invariant Validation → Export

- The Pattern Compiler must remain source-neutral. It must consume canonical shapes, never source-specific font, SVG, or template objects.
- Dirty fixtures must never be silently cleaned by hand. Preserve them as raw inputs and put canonical results in the expected-output fixture area.
- Add core invariants and their automated tests with the feature they validate.
- Derive manufacturing tolerance from recorded Phase 0 physical evidence. Never substitute a software epsilon or invent a sewing tolerance.
- Sewing instructions are human-authored in v0.1; do not infer construction plans.
- Do not add UI, font imports or parsing, PDF export or tiling, simulation, or automatic construction planning yet.
- Tests and type checking must pass before a task is considered complete. Run `npm run check`.
- Unrelated refactoring is prohibited.
