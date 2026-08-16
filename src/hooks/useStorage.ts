/**
 * React hooks wrapping the storage adapter.
 *
 * Each hook uses a simple `useState` + manual refresh pattern. Because
 * localStorage doesn't emit React events, mutations go through a returned
 * `refresh()` callback that callers use after writes. This keeps the hooks
 * simple without requiring a pub/sub system.
 *
 * For cross-component reactivity, Zustand is used in later sub-tasks where
 * needed. These hooks cover local, single-component data needs.
 */

import { useState, useEffect, useCallback } from 'react'
import { storage } from '@/lib/storage'
import type { Experiment, Card, CardSet, Container, Session, Placement } from '@/lib/models'

// ---------------------------------------------------------------------------
// useExperiments — all experiments
// ---------------------------------------------------------------------------

export function useExperiments() {
  const [experiments, setExperiments] = useState<Experiment[]>(() =>
    storage.getExperiments()
  )

  const refresh = useCallback(() => {
    setExperiments(storage.getExperiments())
  }, [])

  return { experiments, refresh }
}

// ---------------------------------------------------------------------------
// useExperiment — single experiment by id
// ---------------------------------------------------------------------------

export function useExperiment(id: string | undefined) {
  const [experiment, setExperiment] = useState<Experiment | null>(() =>
    id ? storage.getExperiment(id) : null
  )

  const refresh = useCallback(() => {
    setExperiment(id ? storage.getExperiment(id) : null)
  }, [id])

  useEffect(() => {
    refresh()
  }, [refresh])

  return { experiment, refresh }
}

// ---------------------------------------------------------------------------
// useCardSets — card sets for an experiment
// ---------------------------------------------------------------------------

export function useCardSets(experimentId: string | undefined) {
  const [cardSets, setCardSets] = useState<CardSet[]>(() =>
    experimentId ? storage.getCardSets(experimentId) : []
  )

  const refresh = useCallback(() => {
    setCardSets(experimentId ? storage.getCardSets(experimentId) : [])
  }, [experimentId])

  useEffect(() => {
    refresh()
  }, [refresh])

  return { cardSets, refresh }
}

// ---------------------------------------------------------------------------
// useCards — cards for an experiment
// ---------------------------------------------------------------------------

export function useCards(experimentId: string | undefined) {
  const [cards, setCards] = useState<Card[]>(() =>
    experimentId ? storage.getCards(experimentId) : []
  )

  const refresh = useCallback(() => {
    setCards(experimentId ? storage.getCards(experimentId) : [])
  }, [experimentId])

  useEffect(() => {
    refresh()
  }, [refresh])

  return { cards, refresh }
}

// ---------------------------------------------------------------------------
// useContainers — containers for an experiment
// ---------------------------------------------------------------------------

export function useContainers(experimentId: string | undefined) {
  const [containers, setContainers] = useState<Container[]>(() =>
    experimentId ? storage.getContainers(experimentId) : []
  )

  const refresh = useCallback(() => {
    setContainers(experimentId ? storage.getContainers(experimentId) : [])
  }, [experimentId])

  useEffect(() => {
    refresh()
  }, [refresh])

  return { containers, refresh }
}

// ---------------------------------------------------------------------------
// useSessions — sessions for an experiment
// ---------------------------------------------------------------------------

export function useSessions(experimentId: string | undefined) {
  const [sessions, setSessions] = useState<Session[]>(() =>
    experimentId ? storage.getSessions(experimentId) : []
  )

  const refresh = useCallback(() => {
    setSessions(experimentId ? storage.getSessions(experimentId) : [])
  }, [experimentId])

  useEffect(() => {
    refresh()
  }, [refresh])

  return { sessions, refresh }
}

// ---------------------------------------------------------------------------
// useSession — single session by id
// ---------------------------------------------------------------------------

export function useSession(id: string | undefined) {
  const [session, setSession] = useState<Session | null>(() =>
    id ? storage.getSession(id) : null
  )

  const refresh = useCallback(() => {
    setSession(id ? storage.getSession(id) : null)
  }, [id])

  useEffect(() => {
    refresh()
  }, [refresh])

  return { session, refresh }
}

// ---------------------------------------------------------------------------
// usePlacements — placements for a session
// ---------------------------------------------------------------------------

export function usePlacements(sessionId: string | undefined) {
  const [placements, setPlacements] = useState<Placement[]>(() =>
    sessionId ? storage.getPlacements(sessionId) : []
  )

  const refresh = useCallback(() => {
    setPlacements(sessionId ? storage.getPlacements(sessionId) : [])
  }, [sessionId])

  useEffect(() => {
    refresh()
  }, [refresh])

  return { placements, refresh }
}
