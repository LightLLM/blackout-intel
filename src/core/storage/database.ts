import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { ConsentEvent, Observation } from '../../types'
import { DB_NAME, DB_VERSION, STORES } from './migrations'

export interface AuditRecord {
  id: string
  timestamp: string
  category: 'privacy' | 'inference' | 'storage' | 'security' | 'recovery'
  message: string
  details?: Record<string, unknown>
}

interface FieldVaultDb extends DBSchema {
  observations: {
    key: string
    value: Observation
    indexes: { 'by-equipment': string; 'by-recovery': string }
  }
  consents: {
    key: string
    value: ConsentEvent
  }
  audit: {
    key: string
    value: AuditRecord
    indexes: { 'by-timestamp': string }
  }
  meta: {
    key: string
    value: { key: string; value: unknown }
  }
}

let dbPromise: Promise<IDBPDatabase<FieldVaultDb>> | null = null

export function getDatabase(): Promise<IDBPDatabase<FieldVaultDb>> {
  if (!dbPromise) {
    dbPromise = openDB<FieldVaultDb>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORES.observations)) {
          const obs = db.createObjectStore(STORES.observations, { keyPath: 'id' })
          obs.createIndex('by-equipment', 'equipmentId')
          obs.createIndex('by-recovery', 'recoveryStatus')
        }
        if (!db.objectStoreNames.contains(STORES.consents)) {
          db.createObjectStore(STORES.consents, { keyPath: 'id' })
        }
        if (!db.objectStoreNames.contains(STORES.audit)) {
          const audit = db.createObjectStore(STORES.audit, { keyPath: 'id' })
          audit.createIndex('by-timestamp', 'timestamp')
        }
        if (!db.objectStoreNames.contains(STORES.meta)) {
          db.createObjectStore(STORES.meta, { keyPath: 'key' })
        }
      },
    })
  }
  return dbPromise
}

export async function clearAllLocalData(): Promise<void> {
  const db = await getDatabase()
  const tx = db.transaction(
    [STORES.observations, STORES.consents, STORES.audit, STORES.meta],
    'readwrite',
  )
  await Promise.all([
    tx.objectStore(STORES.observations).clear(),
    tx.objectStore(STORES.consents).clear(),
    tx.objectStore(STORES.audit).clear(),
    tx.objectStore(STORES.meta).clear(),
    tx.done,
  ])
}

/** Test helper to reset singleton between unit tests. */
export function __resetDatabaseSingletonForTests(): void {
  dbPromise = null
}
