# Architecture decision records

## ADR-001: Vite + React + TypeScript + Tailwind

- **Decision:** Browser PWA with Vite (not Next.js) per stack directive.
- **Why:** Static hosting friendly; service worker via vite-plugin-pwa.

## ADR-002: Firebase AI Logic hybrid modes

- **Decision:** Use documented `InferenceMode.ONLY_ON_DEVICE` and `ONLY_IN_CLOUD` (never `PREFER_*` for privacy-critical paths).
- **Why:** Prefer modes throw/fail closed rather than silent fallback.

## ADR-003: App-level LanguageModel preflight

- **Decision:** Refuse local SDK calls when `LanguageModel` absent.
- **Why:** Mitigate firebase-js-sdk#10635 class of cloud leaks.

## ADR-004: Deterministic retrieval, no vector DB

- **Decision:** Keyword ranking over approved sections.
- **Why:** Zero incremental cost; offline; auditable.

## ADR-005: Document-search fallback is labeled, not faked AI

- **Decision:** When local model unavailable, show passages with `modeUsed: document_search`.
- **Why:** Never fabricate on-device success.
