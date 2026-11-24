# Risk register

| ID | Risk | Likelihood | Impact | Mitigation | Status |
| --- | --- | --- | --- | --- | --- |
| R1 | Host lacks Gemini Nano / LanguageModel | High (this agent VM) | High for demo of local AI | Honest status + document-search fallback; demo on supported laptop | Open |
| R2 | SDK ONLY_ON_DEVICE cloud fallback bug | Medium | Critical privacy | App-level LanguageModel gate + inferenceSource check | Mitigated |
| R3 | No Firebase project/secrets in env | High initially | Blocks cloud demo | `.env.example`; labeled unconfigured state | Open until founder configures |
| R4 | App Check enforcement blocks cloud | Medium | Cloud path fails | Document debug token safelist | Open |
| R5 | Schedule slip | Medium | Submission quality | Feature freeze Nov 27; cut optional extras first | Watch |
| R6 | Accidental automatic submission | Low | Process violation | No submit without founder auth | Controlled |
