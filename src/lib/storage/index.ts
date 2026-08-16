import { LocalStorageAdapter, KEYS } from './localStorageAdapter'
import {
  SEED_EXPERIMENT,
  SEED_CARD_SETS,
  SEED_CARDS,
  SEED_CONTAINERS,
  SEED_SESSIONS,
  SEED_PLACEMENTS,
  SEED_EXPERIMENT_2,
  SEED_CARD_SETS_2,
  SEED_CARDS_2,
  SEED_CONTAINERS_2,
  SEED_SESSIONS_2,
  SEED_PLACEMENTS_2,
} from './seed'

// Singleton storage instance used throughout the app
export const storage = new LocalStorageAdapter()

// ---------------------------------------------------------------------------
// Versioned seed
// ---------------------------------------------------------------------------
// Bump SEED_VERSION whenever the seed data changes shape so existing browsers
// automatically reload the richer demo data on next page load.

const SEED_VERSION = '4'
const SEED_VERSION_KEY = 'cardsorting_seed_version'

function needsSeed(): boolean {
  return localStorage.getItem(SEED_VERSION_KEY) !== SEED_VERSION
}

function loadSeed(): void {
  // ── Experiment 1 ──────────────────────────────────────────────────────────
  const expId = SEED_EXPERIMENT.id
  localStorage.removeItem(KEYS.sets(expId))
  localStorage.removeItem(KEYS.cards(expId))
  localStorage.removeItem(KEYS.containers(expId))
  localStorage.removeItem(KEYS.sessions(expId))

  for (let i = 1; i <= 10; i++) {
    localStorage.removeItem(KEYS.placements(`seed-session-0${i}`))
  }

  storage.saveExperiment(SEED_EXPERIMENT)
  for (const set of SEED_CARD_SETS) storage.saveCardSet(set)
  storage.saveCards(SEED_CARDS)
  storage.saveContainers(SEED_CONTAINERS)
  for (const session of SEED_SESSIONS) storage.saveSession(session)
  for (const placement of SEED_PLACEMENTS) storage.savePlacement(placement)

  // ── Experiment 2 ──────────────────────────────────────────────────────────
  const exp2Id = SEED_EXPERIMENT_2.id
  localStorage.removeItem(KEYS.sets(exp2Id))
  localStorage.removeItem(KEYS.cards(exp2Id))
  localStorage.removeItem(KEYS.containers(exp2Id))
  localStorage.removeItem(KEYS.sessions(exp2Id))

  for (let i = 1; i <= 11; i++) {
    localStorage.removeItem(KEYS.placements(`seed-session-2-${String(i).padStart(2, '0')}`))
  }

  storage.saveExperiment(SEED_EXPERIMENT_2)
  for (const set of SEED_CARD_SETS_2) storage.saveCardSet(set)
  storage.saveCards(SEED_CARDS_2)
  storage.saveContainers(SEED_CONTAINERS_2)
  for (const session of SEED_SESSIONS_2) storage.saveSession(session)
  for (const placement of SEED_PLACEMENTS_2) storage.savePlacement(placement)

  // Mark the legacy flag too so the old check doesn't conflict
  localStorage.setItem(KEYS.seeded, 'true')
  localStorage.setItem(SEED_VERSION_KEY, SEED_VERSION)
}

if (needsSeed()) {
  loadSeed()
}

export type { StorageAdapter } from './types'
