# Contributing

Keep changes within the current Phase 0 scope described in `AGENTS.md` and `docs/PHASE_0_PROTOCOL.md`.

Before changing geometry, identify whether a file is a raw input, canonical expected output, template, or print reference. Never hand-correct `fixtures/normalization/input/letter-o.json`; its same-direction winding is intentional. New canonical expectations belong under `fixtures/normalization/expected/`.

When adding a geometry feature, add its invariant validation and automated tests in the same change. Keep digital numeric tolerances separate from the unresolved, evidence-based manufacturing tolerance in `src/tolerances.ts`.

Before submitting a change:

1. Run `npm install` with Node 24.
2. Run `npm run check`.
3. Confirm reference SVGs still print at their documented physical dimensions and retain their print warnings.
4. Record physical findings with `docs/PHYSICAL_TEST_LOG_TEMPLATE.md`; do not turn unmeasured assumptions into manufacturing constants.

Project licensing is currently undecided. Do not add or infer a license without an explicit project decision.
