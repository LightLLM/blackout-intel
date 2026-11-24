import type { AvailabilityReport, LocalModelStatus, NetworkStatus } from '../../types'

declare global {
  interface Window {
    LanguageModel?: {
      availability: () => Promise<string>
      create?: (options?: unknown) => Promise<unknown>
    }
  }
}

export function getNetworkStatus(): NetworkStatus {
  if (typeof navigator === 'undefined') return 'unknown'
  return navigator.onLine ? 'online' : 'offline'
}

export function isLanguageModelApiPresent(): boolean {
  return typeof window !== 'undefined' && typeof window.LanguageModel !== 'undefined'
}

/**
 * Probe Chrome Prompt API availability without downloading the model.
 * Returns actual status strings from the API when present.
 */
export async function probeLocalModelStatus(): Promise<{
  status: LocalModelStatus
  notes: string[]
}> {
  const notes: string[] = []

  if (typeof window === 'undefined') {
    return { status: 'unsupported', notes: ['No window context.'] }
  }

  if (!isLanguageModelApiPresent()) {
    notes.push(
      'Chrome LanguageModel / Prompt API is not present in this browser context.',
    )
    notes.push(
      'On-device inference via Firebase AI Logic requires Chrome Desktop 139+ with Gemini Nano available.',
    )
    return { status: 'unsupported', notes }
  }

  try {
    const raw = await window.LanguageModel!.availability()
    const normalized = String(raw).toLowerCase()
    notes.push(`LanguageModel.availability() returned: ${raw}`)

    if (normalized === 'available') return { status: 'available', notes }
    if (normalized === 'downloadable') return { status: 'downloadable', notes }
    if (normalized === 'downloading') return { status: 'downloading', notes }
    if (normalized === 'unavailable') return { status: 'unavailable', notes }
    return { status: 'unknown', notes }
  } catch (error) {
    notes.push(
      `LanguageModel.availability() threw: ${error instanceof Error ? error.message : String(error)}`,
    )
    return { status: 'unavailable', notes }
  }
}

export async function buildAvailabilityReport(
  firebaseConfigured: boolean,
  appCheckConfigured: boolean,
): Promise<AvailabilityReport> {
  const { status, notes } = await probeLocalModelStatus()
  return {
    network: getNetworkStatus(),
    languageModelApiPresent: isLanguageModelApiPresent(),
    localModelStatus: status,
    firebaseConfigured,
    appCheckConfigured,
    checkedAt: new Date().toISOString(),
    notes,
  }
}

export function localInferencePossible(status: LocalModelStatus): boolean {
  return status === 'available' || status === 'downloading' || status === 'downloadable'
}
