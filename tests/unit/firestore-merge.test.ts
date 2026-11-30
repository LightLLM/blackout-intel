import { describe, expect, it } from 'vitest'
import {
  mergeObservationPreferNewer,
  omitUndefinedFields,
} from '../../src/core/storage/firestore-sync'
import type { Observation } from '../../src/types'

function obs(partial: Partial<Observation> & Pick<Observation, 'id' | 'notes' | 'timestamp'>): Observation {
  return {
    equipmentId: 'EQ-C200',
    equipmentName: 'Pump',
    knowledgePackageVersion: '2026.11.1',
    reviewStatus: 'reviewed',
    recoveryStatus: 'ready_for_export',
    ...partial,
  }
}

describe('mergeObservationPreferNewer', () => {
  it('takes remote when remote is newer', () => {
    const local = obs({
      id: 'a',
      notes: 'old',
      timestamp: '2026-11-24T10:00:00.000Z',
    })
    const remote = obs({
      id: 'a',
      notes: 'new',
      timestamp: '2026-11-24T12:00:00.000Z',
    })
    const merged = mergeObservationPreferNewer(local, remote)
    expect(merged.observation.notes).toBe('new')
  })

  it('keeps local on same-timestamp note conflict', () => {
    const local = obs({
      id: 'a',
      notes: 'local',
      timestamp: '2026-11-24T10:00:00.000Z',
    })
    const remote = obs({
      id: 'a',
      notes: 'remote',
      timestamp: '2026-11-24T10:00:00.000Z',
    })
    const merged = mergeObservationPreferNewer(local, remote)
    expect(merged.observation.notes).toBe('local')
    expect(merged.conflict).toMatch(/kept local/i)
  })

  it('adopts remote when no local exists', () => {
    const remote = obs({
      id: 'b',
      notes: 'only-remote',
      timestamp: '2026-11-24T10:00:00.000Z',
    })
    const merged = mergeObservationPreferNewer(undefined, remote)
    expect(merged.observation.notes).toBe('only-remote')
  })
})

describe('omitUndefinedFields', () => {
  it('removes optional undefined values before a Firestore write', () => {
    const cleaned = omitUndefinedFields({
      id: 'obs-1',
      notes: 'checked',
      question: undefined,
      responseSummary: undefined,
      conflictOf: undefined,
    })

    expect(cleaned).toEqual({ id: 'obs-1', notes: 'checked' })
  })
})
