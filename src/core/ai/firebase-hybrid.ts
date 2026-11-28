import {
  getAI,
  getGenerativeModel,
  GoogleAIBackend,
  InferenceMode,
  InferenceSource,
  type GenerativeModel,
} from 'firebase/ai'
import type {
  AvailabilityReport,
  GenerationRequest,
  GenerationResult,
  InferenceOrigin,
  LocalModelStatus,
} from '../../types'
import {
  ensureAppCheck,
  getFirebaseApp,
  isAppCheckInitialized,
  isFirebaseConfigured,
  readFirebaseConfigFromEnv,
  type FirebaseWebConfig,
} from '../firebase/config'
import {
  buildAvailabilityReport,
  getNetworkStatus,
  isLanguageModelApiPresent,
  probeLocalModelStatus,
} from './availability'
import { decideInferencePolicy } from './inference-policy'
import { AiProviderError, type AiProvider } from './provider'

export type FirebaseHybridConfig = FirebaseWebConfig
export { isFirebaseConfigured, readFirebaseConfigFromEnv }

function mapInferenceSource(raw: string | undefined): InferenceOrigin {
  if (!raw) return 'unknown'
  const value = raw.toLowerCase()
  if (value === InferenceSource.ON_DEVICE || value === 'on_device') return 'on_device'
  if (value === InferenceSource.IN_CLOUD || value === 'in_cloud') return 'in_cloud'
  return 'unknown'
}

export class FirebaseHybridProvider implements AiProvider {
  private readonly config: FirebaseHybridConfig | null
  private localModel: GenerativeModel | null = null
  private cloudModel: GenerativeModel | null = null
  private deviceModelInitPromise: Promise<void> | null = null

  constructor(config: FirebaseHybridConfig | null = readFirebaseConfigFromEnv()) {
    this.config = config
  }

  get configured(): boolean {
    return this.config !== null
  }

  get appCheckReady(): boolean {
    return isAppCheckInitialized() || import.meta.env.DEV === true
  }

  async ensureInitialized(): Promise<void> {
    if (!this.config) return
    const app = getFirebaseApp()
    ensureAppCheck(app)

    const ai = getAI(app, { backend: new GoogleAIBackend() })

    this.localModel = getGenerativeModel(ai, {
      mode: InferenceMode.ONLY_ON_DEVICE,
      onDeviceParams: {
        createOptions: {
          expectedInputs: [{ type: 'text', languages: ['en'] }],
          expectedOutputs: [{ type: 'text', languages: ['en'] }],
        },
      },
    })

    this.cloudModel = getGenerativeModel(ai, {
      mode: InferenceMode.ONLY_IN_CLOUD,
      inCloudParams: {
        model: this.config.cloudModel ?? 'gemini-3.5-flash-lite',
      },
    })
  }

  async initializeDeviceModel(
    onProgress?: (fraction: number) => void,
  ): Promise<void> {
    await this.ensureInitialized()
    if (!this.localModel) {
      throw new AiProviderError('Firebase not configured.', 'NOT_CONFIGURED')
    }
    if (!this.deviceModelInitPromise) {
      this.deviceModelInitPromise = Promise.resolve(
        this.localModel.initializeDeviceModel((val: number) => {
          onProgress?.(val)
        }),
      ).then(() => undefined)
    }
    await this.deviceModelInitPromise
  }

  async getAvailability(): Promise<AvailabilityReport> {
    return buildAvailabilityReport(this.configured, isAppCheckInitialized())
  }

  async getLocalModelStatus(): Promise<LocalModelStatus> {
    const { status } = await probeLocalModelStatus()
    return status
  }

  async generateLocalOnly(request: GenerationRequest): Promise<GenerationResult> {
    const localStatus = await this.getLocalModelStatus()
    const decision = decideInferencePolicy({
      intent: 'ask_local',
      localModelStatus: localStatus,
      languageModelApiPresent: isLanguageModelApiPresent(),
      network: getNetworkStatus(),
      cloudConsentGranted: false,
      firebaseConfigured: this.configured,
    })

    if (!decision.allowSdkCall || decision.firebaseMode !== 'only_on_device') {
      throw new AiProviderError(decision.reason, 'LOCAL_UNAVAILABLE')
    }

    await this.ensureInitialized()
    if (!this.localModel) {
      throw new AiProviderError('Local model instance missing.', 'LOCAL_UNAVAILABLE')
    }

    const started = performance.now()
    const result = await this.localModel.generateContent(request.prompt)
    const latencyMs = Math.round(performance.now() - started)
    const rawSource = result.response.inferenceSource as string | undefined
    const origin = mapInferenceSource(rawSource)

    if (origin !== 'on_device') {
      throw new AiProviderError(
        `Refusing result: expected on_device inferenceSource, got ${rawSource ?? 'undefined'}. Mitigating possible SDK cloud fallback.`,
        'ORIGIN_MISMATCH',
      )
    }

    return {
      text: result.response.text(),
      origin,
      latencyMs,
      rawInferenceSource: rawSource,
    }
  }

  async generateCloudAuthorized(
    request: GenerationRequest,
  ): Promise<GenerationResult> {
    const decision = decideInferencePolicy({
      intent: 'ask_cloud',
      localModelStatus: await this.getLocalModelStatus(),
      languageModelApiPresent: isLanguageModelApiPresent(),
      network: getNetworkStatus(),
      cloudConsentGranted: true,
      firebaseConfigured: this.configured,
    })

    if (!decision.allowSdkCall) {
      throw new AiProviderError(decision.reason, 'CLOUD_BLOCKED')
    }

    await this.ensureInitialized()
    if (!this.cloudModel) {
      throw new AiProviderError('Cloud model instance missing.', 'NOT_CONFIGURED')
    }

    const started = performance.now()
    const result = await this.cloudModel.generateContent(request.prompt)
    const latencyMs = Math.round(performance.now() - started)
    const rawSource = result.response.inferenceSource as string | undefined
    const origin = mapInferenceSource(rawSource)

    if (origin === 'on_device') {
      return {
        text: result.response.text(),
        origin: 'unknown',
        latencyMs,
        rawInferenceSource: rawSource,
      }
    }

    return {
      text: result.response.text(),
      origin: origin === 'in_cloud' ? 'in_cloud' : 'unknown',
      latencyMs,
      rawInferenceSource: rawSource,
    }
  }
}

export function createDefaultAiProvider(): AiProvider {
  return new FirebaseHybridProvider()
}
