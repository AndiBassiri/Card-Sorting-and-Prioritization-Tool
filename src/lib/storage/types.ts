import type {
  Card,
  CardSet,
  Container,
  Experiment,
  ExperimentStatus,
  Placement,
  Session,
  SessionStatus,
} from '@/lib/models'

export interface ParticipantExperimentBundle {
  experiment: Experiment
  cardSets: CardSet[]
  cards: Card[]
  containers: Container[]
}

export interface ParticipantSessionBundle {
  session: Session
  placements: Placement[]
  is_new?: boolean
}

export interface StorageAdapter {
  getExperiments(): Promise<Experiment[]>
  getExperiment(id: string): Promise<Experiment | null>
  saveExperiment(experiment: Experiment): Promise<void>
  deleteExperiment(id: string): Promise<void>
  setExperimentStatus(id: string, status: ExperimentStatus): Promise<void>

  getCardSets(experimentId: string): Promise<CardSet[]>
  saveCardSet(set: CardSet): Promise<void>
  deleteCardSet(id: string, experimentId: string): Promise<void>

  getCards(experimentId: string): Promise<Card[]>
  getCard(id: string): Promise<Card | null>
  saveCard(card: Card): Promise<void>
  saveCards(cards: Card[]): Promise<void>
  deleteCard(id: string): Promise<void>
  deleteCardsForExperiment(experimentId: string): Promise<void>

  getContainers(experimentId: string): Promise<Container[]>
  getContainer(id: string): Promise<Container | null>
  saveContainer(container: Container): Promise<void>
  saveContainers(containers: Container[]): Promise<void>
  deleteContainer(id: string): Promise<void>
  deleteContainersForExperiment(experimentId: string): Promise<void>

  getSessions(experimentId: string): Promise<Session[]>
  getSession(id: string): Promise<Session | null>
  getSessionByEmail(experimentId: string, email: string): Promise<Session | null>
  upsertSessionForEmail(experimentId: string, email: string): Promise<Session>
  saveSession(session: Session): Promise<void>
  updateSessionStatus(
    id: string,
    status: SessionStatus,
    timestamps?: { started_at?: string; completed_at?: string | null },
  ): Promise<void>
  deleteSession(id: string): Promise<void>
  resetResponsesForExperiment(experimentId: string): Promise<void>

  getPlacements(sessionId: string): Promise<Placement[]>
  getPlacementsForSessions(sessionIds: string[]): Promise<Placement[]>
  getPlacement(id: string): Promise<Placement | null>
  savePlacement(placement: Placement): Promise<void>
  savePlacements(placements: Placement[]): Promise<void>
  deletePlacement(id: string): Promise<void>
  deleteAllPlacementsForSession(sessionId: string): Promise<void>

  getParticipantExperiment(experimentId: string): Promise<ParticipantExperimentBundle | null>
  openParticipantSession(experimentId: string, email: string): Promise<ParticipantSessionBundle>
  saveParticipantProgress(
    experimentId: string,
    email: string,
    sessionId: string,
    placements: Placement[],
  ): Promise<ParticipantSessionBundle>
  restartParticipantSession(
    experimentId: string,
    email: string,
    sessionId: string,
  ): Promise<ParticipantSessionBundle>
  completeParticipantSession(
    experimentId: string,
    email: string,
    sessionId: string,
  ): Promise<ParticipantSessionBundle>
}
