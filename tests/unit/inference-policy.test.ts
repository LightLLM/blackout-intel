import { describe, expect, it } from 'vitest'
import { decideInferencePolicy } from '../../src/core/ai/inference-policy'
import { AiProviderError } from '../../src/core/ai/provider'

describe('decideInferencePolicy', () => {
  it('refuses SDK call when LanguageModel API is absent (10635 mitigation)', () => {
    const decision = decideInferencePolicy({
      intent: 'ask_local',
      localModelStatus: 'unsupported',
      languageModelApiPresent: false,
      network: 'offline',
      cloudConsentGranted: false,
      firebaseConfigured: true,
    })
    expect(decision.allowSdkCall).toBe(false)
    expect(decision.intent).toBe('document_search_only')
  })

  it('allows ONLY_ON_DEVICE when API present and model available', () => {
    const decision = decideInferencePolicy({
      intent: 'ask_local',
      localModelStatus: 'available',
      languageModelApiPresent: true,
      network: 'offline',
      cloudConsentGranted: false,
      firebaseConfigured: true,
    })
    expect(decision.allowSdkCall).toBe(true)
    expect(decision.firebaseMode).toBe('only_on_device')
  })

  it('blocks cloud without consent', () => {
    expect(() =>
      decideInferencePolicy({
        intent: 'ask_cloud',
        localModelStatus: 'unsupported',
        languageModelApiPresent: false,
        network: 'online',
        cloudConsentGranted: false,
        firebaseConfigured: true,
      }),
    ).toThrow(AiProviderError)
  })

  it('allows ONLY_IN_CLOUD when consent and network ok', () => {
    const decision = decideInferencePolicy({
      intent: 'ask_cloud',
      localModelStatus: 'unsupported',
      languageModelApiPresent: false,
      network: 'online',
      cloudConsentGranted: true,
      firebaseConfigured: true,
    })
    expect(decision.firebaseMode).toBe('only_in_cloud')
  })
})
