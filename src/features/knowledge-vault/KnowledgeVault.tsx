import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import type { KnowledgePackage } from '../../types'
import { retrievePassages } from '../../core/knowledge/retrieval'
import { Badge } from '../../components/ui/Badge'

export function KnowledgeVault({
  packages,
  equipmentId,
}: {
  packages: KnowledgePackage[]
  equipmentId: string
}) {
  const [query, setQuery] = useState('vibration trip')
  const passages = useMemo(
    () => retrievePassages(packages, query, { equipmentId: equipmentId || undefined, limit: 8 }),
    [packages, query, equipmentId],
  )

  return (
    <div className="space-y-6 fade-in">
      <section className="panel rounded-xl p-5 md:p-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-cyan">
          Knowledge Vault
        </p>
        <h2 className="mt-2 text-2xl font-semibold text-slate-50">
          Versioned, approved, local.
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Synthetic demonstration manuals for three equipment types. Integrity hashes
          detect change; they do not independently prove authenticity.
        </p>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        {packages.map((pkg) => (
          <article key={pkg.packageId} className="panel rounded-xl p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] text-cyan">{pkg.equipmentId}</p>
                <h3 className="text-lg font-semibold text-slate-100">{pkg.equipmentName}</h3>
                <p className="text-xs text-muted">
                  Package {pkg.packageVersion} · {pkg.equipmentType}
                </p>
              </div>
              <Badge tone={pkg.equipmentId === equipmentId ? 'cyan' : 'muted'}>
                {pkg.equipmentId === equipmentId ? 'Selected' : 'Local'}
              </Badge>
            </div>
            <ul className="mt-4 space-y-2">
              {pkg.documents.map((doc) => (
                <li
                  key={doc.documentId}
                  className="rounded-lg border border-line bg-panel-elevated px-3 py-2"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-slate-100">{doc.title}</span>
                    <Badge tone="muted">v{doc.version}</Badge>
                    <Badge
                      tone={
                        doc.approvalStatus === 'approved'
                          ? 'success'
                          : doc.approvalStatus === 'invalid'
                            ? 'critical'
                            : 'amber'
                      }
                    >
                      {doc.approvalStatus}
                    </Badge>
                    <Badge tone={doc.localAvailability === 'cached' ? 'cyan' : 'critical'}>
                      {doc.localAvailability}
                    </Badge>
                  </div>
                  <p className="mt-1 font-mono text-[10px] text-muted">
                    hash {doc.integrityHash.slice(0, 16)}… · effective {doc.effectiveDate}
                  </p>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </section>

      <section className="panel rounded-xl p-5">
        <h3 className="text-sm font-semibold text-slate-100">Evidence search</h3>
        <p className="mt-1 text-sm text-muted">
          Deterministic keyword ranking over approved cached sections.
        </p>
        <label className="mt-4 flex items-center gap-2 rounded-lg border border-line bg-panel-elevated px-3 py-2">
          <Search className="h-4 w-4 text-muted" aria-hidden />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-transparent text-sm outline-none placeholder:text-muted"
            placeholder="Search approved passages"
            aria-label="Search knowledge vault"
          />
        </label>
        <div className="mt-4 space-y-3">
          {passages.length === 0 ? (
            <p className="text-sm text-muted">No matching approved passages.</p>
          ) : (
            passages.map((p) => (
              <article
                key={`${p.documentId}-${p.sectionId}`}
                className="slide-up rounded-lg border border-line bg-panel-elevated p-3"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="cyan">score {p.score.toFixed(1)}</Badge>
                  <span className="text-sm font-medium text-slate-100">{p.heading}</span>
                </div>
                <p className="mt-1 text-xs text-muted">
                  {p.documentTitle} v{p.documentVersion} · {p.equipmentId}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{p.excerpt}</p>
              </article>
            ))
          )}
        </div>
      </section>
    </div>
  )
}
