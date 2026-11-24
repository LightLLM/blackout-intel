# FieldVault Blackout

**Intelligence That Survives the Blackout.**

Privacy-first industrial knowledge continuity for the Firebase [#BuildHybridAI 2026](https://firebasehybridaihackathon.devpost.com/) hackathon.

Technicians keep approved manuals available during internet outages, get evidence-backed answers via genuine on-device inference when Gemini Nano is available, and only send data to cloud AI after explicit per-request consent.

> This is an original project scaffold based on verified Firebase AI Logic documentation — not an official Firebase starter repository.

## Features

- **Mission Control** — network, local model, knowledge readiness
- **Knowledge Vault** — versioned synthetic manuals + deterministic retrieval
- **Blackout Mode** — local-only policy, evidence, observations
- **Recovery Center** — review/export + Privacy Gateway
- **Firebase AI Logic hybrid** — `ONLY_ON_DEVICE` / `ONLY_IN_CLOUD` with `inferenceSource` verification
- **Honest fallback** — if on-device AI is unavailable, labeled document search (never faked AI)

## Quick start

```bash
# Requires Node.js >= 24.12.0
npm install
cp .env.example .env   # optional until you add Firebase web config
npm run dev            # http://127.0.0.1:4747
```

### Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Vite dev server on port 4747 |
| `npm run build` | Production build |
| `npm test` | Vitest unit/integration/evaluation |
| `npm run test:e2e` | Playwright smoke |
| `npm run feasibility` | Record Phase Zero environment probe |
| `npm run ci` | typecheck + lint + test + build |

## Firebase setup

1. Create a Firebase project; enable **AI Logic** with Gemini Developer API.
2. Enforce **App Check** for AI Logic (required).
3. Register a web app; copy config into `.env` (`VITE_FIREBASE_*`).
4. For localhost, enable App Check debug token flow per [official docs](https://firebase.google.com/docs/ai-logic/hybrid/web/get-started); safelist the printed token.
5. Set `VITE_FIREBASE_RECAPTCHA_ENTERPRISE_SITE_KEY` for App Check provider.
6. Default cloud model: `gemini-3.5-flash-lite` (overridable).

On-device inference needs **Chrome Desktop ≥ 139** with the Prompt API / Gemini Nano available on supported hardware. Call `initializeDeviceModel()` from a user gesture (Blackout ask does this when possible).

## Phase Zero feasibility (this environment)

Measured on the cloud agent host (see `docs/FEASIBILITY_RESULTS.json` after `npm run feasibility`):

- Chrome is installed, but **`LanguageModel` is undefined** in headless Chrome on this Xeon VM (no GPU/`LanguageModel`).
- Genuine on-device inference is **not available here**. The app reports that status and uses **document-search fallback**.
- Demonstrate on-device success on a supported developer machine; do not claim it from this host.

Privacy mitigation for [firebase-js-sdk#10635](https://github.com/firebase/firebase-js-sdk/issues/10635): the app refuses local SDK calls when `LanguageModel` is absent and verifies `inferenceSource`.

## Architecture

See `docs/ARCHITECTURE.md`. UI never calls Firebase directly; `src/core/ai` owns the hybrid adapter and policy.

## License

Apache-2.0 — see `LICENSE`.
