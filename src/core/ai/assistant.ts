import type { KnowledgePackage, StructuredAssistantResponse } from '../../types'
import { assembleStructuredResponse } from './response-validator'
import {
  isLanguageModelApiPresent,
  probeLocalModelStatus,
  getNetworkStatus,
} from './availability'
import { decideInferencePolicy } from './inference-policy'
import type { AiProvider } from './provider'
import { AiProviderError } from './provider'
import { buildGroundedPrompt, retrievePassages } from '../knowledge/retrieval'
import { recordAudit } from '../security/audit'

export interface AskOptions {
  question: string
  equipmentId?: string
  packages: KnowledgePackage[]
  /** Explicit cloud consent for this single request */
  cloudConsentGranted?: boolean
  preferCloud?: boolean
  localRuntime?: 'firebase_nano' | 'ollama_gemma'
}

export class FieldVaultAssistant {
  private readonly provider: AiProvider

  constructor(provider: AiProvider) {
    this.provider = provider
  }

  async ask(options: AskOptions): Promise<StructuredAssistantResponse> {
    const started = performance.now()
    const passages = retrievePassages(options.packages, options.question, {
      equipmentId: options.equipmentId,
      limit: 5,
      approvedOnly: true,
    })

    if (options.localRuntime === 'ollama_gemma') {
      const prompt = buildGroundedPrompt(options.question, passages)
      try {
        const result = await this.provider.generateLocalOnly({ prompt })
        await recordAudit({
          category: 'inference',
          message: 'Ollama Gemma local inference completed',
          details: { origin: result.origin, latencyMs: result.latencyMs },
        })
        return assembleStructuredResponse({
          question: options.question,
          aiText: result.text,
          passages,
          origin: result.origin,
          modeUsed: 'local_ollama',
          latencyMs: result.latencyMs,
        })
      } catch (error) {
        await recordAudit({
          category: 'inference',
          message: 'Ollama Gemma local inference failed',
          details: {
            error: error instanceof Error ? error.message : String(error),
          },
        })
        throw error
      }
    }

    if (options.preferCloud) {
      if (!options.cloudConsentGranted) {
        throw new AiProviderError(
          'Cloud inference requires explicit per-request consent.',
          'CLOUD_BLOCKED',
        )
      }
      const prompt = buildGroundedPrompt(options.question, passages)
      try {
        const result = await this.provider.generateCloudAuthorized({ prompt })
        await recordAudit({
          category: 'inference',
          message: 'Authorized cloud inference completed',
          details: { origin: result.origin, latencyMs: result.latencyMs },
        })
        return assembleStructuredResponse({
          question: options.question,
          aiText: result.text,
          passages,
          origin: result.origin,
          modeUsed: 'cloud_authorized',
          latencyMs: result.latencyMs,
        })
      } catch (error) {
        await recordAudit({
          category: 'inference',
          message: 'Authorized cloud inference failed',
          details: {
            error: error instanceof Error ? error.message : String(error),
          },
        })
        throw error
      }
    }

    const { status } = await probeLocalModelStatus()
    const decision = decideInferencePolicy({
      intent: 'ask_local',
      localModelStatus: status,
      languageModelApiPresent: isLanguageModelApiPresent(),
      network: getNetworkStatus(),
      cloudConsentGranted: false,
      firebaseConfigured: true,
    })

    if (decision.intent === 'document_search_only' || !decision.allowSdkCall) {
      await recordAudit({
        category: 'inference',
        message: 'Document-search fallback used (local AI unavailable)',
        details: { reason: decision.reason },
      })
      return assembleStructuredResponse({
        question: options.question,
        aiText: null,
        passages,
        origin: 'none',
        modeUsed: 'document_search',
        latencyMs: Math.round(performance.now() - started),
        forceAbstain: true,
        forceAbstainReason: `${decision.reason} Showing approved source passages only.`,
      })
    }

    const prompt = buildGroundedPrompt(options.question, passages)
    try {
      const result = await this.provider.generateLocalOnly({ prompt })
      await recordAudit({
        category: 'inference',
        message: 'Local-only inference completed',
        details: { origin: result.origin, latencyMs: result.latencyMs },
      })
      return assembleStructuredResponse({
        question: options.question,
        aiText: result.text,
        passages,
        origin: result.origin,
        modeUsed: 'local_ai',
        latencyMs: result.latencyMs,
      })
    } catch (error) {
      await recordAudit({
        category: 'inference',
        message: 'Local inference failed; using document search',
        details: {
          error: error instanceof Error ? error.message : String(error),
        },
      })
      return assembleStructuredResponse({
        question: options.question,
        aiText: null,
        passages,
        origin: 'none',
        modeUsed: 'document_search',
        latencyMs: Math.round(performance.now() - started),
        forceAbstain: true,
        forceAbstainReason:
          error instanceof Error
            ? `Local AI error: ${error.message}. Showing approved source passages only.`
            : 'Local AI unavailable. Showing approved source passages only.',
      })
    }
  }
}
