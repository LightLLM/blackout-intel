# Test run snapshot

Generated: **2026-11-24 10:39 America/Cambridge_Bay** (from UTC `2026-11-24T17:39:00Z` approx).

## Automated results (measured)

| Suite | Result |
| --- | --- |
| Vitest unit / integration / evaluation | **47/47 passed** (13 files) |
| Playwright e2e | **2/2 passed** (smoke + full workflow) |
| Core coverage (`src/core/**` statements) | **63.35%** |

### Suites covered

- Inference policy & availability
- Retrieval + package integrity
- Response validator / unsafe abstain / citations
- Redaction, consent, audit
- IndexedDB observations + recovery outbox
- Assistant local fallback + cloud consent gating
- 20 evaluation scenarios
- Browser E2E: Mission → Vault → Blackout ask → observation → Recovery

## Manual UI verification (same host)

- Knowledge Vault search `vibration trip` → ranked hits
- Blackout ask → **`DOCUMENT_SEARCH`** (local model unavailable — expected here)
- Observation saved → Recovery Center shows **1 pending**

## Limitations (honest)

- `firebase-hybrid.ts` / live Gemini Nano not unit-tested on this VM (no available on-device model; Firebase env not configured).
- Coverage figure is for `src/core` only; UI components are covered via Playwright.
