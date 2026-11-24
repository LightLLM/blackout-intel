import { beforeEach, describe, expect, it } from 'vitest'
import { recordConsent, listConsents } from '../../src/core/security/consent'
import { listAudit, recordAudit } from '../../src/core/security/audit'
import { __resetDatabaseSingletonForTests, clearAllLocalData } from '../../src/core/storage/database'

describe('consent and audit', () => {
  beforeEach(async () => {
    __resetDatabaseSingletonForTests()
    await clearAllLocalData()
  })

  it('records per-request consent events', async () => {
    const event = await recordConsent({
      purpose: 'post-outage analysis',
      payloadPreview: 'EQ-C200: noise',
      redactionsApplied: ['email'],
      approved: true,
    })
    expect(event.inferenceOriginRequested).toBe('in_cloud')
    const all = await listConsents()
    expect(all[0]?.id).toBe(event.id)
  })

  it('records audit trail entries', async () => {
    await recordAudit({
      category: 'inference',
      message: 'test event',
      details: { ok: true },
    })
    const events = await listAudit()
    expect(events.some((e) => e.message === 'test event')).toBe(true)
  })
})
