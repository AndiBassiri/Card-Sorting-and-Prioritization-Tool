import { useParams, useNavigate } from 'react-router-dom'
import { Button } from '@astryxdesign/core/Button'
import { Token } from '@astryxdesign/core/Token'
import { useSession, useCards, useCardSets, useContainers, usePlacements, useExperiment } from '@/hooks/useStorage'
import styles from './SessionDetailPage.module.css'
import FreeCanvasReplay from './FreeCanvasReplay'

const SESSION_COLOR: Record<string, 'green' | 'blue' | 'gray'> = {
  completed: 'green',
  in_progress: 'blue',
  abandoned: 'gray',
}

function maskEmail(email: string): string {
  const [local, domain] = email.split('@')
  if (!domain) return `${local[0]}***`
  return `${local[0]}***@${domain}`
}

function formatDate(iso: string | null): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: 'numeric', minute: '2-digit',
  })
}

function formatDuration(startedAt: string | null, completedAt: string | null): string {
  if (!startedAt || !completedAt) return '—'
  const ms = new Date(completedAt).getTime() - new Date(startedAt).getTime()
  const minutes = Math.floor(ms / 60000)
  const seconds = Math.floor((ms % 60000) / 1000)
  if (minutes === 0) return `${seconds}s`
  return `${minutes}m ${seconds}s`
}

export default function SessionDetailPage() {
  const { experimentId, sessionId } = useParams<{ experimentId: string; sessionId: string }>()
  const navigate = useNavigate()

  const { session } = useSession(sessionId)
  const { experiment } = useExperiment(experimentId)
  const { cards } = useCards(experimentId)
  const { cardSets } = useCardSets(experimentId)
  const { containers } = useContainers(experimentId)
  const { placements } = usePlacements(sessionId)

  if (!session || !experiment) {
    return (
      <div className={styles.page}>
        <p className={styles.notFound}>Session not found.</p>
      </div>
    )
  }

  const cardMap = new Map(cards.map(c => [c.id, c]))
  const sortedContainers = [...containers].sort((a, b) => a.order - b.order)

  // Build container → placed cards (in rank order)
  const cardsByContainer = new Map<string, typeof placements>()
  const unassigned: typeof placements = []

  for (const placement of placements) {
    if (placement.container_id) {
      if (!cardsByContainer.has(placement.container_id)) {
        cardsByContainer.set(placement.container_id, [])
      }
      cardsByContainer.get(placement.container_id)!.push(placement)
    } else {
      unassigned.push(placement)
    }
  }

  // Sort each container's placements by rank
  for (const [, placed] of cardsByContainer) {
    placed.sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0))
  }

  // Cards with no placement record at all are also unassigned
  const placedCardIds = new Set(placements.map(p => p.card_id))
  const neverPlaced = cards.filter(c => !placedCardIds.has(c.id))

  return (
    <div className={styles.page}>
      <Button
        label="← Sessions"
        variant="ghost"
        onClick={() => navigate(`/experiments/${experimentId}/sessions`)}
      />

      {/* Session metadata */}
      <div className={styles.header}>
        <div>
          <h2 className={styles.title}>Session replay</h2>
          <p className={styles.subtitle}>{maskEmail(session.email)}</p>
        </div>
        <Token
          label={session.status.replace('_', ' ')}
          color={SESSION_COLOR[session.status] ?? 'gray'}
          size="sm"
        />
      </div>

      <dl className={styles.meta}>
        <div className={styles.metaRow}>
          <dt>Started</dt><dd>{formatDate(session.started_at)}</dd>
        </div>
        <div className={styles.metaRow}>
          <dt>Completed</dt><dd>{formatDate(session.completed_at)}</dd>
        </div>
        <div className={styles.metaRow}>
          <dt>Duration</dt><dd>{formatDuration(session.started_at, session.completed_at)}</dd>
        </div>
        <div className={styles.metaRow}>
          <dt>Cards placed</dt>
          <dd>{placements.filter(p => experiment.exercise_type === 'free_canvas' ? p.x != null && p.y != null : p.container_id != null).length} of {cards.length}</dd>
        </div>
      </dl>

      {/* Read-only arrangement replay */}
      {experiment.exercise_type === 'free_canvas' ? (
        <FreeCanvasReplay
          experiment={experiment}
          cards={cards}
          cardSets={cardSets}
          placements={placements}
        />
      ) : <div className={styles.replay}>
        {sortedContainers.map(container => {
          const placed = cardsByContainer.get(container.id) ?? []
          return (
            <div key={container.id} className={styles.zone}>
              <div className={styles.zoneHeader}>
                <span className={styles.zoneLabel}>{container.label}</span>
                <span className={styles.zoneCount}>
                  {placed.length}{container.max_cards != null ? ` / ${container.max_cards}` : ''} cards
                </span>
              </div>
              {placed.length === 0 ? (
                <p className={styles.emptyZone}>No cards placed here</p>
              ) : (
                <div className={styles.cardList}>
                  {placed.map((placement, rank) => {
                    const card = cardMap.get(placement.card_id)
                    if (!card) return null
                    return (
                      <div key={placement.id} className={styles.card}>
                        <span className={styles.cardRank}>{rank + 1}</span>
                        <div className={styles.cardBody}>
                          <p className={styles.cardLabel}>{card.label}</p>
                          {card.description && (
                            <p className={styles.cardDesc}>{card.description}</p>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}

        {/* Unassigned */}
        {(unassigned.length > 0 || neverPlaced.length > 0) && (
          <div className={`${styles.zone} ${styles.zoneUnassigned}`}>
            <div className={styles.zoneHeader}>
              <span className={styles.zoneLabel}>Unassigned</span>
              <span className={styles.zoneCount}>
                {unassigned.length + neverPlaced.length} cards
              </span>
            </div>
            <div className={styles.cardList}>
              {[...unassigned.map(p => cardMap.get(p.card_id)), ...neverPlaced]
                .filter(Boolean)
                .map(card => card && (
                  <div key={card.id} className={`${styles.card} ${styles.cardUnassigned}`}>
                    <div className={styles.cardBody}>
                      <p className={styles.cardLabel}>{card.label}</p>
                      {card.description && (
                        <p className={styles.cardDesc}>{card.description}</p>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}
      </div>}
    </div>
  )
}
