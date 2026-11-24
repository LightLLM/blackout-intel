const SENSITIVE_PATTERNS: Array<{ name: string; pattern: RegExp }> = [
  { name: 'email', pattern: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi },
  {
    name: 'phone',
    pattern: /\b(?:\+?\d{1,3}[-.\s]?)?(?:\(?\d{3}\)?[-.\s]?)\d{3}[-.\s]?\d{4}\b/g,
  },
  { name: 'badge_id', pattern: /\b(?:badge|emp|employee)[#:\s-]*[A-Z0-9-]{4,}\b/gi },
  { name: 'ssn_like', pattern: /\b\d{3}-\d{2}-\d{4}\b/g },
]

export interface RedactionResult {
  text: string
  redactionsApplied: string[]
  findings: Array<{ name: string; sample: string }>
}

export function detectSensitiveContent(text: string): Array<{ name: string; sample: string }> {
  const findings: Array<{ name: string; sample: string }> = []
  for (const { name, pattern } of SENSITIVE_PATTERNS) {
    const matches = text.match(pattern)
    if (matches) {
      for (const sample of matches.slice(0, 3)) {
        findings.push({ name, sample })
      }
    }
  }
  return findings
}

export function redactSensitiveContent(
  text: string,
  enabled: string[] = SENSITIVE_PATTERNS.map((p) => p.name),
): RedactionResult {
  let next = text
  const redactionsApplied: string[] = []
  const findings = detectSensitiveContent(text)

  for (const { name, pattern } of SENSITIVE_PATTERNS) {
    if (!enabled.includes(name)) continue
    if (pattern.test(next)) {
      next = next.replace(pattern, `[REDACTED:${name.toUpperCase()}]`)
      redactionsApplied.push(name)
    }
    // reset lastIndex for global regex reuse
    pattern.lastIndex = 0
  }

  return { text: next, redactionsApplied, findings }
}

export function summarizeOutboundPayload(payload: string, max = 600): string {
  if (payload.length <= max) return payload
  return `${payload.slice(0, max)}…`
}
