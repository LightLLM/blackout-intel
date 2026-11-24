import type { ReactNode } from 'react'

const tones = {
  cyan: 'text-cyan border-cyan/30 bg-cyan/10',
  amber: 'text-amber border-amber/30 bg-amber/10',
  critical: 'text-critical border-critical/30 bg-critical/10',
  success: 'text-success border-success/30 bg-success/10',
  muted: 'text-muted border-line bg-panel-elevated',
} as const

export function Badge({
  tone = 'muted',
  children,
  pulse = false,
}: {
  tone?: keyof typeof tones
  children: ReactNode
  pulse?: boolean
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[11px] tracking-wide uppercase ${tones[tone]} ${pulse ? 'status-pulse' : ''}`}
    >
      {children}
    </span>
  )
}
