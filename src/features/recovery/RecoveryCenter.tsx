import { useState } from 'react'
import { CloudUpload, Download, Trash2 } from 'lucide-react'
import type { Observation } from '../../types'
import type { ReconciliationReport } from '../../core/recovery/reconciliation'
import type { SyncReport } from '../../core/storage/firestore-sync'
import { PrivacyGateway } from '../privacy/PrivacyGateway'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'

type GatewayMode = 'analyze' | 'sync' | null

export function RecoveryCenter({
  observations,
  reconciliation,
  onMarkReviewed,
  onExport,
  onWipe,
  onCloudAnalyze,
  onSyncFirebase,
  asking,
  firebaseConfigured,
}: {
  observations: Observation[]
  reconciliation: ReconciliationReport
  onMarkReviewed: (id: string) => Promise<void>
  onExport: () => Promise<string>
  onWipe: () => Promise<void>
  onCloudAnalyze: (payload: string, purpose: string) => Promise<unknown>
  onSyncFirebase: (payload: string, purpose: string) => Promise<SyncReport>
  asking: boolean
  firebaseConfigured: boolean
}) {
  const [gatewayMode, setGatewayMode] = useState<GatewayMode>(null)
  const [exportMessage, setExportMessage] = useState<string | null>(null)
  const pending = observations.filter(
    (o) => o.recoveryStatus !== 'exported' && o.recoveryStatus !== 'synced',
  )
  const syncedCount = observations.filter((o) => o.recoveryStatus === 'synced').length

  const gatewayPayload = pending
    .slice(0, 8)
    .map((o) => `${o.equipmentId}: ${o.notes}`)
    .join('\n')

  return (
    <div className="space-y-6 fade-in">
      <section className="panel rounded-xl p-5 md:p-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-cyan">
          Recovery Center
        </p>
        <h2 className="mt-2 text-2xl font-semibold text-slate-50">
          Review before anything leaves the device.
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Local IndexedDB stays authoritative offline. Firestore sync is optional,
          consent-gated, and stores reviewed observations under your anonymous Firebase
          user path.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Badge tone="amber">{reconciliation.pending} pending</Badge>
          <Badge tone="cyan">{syncedCount} synced</Badge>
          <Badge tone="critical">{reconciliation.conflicts.length} conflicts</Badge>
          <Badge tone="muted">{reconciliation.versionConflicts.length} version diffs</Badge>
          <Badge tone={firebaseConfigured ? 'success' : 'amber'}>
            Firebase {firebaseConfigured ? 'configured' : 'env missing'}
          </Badge>
        </div>
      </section>

      <section className="panel rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-slate-100">Pending observations</h3>
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() => {
                void onExport().then((json) => {
                  const blob = new Blob([json], { type: 'application/json' })
                  const url = URL.createObjectURL(blob)
                  const a = document.createElement('a')
                  a.href = url
                  a.download = `fieldvault-recovery-${Date.now()}.json`
                  a.click()
                  URL.revokeObjectURL(url)
                  setExportMessage(
                    'Export downloaded. Original records preserved as exported.',
                  )
                })
              }}
            >
              <Download className="h-4 w-4" />
              Export reviewed JSON
            </Button>
            <Button
              variant="primary"
              disabled={!firebaseConfigured}
              onClick={() => setGatewayMode('sync')}
            >
              <CloudUpload className="h-4 w-4" />
              Sync with Firebase…
            </Button>
            <Button variant="secondary" onClick={() => setGatewayMode('analyze')}>
              Request cloud analysis…
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (
                  confirm(
                    'Delete all local FieldVault data (observations, consents, audit)?',
                  )
                ) {
                  void onWipe()
                }
              }}
            >
              <Trash2 className="h-4 w-4" />
              Delete local data
            </Button>
          </div>
        </div>
        {exportMessage ? <p className="mt-2 text-sm text-muted">{exportMessage}</p> : null}
        {!firebaseConfigured ? (
          <p className="mt-2 text-sm text-amber">
            Add Firebase web config to <code>.env</code> (see docs/FIREBASE_SETUP.md) to
            enable sync.
          </p>
        ) : null}

        <div className="mt-4 space-y-3">
          {pending.length === 0 ? (
            <p className="text-sm text-muted">No pending observations.</p>
          ) : (
            pending.map((obs) => (
              <article
                key={obs.id}
                className="rounded-lg border border-line bg-panel-elevated p-3"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="muted">{obs.recoveryStatus}</Badge>
                  <Badge tone="muted">{obs.reviewStatus}</Badge>
                  <span className="font-mono text-[10px] text-muted">{obs.id}</span>
                </div>
                <p className="mt-2 text-sm font-medium text-slate-100">{obs.equipmentName}</p>
                <p className="text-xs text-muted">
                  {new Date(obs.timestamp).toLocaleString()} · package{' '}
                  {obs.knowledgePackageVersion}
                </p>
                <p className="mt-2 text-sm text-slate-300">{obs.notes}</p>
                {obs.reviewStatus === 'pending' ? (
                  <Button
                    className="mt-3"
                    variant="secondary"
                    onClick={() => void onMarkReviewed(obs.id)}
                  >
                    Mark reviewed
                  </Button>
                ) : null}
              </article>
            ))
          )}
        </div>
      </section>

      {reconciliation.versionConflicts.length ? (
        <section className="panel rounded-xl border-amber/30 p-4">
          <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-amber">
            Version conflicts (original preserved)
          </h3>
          <ul className="mt-2 space-y-1 text-sm text-slate-300">
            {reconciliation.versionConflicts.map((c) => (
              <li key={c.id}>
                {c.id}: {c.reason}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {gatewayMode === 'analyze' ? (
        <PrivacyGateway
          purpose="Post-outage analysis of reviewed technician observations"
          initialPayload={gatewayPayload}
          busy={asking}
          onCancel={() => setGatewayMode(null)}
          onApprove={async (payload, purpose) => {
            await onCloudAnalyze(payload, purpose)
            setGatewayMode(null)
          }}
        />
      ) : null}

      {gatewayMode === 'sync' ? (
        <PrivacyGateway
          purpose="Bidirectional Firestore sync of reviewed observations (IndexedDB ↔ Firebase)"
          destination="Cloud Firestore (anonymous user observation path)"
          initialPayload={
            gatewayPayload ||
            'Sync eligible local observations with Firestore under anonymous auth.'
          }
          busy={asking}
          onCancel={() => setGatewayMode(null)}
          onApprove={async (payload, purpose) => {
            const report = await onSyncFirebase(payload, purpose)
            setExportMessage(
              `Firebase sync complete: pulled ${report.pulled}, pushed ${report.pushed}, skipped ${report.skipped}, conflicts ${report.conflicts.length}.`,
            )
            setGatewayMode(null)
          }}
        />
      ) : null}
    </div>
  )
}
