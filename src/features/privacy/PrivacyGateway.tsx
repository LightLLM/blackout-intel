import { useMemo, useState } from 'react'
import { ShieldAlert } from 'lucide-react'
import {
  detectSensitiveContent,
  redactSensitiveContent,
  summarizeOutboundPayload,
} from '../../core/security/redaction'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'

export function PrivacyGateway({
  initialPayload,
  purpose,
  destination = 'Firebase AI Logic cloud model (ONLY_IN_CLOUD)',
  onCancel,
  onApprove,
  busy,
}: {
  initialPayload: string
  purpose: string
  destination?: string
  onCancel: () => void
  onApprove: (payload: string, purpose: string) => Promise<void>
  busy?: boolean
}) {
  const [payload, setPayload] = useState(initialPayload)
  const [error, setError] = useState<string | null>(null)
  const findings = useMemo(() => detectSensitiveContent(payload), [payload])

  return (
    <div className="panel slide-up rounded-xl border-cyan/30 p-5">
      <div className="flex items-start gap-3">
        <div className="rounded border border-cyan/40 bg-cyan/10 p-2">
          <ShieldAlert className="h-5 w-5 text-cyan" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-slate-50">Privacy Gateway</h3>
          <p className="mt-1 text-sm text-muted">
            Explicit consent is required for this single cloud request. A general
            checkbox is never treated as unlimited authorization.
          </p>
        </div>
      </div>

      <dl className="mt-4 grid gap-3 text-sm md:grid-cols-2">
        <div className="rounded-lg border border-line bg-panel-elevated p-3">
          <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
            Purpose
          </dt>
          <dd className="mt-1 text-slate-200">{purpose}</dd>
        </div>
        <div className="rounded-lg border border-line bg-panel-elevated p-3">
          <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
            Destination
          </dt>
          <dd className="mt-1 text-slate-200">{destination}</dd>
        </div>
      </dl>

      <label className="mt-4 block text-sm font-medium text-slate-100" htmlFor="outbound">
        Proposed outbound information
      </label>
      <textarea
        id="outbound"
        value={payload}
        onChange={(e) => setPayload(e.target.value)}
        rows={7}
        className="mt-2 w-full rounded-lg border border-line bg-panel-elevated px-3 py-2 font-mono text-xs outline-none"
      />

      <div className="mt-3 flex flex-wrap gap-2">
        {findings.length === 0 ? (
          <Badge tone="success">No obvious sensitive patterns detected</Badge>
        ) : (
          findings.map((f, i) => (
            <Badge key={`${f.name}-${i}`} tone="amber">
              {f.name}: {f.sample}
            </Badge>
          ))
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          variant="secondary"
          onClick={() => {
            const result = redactSensitiveContent(payload)
            setPayload(result.text)
          }}
        >
          Redact sensitive patterns
        </Button>
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          variant="primary"
          disabled={busy || !payload.trim()}
          onClick={() => {
            setError(null)
            void onApprove(payload, purpose).catch((approvalError: unknown) => {
              setError(
                approvalError instanceof Error
                  ? approvalError.message
                  : 'The authorized cloud request failed.',
              )
            })
          }}
        >
          Authorize this cloud request
        </Button>
      </div>
      {error ? (
        <p role="alert" className="mt-3 text-sm text-critical">
          Request failed: {error}
        </p>
      ) : null}
      <p className="mt-3 font-mono text-[10px] text-muted">
        Preview length {summarizeOutboundPayload(payload).length} chars
      </p>
    </div>
  )
}
