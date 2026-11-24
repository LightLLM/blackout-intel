# Product Requirements — FieldVault Blackout

**Tagline:** Intelligence That Survives the Blackout.

## Problem

Industrial technicians lose access to operational AI assistants during plant network outages. Existing tools either require connectivity, silently send sensitive context to the cloud, or degrade into unusable shells.

## Solution

A privacy-first PWA that keeps approved manuals local, answers with genuine on-device inference when Gemini Nano is available, and never sends data to cloud AI without explicit per-request consent.

## Users

- Field technicians and operators during connectivity loss
- Reliability / maintenance supervisors reviewing post-outage observations

## Must-have (MVP)

1. Mission Control status (network, local model, knowledge readiness)
2. Knowledge Vault with versioned synthetic packages
3. Blackout Mode with local-only policy + evidence
4. Observation capture in IndexedDB
5. Recovery Center with review/export + Privacy Gateway
6. Firebase AI Logic hybrid SDK integration (`ONLY_ON_DEVICE` / `ONLY_IN_CLOUD`)
7. Honest availability reporting when on-device model is missing

## Non-goals (MVP)

- Enterprise sync backends
- Machinery control / safety certification
- Paid vector databases
- Automatic cloud fallback

## Success signals (measured, not assumed)

- Zero unauthorized cloud calls under policy tests
- Valid citations on evaluation set
- Observations survive reload/offline
- Documented feasibility results for host hardware
