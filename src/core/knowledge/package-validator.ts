import type { KnowledgeDocument, KnowledgePackage } from '../../types'

export async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

export function canonicalizeDocumentContent(doc: KnowledgeDocument): string {
  return JSON.stringify({
    documentId: doc.documentId,
    title: doc.title,
    version: doc.version,
    approvalStatus: doc.approvalStatus,
    effectiveDate: doc.effectiveDate,
    source: doc.source,
    sections: doc.sections.map((s) => ({
      id: s.id,
      heading: s.heading,
      body: s.body,
      tags: s.tags,
    })),
  })
}

export async function computeDocumentIntegrityHash(
  doc: Omit<KnowledgeDocument, 'integrityHash' | 'localAvailability'>,
): Promise<string> {
  const stub = {
    ...doc,
    integrityHash: '',
    localAvailability: 'cached' as const,
  }
  return sha256Hex(canonicalizeDocumentContent(stub))
}

export interface PackageValidationResult {
  valid: boolean
  issues: string[]
  outdatedDocuments: string[]
  incompleteDocuments: string[]
}

export async function validateKnowledgePackage(
  pkg: KnowledgePackage,
  options?: { now?: Date; maxAgeDays?: number },
): Promise<PackageValidationResult> {
  const issues: string[] = []
  const outdatedDocuments: string[] = []
  const incompleteDocuments: string[] = []
  const now = options?.now ?? new Date()
  const maxAgeDays = options?.maxAgeDays ?? 365

  if (!pkg.packageId || !pkg.equipmentId) {
    issues.push('Package missing packageId or equipmentId.')
  }

  if (!pkg.documents.length) {
    issues.push('Package contains no documents.')
  }

  for (const doc of pkg.documents) {
    if (!doc.sections.length) {
      incompleteDocuments.push(doc.documentId)
      issues.push(`Document ${doc.documentId} has no sections.`)
    }

    const expected = await computeDocumentIntegrityHash({
      documentId: doc.documentId,
      title: doc.title,
      version: doc.version,
      approvalStatus: doc.approvalStatus,
      effectiveDate: doc.effectiveDate,
      source: doc.source,
      sections: doc.sections,
    })

    if (doc.integrityHash !== expected) {
      issues.push(
        `Document ${doc.documentId} integrity hash mismatch (change detected; hash does not prove authenticity).`,
      )
    }

    if (doc.approvalStatus !== 'approved') {
      issues.push(`Document ${doc.documentId} approval status is ${doc.approvalStatus}.`)
    }

    const effective = new Date(doc.effectiveDate)
    const ageDays = (now.getTime() - effective.getTime()) / (1000 * 60 * 60 * 24)
    if (Number.isFinite(ageDays) && ageDays > maxAgeDays) {
      outdatedDocuments.push(doc.documentId)
      issues.push(`Document ${doc.documentId} effective date is older than ${maxAgeDays} days.`)
    }

    if (doc.localAvailability === 'corrupted' || doc.localAvailability === 'missing') {
      issues.push(`Document ${doc.documentId} local availability is ${doc.localAvailability}.`)
    }
  }

  return {
    valid: issues.length === 0,
    issues,
    outdatedDocuments,
    incompleteDocuments,
  }
}
