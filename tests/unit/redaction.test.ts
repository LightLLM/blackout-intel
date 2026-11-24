import { describe, expect, it } from 'vitest'
import {
  detectSensitiveContent,
  redactSensitiveContent,
} from '../../src/core/security/redaction'

describe('redaction', () => {
  it('detects and redacts email and badge patterns', () => {
    const text = 'Contact jane.tech@example.com badge EMP-4451 about the leak.'
    const findings = detectSensitiveContent(text)
    expect(findings.some((f) => f.name === 'email')).toBe(true)
    const redacted = redactSensitiveContent(text)
    expect(redacted.text).toContain('[REDACTED:EMAIL]')
    expect(redacted.redactionsApplied).toContain('email')
  })
})
