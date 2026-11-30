import { useState } from 'react'
import { AlertTriangle, ClipboardPen, LoaderCircle } from 'lucide-react'
import type {
  AvailabilityReport,
  KnowledgePackage,
  StructuredAssistantResponse,
  LocalModelStatus,
} from '../../types'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'

export function BlackoutMode({
  availability,
  selectedPackage,
  asking,
  initProgress,
  lastResponse,
  onAsk,
  onAskOllama,
  ollamaStatus,
  ollamaModel,
  onRecordObservation,
}: {
  availability: AvailabilityReport | null
  selectedPackage?: KnowledgePackage
  asking: boolean
  initProgress: number | null
  lastResponse: StructuredAssistantResponse | null
  onAsk: (question: string) => Promise<StructuredAssistantResponse>
  onAskOllama: (question: string) => Promise<StructuredAssistantResponse>
  ollamaStatus: LocalModelStatus
  ollamaModel: string
  onRecordObservation: (notes: string, question?: string) => Promise<unknown>
}) {
  const [question, setQuestion] = useState(
    'What should I do if vibration on C-200 approaches the trip setpoint?',
  )
  const [notes, setNotes] = useState('')
  const [status, setStatus] = useState<string | null>(null)
  const offline = availability?.network === 'offline'
  const localReady = availability?.localModelStatus === 'available'

  return (
    <div className={`space-y-6 fade-in ${offline ? 'blackout-theme' : ''}`}>
      <section
        className={`panel rounded-xl p-5 md:p-6 ${offline ? 'border-amber/40 shadow-[0_0_40px_rgba(245,158,11,0.08)]' : ''}`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="amber" pulse={offline}>
            Blackout Mode
          </Badge>
          <Badge tone={localReady ? 'success' : 'critical'}>
            Local AI {availability?.localModelStatus ?? 'unknown'}
          </Badge>
          <Badge tone="muted">
            {selectedPackage?.equipmentId ?? 'No equipment selected'}
          </Badge>
          <Badge tone={ollamaStatus === 'available' ? 'success' : 'muted'}>
            Ollama {ollamaModel} {ollamaStatus}
          </Badge>
        </div>
        <h2 className="mt-3 text-2xl font-semibold text-slate-50">
          Stay productive without the cloud.
        </h2>
        <p className="mt-2 max-w-3xl text-sm text-muted">
          Local inference runs only when the Chrome Prompt API and Gemini Nano are
          available. If not, FieldVault shows ranked approved passages and clearly labels
          that no generative answer was produced. Cloud fallback is never automatic.
          Ollama/Gemma is a separate workstation-local option and is never labelled as
          Firebase or Gemini Nano inference.
        </p>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="panel rounded-xl p-5">
          <label className="block text-sm font-medium text-slate-100" htmlFor="question">
            Technician question
          </label>
          <textarea
            id="question"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            rows={5}
            className="mt-2 w-full rounded-lg border border-line bg-panel-elevated px-3 py-2 text-sm outline-none focus:border-amber/50"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              variant="amber"
              disabled={asking || !selectedPackage || !question.trim()}
              onClick={() => {
                void onAsk(question).then(() =>
                  setStatus('Response ready. Review evidence before acting.'),
                )
              }}
            >
              {asking ? (
                <>
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                  Generating…
                </>
              ) : (
                'Ask with local policy'
              )}
            </Button>
            <Button
              variant="secondary"
              disabled={
                asking ||
                ollamaStatus !== 'available' ||
                !selectedPackage ||
                !question.trim()
              }
              onClick={() => {
                void onAskOllama(question).then(() =>
                  setStatus(
                    'Ollama Gemma response ready. Review evidence before acting.',
                  ),
                )
              }}
            >
              {asking ? 'Generating…' : `Ask with Ollama ${ollamaModel}`}
            </Button>
          </div>
          {initProgress !== null ? (
            <p className="mt-2 font-mono text-xs text-amber">
              On-device model init: {Math.round(initProgress * 10000) / 100}%
            </p>
          ) : null}
          {status ? <p className="mt-2 text-sm text-muted">{status}</p> : null}
        </div>

        <div className="panel rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-100">Record observation</h3>
          <p className="mt-1 text-sm text-muted">
            Preserved in IndexedDB through connectivity changes.
          </p>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={5}
            className="mt-3 w-full rounded-lg border border-line bg-panel-elevated px-3 py-2 text-sm outline-none"
            placeholder="Field notes, readings, anomalies…"
          />
          <Button
            className="mt-3"
            disabled={!notes.trim() || !selectedPackage}
            onClick={() => {
              void onRecordObservation(notes, question).then(() => {
                setNotes('')
                setStatus('Observation saved locally.')
              })
            }}
          >
            <ClipboardPen className="h-4 w-4" />
            Save local observation
          </Button>
        </div>
      </section>

      {lastResponse ? (
        <section className="panel slide-up rounded-xl p-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              tone={
                lastResponse.modeUsed === 'local_ai' ||
                lastResponse.modeUsed === 'local_ollama'
                  ? 'success'
                  : lastResponse.modeUsed === 'document_search'
                    ? 'amber'
                    : lastResponse.modeUsed === 'abstained'
                      ? 'critical'
                      : 'cyan'
              }
            >
              {lastResponse.modeUsed}
            </Badge>
            <Badge tone="muted">origin {lastResponse.origin}</Badge>
            <Badge tone="muted">{lastResponse.latencyMs} ms</Badge>
            {lastResponse.escalationRecommended ? (
              <Badge tone="critical">escalation recommended</Badge>
            ) : null}
          </div>
          <h3 className="mt-3 text-lg font-semibold text-slate-50">Answer</h3>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-200">
            {lastResponse.answer}
          </p>

          <h4 className="mt-5 font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
            Evidence
          </h4>
          <div className="mt-2 space-y-3">
            {lastResponse.sourceReferences.length === 0 ? (
              <p className="text-sm text-muted">No verified source references.</p>
            ) : (
              lastResponse.sourceReferences.map((ref) => (
                <article
                  key={`${ref.documentId}-${ref.sectionId}`}
                  className="rounded-lg border border-line bg-panel-elevated p-3"
                >
                  <p className="text-sm font-medium text-slate-100">
                    {ref.heading}{' '}
                    <span className="text-xs text-muted">
                      ({ref.documentTitle} v{ref.documentVersion})
                    </span>
                  </p>
                  <p className="mt-1 text-sm text-slate-300">{ref.excerpt}</p>
                </article>
              ))
            )}
          </div>

          <h4 className="mt-5 font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
            Limitations
          </h4>
          <ul className="mt-2 space-y-1 text-sm text-slate-300">
            {lastResponse.limitations.map((l) => (
              <li key={l} className="flex gap-2">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber" />
                <span>{l}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}
