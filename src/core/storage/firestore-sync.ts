import {
  collection,
  doc,
  getDocs,
  getDoc,
  getFirestore,
  setDoc,
  type Firestore,
} from 'firebase/firestore'
import { getAuth, signInAnonymously, type Auth } from 'firebase/auth'
import type { Observation } from '../../types'
import {
  ensureAppCheck,
  getFirebaseApp,
  isFirebaseConfigured,
} from '../firebase/config'
import { getNetworkStatus } from '../ai/availability'
import { listObservations, saveObservation } from './observations'
import { recordAudit } from '../security/audit'

const COLLECTION = 'observations'

export interface SyncReport {
  pushed: number
  pulled: number
  conflicts: Array<{ id: string; reason: string }>
  skipped: number
  uid: string
  at: string
}

function requireOnlineAndConfigured(): void {
  if (!isFirebaseConfigured()) {
    throw new Error('Firebase is not configured. Set VITE_FIREBASE_* in .env')
  }
  if (getNetworkStatus() === 'offline') {
    throw new Error('Cannot sync while offline. Local IndexedDB remains authoritative.')
  }
}

async function ensureAuth(): Promise<{ db: Firestore; auth: Auth; uid: string }> {
  requireOnlineAndConfigured()
  const app = getFirebaseApp()
  ensureAppCheck(app)
  const auth = getAuth(app)
  if (!auth.currentUser) {
    await signInAnonymously(auth)
  }
  const uid = auth.currentUser?.uid
  if (!uid) throw new Error('Anonymous auth failed; cannot sync to Firestore.')
  const db = getFirestore(app)
  return { db, auth, uid }
}

function userCollectionPath(uid: string) {
  return `users/${uid}/${COLLECTION}`
}

export function mergeObservationPreferNewer(
  local: Observation | undefined,
  remote: Observation,
): { observation: Observation; conflict?: string } {
  if (!local) return { observation: { ...remote } }
  if (local.id !== remote.id) {
    return {
      observation: local,
      conflict: `ID mismatch local=${local.id} remote=${remote.id}`,
    }
  }

  const localTs = Date.parse(local.timestamp)
  const remoteTs = Date.parse(remote.timestamp)
  if (Number.isFinite(localTs) && Number.isFinite(remoteTs) && remoteTs > localTs) {
    if (local.recoveryStatus === 'synced' || local.recoveryStatus === 'exported') {
      return {
        observation: {
          ...remote,
          reviewStatus: local.reviewStatus,
          recoveryStatus: local.recoveryStatus,
        },
        conflict:
          remote.notes !== local.notes
            ? 'Remote notes newer; kept local recovery/review status.'
            : undefined,
      }
    }
    return { observation: { ...remote } }
  }

  if (local.notes !== remote.notes && local.timestamp === remote.timestamp) {
    return {
      observation: local,
      conflict: 'Same timestamp, different notes — kept local original.',
    }
  }

  return { observation: local }
}

function isEligibleForPush(obs: Observation): boolean {
  // Do not auto-upload unreviewed local_only notes.
  if (obs.reviewStatus === 'pending' && obs.recoveryStatus === 'local_only') {
    return false
  }
  return true
}

/** Firestore rejects `undefined`, while optional Observation fields use it locally. */
export function omitUndefinedFields<T extends Record<string, unknown>>(
  value: T,
): Partial<T> {
  return Object.fromEntries(
    Object.entries(value).filter(([, fieldValue]) => fieldValue !== undefined),
  ) as Partial<T>
}

/**
 * Push eligible local observations to Firestore under the anonymous user path.
 * Requires explicit caller consent (Privacy Gateway).
 */
export async function pushObservationsToFirestore(
  observations: Observation[],
): Promise<SyncReport> {
  const { db, uid } = await ensureAuth()
  const conflicts: SyncReport['conflicts'] = []
  let pushed = 0
  let skipped = 0

  for (const obs of observations) {
    if (!isEligibleForPush(obs)) {
      skipped += 1
      continue
    }
    const ref = doc(db, userCollectionPath(uid), obs.id)
    const existing = await getDoc(ref)
    if (existing.exists()) {
      const remote = existing.data() as Observation
      const merged = mergeObservationPreferNewer(obs, remote)
      if (merged.conflict) conflicts.push({ id: obs.id, reason: merged.conflict })
    }
    await setDoc(
      ref,
      omitUndefinedFields({
        ...obs,
        recoveryStatus: 'synced',
        syncedAt: new Date().toISOString(),
        ownerUid: uid,
      }),
      { merge: true },
    )
    await saveObservation({ ...obs, recoveryStatus: 'synced' })
    pushed += 1
  }

  const report: SyncReport = {
    pushed,
    pulled: 0,
    conflicts,
    skipped,
    uid,
    at: new Date().toISOString(),
  }
  await recordAudit({
    category: 'recovery',
    message: 'Pushed observations to Firestore',
    details: { ...report },
  })
  return report
}

/** Pull remote observations into IndexedDB (merge, preserve originals on conflict). */
export async function pullObservationsFromFirestore(): Promise<SyncReport> {
  const { db, uid } = await ensureAuth()
  const snap = await getDocs(collection(db, userCollectionPath(uid)))
  const local = await listObservations()
  const byId = new Map(local.map((o) => [o.id, o]))
  const conflicts: SyncReport['conflicts'] = []
  let pulled = 0

  for (const d of snap.docs) {
    const remote = d.data() as Observation
    if (!remote.id) remote.id = d.id
    const merged = mergeObservationPreferNewer(byId.get(remote.id), remote)
    if (merged.conflict) conflicts.push({ id: remote.id, reason: merged.conflict })
    await saveObservation(merged.observation)
    pulled += 1
  }

  const report: SyncReport = {
    pushed: 0,
    pulled,
    conflicts,
    skipped: 0,
    uid,
    at: new Date().toISOString(),
  }
  await recordAudit({
    category: 'recovery',
    message: 'Pulled observations from Firestore',
    details: { ...report },
  })
  return report
}

/** Bidirectional sync: pull first, then push eligible locals. */
export async function syncObservationsWithFirestore(): Promise<SyncReport> {
  const pull = await pullObservationsFromFirestore()
  const latest = await listObservations()
  const push = await pushObservationsToFirestore(latest)
  return {
    pushed: push.pushed,
    pulled: pull.pulled,
    conflicts: [...pull.conflicts, ...push.conflicts],
    skipped: push.skipped,
    uid: push.uid || pull.uid,
    at: new Date().toISOString(),
  }
}
