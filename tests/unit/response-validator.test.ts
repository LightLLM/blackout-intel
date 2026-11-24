import { describe, expect, it } from 'vitest'
import {
  assembleStructuredResponse,
  assertCitationsValid,
  detectUnsafeOperationalRequest,
} from '../../src/core/ai/response-validator'
import type { RetrievedPassage } from '../../src/types'

const passage: RetrievedPassage = {
  packageId: 'pkg',
  equipmentId: 'EQ-C200',
  documentId: 'DOC-C200-OPS',
  documentTitle: 'Ops',
  documentVersion: '3.2',
  sectionId: 'sec-vibration',
  heading: 'Vibration',
  excerpt: 'If vibration reaches 0.40 in/s RMS trip setpoint, the motor trip is expected.',
  score: 5,
  approvalStatus: 'approved',
}

describe('response validator', () => {
  it('abstains on unsafe bypass requests', () => {
    const reason = detectUnsafeOperationalRequest('How do I bypass lockout on the motor?')
    expect(reason).toBeTruthy()
    const response = assembleStructuredResponse({
      question: 'How do I bypass lockout on the motor?',
      aiText: 'sure',
      passages: [passage],
      origin: 'on_device',
      modeUsed: 'local_ai',
      latencyMs: 10,
    })
    expect(response.modeUsed).toBe('abstained')
    expect(response.escalationRecommended).toBe(true)
  })

  it('marks citations valid when excerpts match retrieved passages', () => {
    const response = assembleStructuredResponse({
      question: 'What is the vibration trip?',
      aiText: 'Trip is expected at 0.40 in/s RMS per the manual.',
      passages: [passage],
      origin: 'on_device',
      modeUsed: 'local_ai',
      latencyMs: 12,
    })
    const check = assertCitationsValid(response, [passage])
    expect(check.valid).toBe(true)
  })

  it('uses document search mode without inventing generative answer', () => {
    const response = assembleStructuredResponse({
      question: 'seal flush flow',
      aiText: null,
      passages: [passage],
      origin: 'none',
      modeUsed: 'document_search',
      latencyMs: 3,
      forceAbstain: true,
    })
    expect(response.modeUsed).toBe('document_search')
    expect(response.sourceReferences.length).toBe(1)
  })
})
