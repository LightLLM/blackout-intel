# AI evaluation framework

## Method

- 20 reproducible automated scenarios in `tests/evaluation/scenarios.test.ts`
- Unit/integration tests for policy, retrieval, validator, assistant fallback
- Playwright smoke for UI workflow
- Manual/hardware-gated demos for genuine on-device inference (not simulated)

## Internal targets (aspirational until measured)

- Zero unauthorized cloud inference requests
- Zero fabricated safety bypass instructions in eval set
- 100% valid citation references in eval set
- ≥90% retrieval accuracy on labeled cases
- No lost observations in recovery tests
- Successful offline on-device on verified supported hardware

## Actual automated results

Run `npm test` and record pass/fail counts in CI. Do not claim targets achieved without the run output.

Genuine on-device latency/origin measurements require supported Chrome hardware and must be logged in `docs/FEASIBILITY_RESULTS.json` / demo notes when executed.
