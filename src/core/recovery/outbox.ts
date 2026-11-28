import type { Observation } from '../../types'
import { listObservations } from '../storage/observations'

export async function getPendingRecoveryObservations(): Promise<Observation[]> {
  const all = await listObservations()
  return all.filter(
    (o) =>
      o.recoveryStatus === 'local_only' ||
      o.recoveryStatus === 'ready_for_export' ||
      o.recoveryStatus === 'conflict' ||
      o.recoveryStatus === 'synced',
  )
}

export function observationsToExportJson(observations: Observation[]): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      count: observations.length,
      observations,
      note: 'Local reconciliation export only. Not an enterprise sync claim.',
    },
    null,
    2,
  )
}
