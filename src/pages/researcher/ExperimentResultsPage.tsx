import { useState, useMemo } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { useParams } from 'react-router-dom'
import { useExperiment, useCards, useCardSets, useContainers, useSessions, usePlacementsForSessions } from '@/hooks/useStorage'
import {
  aggregateResults,
  sortAggregates,
  type CardAggregate,
  type SortKey,
} from '@/lib/utils/aggregateResults'
import styles from './ExperimentResultsPage.module.css'
import FreeCanvasResults from './FreeCanvasResults'

// ---------------------------------------------------------------------------
// Sort column state
// ---------------------------------------------------------------------------

type SortCol = 'alpha' | 'consensus' | 'strength' | 'top'

function toSortKey(col: SortCol, dir: 'asc' | 'desc'): SortKey {
  if (col === 'alpha') return 'alpha'
  return `${col}_${dir}` as SortKey
}

// ---------------------------------------------------------------------------
// Results header row with clickable sort columns
// ---------------------------------------------------------------------------

function ResultsHeader({
  sortCol,
  sortDir,
  topContainerLabel,
  onSort,
}: {
  sortCol: SortCol
  sortDir: 'asc' | 'desc'
  topContainerLabel: string
  onSort: (col: SortCol) => void
}) {
  function arrow(col: SortCol) {
    if (col !== sortCol) return <span className={styles.headerColIcon}>↕</span>
    return (
      <span className={styles.headerColIcon}>
        {sortDir === 'desc' ? '▼' : '▲'}
      </span>
    )
  }

  const cols: { col: SortCol; label: string }[] = [
    { col: 'alpha', label: 'Card' },
    { col: 'consensus', label: 'Consensus' },
    { col: 'top', label: `In ${topContainerLabel}` },
    { col: 'strength', label: 'Strength' },
  ]

  return (
    <div className={styles.resultsHeader}>
      {cols.map(({ col, label }) => (
        <button
          key={col}
          type="button"
          className={`${styles.headerCol} ${sortCol === col ? styles.headerColActive : ''}`}
          onClick={() => onSort(col)}
        >
          {label}
          {arrow(col)}
        </button>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Individual card result row
// ---------------------------------------------------------------------------

function ConsensusCard({
  aggregate,
  containers,
}: {
  aggregate: CardAggregate
  containers: ReturnType<typeof useContainers>['containers']
}) {
  const sortedContainers = [...containers].sort((a, b) => b.weight - a.weight)

  const consensusContainer = sortedContainers.find(
    c => c.id === aggregate.consensusContainerId
  )
  const consensusIndex = consensusContainer
    ? sortedContainers.indexOf(consensusContainer)
    : 0

  const strengthClass =
    aggregate.consensusStrength === 'strong'
      ? styles.strengthPillStrong
      : aggregate.consensusStrength === 'moderate'
      ? styles.strengthPillModerate
      : styles.strengthPillSplit

  const strengthLabel =
    aggregate.consensusStrength === 'strong'
      ? 'Strong'
      : aggregate.consensusStrength === 'moderate'
      ? 'Moderate'
      : 'Split'

  // Breakdown chips: containers with at least one placement, sorted by count desc
  const breakdownChips = sortedContainers
    .filter(c => (aggregate.countByContainer[c.id] ?? 0) > 0)
    .sort((a, b) => (aggregate.countByContainer[b.id] ?? 0) - (aggregate.countByContainer[a.id] ?? 0))
    .map(c => ({
      label: c.label,
      pct: aggregate.percentByContainer[c.id] ?? 0,
    }))

  return (
    <div className={styles.cardItem}>
      <div className={styles.cardItemMain}>
        <span className={styles.cardLabel}>{aggregate.card.label}</span>
        {aggregate.card.metadata && (
          <span className={styles.cardMeta}>
            {Object.values(aggregate.card.metadata).join(' · ')}
          </span>
        )}
        {breakdownChips.length > 0 && (
          <div className={styles.breakdown}>
            {breakdownChips.map((chip, i) => (
              <span key={chip.label} className={styles.breakdownChip}>
                {chip.label} {chip.pct}%{i < breakdownChips.length - 1 ? ' ·' : ''}
              </span>
            ))}
          </div>
        )}
      </div>
      <div className={styles.cardItemSignals}>
        {consensusContainer ? (
          <span
            className={styles.consensusBadge}
            data-index={Math.min(consensusIndex, 3)}
          >
            {consensusContainer.label}
          </span>
        ) : (
          <span className={styles.noConsensus}>Unplaced</span>
        )}
        <span className={styles.consensusPct}>
          {aggregate.consensusPct}%
        </span>
        <span className={`${styles.strengthPill} ${strengthClass}`}>
          {strengthLabel}
        </span>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Results page
// ---------------------------------------------------------------------------

export default function ExperimentResultsPage() {
  const { experimentId } = useParams<{ experimentId: string }>()
  const { experiment } = useExperiment(experimentId)
  const { cards } = useCards(experimentId)
  const { cardSets } = useCardSets(experimentId)
  const { containers } = useContainers(experimentId)
  const { sessions } = useSessions(experimentId)
  const completedSessionIds = useMemo(
    () => sessions.filter(session => session.status === 'completed').map(session => session.id),
    [sessions],
  )
  const { placements: allPlacements } = usePlacementsForSessions(completedSessionIds)

  const [sortCol, setSortCol] = useState<SortCol>('consensus')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [filterContainerId, setFilterContainerId] = useState<string>('all')
  const [activeSetId, setActiveSetId] = useState<string | null>(null)

  const sortedSets = useMemo(() => [...cardSets].sort((a, b) => a.order - b.order), [cardSets])
  const hasSets = sortedSets.length > 0

  const filteredCards = useMemo(
    () => hasSets && activeSetId !== null
      ? cards.filter(c => c.set_id === activeSetId)
      : cards,
    [cards, hasSets, activeSetId]
  )

  const filteredContainers = containers

  const results = useMemo(
    () => aggregateResults(sessions, allPlacements, filteredContainers, filteredCards),
    [sessions, allPlacements, filteredContainers, filteredCards]
  )
  const canvasResponses = useMemo(
    () => sessions
      .filter(session => session.status === 'completed')
      .map(session => ({
        sessionId: session.id,
        placements: allPlacements.filter(placement => placement.session_id === session.id),
      })),
    [sessions, allPlacements],
  )

  const sortedSortedContainers = useMemo(
    () => [...filteredContainers].sort((a, b) => b.weight - a.weight),
    [filteredContainers]
  )

  const topContainerLabel = sortedSortedContainers[0]?.label ?? 'Top container'

  const effectiveSortKey = useMemo(() => toSortKey(sortCol, sortDir), [sortCol, sortDir])

  const sortedAndFiltered = useMemo(() => {
    let items = sortAggregates(results.cards, effectiveSortKey)
    if (filterContainerId !== 'all') {
      items = items.filter(agg => agg.consensusContainerId === filterContainerId)
    }
    return items
  }, [results.cards, effectiveSortKey, filterContainerId])

  function handleSort(col: SortCol) {
    if (col === sortCol) {
      // Toggle direction on the active column
      setSortDir(d => d === 'desc' ? 'asc' : 'desc')
    } else {
      // New column: default direction (asc for alpha, desc for everything else)
      setSortCol(col)
      setSortDir(col === 'alpha' ? 'asc' : 'desc')
    }
  }

  if (!experiment) return null

  const isContainerMode = experiment.exercise_type === 'container'
  const completed = results.totalCompletedSessions

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h2 className={styles.pageTitle}>Results</h2>
          <p className={styles.pageSubtitle}>
            {completed === 0
              ? 'No completed sessions yet.'
              : `Based on ${completed} completed ${completed === 1 ? 'session' : 'sessions'}.`}
            {' '}Only completed sessions are included.
          </p>
        </div>
      </div>

      {hasSets && isContainerMode && (
        <div className={styles.setTabBar}>
          <button
            type="button"
            className={`${styles.setTab} ${activeSetId === null ? styles.setTabActive : ''}`}
            onClick={() => { setActiveSetId(null); setFilterContainerId('all') }}
          >
            All sets
          </button>
          {sortedSets.map(set => (
            <button
              key={set.id}
              type="button"
              className={`${styles.setTab} ${activeSetId === set.id ? styles.setTabActive : ''}`}
              onClick={() => { setActiveSetId(set.id); setFilterContainerId('all') }}
            >
              {set.name}
            </button>
          ))}
        </div>
      )}

      {completed === 0 ? (
        <div className={styles.empty}>
          <p>Share the participant link to start collecting responses. Results will appear here once sessions are completed.</p>
        </div>
      ) : !isContainerMode ? (
        <FreeCanvasResults
          experiment={experiment}
          cards={cards}
          cardSets={cardSets}
          responses={canvasResponses}
        />
      ) : (
        <>
          {/* Filter control */}
          <div className={styles.controls}>
            <div className={styles.controlGroup}>
              <label htmlFor="filter-select" className={styles.controlLabel}>Filter by consensus container</label>
              <select
                id="filter-select"
                value={filterContainerId}
                onChange={e => setFilterContainerId(e.target.value)}
                className={styles.select}
              >
                <option value="all">All cards</option>
                {sortedSortedContainers.map(c => (
                  <option key={c.id} value={c.id}>
                    Consensus: {c.label}
                  </option>
                ))}
              </select>
            </div>

            {filterContainerId !== 'all' && (
              <Button
                label="Clear filter"
                variant="ghost"
                size="sm"
                onClick={() => setFilterContainerId('all')}
              />
            )}
          </div>

          {sortedAndFiltered.length === 0 ? (
            <p className={styles.noData}>No cards match this filter.</p>
          ) : (
            <div className={styles.resultsWrapper}>
              <ResultsHeader
                sortCol={sortCol}
                sortDir={sortDir}
                topContainerLabel={topContainerLabel}
                onSort={handleSort}
              />
              <div className={styles.cardList}>
                {sortedAndFiltered.map(agg => (
                  <ConsensusCard
                    key={agg.card.id}
                    aggregate={agg}
                    containers={filteredContainers}
                  />
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
