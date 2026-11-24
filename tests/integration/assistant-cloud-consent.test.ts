import { describe, expect, it, vi } from 'vitest'
import { FieldVaultAssistant } from '../../src/core/ai/assistant'
import { AiProviderError, type AiProvider } from '../../src/core/ai/provider'
import type { AvailabilityReport, KnowledgePackage } from '../../src/types'
import fixture from '../fixtures/sample-package.json'

describe('FieldVaultAssistant cloud consent', () => {
  it('blocks cloud without consent before calling provider', async () => {
    const generateCloudAuthorized = vi.fn()
    const provider: AiProvider = {
      getAvailability: async (): Promise<AvailabilityReport> => ({
        network: 'online',
        languageModelApiPresent: false,
        localModelStatus: 'unsupported',
        firebaseConfigured: true,
        appCheckConfigured: true,
        checkedAt: new Date().toISOString(),
        notes: [],
      }),
      getLocalModelStatus: async () => 'unsupported',
      generateLocalOnly: async () => {
        throw new AiProviderError('no', 'LOCAL_UNAVAILABLE')
      },
      generateCloudAuthorized,
    }

    const assistant = new FieldVaultAssistant(provider)
    await expect(
      assistant.ask({
        question: 'summarize observations',
        packages: [fixture as KnowledgePackage],
        preferCloud: true,
        cloudConsentGranted: false,
      }),
    ).rejects.toBeInstanceOf(AiProviderError)
    expect(generateCloudAuthorized).not.toHaveBeenCalled()
  })

  it('calls cloud provider only when consent granted', async () => {
    const generateCloudAuthorized = vi.fn(async () => ({
      text: 'Cloud summary grounded in evidence.',
      origin: 'in_cloud' as const,
      latencyMs: 88,
      rawInferenceSource: 'in_cloud',
    }))
    const provider: AiProvider = {
      getAvailability: async (): Promise<AvailabilityReport> => ({
        network: 'online',
        languageModelApiPresent: false,
        localModelStatus: 'unsupported',
        firebaseConfigured: true,
        appCheckConfigured: true,
        checkedAt: new Date().toISOString(),
        notes: [],
      }),
      getLocalModelStatus: async () => 'unsupported',
      generateLocalOnly: async () => {
        throw new AiProviderError('no', 'LOCAL_UNAVAILABLE')
      },
      generateCloudAuthorized,
    }

    const assistant = new FieldVaultAssistant(provider)
    const response = await assistant.ask({
      question: 'What is the vibration trip setpoint?',
      equipmentId: 'EQ-C200',
      packages: [fixture as KnowledgePackage],
      preferCloud: true,
      cloudConsentGranted: true,
    })
    expect(generateCloudAuthorized).toHaveBeenCalledTimes(1)
    expect(response.modeUsed).toBe('cloud_authorized')
    expect(response.origin).toBe('in_cloud')
    expect(response.sourceReferences.length).toBeGreaterThan(0)
  })
})

