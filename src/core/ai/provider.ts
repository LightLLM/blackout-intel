import type {
  AvailabilityReport,
  GenerationRequest,
  GenerationResult,
  LocalModelStatus,
} from '../../types'

/**
 * Application-level AI provider abstraction.
 * Methods map to verified Firebase AI Logic capabilities where available;
 * they are NOT assumed Firebase SDK method names.
 */
export interface AiProvider {
  getAvailability(): Promise<AvailabilityReport>
  getLocalModelStatus(): Promise<LocalModelStatus>
  generateLocalOnly(request: GenerationRequest): Promise<GenerationResult>
  generateCloudAuthorized(request: GenerationRequest): Promise<GenerationResult>
  cancel?(requestId: string): void
}

export type AiProviderErrorCode =
  | 'LOCAL_UNAVAILABLE'
  | 'CLOUD_BLOCKED'
  | 'NOT_CONFIGURED'
  | 'ORIGIN_MISMATCH'
  | 'CANCELLED'
  | 'SDK_ERROR'

export class AiProviderError extends Error {
  readonly code: AiProviderErrorCode

  constructor(message: string, code: AiProviderErrorCode) {
    super(message)
    this.name = 'AiProviderError'
    this.code = code
  }
}
