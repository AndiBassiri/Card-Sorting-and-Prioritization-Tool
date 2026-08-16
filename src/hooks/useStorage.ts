import { useQuery } from '@tanstack/react-query'
import { storage } from '@/lib/storage'

export const storageQueryKeys = {
  experiments: ['experiments'] as const,
  experiment: (id?: string) => ['experiment', id] as const,
  cardSets: (experimentId?: string) => ['card-sets', experimentId] as const,
  cards: (experimentId?: string) => ['cards', experimentId] as const,
  containers: (experimentId?: string) => ['containers', experimentId] as const,
  sessions: (experimentId?: string) => ['sessions', experimentId] as const,
  session: (id?: string) => ['session', id] as const,
  placements: (sessionId?: string) => ['placements', sessionId] as const,
  placementsForSessions: (sessionIds: string[]) => ['placements-for-sessions', ...sessionIds] as const,
  participantExperiment: (experimentId?: string) => ['participant-experiment', experimentId] as const,
}

export function useExperiments() {
  const query = useQuery({
    queryKey: storageQueryKeys.experiments,
    queryFn: () => storage.getExperiments(),
  })
  return { experiments: query.data ?? [], refresh: query.refetch, isLoading: query.isLoading, error: query.error }
}

export function useExperiment(id: string | undefined) {
  const query = useQuery({
    queryKey: storageQueryKeys.experiment(id),
    queryFn: () => storage.getExperiment(id!),
    enabled: Boolean(id),
  })
  return { experiment: query.data ?? null, refresh: query.refetch, isLoading: query.isLoading, error: query.error }
}

export function useCardSets(experimentId: string | undefined) {
  const query = useQuery({
    queryKey: storageQueryKeys.cardSets(experimentId),
    queryFn: () => storage.getCardSets(experimentId!),
    enabled: Boolean(experimentId),
  })
  return { cardSets: query.data ?? [], refresh: query.refetch, isLoading: query.isLoading, error: query.error }
}

export function useCards(experimentId: string | undefined) {
  const query = useQuery({
    queryKey: storageQueryKeys.cards(experimentId),
    queryFn: () => storage.getCards(experimentId!),
    enabled: Boolean(experimentId),
  })
  return { cards: query.data ?? [], refresh: query.refetch, isLoading: query.isLoading, error: query.error }
}

export function useContainers(experimentId: string | undefined) {
  const query = useQuery({
    queryKey: storageQueryKeys.containers(experimentId),
    queryFn: () => storage.getContainers(experimentId!),
    enabled: Boolean(experimentId),
  })
  return { containers: query.data ?? [], refresh: query.refetch, isLoading: query.isLoading, error: query.error }
}

export function useSessions(experimentId: string | undefined) {
  const query = useQuery({
    queryKey: storageQueryKeys.sessions(experimentId),
    queryFn: () => storage.getSessions(experimentId!),
    enabled: Boolean(experimentId),
    refetchInterval: 15_000,
  })
  return { sessions: query.data ?? [], refresh: query.refetch, isLoading: query.isLoading, error: query.error }
}

export function useSession(id: string | undefined) {
  const query = useQuery({
    queryKey: storageQueryKeys.session(id),
    queryFn: () => storage.getSession(id!),
    enabled: Boolean(id),
  })
  return { session: query.data ?? null, refresh: query.refetch, isLoading: query.isLoading, error: query.error }
}

export function usePlacements(sessionId: string | undefined) {
  const query = useQuery({
    queryKey: storageQueryKeys.placements(sessionId),
    queryFn: () => storage.getPlacements(sessionId!),
    enabled: Boolean(sessionId),
  })
  return { placements: query.data ?? [], refresh: query.refetch, isLoading: query.isLoading, error: query.error }
}

export function usePlacementsForSessions(sessionIds: string[]) {
  const stableIds = [...sessionIds].sort()
  const query = useQuery({
    queryKey: storageQueryKeys.placementsForSessions(stableIds),
    queryFn: () => storage.getPlacementsForSessions(stableIds),
    enabled: stableIds.length > 0,
  })
  return { placements: query.data ?? [], refresh: query.refetch, isLoading: query.isLoading, error: query.error }
}

export function useParticipantExperiment(experimentId: string | undefined) {
  const query = useQuery({
    queryKey: storageQueryKeys.participantExperiment(experimentId),
    queryFn: () => storage.getParticipantExperiment(experimentId!),
    enabled: Boolean(experimentId),
    retry: false,
  })
  return { bundle: query.data ?? null, refresh: query.refetch, isLoading: query.isLoading, error: query.error }
}
