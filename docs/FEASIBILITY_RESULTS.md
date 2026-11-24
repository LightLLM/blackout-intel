# Phase Zero feasibility results (measured)

Generated: **2026-11-24 09:24 America/Cambridge_Bay** (from UTC `2026-11-24T16:24:22.845Z`).

| Check | Result |
| --- | --- |
| Node.js | v24.22.3 (≥ 24.12.0 required by Firebase JS SDK 13.4.0) |
| npm | 11.19.1 |
| Chrome | Google Chrome 157.0.8103.50 |
| CPU | Intel Xeon (cloud agent VM) |
| GPU / `/dev/dri` | Not present |
| Firebase JS SDK | 13.4.0 |
| `LanguageModel` in headless Chrome | **`undefined`** |
| Headed Chrome (manual UI check) | Prompt API **present**; `LanguageModel.availability()` → **`unavailable`** |
| Blackout ask on this host | **`document_search`** mode with approved evidence (no generative local answer) |

## Inference conclusions

1. Genuine on-device Gemini Nano inference is **not available** on this host (model status `unavailable` / no GPU).
2. The application must **not** report simulated on-device success here.
3. Document-search fallback is the correct path when local model status is unavailable.
4. App-level policy refuses `ONLY_ON_DEVICE` SDK calls when `LanguageModel` is absent (mitigation for firebase-js-sdk#10635), and also refuses when status is `unavailable`.
5. Cloud inference requires a configured Firebase project + App Check; not exercised with live credentials in this Phase Zero run.
6. Demonstrate genuine `on_device` inference on supported Chrome hardware before submission video claims.

Re-run: `npm run feasibility` (writes `docs/FEASIBILITY_RESULTS.json` locally).
