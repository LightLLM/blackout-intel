# Threat model

| Threat | Mitigation |
| --- | --- |
| Prompt injection via imported docs | Treat docs as untrusted; grounded prompt instructs ignore; malicious demo section included for tests; unsafe request detector |
| Malicious document content | Approval filter; integrity hash change detection; sanitize render (text only) |
| Unauthorized cloud disclosure | Policy engine + Privacy Gateway + consent audit; no auto-retry to cloud |
| XSS | React text rendering; avoid `dangerouslySetInnerHTML`; CSP recommended at host |
| Exposed credentials | No service accounts in client; `.env` gitignored; App Check debug tokens never committed |
| Local storage compromise | Deletion control; no claim of strong encryption-at-rest with colocated keys |
| Corrupted knowledge packages | Hash validation; availability flags |
| Dependency vulnerabilities | CI + npm audit awareness |
| Data loss | Export path; IndexedDB persistence tests |
| Service worker cache failures | App still fetches `/demo-knowledge` in online; document limitation |
| SDK ONLY_ON_DEVICE cloud leak (#10635) | Pre-check LanguageModel; verify `inferenceSource`; refuse mismatches |

## Residual risk

Browser XSS or physical device access can still read IndexedDB. App Check protects cloud API abuse but not local disk.
