/** Shared domain types for FieldVault Blackout. */

export type NetworkStatus = 'online' | 'offline' | 'unknown'

export type LocalModelStatus =
  'available' | 'downloadable' | 'downloading' | 'unavailable' | 'unsupported' | 'unknown'

export type InferenceOrigin =
  'on_device' | 'ollama_local' | 'in_cloud' | 'unknown' | 'none'

export type ApprovalStatus = 'approved' | 'draft' | 'superseded' | 'invalid'

export type ObservationReviewStatus = 'pending' | 'reviewed' | 'exported' | 'discarded'

export type RecoveryStatus =
  'local_only' | 'ready_for_export' | 'exported' | 'synced' | 'conflict'

export interface KnowledgeSection {
  id: string
  heading: string
  body: string
  tags: string[]
}

export interface KnowledgeDocument {
  documentId: string
  title: string
  version: string
  approvalStatus: ApprovalStatus
  effectiveDate: string
  source: string
  sections: KnowledgeSection[]
  integrityHash: string
  localAvailability: 'cached' | 'missing' | 'corrupted'
}

export interface KnowledgePackage {
  packageId: string
  equipmentId: string
  equipmentName: string
  equipmentType: string
  documents: KnowledgeDocument[]
  packageVersion: string
  generatedAt: string
}

export interface RetrievedPassage {
  packageId: string
  equipmentId: string
  documentId: string
  documentTitle: string
  documentVersion: string
  sectionId: string
  heading: string
  excerpt: string
  score: number
  approvalStatus: ApprovalStatus
}

export interface SourceReference {
  documentId: string
  documentTitle: string
  documentVersion: string
  sectionId: string
  heading: string
  excerpt: string
  verified: boolean
}

export interface StructuredAssistantResponse {
  answer: string
  sourceReferences: SourceReference[]
  evidenceExcerpts: string[]
  limitations: string[]
  escalationRecommended: boolean
  escalationReason?: string
  origin: InferenceOrigin
  modeUsed:
    'local_ai' | 'local_ollama' | 'document_search' | 'cloud_authorized' | 'abstained'
  latencyMs: number
}

export interface Observation {
  id: string
  equipmentId: string
  equipmentName: string
  timestamp: string
  knowledgePackageVersion: string
  notes: string
  question?: string
  responseSummary?: string
  reviewStatus: ObservationReviewStatus
  recoveryStatus: RecoveryStatus
  conflictOf?: string
}

export interface ConsentEvent {
  id: string
  timestamp: string
  purpose: string
  payloadPreview: string
  redactionsApplied: string[]
  approved: boolean
  inferenceOriginRequested: 'in_cloud'
}

export interface AvailabilityReport {
  network: NetworkStatus
  languageModelApiPresent: boolean
  localModelStatus: LocalModelStatus
  firebaseConfigured: boolean
  appCheckConfigured: boolean
  checkedAt: string
  notes: string[]
}

export interface GenerationRequest {
  prompt: string
  systemInstruction?: string
  signal?: AbortSignal
}

export interface GenerationResult {
  text: string
  origin: InferenceOrigin
  latencyMs: number
  rawInferenceSource?: string
}

export type ScreenId = 'mission' | 'vault' | 'blackout' | 'recovery'
