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
import { supabase } from '@/lib/supabase/client'
import type {
  ParticipantExperimentBundle,
  ParticipantSessionBundle,
  StorageAdapter,
} from './types'

function fail(error: { message: string } | null): void {
  if (error) throw new Error(error.message)
}

function normalizeExperiment(value: Experiment): Experiment {
  return { ...value, canvas_config: value.canvas_config ?? null }
}

function normalizePlacement(value: Placement): Placement {
  return { ...value, x: value.x ?? null, y: value.y ?? null }
}

export class SupabaseStorageAdapter implements StorageAdapter {
  async getExperiments(): Promise<Experiment[]> {
    const { data, error } = await supabase.from('experiments').select('*').order('updated_at', { ascending: false })
    fail(error)
    return ((data ?? []) as Experiment[]).map(normalizeExperiment)
  }

  async getExperiment(id: string): Promise<Experiment | null> {
    const { data, error } = await supabase.from('experiments').select('*').eq('id', id).maybeSingle()
    fail(error)
    return data ? normalizeExperiment(data as Experiment) : null
  }

  async saveExperiment(experiment: Experiment): Promise<void> {
    const { error } = await supabase.from('experiments').upsert(experiment)
    fail(error)
  }

  async deleteExperiment(id: string): Promise<void> {
    const { error } = await supabase.from('experiments').delete().eq('id', id)
    fail(error)
  }

  async setExperimentStatus(id: string, status: ExperimentStatus): Promise<void> {
    const { error } = await supabase
      .from('experiments')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', id)
    fail(error)
  }

  async getCardSets(experimentId: string): Promise<CardSet[]> {
    const { data, error } = await supabase.from('card_sets').select('*').eq('experiment_id', experimentId).order('order')
    fail(error)
    return (data ?? []) as CardSet[]
  }

  async saveCardSet(set: CardSet): Promise<void> {
    const { error } = await supabase.from('card_sets').upsert(set)
    fail(error)
  }

  async deleteCardSet(id: string, _experimentId: string): Promise<void> {
    const { error } = await supabase.from('card_sets').delete().eq('id', id)
    fail(error)
  }

  async getCards(experimentId: string): Promise<Card[]> {
    const { data, error } = await supabase.from('cards').select('*').eq('experiment_id', experimentId).order('order')
    fail(error)
    return (data ?? []) as Card[]
  }

  async getCard(id: string): Promise<Card | null> {
    const { data, error } = await supabase.from('cards').select('*').eq('id', id).maybeSingle()
    fail(error)
    return (data as Card | null) ?? null
  }

  async saveCard(card: Card): Promise<void> {
    const { error } = await supabase.from('cards').upsert(card)
    fail(error)
  }

  async saveCards(cards: Card[]): Promise<void> {
    if (cards.length === 0) return
    const { error } = await supabase.from('cards').upsert(cards)
    fail(error)
  }

  async deleteCard(id: string): Promise<void> {
    const { error } = await supabase.from('cards').delete().eq('id', id)
    fail(error)
  }

  async deleteCardsForExperiment(experimentId: string): Promise<void> {
    const { error } = await supabase.from('cards').delete().eq('experiment_id', experimentId)
    fail(error)
  }

  async getContainers(experimentId: string): Promise<Container[]> {
    const { data, error } = await supabase.from('containers').select('*').eq('experiment_id', experimentId).order('order')
    fail(error)
    return (data ?? []) as Container[]
  }

  async getContainer(id: string): Promise<Container | null> {
    const { data, error } = await supabase.from('containers').select('*').eq('id', id).maybeSingle()
    fail(error)
    return (data as Container | null) ?? null
  }

  async saveContainer(container: Container): Promise<void> {
    const { error } = await supabase.from('containers').upsert(container)
    fail(error)
  }

  async saveContainers(containers: Container[]): Promise<void> {
    if (containers.length === 0) return
    const { error } = await supabase.from('containers').upsert(containers)
    fail(error)
  }

  async deleteContainer(id: string): Promise<void> {
    const { error } = await supabase.from('containers').delete().eq('id', id)
    fail(error)
  }

  async deleteContainersForExperiment(experimentId: string): Promise<void> {
    const { error } = await supabase.from('containers').delete().eq('experiment_id', experimentId)
    fail(error)
  }

  async getSessions(experimentId: string): Promise<Session[]> {
    const { data, error } = await supabase.from('sessions').select('*').eq('experiment_id', experimentId).order('created_at', { ascending: false })
    fail(error)
    return (data ?? []) as Session[]
  }

  async getSession(id: string): Promise<Session | null> {
    const { data, error } = await supabase.from('sessions').select('*').eq('id', id).maybeSingle()
    fail(error)
    return (data as Session | null) ?? null
  }

  async getSessionByEmail(experimentId: string, email: string): Promise<Session | null> {
    const { data, error } = await supabase
      .from('sessions')
      .select('*')
      .eq('experiment_id', experimentId)
      .eq('email', email.trim().toLowerCase())
      .maybeSingle()
    fail(error)
    return (data as Session | null) ?? null
  }

  async upsertSessionForEmail(experimentId: string, email: string): Promise<Session> {
    const bundle = await this.openParticipantSession(experimentId, email)
    return bundle.session
  }

  async saveSession(session: Session): Promise<void> {
    const { error } = await supabase.from('sessions').upsert(session)
    fail(error)
  }

  async updateSessionStatus(
    id: string,
    status: SessionStatus,
    timestamps?: { started_at?: string; completed_at?: string | null },
  ): Promise<void> {
    const { error } = await supabase.from('sessions').update({ status, ...timestamps }).eq('id', id)
    fail(error)
  }

  async deleteSession(id: string): Promise<void> {
    const { error } = await supabase.from('sessions').delete().eq('id', id)
    fail(error)
  }

  async resetResponsesForExperiment(experimentId: string): Promise<void> {
    const { error } = await supabase.rpc('reset_experiment_responses', { p_experiment_id: experimentId })
    fail(error)
  }

  async getPlacements(sessionId: string): Promise<Placement[]> {
    const { data, error } = await supabase.from('placements').select('*').eq('session_id', sessionId)
    fail(error)
    return ((data ?? []) as Placement[]).map(normalizePlacement)
  }

  async getPlacementsForSessions(sessionIds: string[]): Promise<Placement[]> {
    if (sessionIds.length === 0) return []
    const { data, error } = await supabase.from('placements').select('*').in('session_id', sessionIds)
    fail(error)
    return ((data ?? []) as Placement[]).map(normalizePlacement)
  }

  async getPlacement(id: string): Promise<Placement | null> {
    const { data, error } = await supabase.from('placements').select('*').eq('id', id).maybeSingle()
    fail(error)
    return data ? normalizePlacement(data as Placement) : null
  }

  async savePlacement(placement: Placement): Promise<void> {
    const { error } = await supabase.from('placements').upsert(placement)
    fail(error)
  }

  async savePlacements(placements: Placement[]): Promise<void> {
    if (placements.length === 0) return
    const { error } = await supabase.from('placements').upsert(placements, { onConflict: 'session_id,card_id' })
    fail(error)
  }

  async deletePlacement(id: string): Promise<void> {
    const { error } = await supabase.from('placements').delete().eq('id', id)
    fail(error)
  }

  async deleteAllPlacementsForSession(sessionId: string): Promise<void> {
    const { error } = await supabase.from('placements').delete().eq('session_id', sessionId)
    fail(error)
  }

  async getParticipantExperiment(experimentId: string): Promise<ParticipantExperimentBundle | null> {
    const { data, error } = await supabase.rpc('get_participant_experiment', { p_experiment_id: experimentId })
    fail(error)
    if (!data) return null
    const bundle = data as ParticipantExperimentBundle
    return { ...bundle, experiment: normalizeExperiment(bundle.experiment) }
  }

  async openParticipantSession(experimentId: string, email: string): Promise<ParticipantSessionBundle> {
    const { data, error } = await supabase.rpc('open_participant_session', {
      p_experiment_id: experimentId,
      p_email: email.trim().toLowerCase(),
    })
    fail(error)
    const bundle = data as ParticipantSessionBundle
    return { ...bundle, placements: (bundle.placements ?? []).map(normalizePlacement) }
  }

  async saveParticipantProgress(
    _experimentId: string,
    email: string,
    sessionId: string,
    placements: Placement[],
  ): Promise<ParticipantSessionBundle> {
    const { data, error } = await supabase.rpc('save_participant_progress', {
      p_email: email.trim().toLowerCase(),
      p_session_id: sessionId,
      p_placements: placements,
    })
    fail(error)
    const bundle = data as ParticipantSessionBundle
    return { ...bundle, placements: (bundle.placements ?? []).map(normalizePlacement) }
  }

  async restartParticipantSession(
    _experimentId: string,
    email: string,
    sessionId: string,
  ): Promise<ParticipantSessionBundle> {
    const { data, error } = await supabase.rpc('restart_participant_session', {
      p_email: email.trim().toLowerCase(),
      p_session_id: sessionId,
    })
    fail(error)
    const bundle = data as ParticipantSessionBundle
    return { ...bundle, placements: (bundle.placements ?? []).map(normalizePlacement) }
  }

  async completeParticipantSession(
    _experimentId: string,
    email: string,
    sessionId: string,
  ): Promise<ParticipantSessionBundle> {
    const { data, error } = await supabase.rpc('complete_participant_session', {
      p_email: email.trim().toLowerCase(),
      p_session_id: sessionId,
    })
    fail(error)
    const bundle = data as ParticipantSessionBundle
    return { ...bundle, placements: (bundle.placements ?? []).map(normalizePlacement) }
  }
}
