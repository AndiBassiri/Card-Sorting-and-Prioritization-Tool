/**
 * Aggregate results computation for container-mode experiments.
 *
 * Scoring formula:
 *   avgScore = sum(containerWeight × timesPlaced) / totalCompletedSessions
 *
 * Only completed sessions are included.
 */

import type { Card, Container, Session, Placement } from '@/lib/models'

export interface CardAggregate {
  card: Card
  /** Number of completed sessions */
  totalSessions: number
  /** Count of placements per container (keyed by container.id) */
  countByContainer: Record<string, number>
  /** Percentage per container (0–100) */
  percentByContainer: Record<string, number>
  /** Weighted average priority score */
  avgScore: number
  /** Number of times placed in the highest-weight container */
  topPriorityCount: number
  /** Percentage placed in highest-weight container */
  topPriorityPct: number
  /** Average rank within containers (lower = higher priority within bucket) */
  avgRank: number | null
  /**
   * Rank variability: standard deviation of scores across sessions.
   * Higher = more disagreement between participants.
   */
  scoreVariance: number
  /**
   * Container ID where the plurality of participants placed this card.
   * Ties broken by container weight (higher weight wins). Null if 0 total placements.
   */
  consensusContainerId: string | null
  /** Percentage of completed sessions that placed the card in consensusContainerId (0–100). */
  consensusPct: number
  /** Categorical strength derived from consensusPct: strong ≥60%, moderate 40–59%, split <40%. */
  consensusStrength: 'strong' | 'moderate' | 'split'
}

export interface AggregateResults {
  cards: CardAggregate[]
  totalCompletedSessions: number
  containers: Container[]
  /** The container with the highest weight (used for top-priority metrics) */
  topContainer: Container | null
}

export function aggregateResults(
  sessions: Session[],
  allPlacements: Placement[],
  containers: Container[],
  cards: Card[]
): AggregateResults {
  const completedSessions = sessions.filter(s => s.status === 'completed')
  const totalCompleted = completedSessions.length

  const sortedContainers = [...containers].sort((a, b) => b.weight - a.weight)
  const topContainer = sortedContainers[0] ?? null

  const placementsBySession = new Map<string, Placement[]>()
  for (const session of completedSessions) {
    placementsBySession.set(
      session.id,
      allPlacements.filter(p => p.session_id === session.id)
    )
  }

  const cardAggregates: CardAggregate[] = cards.map(card => {
    const countByContainer: Record<string, number> = {}
    const percentByContainer: Record<string, number> = {}
    const sessionScores: number[] = []
    let rankSum = 0
    let rankCount = 0

    for (const container of containers) {
      countByContainer[container.id] = 0
    }

    for (const session of completedSessions) {
      const placements = placementsBySession.get(session.id) ?? []
      const placement = placements.find(p => p.card_id === card.id)

      if (placement?.container_id) {
        countByContainer[placement.container_id] =
          (countByContainer[placement.container_id] ?? 0) + 1

        const container = containers.find(c => c.id === placement.container_id)
        const weight = container?.weight ?? 0
        sessionScores.push(weight)

        if (placement.rank != null) {
          rankSum += placement.rank
          rankCount++
        }
      } else {
        // Unplaced counts as score 0
        sessionScores.push(0)
      }
    }

    // Percentages
    for (const container of containers) {
      percentByContainer[container.id] =
        totalCompleted > 0
          ? Math.round((countByContainer[container.id] / totalCompleted) * 100)
          : 0
    }

    // Weighted average score
    const avgScore =
      totalCompleted > 0
        ? sessionScores.reduce((a, b) => a + b, 0) / totalCompleted
        : 0

    // Score variance (standard deviation)
    const mean = avgScore
    const variance =
      sessionScores.length > 1
        ? sessionScores.reduce((sum, s) => sum + Math.pow(s - mean, 2), 0) /
          sessionScores.length
        : 0
    const scoreVariance = Math.sqrt(variance)

    // Top priority
    const topPriorityCount = topContainer
      ? (countByContainer[topContainer.id] ?? 0)
      : 0
    const topPriorityPct =
      totalCompleted > 0
        ? Math.round((topPriorityCount / totalCompleted) * 100)
        : 0

    // Consensus container: plurality winner, tie-break by container weight (higher wins)
    let consensusContainerId: string | null = null
    let bestCount = 0
    let bestWeight = -1
    for (const container of sortedContainers) {
      const count = countByContainer[container.id] ?? 0
      if (count > bestCount || (count === bestCount && count > 0 && container.weight > bestWeight)) {
        bestCount = count
        bestWeight = container.weight
        consensusContainerId = container.id
      }
    }
    if (bestCount === 0) consensusContainerId = null

    const consensusPct =
      totalCompleted > 0 && consensusContainerId !== null
        ? Math.round((bestCount / totalCompleted) * 100)
        : 0

    const consensusStrength: 'strong' | 'moderate' | 'split' =
      consensusPct >= 60 ? 'strong' : consensusPct >= 40 ? 'moderate' : 'split'

    return {
      card,
      totalSessions: totalCompleted,
      countByContainer,
      percentByContainer,
      avgScore,
      topPriorityCount,
      topPriorityPct,
      avgRank: rankCount > 0 ? rankSum / rankCount : null,
      scoreVariance,
      consensusContainerId,
      consensusPct,
      consensusStrength,
    }
  })

  return {
    cards: cardAggregates,
    totalCompletedSessions: totalCompleted,
    containers: sortedContainers,
    topContainer,
  }
}

export type SortKey =
  | 'alpha'
  | 'consensus_desc'
  | 'consensus_asc'
  | 'strength_desc'
  | 'strength_asc'
  | 'top_desc'
  | 'top_asc'

const STRENGTH_VALUE = { strong: 2, moderate: 1, split: 0 } as const

export function sortAggregates(
  aggregates: CardAggregate[],
  sortKey: SortKey
): CardAggregate[] {
  return [...aggregates].sort((a, b) => {
    switch (sortKey) {
      case 'consensus_desc':
        return b.consensusPct - a.consensusPct
      case 'consensus_asc':
        return a.consensusPct - b.consensusPct
      case 'strength_desc':
        return STRENGTH_VALUE[b.consensusStrength] - STRENGTH_VALUE[a.consensusStrength]
      case 'strength_asc':
        return STRENGTH_VALUE[a.consensusStrength] - STRENGTH_VALUE[b.consensusStrength]
      case 'top_desc':
        return b.topPriorityPct - a.topPriorityPct
      case 'top_asc':
        return a.topPriorityPct - b.topPriorityPct
      case 'alpha':
        return a.card.label.localeCompare(b.card.label)
      default:
        return 0
    }
  })
}
