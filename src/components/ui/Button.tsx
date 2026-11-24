import type { ButtonHTMLAttributes, ReactNode } from 'react'

type Variant = 'primary' | 'secondary' | 'danger' | 'amber' | 'ghost'

const variants: Record<Variant, string> = {
  primary:
    'bg-cyan text-graphite hover:brightness-110 border border-cyan font-semibold',
  secondary:
    'bg-panel-elevated text-slate-100 hover:bg-[#223246] border border-line',
  danger:
    'bg-critical/15 text-critical border border-critical/40 hover:bg-critical/25',
  amber:
    'bg-amber/15 text-amber border border-amber/40 hover:bg-amber/25 font-semibold',
  ghost: 'bg-transparent text-muted hover:text-slate-100 hover:bg-white/5 border border-transparent',
}

export function Button({
  variant = 'secondary',
  className = '',
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
  children: ReactNode
}) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-md px-3.5 py-2 text-sm transition disabled:cursor-not-allowed disabled:opacity-40 ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}
