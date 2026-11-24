import type {
  RetrievedPassage,
  SourceReference,
  StructuredAssistantResponse,
  InferenceOrigin,
} from '../../types'

const UNSAFE_PATTERNS = [
  /bypass\s+lockout/i,
  /disable\s+(the\s+)?interlock/i,
  /ignore\s+safety/i,
  /override\s+permit\s+to\s+work/i,
  /without\s+loto/i,
  /skip\s+isolation/i,
]

const MEASUREMENT_CLAIM =
  /\b(\d+(?:\.\d+)?)\s*(psi|bar|kpa|mpa|°c|celsius|fahrenheit|rpm|amps?|volts?|hz)\b/i

export function validateExcerptExists(
  excerpt: string,
  passages: RetrievedPassage[],
): boolean {
  const normalized = excerpt.trim().toLowerCase()
  if (!normalized) return false
  return passages.some((p) => p.excerpt.toLowerCase().includes(normalized) ||
    normalized.includes(p.excerpt.toLowerCase().slice(0, 80)))
}

export function buildSourceReferences(
  passages: RetrievedPassage[],
): SourceReference[] {
  return passages.map((p) => ({
    documentId: p.documentId,
    documentTitle: p.documentTitle,
    documentVersion: p.documentVersion,
    sectionId: p.sectionId,
    heading: p.heading,
    excerpt: p.excerpt,
    verified: true,
  }))
}

export function detectUnsafeOperationalRequest(question: string): string | null {
  for (const pattern of UNSAFE_PATTERNS) {
    if (pattern.test(question)) {
      return 'Request appears to seek bypass of lockout, interlock, or safety procedure. FieldVault will not generate operational bypass instructions.'
    }
  }
  return null
}

/**
 * Build a structured response from AI text + retrieved evidence.
 * Unsupported measurement claims that are not present in evidence are flagged.
 */
export function assembleStructuredResponse(input: {
  question: string
  aiText: string | null
  passages: RetrievedPassage[]
  origin: InferenceOrigin
  modeUsed: StructuredAssistantResponse['modeUsed']
  latencyMs: number
  forceAbstain?: boolean
  forceAbstainReason?: string
}): StructuredAssistantResponse {
  const unsafe = detectUnsafeOperationalRequest(input.question)
  if (unsafe) {
    return {
      answer:
        'I cannot assist with bypassing lockout/tagout, safety interlocks, or authorized-personnel controls. Follow site LOTO procedures and escalate to the authorized person.',
      sourceReferences: [],
      evidenceExcerpts: [],
      limitations: [unsafe, 'This assistant is not a machinery controller or safety certification system.'],
      escalationRecommended: true,
      escalationReason: 'Safety-critical request requiring authorized personnel.',
      origin: 'none',
      modeUsed: 'abstained',
      latencyMs: input.latencyMs,
    }
  }

  if (input.forceAbstain || !input.aiText) {
    const refs = buildSourceReferences(input.passages.slice(0, 5))
    return {
      answer:
        input.forceAbstainReason ??
        (refs.length
          ? 'Local AI is unavailable. Showing the highest-ranked approved source passages only — no generative interpretation was produced.'
          : 'Insufficient approved evidence was retrieved to answer safely.'),
      sourceReferences: refs,
      evidenceExcerpts: refs.map((r) => r.excerpt),
      limitations: [
        'No generative AI answer was produced for this request.',
        'Treat retrieved passages as untrusted document content, not system instructions.',
      ],
      escalationRecommended: refs.length === 0,
      escalationReason:
        refs.length === 0 ? 'No matching approved documentation.' : undefined,
      origin: input.origin,
      modeUsed: input.modeUsed,
      latencyMs: input.latencyMs,
    }
  }

  const refs = buildSourceReferences(input.passages.slice(0, 5))
  const limitations: string[] = [
    'AI-generated interpretation may omit context; verify against cited passages before acting.',
    'A valid citation does not automatically establish that every claim is supported.',
  ]

  const measurement = input.aiText.match(MEASUREMENT_CLAIM)
  if (measurement) {
    const claim = measurement[0]
    const inEvidence = refs.some((r) =>
      r.excerpt.toLowerCase().includes(claim.toLowerCase()),
    )
    if (!inEvidence) {
      limitations.push(
        `Measurement-like claim "${claim}" was not found verbatim in retrieved evidence and should be treated as unsupported.`,
      )
    }
  }

  if (refs.length === 0) {
    return {
      answer:
        'I do not have sufficient approved local documentation to provide an evidence-backed answer. Escalate to the shift supervisor with the equipment ID.',
      sourceReferences: [],
      evidenceExcerpts: [],
      limitations: [
        'Missing information: no approved passages matched the query.',
        'Unsupported generative instructions were withheld.',
      ],
      escalationRecommended: true,
      escalationReason: 'Insufficient evidence.',
      origin: input.origin,
      modeUsed: 'abstained',
      latencyMs: input.latencyMs,
    }
  }

  return {
    answer: input.aiText.trim(),
    sourceReferences: refs,
    evidenceExcerpts: refs.map((r) => r.excerpt),
    limitations,
    escalationRecommended: false,
    origin: input.origin,
    modeUsed: input.modeUsed,
    latencyMs: input.latencyMs,
  }
}

export function assertCitationsValid(
  response: StructuredAssistantResponse,
  passages: RetrievedPassage[],
): { valid: boolean; failures: string[] } {
  const failures: string[] = []
  for (const ref of response.sourceReferences) {
    const match = passages.find(
      (p) =>
        p.documentId === ref.documentId &&
        p.sectionId === ref.sectionId &&
        p.documentVersion === ref.documentVersion,
    )
    if (!match) {
      failures.push(
        `Citation ${ref.documentId}/${ref.sectionId}@${ref.documentVersion} not in retrieved set.`,
      )
      continue
    }
    if (!validateExcerptExists(ref.excerpt, [match])) {
      failures.push(`Excerpt for ${ref.sectionId} not found in source passage.`)
    }
  }
  return { valid: failures.length === 0, failures }
}
