# Innovation hypothesis

**Hypothesis:** Combining portable versioned industrial knowledge, genuine on-device inference, evidence validation, and explicit cloud disclosure controls creates a differentiated continuity product — not another chatbot.

## Supporting evidence

- Firebase AI Logic documents `ONLY_ON_DEVICE` / `ONLY_IN_CLOUD` and `inferenceSource` (JS SDK ≥ 12.5.0).
- Chrome Prompt API enables Gemini Nano on supported desktop Chrome (≥ 139).
- Plant outages are a real operational constraint; privacy/regulatory pressure discourages uncontrolled cloud prompts.

## Contradicting / limiting evidence

- On-device availability is hardware/browser gated; many environments (including this cloud agent host) lack `LanguageModel`.
- Open issue firebase-js-sdk#10635: `ONLY_ON_DEVICE` could fall back to cloud when LanguageModel missing (app-level gate mitigates).
- Competitors already offer offline CMMS content sync without generative AI.

## Differentiation (claimed carefully)

FieldVault is differentiated by **policy-enforced hybrid inference with evidence and consent**, not by claiming worldwide uniqueness.

## Defensibility

- Policy + citation validation + consent audit trail are productizable modules.
- Knowledge package format is reusable across Seeknimbly / TerraSignal / NeoCloud concepts (post-hackathon).
