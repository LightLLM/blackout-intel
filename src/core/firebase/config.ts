import { initializeApp, getApps, type FirebaseApp } from 'firebase/app'
import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
  type AppCheck,
} from 'firebase/app-check'

export interface FirebaseWebConfig {
  apiKey: string
  authDomain: string
  projectId: string
  storageBucket?: string
  messagingSenderId?: string
  appId: string
  recaptchaEnterpriseSiteKey?: string
  cloudModel?: string
}

declare global {
  interface Window {
    FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean | string
  }
}

let appSingleton: FirebaseApp | null = null
let appCheckSingleton: AppCheck | null = null

export function readFirebaseConfigFromEnv(): FirebaseWebConfig | null {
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

export function getFirebaseApp(): FirebaseApp {
  const config = readFirebaseConfigFromEnv()
  if (!config) {
    throw new Error('Firebase is not configured. Add VITE_FIREBASE_* values to .env')
  }
  if (!appSingleton) {
    appSingleton = getApps()[0] ?? initializeApp(config)
  }
  return appSingleton
}

export function ensureAppCheck(app: FirebaseApp = getFirebaseApp()): AppCheck | null {
  const config = readFirebaseConfigFromEnv()
  if (!config || typeof window === 'undefined') return appCheckSingleton

  if (import.meta.env.DEV) {
    self.FIREBASE_APPCHECK_DEBUG_TOKEN = true
  }

  if (!appCheckSingleton && config.recaptchaEnterpriseSiteKey) {
    appCheckSingleton = initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(config.recaptchaEnterpriseSiteKey),
      isTokenAutoRefreshEnabled: true,
    })
  }
  return appCheckSingleton
}

export function isAppCheckInitialized(): boolean {
  return appCheckSingleton !== null
}

/** Test helper */
export function __resetFirebaseSingletonsForTests(): void {
  appSingleton = null
  appCheckSingleton = null
}
