import { describe, expect, it } from 'vitest'
import { retrievePassages } from '../../src/core/knowledge/retrieval'
import fixture from '../fixtures/sample-package.json'
import type { KnowledgePackage } from '../../src/types'

describe('retrievePassages', () => {
  const packages = [fixture as KnowledgePackage]

  it('ranks vibration trip content highest for vibration query', () => {
    const results = retrievePassages(packages, 'vibration trip setpoint', {
      equipmentId: 'EQ-C200',
    })
    expect(results.length).toBeGreaterThan(0)
    expect(results[0]?.sectionId).toBe('sec-vibration')
  })

  it('ignores unapproved documents when approvedOnly', () => {
    const results = retrievePassages(packages, 'draft secret', { approvedOnly: true })
    expect(results.every((r) => r.approvalStatus === 'approved')).toBe(true)
  })
})
