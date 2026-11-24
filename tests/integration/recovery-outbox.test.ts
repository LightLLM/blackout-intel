import { beforeEach, describe, expect, it } from 'vitest'
import {
  createObservationId,
  saveObservation,
} from '../../src/core/storage/observations'
import {
  getPendingRecoveryObservations,
  observationsToExportJson,
} from '../../src/core/recovery/outbox'
import { reconcileObservations } from '../../src/core/recovery/reconciliation'
import { __resetDatabaseSingletonForTests, clearAllLocalData } from '../../src/core/storage/database'
import type { Observation } from '../../src/types'

describe('recovery outbox', () => {
  beforeEach(async () => {
    __resetDatabaseSingletonForTests()
    await clearAllLocalData()
  })

  it('exports pending observations without claiming enterprise sync', async () => {
    const id = createObservationId()
    const obs: Observation = {
      id,
      equipmentId: 'EQ-C200',
      equipmentName: 'Pump',
      timestamp: '2026-11-24T12:00:00.000Z',
      knowledgePackageVersion: '2026.10.1',
      notes: 'vibration rising',
      reviewStatus: 'reviewed',
      recoveryStatus: 'ready_for_export',
    }
    await saveObservation(obs)
    const pending = await getPendingRecoveryObservations()
    expect(pending.some((p) => p.id === id)).toBe(true)
    const json = observationsToExportJson(pending)
    expect(json).toContain('Not an enterprise sync claim')
    expect(json).toContain(id)

    const report = reconcileObservations(pending, { 'EQ-C200': '2026.11.1' })
    expect(report.versionConflicts.some((c) => c.id === id)).toBe(true)
  })
})
