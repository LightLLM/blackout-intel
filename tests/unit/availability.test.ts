import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  buildAvailabilityReport,
  getNetworkStatus,
  isLanguageModelApiPresent,
  localInferencePossible,
  probeLocalModelStatus,
} from '../../src/core/ai/availability'

describe('availability', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    // @ts-expect-error cleanup
    delete window.LanguageModel
  })

  it('reports offline/online from navigator', () => {
    vi.stubGlobal('navigator', { onLine: false })
    expect(getNetworkStatus()).toBe('offline')
    vi.stubGlobal('navigator', { onLine: true })
    expect(getNetworkStatus()).toBe('online')
  })

  it('detects missing LanguageModel API', async () => {
    // @ts-expect-error cleanup
    delete window.LanguageModel
    expect(isLanguageModelApiPresent()).toBe(false)
    const probe = await probeLocalModelStatus()
    expect(probe.status).toBe('unsupported')
  })

  it('maps LanguageModel.availability() values', async () => {
    window.LanguageModel = {
      availability: async () => 'available',
    }
    expect(isLanguageModelApiPresent()).toBe(true)
    const probe = await probeLocalModelStatus()
    expect(probe.status).toBe('available')
    expect(localInferencePossible(probe.status)).toBe(true)
  })

  it('maps unavailable status honestly', async () => {
    window.LanguageModel = {
      availability: async () => 'unavailable',
    }
    const probe = await probeLocalModelStatus()
    expect(probe.status).toBe('unavailable')
    expect(localInferencePossible(probe.status)).toBe(false)
  })

  it('builds availability report with notes', async () => {
    // @ts-expect-error cleanup
    delete window.LanguageModel
    const report = await buildAvailabilityReport(false, false)
    expect(report.firebaseConfigured).toBe(false)
    expect(report.languageModelApiPresent).toBe(false)
    expect(report.notes.length).toBeGreaterThan(0)
  })
})
