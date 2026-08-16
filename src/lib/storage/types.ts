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

// ---------------------------------------------------------------------------
// StorageAdapter interface
// ---------------------------------------------------------------------------
// All implementations must fulfill this contract.
// LocalStorageAdapter is the default; a Supabase adapter can be swapped in
// without touching any UI code.
// ---------------------------------------------------------------------------

export interface StorageAdapter {
  // ---- Experiments -------------------------------------------------------
  getExperiments(): Experiment[]
  getExperiment(id: string): Experiment | null
  saveExperiment(experiment: Experiment): void
  deleteExperiment(id: string): void
  setExperimentStatus(id: string, status: ExperimentStatus): void

  // ---- Card sets ---------------------------------------------------------
  getCardSets(experimentId: string): CardSet[]
  saveCardSet(set: CardSet): void
  deleteCardSet(id: string, experimentId: string): void

  // ---- Cards -------------------------------------------------------------
  getCards(experimentId: string): Card[]
  getCard(id: string): Card | null
  saveCard(card: Card): void
  saveCards(cards: Card[]): void
  deleteCard(id: string): void
  deleteCardsForExperiment(experimentId: string): void

  // ---- Containers --------------------------------------------------------
  getContainers(experimentId: string): Container[]
  getContainer(id: string): Container | null
  saveContainer(container: Container): void
  saveContainers(containers: Container[]): void
  deleteContainer(id: string): void
  deleteContainersForExperiment(experimentId: string): void

  // ---- Sessions ----------------------------------------------------------
  getSessions(experimentId: string): Session[]
  getSession(id: string): Session | null
  /**
   * Look up an existing session by (experimentId, email).
   * Returns null if no session exists for that email.
   */
  getSessionByEmail(experimentId: string, email: string): Session | null
  /**
   * Create-or-return: if a session already exists for (experimentId, email),
   * return it unchanged. Otherwise create a new pending session and return it.
   * Idempotent — calling twice with the same args returns the same session.
   */
  upsertSessionForEmail(experimentId: string, email: string): Session
  saveSession(session: Session): void
  updateSessionStatus(id: string, status: SessionStatus, timestamps?: { started_at?: string; completed_at?: string }): void
  deleteSession(id: string): void

  // ---- Placements --------------------------------------------------------
  getPlacements(sessionId: string): Placement[]
  getPlacement(id: string): Placement | null
  savePlacement(placement: Placement): void
  deletePlacement(id: string): void
  deleteAllPlacementsForSession(sessionId: string): void
}
