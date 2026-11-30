import { AppShell } from '../components/layout/AppShell'
import { MissionControl } from '../features/mission-control/MissionControl'
import { KnowledgeVault } from '../features/knowledge-vault/KnowledgeVault'
import { BlackoutMode } from '../features/blackout/BlackoutMode'
import { RecoveryCenter } from '../features/recovery/RecoveryCenter'
import { useFieldVault } from '../hooks/useFieldVault'

export default function App() {
  const fv = useFieldVault()

  if (fv.loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted">
        Loading FieldVault Blackout…
      </div>
    )
  }

  return (
    <AppShell
      screen={fv.screen}
      onNavigate={fv.setScreen}
      blackoutActive={fv.blackoutActive}
    >
      {fv.error ? (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-critical/40 bg-critical/10 px-4 py-3 text-sm text-critical"
        >
          {fv.error}
          <button
            type="button"
            className="ml-3 underline"
            onClick={() => fv.setError(null)}
          >
            dismiss
          </button>
        </div>
      ) : null}

      {fv.screen === 'mission' ? (
        <MissionControl
          availability={fv.availability}
          packages={fv.packages}
          equipmentId={fv.equipmentId}
          onSelectEquipment={fv.setEquipmentId}
          observations={fv.observations}
          knowledgeReady={fv.readiness.ready}
          firebaseConfigured={fv.firebaseConfigured}
          validationIssues={fv.validationIssues}
          onOpenBlackout={() => fv.setScreen('blackout')}
          onOpenVault={() => fv.setScreen('vault')}
        />
      ) : null}

      {fv.screen === 'vault' ? (
        <KnowledgeVault packages={fv.packages} equipmentId={fv.equipmentId} />
      ) : null}

      {fv.screen === 'blackout' ? (
        <BlackoutMode
          availability={fv.availability}
          selectedPackage={fv.selectedPackage}
          asking={fv.asking}
          initProgress={fv.initProgress}
          lastResponse={fv.lastResponse}
          onAsk={fv.askLocal}
          onAskOllama={fv.askOllama}
          ollamaStatus={fv.ollamaStatus}
          ollamaModel={fv.ollamaModel}
          onRecordObservation={fv.recordObservation}
        />
      ) : null}

      {fv.screen === 'recovery' ? (
        <RecoveryCenter
          observations={fv.observations}
          reconciliation={fv.reconciliation}
          onMarkReviewed={fv.markReviewed}
          onExport={fv.exportPending}
          onWipe={fv.wipeLocal}
          onCloudAnalyze={fv.askCloudAuthorized}
          onSyncFirebase={fv.syncWithFirebase}
          asking={fv.asking}
          firebaseConfigured={fv.firebaseConfigured}
        />
      ) : null}
    </AppShell>
  )
}
