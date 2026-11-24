import type { Observation } from '../../types'
import { findDuplicateObservationIds } from '../storage/observations'

export interface ReconciliationReport {
  total: number
  pending: number
  conflicts: Observation[]
  duplicateIds: string[]
  versionConflicts: Array<{ id: string; reason: string }>
}

export function reconcileObservations(
  observations: Observation[],
  currentPackageVersions: Record<string, string>,
): ReconciliationReport {
  const pending = observations.filter(
    (o) => o.recoveryStatus === 'local_only' || o.recoveryStatus === 'ready_for_export',
  )

  const conflicts = observations.filter((o) => o.recoveryStatus === 'conflict')

  const versionConflicts: Array<{ id: string; reason: string }> = []
  for (const obs of observations) {
    const current = currentPackageVersions[obs.equipmentId]
    if (current && obs.knowledgePackageVersion && obs.knowledgePackageVersion !== current) {
      versionConflicts.push({
        id: obs.id,
        reason: `Observation captured against package ${obs.knowledgePackageVersion}; current is ${current}. Original record preserved.`,
      })
    }
  }

  // Synchronous duplicate scan on provided set (async helper exists for DB-backed lists)
  const seen = new Set<string>()
  const duplicateIds: string[] = []
  for (const obs of observations) {
    if (seen.has(obs.id)) duplicateIds.push(obs.id)
    seen.add(obs.id)
  }

  return {
    total: observations.length,
    pending: pending.length,
    conflicts,
    duplicateIds,
    versionConflicts,
  }
}

export async function detectDuplicatesAsync(
  observations: Observation[],
): Promise<string[]> {
  return findDuplicateObservationIds(observations)
}
