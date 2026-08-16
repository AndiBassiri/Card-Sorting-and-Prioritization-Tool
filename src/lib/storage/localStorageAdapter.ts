import { v4 as uuidv4 } from 'uuid'
import type {
  Experiment,
  Card,
  CardSet,
  Container,
  Session,
  Placement,
  ExperimentStatus,
  SessionStatus,
} from '@/lib/models'
import type { StorageAdapter } from './types'

// ---------------------------------------------------------------------------
// Key helpers
// ---------------------------------------------------------------------------

const KEYS = {
  experiments: 'cardsorting_experiments',
  sets: (experimentId: string) => `cardsorting_sets_${experimentId}`,
  cards: (experimentId: string) => `cardsorting_cards_${experimentId}`,
  containers: (experimentId: string) => `cardsorting_containers_${experimentId}`,
  sessions: (experimentId: string) => `cardsorting_sessions_${experimentId}`,
  placements: (sessionId: string) => `cardsorting_placements_${sessionId}`,
  seeded: 'cardsorting_seeded',
} as const

function read<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T[]) : []
  } catch {
    return []
  }
}

function write<T>(key: string, data: T[]): void {
  localStorage.setItem(key, JSON.stringify(data))
}

// ---------------------------------------------------------------------------
// LocalStorageAdapter
// ---------------------------------------------------------------------------

export class LocalStorageAdapter implements StorageAdapter {
  // ---- Experiments -------------------------------------------------------

  getExperiments(): Experiment[] {
    return read<Experiment>(KEYS.experiments)
  }

  getExperiment(id: string): Experiment | null {
    return this.getExperiments().find(e => e.id === id) ?? null
  }

  saveExperiment(experiment: Experiment): void {
    const all = this.getExperiments()
    const idx = all.findIndex(e => e.id === experiment.id)
    if (idx >= 0) {
      all[idx] = experiment
    } else {
      all.push(experiment)
    }
    write(KEYS.experiments, all)
  }

  deleteExperiment(id: string): void {
    write(KEYS.experiments, this.getExperiments().filter(e => e.id !== id))
  }

  setExperimentStatus(id: string, status: ExperimentStatus): void {
    const exp = this.getExperiment(id)
    if (!exp) return
    this.saveExperiment({ ...exp, status, updated_at: new Date().toISOString() })
  }

  // ---- Card sets ---------------------------------------------------------

  getCardSets(experimentId: string): CardSet[] {
    return read<CardSet>(KEYS.sets(experimentId))
  }

  saveCardSet(set: CardSet): void {
    const all = this.getCardSets(set.experiment_id)
    const idx = all.findIndex(s => s.id === set.id)
    if (idx >= 0) {
      all[idx] = set
    } else {
      all.push(set)
    }
    write(KEYS.sets(set.experiment_id), all)
  }

  deleteCardSet(id: string, experimentId: string): void {
    write(KEYS.sets(experimentId), this.getCardSets(experimentId).filter(s => s.id !== id))
  }

  // ---- Cards -------------------------------------------------------------

  getCards(experimentId: string): Card[] {
    return read<Card>(KEYS.cards(experimentId)).map(c => {
      const card = { ...c }
      if (card.set_id === undefined) (card as Card).set_id = null
      return card as Card
    })
  }

  getCard(id: string): Card | null {
    // Scan all experiment card lists — acceptable for localStorage scale
    const allExperimentIds = this.getExperiments().map(e => e.id)
    for (const expId of allExperimentIds) {
      const found = this.getCards(expId).find(c => c.id === id)
      if (found) return found
    }
    return null
  }

  saveCard(card: Card): void {
    const all = this.getCards(card.experiment_id)
    const idx = all.findIndex(c => c.id === card.id)
    if (idx >= 0) {
      all[idx] = card
    } else {
      all.push(card)
    }
    write(KEYS.cards(card.experiment_id), all)
  }

  saveCards(cards: Card[]): void {
    if (cards.length === 0) return
    const experimentId = cards[0].experiment_id
    // Merge: replace existing by id, append new
    const existing = this.getCards(experimentId)
    const merged = [...existing]
    for (const card of cards) {
      const idx = merged.findIndex(c => c.id === card.id)
      if (idx >= 0) merged[idx] = card
      else merged.push(card)
    }
    write(KEYS.cards(experimentId), merged)
  }

  deleteCard(id: string): void {
    const allExperimentIds = this.getExperiments().map(e => e.id)
    for (const expId of allExperimentIds) {
      const all = this.getCards(expId)
      if (all.some(c => c.id === id)) {
        write(KEYS.cards(expId), all.filter(c => c.id !== id))
        return
      }
    }
  }

  deleteCardsForExperiment(experimentId: string): void {
    localStorage.removeItem(KEYS.cards(experimentId))
  }

  // ---- Containers --------------------------------------------------------

  getContainers(experimentId: string): Container[] {
    return read<Container>(KEYS.containers(experimentId))
  }

  getContainer(id: string): Container | null {
    const allExperimentIds = this.getExperiments().map(e => e.id)
    for (const expId of allExperimentIds) {
      const found = this.getContainers(expId).find(c => c.id === id)
      if (found) return found
    }
    return null
  }

  saveContainer(container: Container): void {
    const all = this.getContainers(container.experiment_id)
    const idx = all.findIndex(c => c.id === container.id)
    if (idx >= 0) {
      all[idx] = container
    } else {
      all.push(container)
    }
    write(KEYS.containers(container.experiment_id), all)
  }

  saveContainers(containers: Container[]): void {
    if (containers.length === 0) return
    const experimentId = containers[0].experiment_id
    const existing = this.getContainers(experimentId)
    const merged = [...existing]
    for (const container of containers) {
      const idx = merged.findIndex(c => c.id === container.id)
      if (idx >= 0) merged[idx] = container
      else merged.push(container)
    }
    write(KEYS.containers(experimentId), merged)
  }

  deleteContainer(id: string): void {
    const allExperimentIds = this.getExperiments().map(e => e.id)
    for (const expId of allExperimentIds) {
      const all = this.getContainers(expId)
      if (all.some(c => c.id === id)) {
        write(KEYS.containers(expId), all.filter(c => c.id !== id))
        return
      }
    }
  }

  deleteContainersForExperiment(experimentId: string): void {
    localStorage.removeItem(KEYS.containers(experimentId))
  }

  // ---- Sessions ----------------------------------------------------------

  getSessions(experimentId: string): Session[] {
    return read<Session>(KEYS.sessions(experimentId))
  }

  getSession(id: string): Session | null {
    const allExperimentIds = this.getExperiments().map(e => e.id)
    for (const expId of allExperimentIds) {
      const found = this.getSessions(expId).find(s => s.id === id)
      if (found) return found
    }
    return null
  }

  getSessionByEmail(experimentId: string, email: string): Session | null {
    return this.getSessions(experimentId).find(
      s => s.email === email.toLowerCase()
    ) ?? null
  }

  upsertSessionForEmail(experimentId: string, email: string): Session {
    const normalizedEmail = email.toLowerCase()
    const existing = this.getSessionByEmail(experimentId, normalizedEmail)
    if (existing) return existing

    const session: Session = {
      id: uuidv4(),
      experiment_id: experimentId,
      email: normalizedEmail,
      status: 'pending',
      started_at: null,
      completed_at: null,
      created_at: new Date().toISOString(),
    }
    this.saveSession(session)
    return session
  }

  saveSession(session: Session): void {
    const all = this.getSessions(session.experiment_id)
    const idx = all.findIndex(s => s.id === session.id)
    if (idx >= 0) {
      all[idx] = session
    } else {
      all.push(session)
    }
    write(KEYS.sessions(session.experiment_id), all)
  }

  updateSessionStatus(
    id: string,
    status: SessionStatus,
    timestamps?: { started_at?: string; completed_at?: string }
  ): void {
    const allExperimentIds = this.getExperiments().map(e => e.id)
    for (const expId of allExperimentIds) {
      const all = this.getSessions(expId)
      const idx = all.findIndex(s => s.id === id)
      if (idx >= 0) {
        all[idx] = {
          ...all[idx],
          status,
          ...(timestamps?.started_at !== undefined && { started_at: timestamps.started_at }),
          ...(timestamps?.completed_at !== undefined && { completed_at: timestamps.completed_at }),
        }
        write(KEYS.sessions(expId), all)
        return
      }
    }
  }

  deleteSession(id: string): void {
    const allExperimentIds = this.getExperiments().map(e => e.id)
    for (const expId of allExperimentIds) {
      const all = this.getSessions(expId)
      if (all.some(s => s.id === id)) {
        write(KEYS.sessions(expId), all.filter(s => s.id !== id))
        return
      }
    }
  }

  // ---- Placements --------------------------------------------------------

  getPlacements(sessionId: string): Placement[] {
    return read<Placement>(KEYS.placements(sessionId))
  }

  getPlacement(id: string): Placement | null {
    // Scan all known sessions — only used for edge cases
    const allExperimentIds = this.getExperiments().map(e => e.id)
    for (const expId of allExperimentIds) {
      for (const session of this.getSessions(expId)) {
        const found = this.getPlacements(session.id).find(p => p.id === id)
        if (found) return found
      }
    }
    return null
  }

  savePlacement(placement: Placement): void {
    const all = this.getPlacements(placement.session_id)
    const idx = all.findIndex(p => p.id === placement.id)
    if (idx >= 0) {
      all[idx] = placement
    } else {
      all.push(placement)
    }
    write(KEYS.placements(placement.session_id), all)
  }

  deletePlacement(id: string): void {
    const allExperimentIds = this.getExperiments().map(e => e.id)
    for (const expId of allExperimentIds) {
      for (const session of this.getSessions(expId)) {
        const all = this.getPlacements(session.id)
        if (all.some(p => p.id === id)) {
          write(KEYS.placements(session.id), all.filter(p => p.id !== id))
          return
        }
      }
    }
  }

  deleteAllPlacementsForSession(sessionId: string): void {
    localStorage.removeItem(KEYS.placements(sessionId))
  }
}

export { KEYS }
export { uuidv4 as generateId }
