import { describe, expect, it } from 'vitest'
import {
  computeDocumentIntegrityHash,
  validateKnowledgePackage,
} from '../../src/core/knowledge/package-validator'
import type { KnowledgePackage } from '../../src/types'
import fixture from '../fixtures/sample-package.json'

describe('package-validator', () => {
  it('computes stable integrity hashes', async () => {
    const doc = (fixture as KnowledgePackage).documents[0]!
    const hash1 = await computeDocumentIntegrityHash({
      documentId: doc.documentId,
      title: doc.title,
      version: doc.version,
      approvalStatus: doc.approvalStatus,
      effectiveDate: doc.effectiveDate,
      source: doc.source,
      sections: doc.sections,
    })
    const hash2 = await computeDocumentIntegrityHash({
      documentId: doc.documentId,
      title: doc.title,
      version: doc.version,
      approvalStatus: doc.approvalStatus,
      effectiveDate: doc.effectiveDate,
      source: doc.source,
      sections: doc.sections,
    })
    expect(hash1).toBe(hash2)
    expect(hash1).toMatch(/^[a-f0-9]{64}$/)
  })

  it('flags incomplete packages with no sections', async () => {
    const pkg = structuredClone(fixture) as KnowledgePackage
    pkg.documents[0]!.sections = []
    pkg.documents[0]!.integrityHash = await computeDocumentIntegrityHash({
      documentId: pkg.documents[0]!.documentId,
      title: pkg.documents[0]!.title,
      version: pkg.documents[0]!.version,
      approvalStatus: pkg.documents[0]!.approvalStatus,
      effectiveDate: pkg.documents[0]!.effectiveDate,
      source: pkg.documents[0]!.source,
      sections: [],
    })
    const result = await validateKnowledgePackage(pkg)
    expect(result.incompleteDocuments).toContain('DOC-C200-OPS')
    expect(result.valid).toBe(false)
  })
})
