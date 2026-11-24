import { initializeApp, type FirebaseApp } from 'firebase/app'
import {
  getAI,
  getGenerativeModel,
  GoogleAIBackend,
  InferenceMode,
  InferenceSource,
  type GenerativeModel,
} from 'firebase/ai'
import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
  type AppCheck,
} from 'firebase/app-check'
import type {
  AvailabilityReport,
  GenerationRequest,
  GenerationResult,
  InferenceOrigin,
  LocalModelStatus,
} from '../../types'
import {
  buildAvailabilityReport,
  getNetworkStatus,
  isLanguageModelApiPresent,
  probeLocalModelStatus,
} from './availability'
import { decideInferencePolicy } from './inference-policy'
import { AiProviderError, type AiProvider } from './provider'

export interface FirebaseHybridConfig {
  apiKey: string
  authDomain: string
  projectId: string
  storageBucket?: string
  messagingSenderId?: string
  appId: string
  /** reCAPTCHA Enterprise site key for production App Check */
  recaptchaEnterpriseSiteKey?: string
  /** Cloud model override; default per docs is gemini-3.5-flash-lite */
  cloudModel?: string
}

declare global {
  interface Window {
    FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean | string
  }
}

let appSingleton: FirebaseApp | null = null
let appCheckSingleton: AppCheck | null = null

export function readFirebaseConfigFromEnv(): FirebaseHybridConfig | null {
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY as string | undefined
  const authDomain = import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined
  const appId = import.meta.env.VITE_FIREBASE_APP_ID as string | undefined

  if (!apiKey || !authDomain || !projectId || !appId) {
    return null
  }

  return {
    apiKey,
    authDomain,
    projectId,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as
      | string
      | undefined,
    appId,
    recaptchaEnterpriseSiteKey: import.meta.env
      .VITE_FIREBASE_RECAPTCHA_ENTERPRISE_SITE_KEY as string | undefined,
    cloudModel:
      (import.meta.env.VITE_FIREBASE_CLOUD_MODEL as string | undefined) ??
      'gemini-3.5-flash-lite',
  }
}

export function isFirebaseConfigured(): boolean {
  return readFirebaseConfigFromEnv() !== null
}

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
    return appCheckSingleton !== null || import.meta.env.DEV === true
  }

  async ensureInitialized(): Promise<void> {
    if (!this.config) return
    if (!appSingleton) {
      appSingleton = initializeApp(this.config)
    }

    if (!appCheckSingleton && typeof window !== 'undefined') {
      // Documented localhost debug approach:
      // https://firebase.google.com/docs/ai-logic/hybrid/web/get-started
      if (import.meta.env.DEV) {
        self.FIREBASE_APPCHECK_DEBUG_TOKEN = true
      }

      if (this.config.recaptchaEnterpriseSiteKey) {
        appCheckSingleton = initializeAppCheck(appSingleton, {
          provider: new ReCaptchaEnterpriseProvider(
            this.config.recaptchaEnterpriseSiteKey,
          ),
          isTokenAutoRefreshEnabled: true,
        })
      }
      // Without a site key, App Check is not initialized. Cloud calls will fail
      // once AI Logic enforces App Check — configure VITE_FIREBASE_RECAPTCHA_ENTERPRISE_SITE_KEY
      // and safelist the debug token printed in the browser console.
    }

    const ai = getAI(appSingleton, { backend: new GoogleAIBackend() })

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

  /**
   * Must be called from a user gesture before local generation.
   * Maps to documented GenerativeModel.initializeDeviceModel().
   */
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
    return buildAvailabilityReport(this.configured, appCheckSingleton !== null)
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
    // Consent must be granted by caller before invoking this method.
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
      // Unexpected for ONLY_IN_CLOUD — label honestly.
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
