import { beforeEach, describe, expect, it } from 'vitest'
import {
  createObservationId,
  findDuplicateObservationIds,
  getObservation,
  listObservations,
  saveObservation,
  updateObservation,
} from '../../src/core/storage/observations'
import { __resetDatabaseSingletonForTests, clearAllLocalData } from '../../src/core/storage/database'
import type { Observation } from '../../src/types'

function sample(id: string): Observation {
  return {
    id,
    equipmentId: 'EQ-C200',
    equipmentName: 'Pump',
    timestamp: new Date().toISOString(),
    knowledgePackageVersion: '2026.11.1',
    notes: 'seal drip',
    reviewStatus: 'pending',
    recoveryStatus: 'local_only',
  }
}

describe('observations storage', () => {
  beforeEach(async () => {
    __resetDatabaseSingletonForTests()
    await clearAllLocalData()
  })

  it('persists and lists observations', async () => {
    const id = createObservationId()
    await saveObservation(sample(id))
    const listed = await listObservations()
    expect(listed.some((o) => o.id === id)).toBe(true)
    const loaded = await getObservation(id)
    expect(loaded?.notes).toBe('seal drip')
  })

  it('updates review status without losing original id', async () => {
    const id = createObservationId()
    await saveObservation(sample(id))
    const updated = await updateObservation(id, {
      reviewStatus: 'reviewed',
      recoveryStatus: 'ready_for_export',
    })
    expect(updated.id).toBe(id)
    expect(updated.reviewStatus).toBe('reviewed')
  })

  it('detects duplicate ids in a set', async () => {
    const dupes = await findDuplicateObservationIds([sample('x'), sample('x'), sample('y')])
    expect(dupes).toEqual(['x'])
  })
})
