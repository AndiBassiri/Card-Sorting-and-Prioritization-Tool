import { useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { v4 as uuidv4 } from 'uuid'
import { storage } from '@/lib/storage'
import { useCards, useCardSets, useSessions } from '@/hooks/useStorage'
import type { Card, CardSet } from '@/lib/models'
import { Button } from '@astryxdesign/core/Button'
import { TextInput } from '@astryxdesign/core/TextInput'
import { TextArea } from '@astryxdesign/core/TextArea'
import ConfirmModal from '@/components/ConfirmModal'
import styles from './ExperimentCardsPage.module.css'

// ---------------------------------------------------------------------------
// Inline card editor row
// ---------------------------------------------------------------------------

function CardRow({
  card,
  index,
  onSave,
  onDelete,
}: {
  card: Card
  index: number
  onSave: (updated: Card) => void
  onDelete: (id: string) => void
}) {
  const [editing, setEditing] = useState(false)
  const [label, setLabel] = useState(card.label)
  const [description, setDescription] = useState(card.description ?? '')

  function handleSave() {
    if (!label.trim()) return
    onSave({ ...card, label: label.trim(), description: description.trim() || null })
    setEditing(false)
  }

  function handleCancel() {
    setLabel(card.label)
    setDescription(card.description ?? '')
    setEditing(false)
  }

  if (editing) {
    return (
      <div className={`${styles.card} ${styles.cardEditing}`}>
        <span className={styles.index}>{index + 1}</span>
        <div className={styles.cardBody}>
          <TextInput
            label="Card label"
            isLabelHidden
            value={label}
            onChange={setLabel}
            placeholder="Card label"
            hasAutoFocus
            width="100%"
          />
          <TextArea
            label="Description"
            isLabelHidden
            value={description}
            onChange={setDescription}
            placeholder="Description (optional)"
            rows={2}
            width="100%"
          />
          <div className={styles.editActions}>
            <Button label="Save" variant="primary" size="sm" onClick={handleSave} isDisabled={!label.trim()} />
            <Button label="Cancel" variant="ghost" size="sm" onClick={handleCancel} />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={styles.card}>
      <span className={styles.index}>{index + 1}</span>
      <div className={styles.cardBody}>
        <p className={styles.label}>{card.label}</p>
        {card.description && <p className={styles.description}>{card.description}</p>}
        {card.metadata && Object.keys(card.metadata).length > 0 && (
          <div className={styles.metaTags}>
            {Object.entries(card.metadata).map(([k, v]) => (
              <span key={k} className={styles.metaTag}>{k}: {v}</span>
            ))}
          </div>
        )}
      </div>
      <div className={styles.cardActions}>
        <Button label="Edit" variant="ghost" size="sm" onClick={() => setEditing(true)} aria-label={`Edit ${card.label}`} />
        <Button label="Delete" variant="destructive" size="sm" onClick={() => onDelete(card.id)} aria-label={`Delete ${card.label}`} />
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Add card form
// ---------------------------------------------------------------------------

function AddCardForm({
  experimentId,
  setId,
  nextOrder,
  onAdd,
}: {
  experimentId: string
  setId: string | null
  nextOrder: number
  onAdd: (card: Card) => void
}) {
  const [label, setLabel] = useState('')
  const [description, setDescription] = useState('')
  const [open, setOpen] = useState(false)

  function handleAdd() {
    if (!label.trim()) return
    const now = new Date().toISOString()
    onAdd({
      id: uuidv4(),
      experiment_id: experimentId,
      set_id: setId,
      label: label.trim(),
      description: description.trim() || null,
      metadata: null,
      order: nextOrder,
      created_at: now,
    })
    setLabel('')
    setDescription('')
    // Keep form open so researcher can add multiple
  }

  if (!open) {
    return (
      <Button label="+ Add card manually" variant="ghost" onClick={() => setOpen(true)} />
    )
  }

  return (
    <div className={styles.addCardForm}>
      <h3 className={styles.addCardTitle}>Add card</h3>
      <div className={styles.addCardFields}>
        <TextInput
          label="Card label"
          isLabelHidden
          value={label}
          onChange={setLabel}
          placeholder="Card label (required)"
          hasAutoFocus
          width="100%"
        />
        <TextArea
          label="Description"
          isLabelHidden
          value={description}
          onChange={setDescription}
          placeholder="Description (optional)"
          rows={2}
          width="100%"
        />
      </div>
      <div className={styles.editActions}>
        <Button label="Add card" variant="primary" size="sm" onClick={handleAdd} isDisabled={!label.trim()} />
        <Button label="Cancel" variant="ghost" size="sm" onClick={() => { setOpen(false); setLabel(''); setDescription('') }} />
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Set tabs bar
// ---------------------------------------------------------------------------

function SetTabBar({
  sets,
  activeSetId,
  onSelect,
  onCreateSet,
  onDeleteSet,
  onUpdateSet,
}: {
  sets: CardSet[]
  activeSetId: string | null
  onSelect: (id: string | null) => void
  onCreateSet: (name: string) => void
  onDeleteSet: (set: CardSet) => void
  onUpdateSet: (set: CardSet) => void
}) {
  const [creatingSet, setCreatingSet] = useState(false)
  const [newSetName, setNewSetName] = useState('')
  const [pendingDelete, setPendingDelete] = useState<CardSet | null>(null)

  function handleCreate() {
    const name = newSetName.trim()
    if (!name) return
    onCreateSet(name)
    setNewSetName('')
    setCreatingSet(false)
  }

  const activeSet = activeSetId !== null ? sets.find(s => s.id === activeSetId) ?? null : null

  return (
    <>
      <div className={styles.setTabBar}>
        <button
          type="button"
          className={`${styles.setTab} ${activeSetId === null ? styles.setTabActive : ''}`}
          onClick={() => onSelect(null)}
        >
          All cards
        </button>
        {[...sets].sort((a, b) => a.order - b.order).map(set => (
          <span key={set.id} className={styles.setTabWrapper}>
            <button
              type="button"
              className={`${styles.setTab} ${activeSetId === set.id ? styles.setTabActive : ''}`}
              onClick={() => onSelect(set.id)}
            >
              {set.name}
            </button>
            <button
              type="button"
              className={styles.setTabDelete}
              onClick={() => setPendingDelete(set)}
              aria-label={`Delete set ${set.name}`}
            >
              ✕
            </button>
          </span>
        ))}
        {pendingDelete && (
          <ConfirmModal
            title={`Delete "${pendingDelete.name}"?`}
            message="All cards in this set will be unassigned. This cannot be undone."
            confirmLabel="Delete set"
            onConfirm={() => { onDeleteSet(pendingDelete); setPendingDelete(null) }}
            onCancel={() => setPendingDelete(null)}
          />
        )}
        {creatingSet ? (
          <span className={styles.setTabNewForm}>
            <TextInput
              label="Set name"
              isLabelHidden
              value={newSetName}
              onChange={setNewSetName}
              placeholder="Set name"
              hasAutoFocus
              size="sm"
            />
            <Button label="Add" variant="primary" size="sm" onClick={handleCreate} isDisabled={!newSetName.trim()} />
            <Button label="Cancel" variant="ghost" size="sm" onClick={() => { setCreatingSet(false); setNewSetName('') }} />
          </span>
        ) : (
          <Button label="+ New set" variant="ghost" size="sm" onClick={() => setCreatingSet(true)} />
        )}
      </div>
      {activeSet && (
        <SetDescriptionEditor set={activeSet} onSave={onUpdateSet} />
      )}
    </>
  )
}

// ---------------------------------------------------------------------------
// Set description inline editor
// ---------------------------------------------------------------------------

function SetDescriptionEditor({
  set,
  onSave,
}: {
  set: CardSet
  onSave: (updated: CardSet) => void
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(set.description ?? '')

  // Reset draft when the set changes
  const setId = set.id
  const [lastSetId, setLastSetId] = useState(setId)
  if (setId !== lastSetId) {
    setLastSetId(setId)
    setDraft(set.description ?? '')
    setEditing(false)
  }

  function handleSave() {
    onSave({ ...set, description: draft.trim() || null })
    setEditing(false)
  }

  function handleCancel() {
    setDraft(set.description ?? '')
    setEditing(false)
  }

  if (editing) {
    return (
      <div className={styles.setDescriptionEditor}>
        <TextArea
          label="Set description"
          isLabelHidden
          value={draft}
          onChange={setDraft}
          placeholder="Add a description for this set — shown to participants above their card list (optional)"
          rows={2}
          hasAutoFocus
          width="100%"
        />
        <div className={styles.setDescriptionActions}>
          <Button label="Save" variant="primary" size="sm" onClick={handleSave} />
          <Button label="Cancel" variant="ghost" size="sm" onClick={handleCancel} />
        </div>
      </div>
    )
  }

  return (
    <div className={styles.setDescriptionDisplay}>
      {set.description ? (
        <>
          <p className={styles.setDescriptionText}>{set.description}</p>
          <Button label="Edit description" variant="ghost" size="sm" onClick={() => setEditing(true)} />
        </>
      ) : (
        <Button label="+ Add set description" variant="ghost" size="sm" onClick={() => setEditing(true)} />
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Cards page
// ---------------------------------------------------------------------------

export default function ExperimentCardsPage() {
  const { experimentId } = useParams<{ experimentId: string }>()
  const { cards, refresh: refreshCards } = useCards(experimentId)
  const { cardSets, refresh: refreshSets } = useCardSets(experimentId)
  const { sessions, refresh: refreshSessions } = useSessions(experimentId)
  const [confirmingReset, setConfirmingReset] = useState(false)
  const pendingStructuralChange = useRef<(() => Promise<void>) | null>(null)

  // null = show all cards; a set id = filter to that set
  const [activeSetId, setActiveSetId] = useState<string | null>(null)

  const filteredCards = activeSetId === null
    ? cards
    : cards.filter(c => c.set_id === activeSetId)

  const sorted = [...filteredCards].sort((a, b) => a.order - b.order)

  function requestStructuralChange(change: () => Promise<void>) {
    if (sessions.length === 0) {
      void change()
      return
    }
    pendingStructuralChange.current = change
    setConfirmingReset(true)
  }

  async function confirmStructuralChange() {
    if (!experimentId || !pendingStructuralChange.current) return
    await storage.resetResponsesForExperiment(experimentId)
    await pendingStructuralChange.current()
    pendingStructuralChange.current = null
    setConfirmingReset(false)
    await refreshSessions()
  }

  function handleSave(updated: Card) {
    requestStructuralChange(async () => {
    const now = new Date().toISOString()
    await storage.saveCard({ ...updated, created_at: updated.created_at ?? now })
    const exp = experimentId ? await storage.getExperiment(experimentId) : null
    if (exp) await storage.saveExperiment({ ...exp, updated_at: now })
    await refreshCards()
    })
  }

  function handleDelete(id: string) {
    requestStructuralChange(async () => {
    await storage.deleteCard(id)
    const now = new Date().toISOString()
    const exp = experimentId ? await storage.getExperiment(experimentId) : null
    if (exp) await storage.saveExperiment({ ...exp, updated_at: now })
    await refreshCards()
    })
  }

  function handleAddCard(card: Card) {
    requestStructuralChange(async () => {
      await storage.saveCard(card)
      await refreshCards()
    })
  }

  function handleCreateSet(name: string) {
    if (!experimentId) return
    const now = new Date().toISOString()
    const newSet: CardSet = {
      id: uuidv4(),
      experiment_id: experimentId,
      name,
      description: null,
      order: cardSets.length,
      created_at: now,
    }
    requestStructuralChange(async () => {
      await storage.saveCardSet(newSet)
      await refreshSets()
      setActiveSetId(newSet.id)
    })
  }

  async function handleUpdateSet(updated: CardSet) {
    await storage.saveCardSet(updated)
    await refreshSets()
  }

  function handleDeleteSet(set: CardSet) {
    if (!experimentId) return
    requestStructuralChange(async () => {
      const setCards = cards.filter(c => c.set_id === set.id)
      await storage.saveCards(setCards.map(card => ({ ...card, set_id: null })))
      await storage.deleteCardSet(set.id, experimentId)
      await refreshSets()
      await refreshCards()
      if (activeSetId === set.id) setActiveSetId(null)
    })
  }

  const totalCount = cards.length
  const displayCount = filteredCards.length

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h2 className={styles.pageTitle}>Cards</h2>
          <span className={styles.count}>
            {activeSetId === null
              ? `${totalCount} ${totalCount === 1 ? 'card' : 'cards'}`
              : `${displayCount} of ${totalCount} ${totalCount === 1 ? 'card' : 'cards'}`}
          </span>
        </div>
      </div>

      <SetTabBar
        sets={cardSets}
        activeSetId={activeSetId}
        onSelect={setActiveSetId}
        onCreateSet={handleCreateSet}
        onDeleteSet={handleDeleteSet}
        onUpdateSet={handleUpdateSet}
      />

      {displayCount === 0 ? (
        <p className={styles.empty}>
          {activeSetId !== null
            ? 'No cards in this set yet. Add one below.'
            : 'No cards yet. Import via JSON or add one manually.'}
        </p>
      ) : (
        <div className={styles.list}>
          {sorted.map((card, idx) => (
            <CardRow
              key={card.id}
              card={card}
              index={idx}
              onSave={handleSave}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      {experimentId && (
        <AddCardForm
          experimentId={experimentId}
          setId={activeSetId}
          nextOrder={cards.length}
          onAdd={handleAddCard}
        />
      )}
      {confirmingReset && (
        <ConfirmModal
          title="Reset responses and continue?"
          message={`This structural change will permanently delete all ${sessions.length} recorded ${sessions.length === 1 ? 'response' : 'responses'} before it is applied.`}
          confirmLabel="Reset responses and continue"
          onConfirm={() => void confirmStructuralChange()}
          onCancel={() => {
            pendingStructuralChange.current = null
            setConfirmingReset(false)
          }}
        />
      )}
    </div>
  )
}
