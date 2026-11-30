import { useCallback, useEffect, useMemo, useState } from 'react'
import { FieldVaultAssistant } from '../core/ai/assistant'
import { FirebaseHybridProvider, isFirebaseConfigured } from '../core/ai/firebase-hybrid'
import { OllamaLocalProvider } from '../core/ai/ollama-local'
import type { AvailabilityReport, LocalModelStatus } from '../types'
import {
  loadDemoKnowledgePackages,
  summarizePackageReadiness,
} from '../core/knowledge/ingestion'
import {
  createObservationId,
  listObservations,
  saveObservation,
  updateObservation,
} from '../core/storage/observations'
import { clearAllLocalData } from '../core/storage/database'
import { recordConsent } from '../core/security/consent'
import {
  redactSensitiveContent,
  summarizeOutboundPayload,
} from '../core/security/redaction'
import {
  observationsToExportJson,
  getPendingRecoveryObservations,
} from '../core/recovery/outbox'
import { reconcileObservations } from '../core/recovery/reconciliation'
import { syncObservationsWithFirestore } from '../core/storage/firestore-sync'
import type { SyncReport } from '../core/storage/firestore-sync'
import type {
  KnowledgePackage,
  Observation,
  ScreenId,
  StructuredAssistantResponse,
} from '../types'

export function useFieldVault() {
  const provider = useMemo(() => new FirebaseHybridProvider(), [])
  const assistant = useMemo(() => new FieldVaultAssistant(provider), [provider])
  const ollamaProvider = useMemo(() => new OllamaLocalProvider(), [])
  const ollamaAssistant = useMemo(
    () => new FieldVaultAssistant(ollamaProvider),
    [ollamaProvider],
  )

  const [screen, setScreen] = useState<ScreenId>('mission')
  const [packages, setPackages] = useState<KnowledgePackage[]>([])
  const [validationIssues, setValidationIssues] = useState<string[]>([])
  const [availability, setAvailability] = useState<AvailabilityReport | null>(null)
  const [equipmentId, setEquipmentId] = useState<string>('')
  const [observations, setObservations] = useState<Observation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastResponse, setLastResponse] = useState<StructuredAssistantResponse | null>(
    null,
  )
  const [asking, setAsking] = useState(false)
  const [initProgress, setInitProgress] = useState<number | null>(null)
  const [ollamaStatus, setOllamaStatus] = useState<LocalModelStatus>('unknown')

  const refresh = useCallback(async () => {
    try {
      setError(null)
      const [{ packages: pkgs, validationIssues: issues }, avail, obs, ollama] =
        await Promise.all([
          loadDemoKnowledgePackages(),
          provider.getAvailability(),
          listObservations(),
          ollamaProvider.getLocalModelStatus(),
        ])
      setPackages(pkgs)
      setValidationIssues(issues)
      setAvailability(avail)
      setObservations(obs)
      setOllamaStatus(ollama)
      if (!equipmentId && pkgs[0]) setEquipmentId(pkgs[0].equipmentId)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }, [provider, ollamaProvider, equipmentId])

  useEffect(() => {
    void refresh()
    const onOnline = () => void refresh()
    const onOffline = () => void refresh()
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [refresh])

  const readiness = summarizePackageReadiness(packages)
  const blackoutActive = availability?.network === 'offline'
  const selectedPackage = packages.find((p) => p.equipmentId === equipmentId)

  const askLocal = useCallback(
    async (question: string) => {
      setAsking(true)
      setError(null)
      try {
        if (isLanguageModelLikely(availability) && isFirebaseConfigured()) {
          setInitProgress(0)
          try {
            await provider.initializeDeviceModel((f) => setInitProgress(f))
          } catch {
            // initialize may fail when unsupported; assistant will fall back
          } finally {
            setInitProgress(null)
          }
        }
        const response = await assistant.ask({
          question,
          equipmentId,
          packages,
        })
        setLastResponse(response)
        return response
      } catch (e) {
        const message = e instanceof Error ? e.message : String(e)
        setError(message)
        throw e
      } finally {
        setAsking(false)
      }
    },
    [assistant, availability, equipmentId, packages, provider],
  )

  const askCloudAuthorized = useCallback(
    async (payload: string, purpose: string) => {
      const redacted = redactSensitiveContent(payload)
      const consent = await recordConsent({
        purpose,
        payloadPreview: summarizeOutboundPayload(redacted.text),
        redactionsApplied: redacted.redactionsApplied,
        approved: true,
      })
      setAsking(true)
      try {
        const response = await assistant.ask({
          question: redacted.text,
          equipmentId,
          packages,
          preferCloud: true,
          cloudConsentGranted: consent.approved,
        })
        setLastResponse(response)
        await refresh()
        return response
      } finally {
        setAsking(false)
      }
    },
    [assistant, equipmentId, packages, refresh],
  )

  const askOllama = useCallback(
    async (question: string) => {
      setAsking(true)
      setError(null)
      try {
        const response = await ollamaAssistant.ask({
          question,
          equipmentId,
          packages,
          localRuntime: 'ollama_gemma',
        })
        setLastResponse(response)
        return response
      } catch (e) {
        const message = e instanceof Error ? e.message : String(e)
        setError(message)
        throw e
      } finally {
        setAsking(false)
      }
    },
    [equipmentId, ollamaAssistant, packages],
  )

  const recordObservation = useCallback(
    async (notes: string, question?: string) => {
      if (!selectedPackage) throw new Error('Select equipment first')
      const obs: Observation = {
        id: createObservationId(),
        equipmentId: selectedPackage.equipmentId,
        equipmentName: selectedPackage.equipmentName,
        timestamp: new Date().toISOString(),
        knowledgePackageVersion: selectedPackage.packageVersion,
        notes,
        question,
        responseSummary: lastResponse?.answer.slice(0, 240),
        reviewStatus: 'pending',
        recoveryStatus: 'local_only',
      }
      await saveObservation(obs)
      await refresh()
      return obs
    },
    [lastResponse, refresh, selectedPackage],
  )

  const markReviewed = useCallback(
    async (id: string) => {
      await updateObservation(id, {
        reviewStatus: 'reviewed',
        recoveryStatus: 'ready_for_export',
      })
      await refresh()
    },
    [refresh],
  )

  const exportPending = useCallback(async () => {
    const pending = await getPendingRecoveryObservations()
    const json = observationsToExportJson(pending)
    for (const obs of pending) {
      await updateObservation(obs.id, {
        reviewStatus: 'exported',
        recoveryStatus: 'exported',
      })
    }
    await refresh()
    return json
  }, [refresh])

  const wipeLocal = useCallback(async () => {
    await clearAllLocalData()
    await refresh()
  }, [refresh])

  const syncWithFirebase = useCallback(
    async (payloadPreview: string, purpose: string): Promise<SyncReport> => {
      const redacted = redactSensitiveContent(payloadPreview)
      await recordConsent({
        purpose,
        payloadPreview: summarizeOutboundPayload(redacted.text),
        redactionsApplied: redacted.redactionsApplied,
        approved: true,
      })
      setAsking(true)
      try {
        const report = await syncObservationsWithFirestore()
        await refresh()
        return report
      } finally {
        setAsking(false)
      }
    },
    [refresh],
  )

  const reconciliation = reconcileObservations(
    observations,
    Object.fromEntries(packages.map((p) => [p.equipmentId, p.packageVersion])),
  )

  return {
    screen,
    setScreen,
    packages,
    validationIssues,
    availability,
    equipmentId,
    setEquipmentId,
    observations,
    loading,
    error,
    setError,
    lastResponse,
    asking,
    initProgress,
    readiness,
    blackoutActive,
    selectedPackage,
    askLocal,
    askOllama,
    ollamaStatus,
    ollamaModel: ollamaProvider.model,
    askCloudAuthorized,
    recordObservation,
    markReviewed,
    exportPending,
    wipeLocal,
    syncWithFirebase,
    reconciliation,
    firebaseConfigured: isFirebaseConfigured(),
    refresh,
  }
}

function isLanguageModelLikely(availability: AvailabilityReport | null): boolean {
  if (!availability) return false
  return (
    availability.languageModelApiPresent &&
    (availability.localModelStatus === 'available' ||
      availability.localModelStatus === 'downloadable' ||
      availability.localModelStatus === 'downloading')
  )
}
