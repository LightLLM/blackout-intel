import type {
  AvailabilityReport,
  GenerationRequest,
  GenerationResult,
  LocalModelStatus,
} from '../../types'
import { AiProviderError, type AiProvider } from './provider'

interface OllamaTagsResponse {
  models?: Array<{ name?: string; model?: string }>
}

interface OllamaGenerateResponse {
  model?: string
  response?: string
  done?: boolean
}

export const DEFAULT_OLLAMA_ENDPOINT = 'http://127.0.0.1:11434'
export const DEFAULT_OLLAMA_MODEL = 'gemma4:e2b'

export class OllamaLocalProvider implements AiProvider {
  readonly endpoint: string
  readonly model: string

  constructor(
    endpoint = (import.meta.env.VITE_OLLAMA_ENDPOINT as string | undefined) ??
      DEFAULT_OLLAMA_ENDPOINT,
    model = (import.meta.env.VITE_OLLAMA_MODEL as string | undefined) ??
      DEFAULT_OLLAMA_MODEL,
  ) {
    this.endpoint = endpoint.replace(/\/$/, '')
    this.model = model
  }

  async getLocalModelStatus(): Promise<LocalModelStatus> {
    try {
      const response = await fetch(`${this.endpoint}/api/tags`, {
        method: 'GET',
        signal: AbortSignal.timeout(2500),
      })
      if (!response.ok) return 'unavailable'
      const payload = (await response.json()) as OllamaTagsResponse
      const present = payload.models?.some(
        (entry) => entry.name === this.model || entry.model === this.model,
      )
      return present ? 'available' : 'unavailable'
    } catch {
      return 'unavailable'
    }
  }

  async getAvailability(): Promise<AvailabilityReport> {
    const status = await this.getLocalModelStatus()
    return {
      network: navigator.onLine ? 'online' : 'offline',
      languageModelApiPresent: false,
      localModelStatus: status,
      firebaseConfigured: false,
      appCheckConfigured: false,
      checkedAt: new Date().toISOString(),
      notes: [
        status === 'available'
          ? `Ollama model ${this.model} is available on this workstation.`
          : `Ollama model ${this.model} is not reachable from this browser.`,
      ],
    }
  }

  async generateLocalOnly(request: GenerationRequest): Promise<GenerationResult> {
    const started = performance.now()
    let response: Response
    try {
      response = await fetch(`${this.endpoint}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: this.model,
          prompt: request.prompt,
          stream: false,
          options: { temperature: 0.1 },
        }),
        signal: request.signal,
      })
    } catch (error) {
      throw new AiProviderError(
        `Ollama is not reachable at ${this.endpoint}: ${error instanceof Error ? error.message : String(error)}`,
        'LOCAL_UNAVAILABLE',
      )
    }

    if (!response.ok) {
      throw new AiProviderError(
        `Ollama request failed with HTTP ${response.status}.`,
        'SDK_ERROR',
      )
    }
    const payload = (await response.json()) as OllamaGenerateResponse
    if (!payload.response?.trim()) {
      throw new AiProviderError('Ollama returned no generated text.', 'SDK_ERROR')
    }
    return {
      text: payload.response,
      origin: 'ollama_local',
      latencyMs: Math.round(performance.now() - started),
      rawInferenceSource: `ollama:${payload.model ?? this.model}`,
    }
  }

  async generateCloudAuthorized(): Promise<GenerationResult> {
    throw new AiProviderError(
      'OllamaLocalProvider never performs cloud inference.',
      'CLOUD_BLOCKED',
    )
  }
}
