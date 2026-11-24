import type { ConsentEvent } from '../../types'
import { getDatabase } from '../storage/database'
import { STORES } from '../storage/migrations'
import { recordAudit } from './audit'

export async function recordConsent(event: {
  id?: string
  timestamp?: string
  purpose: string
  payloadPreview: string
  redactionsApplied: string[]
  approved: boolean
}): Promise<ConsentEvent> {
  const full: ConsentEvent = {
    id: event.id ?? `consent_${crypto.randomUUID()}`,
    timestamp: event.timestamp ?? new Date().toISOString(),
    purpose: event.purpose,
    payloadPreview: event.payloadPreview,
    redactionsApplied: event.redactionsApplied,
    approved: event.approved,
    inferenceOriginRequested: 'in_cloud',
  }

  const db = await getDatabase()
  await db.put(STORES.consents, full)
  await recordAudit({
    category: 'privacy',
    message: full.approved
      ? 'Cloud inference consent granted for a single request'
      : 'Cloud inference consent denied',
    details: {
      consentId: full.id,
      purpose: full.purpose,
      approved: full.approved,
    },
  })
  return full
}

export async function listConsents(): Promise<ConsentEvent[]> {
  const db = await getDatabase()
  const all = await db.getAll(STORES.consents)
  return all.sort((a, b) => b.timestamp.localeCompare(a.timestamp))
}
