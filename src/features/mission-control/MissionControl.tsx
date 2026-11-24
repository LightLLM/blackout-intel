import { ArrowRight, BookOpen, Cpu, SatelliteDish, Wifi, WifiOff } from 'lucide-react'
import type { AvailabilityReport, KnowledgePackage, Observation } from '../../types'
import { StatusChip } from '../../components/status/StatusChip'
import { Button } from '../../components/ui/Button'

function modelTone(
  status: AvailabilityReport['localModelStatus'],
): 'success' | 'amber' | 'critical' | 'muted' {
  if (status === 'available') return 'success'
  if (status === 'downloadable' || status === 'downloading') return 'amber'
  if (status === 'unsupported' || status === 'unavailable') return 'critical'
  return 'muted'
}

export function MissionControl({
  availability,
  packages,
  equipmentId,
  onSelectEquipment,
  observations,
  knowledgeReady,
  firebaseConfigured,
  validationIssues,
  onOpenBlackout,
  onOpenVault,
}: {
  availability: AvailabilityReport | null
  packages: KnowledgePackage[]
  equipmentId: string
  onSelectEquipment: (id: string) => void
  observations: Observation[]
  knowledgeReady: boolean
  firebaseConfigured: boolean
  validationIssues: string[]
  onOpenBlackout: () => void
  onOpenVault: () => void
}) {
  const offline = availability?.network === 'offline'

  return (
    <div className="space-y-6 fade-in">
      <section className="panel relative overflow-hidden rounded-xl p-5 md:p-7">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-cyan/10 blur-3xl" />
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-cyan">
          Mission Control
        </p>
        <h2 className="mt-2 max-w-2xl text-2xl font-semibold tracking-tight text-slate-50 md:text-3xl">
          Operational continuity when the plant link drops.
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted md:text-base">
          Approved manuals stay local. On-device inference answers when Gemini Nano
          is available. Cloud AI stays gated behind explicit per-request consent.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button variant={offline ? 'amber' : 'primary'} onClick={onOpenBlackout}>
            Access operational knowledge
            <ArrowRight className="h-4 w-4" />
          </Button>
          <Button variant="secondary" onClick={onOpenVault}>
            <BookOpen className="h-4 w-4" />
            Inspect Knowledge Vault
          </Button>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-4">
        <div className="panel rounded-xl p-4">
          <StatusChip
            label="Network"
            value={availability?.network ?? 'unknown'}
            tone={offline ? 'amber' : 'cyan'}
            pulse={offline}
          />
          <div className="mt-3 flex items-center gap-2 text-sm text-muted">
            {offline ? <WifiOff className="h-4 w-4 text-amber" /> : <Wifi className="h-4 w-4 text-cyan" />}
            {offline ? 'Blackout conditions detected' : 'External link available'}
          </div>
        </div>
        <div className="panel rounded-xl p-4">
          <StatusChip
            label="Local model"
            value={availability?.localModelStatus ?? 'unknown'}
            tone={modelTone(availability?.localModelStatus ?? 'unknown')}
          />
          <div className="mt-3 flex items-center gap-2 text-sm text-muted">
            <Cpu className="h-4 w-4" />
            {availability?.languageModelApiPresent
              ? 'Prompt API present'
              : 'Prompt API not present'}
          </div>
        </div>
        <div className="panel rounded-xl p-4">
          <StatusChip
            label="Knowledge"
            value={knowledgeReady ? 'ready' : 'not ready'}
            tone={knowledgeReady ? 'success' : 'critical'}
          />
          <div className="mt-3 flex items-center gap-2 text-sm text-muted">
            <BookOpen className="h-4 w-4" />
            {packages.length} packages loaded
          </div>
        </div>
        <div className="panel rounded-xl p-4">
          <StatusChip
            label="Firebase AI"
            value={firebaseConfigured ? 'configured' : 'env missing'}
            tone={firebaseConfigured ? 'cyan' : 'amber'}
          />
          <div className="mt-3 flex items-center gap-2 text-sm text-muted">
            <SatelliteDish className="h-4 w-4" />
            Hybrid SDK wired; cloud requires consent
          </div>
        </div>
      </section>

      {availability?.notes?.length ? (
        <section className="panel rounded-xl p-4">
          <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
            Feasibility notes (measured)
          </h3>
          <ul className="mt-2 space-y-1 text-sm text-slate-300">
            {availability.notes.map((n) => (
              <li key={n}>• {n}</li>
            ))}
          </ul>
        </section>
      ) : null}

      {validationIssues.length ? (
        <section className="panel rounded-xl border-amber/30 p-4">
          <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-amber">
            Package validation issues
          </h3>
          <ul className="mt-2 space-y-1 text-sm text-slate-300">
            {validationIssues.slice(0, 6).map((n) => (
              <li key={n}>• {n}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="panel rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-100">Equipment selector</h3>
          <p className="mt-1 text-sm text-muted">
            Choose the asset before entering Blackout Mode.
          </p>
          <div className="mt-4 grid gap-2">
            {packages.map((pkg) => {
              const active = pkg.equipmentId === equipmentId
              return (
                <button
                  key={pkg.packageId}
                  type="button"
                  onClick={() => onSelectEquipment(pkg.equipmentId)}
                  className={`rounded-lg border px-4 py-3 text-left transition ${
                    active
                      ? 'border-cyan/50 bg-cyan/10'
                      : 'border-line bg-panel-elevated hover:border-cyan/30'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-mono text-[11px] text-cyan">{pkg.equipmentId}</p>
                      <p className="font-medium text-slate-100">{pkg.equipmentName}</p>
                      <p className="text-xs text-muted">
                        {pkg.equipmentType} · package {pkg.packageVersion}
                      </p>
                    </div>
                    <span className="font-mono text-[10px] uppercase text-muted">
                      {pkg.documents.length} docs
                    </span>
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        <div className="panel rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-100">Recent observations</h3>
          <p className="mt-1 text-sm text-muted">Stored locally in IndexedDB.</p>
          <div className="mt-4 space-y-3">
            {observations.length === 0 ? (
              <p className="text-sm text-muted">No observations recorded yet.</p>
            ) : (
              observations.slice(0, 5).map((obs) => (
                <article key={obs.id} className="rounded-lg border border-line bg-panel-elevated p-3">
                  <p className="font-mono text-[10px] text-muted">
                    {new Date(obs.timestamp).toLocaleString()}
                  </p>
                  <p className="mt-1 text-sm text-slate-100">{obs.equipmentName}</p>
                  <p className="mt-1 line-clamp-2 text-xs text-muted">{obs.notes}</p>
                </article>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
