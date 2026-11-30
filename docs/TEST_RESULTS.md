# Test run snapshot

Generated: **2026-11-29 19:28 America/Vancouver**.

## Automated results (measured)

| Suite | Result |
| --- | --- |
| TypeScript typecheck | **Passed** |
| Oxlint | **Passed** |
| Vitest unit / integration / evaluation | **51/51 passed** (14 files) |
| Playwright e2e | **2/2 passed** (smoke + full workflow) |
| Vite production build | **Passed** (PWA precache: 19 entries) |

Commands:

```text
npm ci
npm run ci
npm run test:e2e
```

## Live production verification (measured)

Production URL: <https://blackout-intel-xi.vercel.app>

- Public signed-out load: **passed** (HTTP 200; no deployment authentication gate).
- Firebase client configuration: **configured** in the Vercel Production environment.
- Firebase AI Logic: **enabled** for the FieldVault Blackout web app.
- App Check: **registered and enforced**; the production Vercel domain was added to the existing Fraud Defense / reCAPTCHA Enterprise key.
- Anonymous Authentication: **enabled**.
- Genuine on-device inference in eligible desktop Chrome: **passed**.
  - Reported mode: `LOCAL_AI`
  - Reported source: `ON_DEVICE`
  - Measured latency: **26,598 ms** on the first verified request
  - Evidence citations remained visible.
- Insufficient-evidence handling: **passed**.
  - A question about a lunar reactor was refused as outside the supplied evidence.
  - Reported source remained `ON_DEVICE`; measured latency **3,042 ms**.
- Consent-gated cloud inference: **passed** in a clean browser context.
  - Reported mode: `CLOUD_AUTHORIZED`
  - Reported source: `IN_CLOUD`
  - Measured latency: **3,131 ms**
  - No browser console errors in the successful run.
- IndexedDB observation persistence across refresh: **passed**.
- Firestore recovery sync after explicit consent: **passed**.
  - First run: pulled 0, pushed 1, skipped 0, conflicts 0.
  - Retry: pulled 1, pushed 1, conflicts 0; the UI still showed one synced record, confirming stable document-ID deduplication.
- Unsupported-browser fallback: **passed**.
  - The browser was labelled `LOCAL MODEL UNSUPPORTED` and the interface did not claim AI inference.

## Release defects found and fixed

- Firestore rejected optional observation fields with `undefined`. Production writes now omit undefined fields, with a regression test.
- The Firestore consent screen incorrectly named the destination as the AI cloud model. It now names the anonymous-user Cloud Firestore path.
- Privacy Gateway failures were console-only. They are now shown inline to the user.
- The existing App Check key allowed only localhost. The production Vercel domain is now registered while enforcement remains enabled.

## Limitations and remaining manual verification

- A complete physical-network outage was not performed by automation. The on-device result was genuine and source-validated, but the final demo should still show the network being disabled before a second local request.
- Mobile layout remains covered by responsive CSS and browser workflow tests; capture the final video/screenshots on the intended judge-facing viewport.
- The production JavaScript bundle is approximately 891 kB minified (about 270 kB gzip), producing Vite's chunk-size warning but not a build failure.
- `npm audit` reports transitive dependency advisories (4 moderate, 4 high). No automatic force-fix was applied because npm proposes incompatible dependency changes; review after submission.
