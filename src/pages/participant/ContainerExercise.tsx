import { useState, useCallback, useRef, useEffect } from 'react'
import { Button } from '@astryxdesign/core/Button'
import type { Card, Container, Placement } from '@/lib/models'
import styles from './ContainerExercise.module.css'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** Which container a card is in (null = back in the left list) */
type PlacementMap = Map<string, { containerId: string; rank: number }>

export interface ContainerPlacementDraft {
  card_id: string
  container_id: string | null
  rank: number | null
}

interface ContainerExerciseProps {
  cards: Card[]
  containers: Container[]
  initialPlacements: Placement[]
  onSave: (placements: ContainerPlacementDraft[]) => void | Promise<void>
  onSetComplete: (placements: ContainerPlacementDraft[]) => void | Promise<void>
}

// ---------------------------------------------------------------------------
// Build initial placement map from persisted data
// ---------------------------------------------------------------------------

function buildPlacementMap(
  placements: Placement[]
): PlacementMap {
  const map: PlacementMap = new Map()
  for (const p of placements) {
    if (p.container_id != null && p.rank != null) {
      map.set(p.card_id, { containerId: p.container_id, rank: p.rank })
    }
  }
  return map
}

// ---------------------------------------------------------------------------
// Drag state — tracked via a ref so pointer handlers stay stable
// ---------------------------------------------------------------------------

interface DragInfo {
  cardId: string
  /** Where the card came from so we can restore on cancel */
  sourceContainerId: string | null
  sourceRank: number | null
  /** Ghost element positioned under cursor */
  ghost: HTMLElement
  pointerId: number
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export default function ContainerExercise({
  cards,
  containers,
  initialPlacements,
  onSave,
  onSetComplete,
}: ContainerExerciseProps) {
  const sortedContainers = [...containers].sort((a, b) => a.order - b.order)
  const cardMap = new Map(cards.map(c => [c.id, c]))

  // Placement state: cardId → { containerId, rank }
  // Filter to only the cards passed in so prior-set placements don't bleed through.
  const cardIdSet = new Set(cards.map(c => c.id))
  const [placements, setPlacements] = useState<PlacementMap>(() => {
    const existing = initialPlacements.filter(p => cardIdSet.has(p.card_id))
    return buildPlacementMap(existing)
  })

  // Which card is being dragged (for visual state)
  const [draggingCardId, setDraggingCardId] = useState<string | null>(null)
  // Which container is the drag hovering over
  const [hoverContainerId, setHoverContainerId] = useState<string | null>(null)
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [isCompleting, setIsCompleting] = useState(false)

  const dragRef = useRef<DragInfo | null>(null)
  const containerRefs = useRef<Map<string, HTMLElement>>(new Map())
  const listRef = useRef<HTMLElement | null>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // ---- Derived state -----------------------------------------------------

  /** Cards in the left list (not placed anywhere) */
  const unassignedCards = cards
    .filter(c => !placements.has(c.id))
    .sort((a, b) => a.order - b.order)

  /** Cards in a given container, sorted by rank */
  function getContainerCards(containerId: string): Card[] {
    const placed: Array<{ card: Card; rank: number }> = []
    for (const [cardId, info] of placements) {
      if (info.containerId === containerId) {
        const card = cardMap.get(cardId)
        if (card) placed.push({ card, rank: info.rank })
      }
    }
    return placed.sort((a, b) => a.rank - b.rank).map(p => p.card)
  }

  /** Capacity is a maximum; completion means every active-set card is placed. */
  const allCardsPlaced = cards.length > 0 && placements.size === cards.length

  // ---- Autosave ----------------------------------------------------------
  const persistPlacements = useCallback(
    async (map: PlacementMap) => {
      const drafts = cards.map(card => {
        const info = map.get(card.id)
        return {
          card_id: card.id,
          container_id: info?.containerId ?? null,
          rank: info?.rank ?? null,
        }
      })
      setSaveStatus('saving')
      try {
        await onSave(drafts)
        setSaveStatus('saved')
      } catch (error) {
        setSaveStatus('error')
        throw error
      }
    },
    [cards, onSave]
  )

  function createDrafts(map: PlacementMap): ContainerPlacementDraft[] {
    return cards.map(card => {
      const info = map.get(card.id)
      return {
        card_id: card.id,
        container_id: info?.containerId ?? null,
        rank: info?.rank ?? null,
      }
    })
  }

  async function completeSet() {
    if (!allCardsPlaced) return
    if (debounceRef.current) clearTimeout(debounceRef.current)
    const drafts = createDrafts(placements)
    setIsCompleting(true)
    setSaveStatus('saving')
    try {
      await onSave(drafts)
      await onSetComplete(drafts)
      setSaveStatus('saved')
    } catch {
      setSaveStatus('error')
    } finally {
      setIsCompleting(false)
    }
  }

  const scheduleSave = useCallback(
    (map: PlacementMap) => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
      debounceRef.current = setTimeout(() => { void persistPlacements(map).catch(() => undefined) }, 600)
    },
    [persistPlacements]
  )

  useEffect(() => () => { if (debounceRef.current) clearTimeout(debounceRef.current) }, [])

  // ---- Hit-test: which container is the pointer over? -------------------
  function getContainerAtPoint(x: number, y: number): string | null {
    for (const [id, el] of containerRefs.current) {
      const rect = el.getBoundingClientRect()
      if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
        return id
      }
    }
    // Check if hovering the left list (to return card)
    if (listRef.current) {
      const rect = listRef.current.getBoundingClientRect()
      if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
        return 'unassigned'
      }
    }
    return null
  }

  // ---- Drag start (from list or from container) -------------------------
  function startDrag(
    e: React.PointerEvent,
    cardId: string,
    sourceContainerId: string | null,
    sourceRank: number | null
  ) {
    e.preventDefault()
    e.currentTarget.releasePointerCapture(e.pointerId)

    const card = cardMap.get(cardId)
    if (!card) return

    // Create ghost
    const ghost = document.createElement('div')
    ghost.className = 'cardsorting-ghost'
    ghost.innerHTML = `<p style="font-size:14px;font-weight:600;color:#1f2328;margin:0;line-height:1.3">${card.label}</p>${card.description ? `<p style="font-size:12px;color:#57606a;margin:4px 0 0;line-height:1.5">${card.description}</p>` : ''}`
    ghost.style.left = `${e.clientX - 88}px`
    ghost.style.top = `${e.clientY - 30}px`
    document.body.appendChild(ghost)

    dragRef.current = {
      cardId,
      sourceContainerId,
      sourceRank,
      ghost,
      pointerId: e.pointerId,
    }

    setDraggingCardId(cardId)

    // Remove card from its current location immediately (visual)
    setPlacements(prev => {
      const next = new Map(prev)
      next.delete(cardId)
      return next
    })
  }

  // ---- Global pointer move / up (attached to window) --------------------
  useEffect(() => {
    function onMove(e: PointerEvent) {
      const drag = dragRef.current
      if (!drag) return

      drag.ghost.style.left = `${e.clientX - 88}px`
      drag.ghost.style.top = `${e.clientY - 30}px`

      const over = getContainerAtPoint(e.clientX, e.clientY)
      setHoverContainerId(over === 'unassigned' ? null : over)
    }

    function onUp(e: PointerEvent) {
      const drag = dragRef.current
      if (!drag) return

      drag.ghost.remove()
      dragRef.current = null
      setDraggingCardId(null)
      setHoverContainerId(null)

      const targetId = getContainerAtPoint(e.clientX, e.clientY)

      if (!targetId || targetId === 'unassigned') {
        // Return to unassigned list — just leave it out of the map (already removed in startDrag)
        setPlacements(prev => {
          const next = new Map(prev)
          scheduleSave(next)
          return next
        })
        return
      }

      // Drop into a container
      const container = sortedContainers.find(c => c.id === targetId)
      if (!container) return

      setPlacements(prev => {
        const currentInContainer = [...prev.values()].filter(p => p.containerId === targetId)

        // Capacity check
        if (container.max_cards != null && currentInContainer.length >= container.max_cards) {
          // Full — snap back to source
          const next = new Map(prev)
          if (drag.sourceContainerId) {
            next.set(drag.cardId, { containerId: drag.sourceContainerId, rank: drag.sourceRank ?? currentInContainer.length })
          }
          // (if source was unassigned, card just stays unassigned — already not in map)
          return next
        }

        const next = new Map(prev)
        next.set(drag.cardId, {
          containerId: targetId,
          rank: currentInContainer.length, // append at end
        })
        scheduleSave(next)
        return next
      })
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
  }, [sortedContainers, scheduleSave]) // eslint-disable-line react-hooks/exhaustive-deps

  // ---- Remove card from container (back to list) -------------------------
  function removeFromContainer(cardId: string) {
    setPlacements(prev => {
      const next = new Map(prev)
      next.delete(cardId)
      scheduleSave(next)
      return next
    })
  }

  // ---- Render ------------------------------------------------------------
  return (
    <div className={styles.exercise}>
      {/* Status banner — shown when all containers are full */}
      {allCardsPlaced && (
        <div className={styles.doneBanner} role="status">
          <span>✓ All cards are placed. Continue when you are ready.</span>
          <Button label="Continue →" variant="primary" size="sm" onClick={completeSet} isLoading={isCompleting} isDisabled={isCompleting} />
        </div>
      )}
      {saveStatus === 'error' && (
        <div className={styles.doneBanner} role="alert">
          Your changes could not be saved. Check your connection and try again.
        </div>
      )}

      {/* Layout: left list + right grid */}
      <div className={styles.body}>
        {/* Left: card list */}
        <aside
          className={styles.cardList}
          ref={el => { listRef.current = el }}
        >
          <div className={styles.cardListHeader}>
            <span className={styles.cardListTitle}>Cards</span>
            <span className={styles.cardListCount}>{unassignedCards.length} remaining</span>
          </div>
          <div className={styles.cardListScroll}>
            {unassignedCards.length === 0 ? (
              <p className={styles.listEmpty}>All cards placed</p>
            ) : (
              unassignedCards.map(card => (
                <div
                  key={card.id}
                  className={`${styles.card} ${draggingCardId === card.id ? styles.cardDragging : ''}`}
                  onPointerDown={e => startDrag(e, card.id, null, null)}
                >
                  <p className={styles.cardLabel}>{card.label}</p>
                  {card.description && (
                    <p className={styles.cardDesc}>{card.description}</p>
                  )}
                </div>
              ))
            )}
          </div>
        </aside>

        {/* Right: container grid */}
        <div className={styles.containerGrid}>
          {sortedContainers.map(container => {
            const containerCards = getContainerCards(container.id)
            const count = containerCards.length
            const max = container.max_cards
            const isFull = max != null && count >= max
            const isHovered = hoverContainerId === container.id && !isFull

            return (
              <div
                key={container.id}
                className={`${styles.zone} ${isFull ? styles.zoneFull : ''} ${isHovered ? styles.zoneHover : ''}`}
                ref={el => {
                  if (el) containerRefs.current.set(container.id, el)
                  else containerRefs.current.delete(container.id)
                }}
              >
                {/* Zone header */}
                <div className={styles.zoneHeader}>
                  <div>
                    <span className={styles.zoneLabel}>{container.label}</span>
                    {container.description && (
                      <span className={styles.zoneDesc}>{container.description}</span>
                    )}
                  </div>
                  <span className={`${styles.zoneCapacity} ${isFull ? styles.zoneCapacityFull : ''}`}>
                    {count}{max != null ? ` / ${max}` : ''}
                  </span>
                </div>

                {/* Placed cards */}
                <div className={styles.zonecards}>
                  {containerCards.map(card => (
                    <div
                      key={card.id}
                      className={`${styles.placedCard} ${draggingCardId === card.id ? styles.cardDragging : ''}`}
                      onPointerDown={e => {
                        const info = placements.get(card.id)
                        startDrag(e, card.id, container.id, info?.rank ?? null)
                      }}
                    >
                      <div className={styles.placedCardContent}>
                        <p className={styles.cardLabel}>{card.label}</p>
                        {card.description && (
                          <p className={styles.cardDesc}>{card.description}</p>
                        )}
                      </div>
                      <Button
                        label={`Remove ${card.label}`}
                        isIconOnly
                        variant="ghost"
                        size="sm"
                        onPointerDown={(e: React.PointerEvent) => e.stopPropagation()}
                        onClick={() => removeFromContainer(card.id)}
                      >
                        ✕
                      </Button>
                    </div>
                  ))}

                  {/* Empty drop hint */}
                  {count === 0 && (
                    <p className={styles.dropHint}>
                      {isHovered ? 'Drop here' : 'Drag cards here'}
                    </p>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
