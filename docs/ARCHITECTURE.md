# Architecture — FieldVault Blackout

## System context

```
Technician UI
  → Local knowledge retrieval
  → Inference policy engine
  → Firebase hybrid adapter
  → Local OR explicitly authorized cloud inference
  → Evidence validation
  → Human review
  → Local observation storage
  → Controlled recovery
```

## Component diagram

```
src/features/*          UI screens (no direct Firebase calls)
src/hooks/useFieldVault Composition / DI wiring
src/core/ai             provider, policy, availability, validator, assistant
src/core/knowledge      ingestion, retrieval, hashes, citations
src/core/storage        IndexedDB (idb)
src/core/security       consent, redaction, audit
src/core/recovery       outbox + reconciliation
```

## Sequence — Blackout ask

1. User submits question (user gesture).
2. Retrieve approved passages (deterministic keyword rank).
3. Policy checks `LanguageModel` presence + local status.
4. If blocked → document-search structured response (labeled).
5. If allowed → `InferenceMode.ONLY_ON_DEVICE` + verify `inferenceSource === on_device`.
6. Validate/assemble structured response with citations + limitations.
7. Optional: save observation locally.

## Sequence — Cloud authorize

1. Privacy Gateway shows outbound payload.
2. User redacts / approves **this** request.
3. Consent event recorded.
4. `InferenceMode.ONLY_IN_CLOUD` with approved payload only.

## Data schema (IndexedDB)

- `observations`: Observation records
- `consents`: per-request ConsentEvent
- `audit`: security/inference/storage events
- `meta`: key/value

## Inference origin

Never infer origin from connectivity. Prefer SDK `response.inferenceSource`. If unavailable, label `unknown`.
