import type { KnowledgePackage } from '../../types'
import { validateKnowledgePackage } from './package-validator'

const MANIFEST_URL = '/demo-knowledge/manifest.json'

export async function loadDemoKnowledgePackages(): Promise<{
  packages: KnowledgePackage[]
  validationIssues: string[]
}> {
  const response = await fetch(MANIFEST_URL)
  if (!response.ok) {
    throw new Error(`Failed to load knowledge manifest: ${response.status}`)
  }

  const manifest = (await response.json()) as { packages: string[] }
  const packages: KnowledgePackage[] = []
  const validationIssues: string[] = []

  for (const path of manifest.packages) {
    const pkgRes = await fetch(`/demo-knowledge/${path}`)
    if (!pkgRes.ok) {
      validationIssues.push(`Missing package file: ${path}`)
      continue
    }
    const pkg = (await pkgRes.json()) as KnowledgePackage
    const validation = await validateKnowledgePackage(pkg)
    if (!validation.valid) {
      validationIssues.push(...validation.issues.map((i) => `${pkg.packageId}: ${i}`))
    }
    packages.push(pkg)
  }

  return { packages, validationIssues }
}

export function summarizePackageReadiness(packages: KnowledgePackage[]): {
  totalDocuments: number
  approvedCached: number
  ready: boolean
} {
  let totalDocuments = 0
  let approvedCached = 0
  for (const pkg of packages) {
    for (const doc of pkg.documents) {
      totalDocuments += 1
      if (doc.approvalStatus === 'approved' && doc.localAvailability === 'cached') {
        approvedCached += 1
      }
    }
  }
  return {
    totalDocuments,
    approvedCached,
    ready: approvedCached > 0,
  }
}
