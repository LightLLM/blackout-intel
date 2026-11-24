import type { Observation } from '../../types'
import { getDatabase } from './database'
import { STORES } from './migrations'

export async function saveObservation(observation: Observation): Promise<void> {
  const db = await getDatabase()
  await db.put(STORES.observations, observation)
}

export async function listObservations(): Promise<Observation[]> {
  const db = await getDatabase()
  const all = await db.getAll(STORES.observations)
  return all.sort((a, b) => b.timestamp.localeCompare(a.timestamp))
}

export async function getObservation(id: string): Promise<Observation | undefined> {
  const db = await getDatabase()
  return db.get(STORES.observations, id)
}

export async function updateObservation(
  id: string,
  patch: Partial<Observation>,
): Promise<Observation> {
  const existing = await getObservation(id)
  if (!existing) throw new Error(`Observation ${id} not found`)
  const next = { ...existing, ...patch, id: existing.id }
  await saveObservation(next)
  return next
}

export async function findDuplicateObservationIds(
  observations: Observation[],
): Promise<string[]> {
  const seen = new Set<string>()
  const dupes: string[] = []
  for (const obs of observations) {
    if (seen.has(obs.id)) dupes.push(obs.id)
    seen.add(obs.id)
  }
  return dupes
}

export function createObservationId(): string {
  return `obs_${crypto.randomUUID()}`
}
