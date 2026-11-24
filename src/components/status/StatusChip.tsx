import { Badge } from '../ui/Badge'

export function StatusChip({
  label,
  value,
  tone,
  pulse,
}: {
  label: string
  value: string
  tone: 'cyan' | 'amber' | 'critical' | 'success' | 'muted'
  pulse?: boolean
}) {
  return (
    <div className="flex flex-col gap-1">
      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
        {label}
      </span>
      <Badge tone={tone} pulse={pulse}>
        <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
        {value}
      </Badge>
    </div>
  )
}
