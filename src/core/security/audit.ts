import { getDatabase, type AuditRecord } from '../storage/database'
import { STORES } from '../storage/migrations'

export async function recordAudit(
  input: Omit<AuditRecord, 'id' | 'timestamp'> & { id?: string; timestamp?: string },
): Promise<AuditRecord> {
  const record: AuditRecord = {
    id: input.id ?? `audit_${crypto.randomUUID()}`,
    timestamp: input.timestamp ?? new Date().toISOString(),
    category: input.category,
    message: input.message,
    details: input.details,
  }
  try {
    const db = await getDatabase()
    await db.put(STORES.audit, record)
  } catch {
    // IndexedDB may be unavailable in some test/SSR contexts; do not fail inference.
  }
  return record
}

export async function listAudit(limit = 100): Promise<AuditRecord[]> {
  const db = await getDatabase()
  const all = await db.getAll(STORES.audit)
  return all.sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, limit)
}
