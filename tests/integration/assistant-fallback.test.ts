import { describe, expect, it, vi } from 'vitest'
import { FieldVaultAssistant } from '../../src/core/ai/assistant'
import type { AiProvider } from '../../src/core/ai/provider'
import { AiProviderError } from '../../src/core/ai/provider'
import type { AvailabilityReport, KnowledgePackage } from '../../src/types'
import fixture from '../fixtures/sample-package.json'

describe('FieldVaultAssistant fallback', () => {
  it('does not call provider when LanguageModel absent; returns document search', async () => {
    const generateLocalOnly = vi.fn()
    const provider: AiProvider = {
      getAvailability: async (): Promise<AvailabilityReport> => ({
        network: 'offline',
        languageModelApiPresent: false,
        localModelStatus: 'unsupported',
        firebaseConfigured: false,
        appCheckConfigured: false,
        checkedAt: new Date().toISOString(),
        notes: [],
      }),
      getLocalModelStatus: async () => 'unsupported',
      generateLocalOnly,
      generateCloudAuthorized: async () => {
        throw new AiProviderError('no', 'CLOUD_BLOCKED')
      },
    }

    // Ensure window.LanguageModel is absent in jsdom
    // @ts-expect-error test cleanup
    delete window.LanguageModel

    const assistant = new FieldVaultAssistant(provider)
    const response = await assistant.ask({
      question: 'vibration trip',
      equipmentId: 'EQ-C200',
      packages: [fixture as KnowledgePackage],
    })

    expect(generateLocalOnly).not.toHaveBeenCalled()
    expect(response.modeUsed).toBe('document_search')
    expect(response.sourceReferences.length).toBeGreaterThan(0)
  })
})
