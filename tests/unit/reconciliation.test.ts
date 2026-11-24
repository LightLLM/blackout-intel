import { describe, expect, it } from 'vitest'
import { reconcileObservations } from '../../src/core/recovery/reconciliation'
import type { Observation } from '../../src/types'

describe('reconcileObservations', () => {
  it('detects version conflicts while preserving originals', () => {
    const observations: Observation[] = [
      {
        id: 'obs_1',
        equipmentId: 'EQ-C200',
        equipmentName: 'Pump',
        timestamp: '2026-11-24T00:00:00.000Z',
        knowledgePackageVersion: '2026.10.1',
        notes: 'noise',
        reviewStatus: 'pending',
        recoveryStatus: 'local_only',
      },
    ]
    const report = reconcileObservations(observations, { 'EQ-C200': '2026.11.1' })
    expect(report.versionConflicts).toHaveLength(1)
    expect(report.pending).toBe(1)
  })
})
