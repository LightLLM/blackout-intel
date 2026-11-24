import type { LocalModelStatus, NetworkStatus } from '../../types'
import { AiProviderError } from './provider'

export type PolicyIntent = 'local_only' | 'cloud_authorized' | 'document_search_only'

export interface PolicyDecision {
  intent: PolicyIntent
  allowSdkCall: boolean
  reason: string
  /** Documented Firebase InferenceMode value when an SDK call is allowed. */
  firebaseMode?: 'only_on_device' | 'only_in_cloud'
}

/**
 * Privacy-first policy engine.
 *
 * Critical: Firebase JS SDK historically had a bug where ONLY_ON_DEVICE could
 * fall back to cloud when LanguageModel was missing (firebase-js-sdk#10635).
 * This policy refuses SDK calls unless LanguageModel is present for local-only,
 * and always requires explicit cloud consent for cloud calls.
 */
export function decideInferencePolicy(input: {
  intent: 'ask_local' | 'ask_cloud'
  localModelStatus: LocalModelStatus
  languageModelApiPresent: boolean
  network: NetworkStatus
  cloudConsentGranted: boolean
  firebaseConfigured: boolean
}): PolicyDecision {
  if (input.intent === 'ask_local') {
    if (!input.languageModelApiPresent) {
      return {
        intent: 'document_search_only',
        allowSdkCall: false,
        reason:
          'LanguageModel API absent. Refusing SDK call to avoid unauthorized cloud fallback (firebase-js-sdk#10635 mitigation). Using deterministic document search.',
      }
    }

    if (
      input.localModelStatus === 'unavailable' ||
      input.localModelStatus === 'unsupported' ||
      input.localModelStatus === 'unknown'
    ) {
      return {
        intent: 'document_search_only',
        allowSdkCall: false,
        reason: `Local model status is ${input.localModelStatus}. Falling back to labeled document search.`,
      }
    }

    return {
      intent: 'local_only',
      allowSdkCall: true,
      firebaseMode: 'only_on_device',
      reason: 'LanguageModel present and local model status permits on-device attempt.',
    }
  }

  // cloud
  if (!input.cloudConsentGranted) {
    throw new AiProviderError(
      'Cloud inference blocked: explicit per-request consent is required.',
      'CLOUD_BLOCKED',
    )
  }

  if (!input.firebaseConfigured) {
    throw new AiProviderError(
      'Cloud inference blocked: Firebase is not configured.',
      'NOT_CONFIGURED',
    )
  }

  if (input.network === 'offline') {
    throw new AiProviderError(
      'Cloud inference blocked: network is offline.',
      'CLOUD_BLOCKED',
    )
  }

  return {
    intent: 'cloud_authorized',
    allowSdkCall: true,
    firebaseMode: 'only_in_cloud',
    reason: 'Explicit consent granted and network available.',
  }
}
