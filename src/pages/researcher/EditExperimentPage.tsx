import { useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { v4 as uuidv4 } from 'uuid'
import { storage } from '@/lib/storage'
import { useExperiment, useCards, useContainers, useSessions } from '@/hooks/useStorage'
import type { Container, ExerciseType } from '@/lib/models'
import { Button } from '@astryxdesign/core/Button'
import { TextInput } from '@astryxdesign/core/TextInput'
import { TextArea } from '@astryxdesign/core/TextArea'
import { NumberInput } from '@astryxdesign/core/NumberInput'
import { RadioList, RadioListItem } from '@astryxdesign/core/RadioList'
import { AlertDialog } from '@astryxdesign/core/AlertDialog'
import styles from './CreateExperimentPage.module.css'

// ---------------------------------------------------------------------------
// Types (shared with CreateExperimentPage)
// ---------------------------------------------------------------------------

interface DraftContainer {
  tempId: string
  persistedId: string | null  // null for newly added containers
  label: string
  description: string
  max_cards: string
  weight: string
}

// ---------------------------------------------------------------------------
// Reusable container row (same as create flow)
// ---------------------------------------------------------------------------

function ContainerRow({
  container, index, total, onChange, onRemove, onMoveUp, onMoveDown,
}: {
  container: DraftContainer; index: number; total: number
  onChange: (tempId: string, field: keyof DraftContainer, value: string) => void
  onRemove: (tempId: string) => void
  onMoveUp: (i: number) => void
  onMoveDown: (i: number) => void
}) {
  return (
    <div className={styles.containerRow}>
      <div className={styles.containerReorder}>
        <Button
          label={`Move ${container.label || 'container'} up`}
          isIconOnly
          variant="ghost"
          size="sm"
          onClick={() => onMoveUp(index)}
          isDisabled={index === 0}
        >
          ↑
        </Button>
        <Button
          label={`Move ${container.label || 'container'} down`}
          isIconOnly
          variant="ghost"
          size="sm"
          onClick={() => onMoveDown(index)}
          isDisabled={index === total - 1}
        >
          ↓
        </Button>
      </div>
      <div className={styles.containerFields}>
        <TextInput
          label="Label"
          value={container.label}
          onChange={v => onChange(container.tempId, 'label', v)}
          placeholder="e.g. High priority"
          isRequired
          width="100%"
        />
        <TextArea
          label="Description"
          value={container.description}
          onChange={v => onChange(container.tempId, 'description', v)}
          placeholder="Optional — shown to participants inside the container"
          rows={2}
          width="100%"
        />
        <div className={styles.containerNumRow}>
          <NumberInput
            label="Max cards"
            value={container.max_cards !== '' ? Number(container.max_cards) : null}
            onChange={v => onChange(container.tempId, 'max_cards', v != null ? String(v) : '')}
            placeholder="Unlimited"
            min={1}
          />
          <NumberInput
            label="Weight"
            value={container.weight !== '' ? Number(container.weight) : null}
            onChange={v => onChange(container.tempId, 'weight', v != null ? String(v) : '')}
            placeholder="1"
            min={0}
            step={0.5}
          />
        </div>
      </div>
      <Button
        label={`Remove ${container.label || 'container'}`}
        isIconOnly
        variant="ghost"
        size="sm"
        onClick={() => onRemove(container.tempId)}
      >
        ✕
      </Button>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Edit Experiment Settings page
// ---------------------------------------------------------------------------

export default function EditExperimentPage() {
  const { experimentId } = useParams<{ experimentId: string }>()
  const navigate = useNavigate()

  const { experiment, refresh: refreshExp } = useExperiment(experimentId)
  const { cards } = useCards(experimentId)
  const { containers: existingContainers, refresh: refreshContainers } = useContainers(experimentId)
  const { sessions } = useSessions(experimentId)

  const completedSessionCount = sessions.filter(s => s.status === 'completed').length
  const hasCompletedSessions = completedSessionCount > 0

  // Basic info — pre-populated from experiment
  const [name, setName] = useState(() => experiment?.name ?? '')
  const [description, setDescription] = useState(() => experiment?.description ?? '')
  const [instructions, setInstructions] = useState(() => experiment?.participant_instructions ?? '')
  const [exerciseType, setExerciseType] = useState<ExerciseType>(() => experiment?.exercise_type ?? 'container')

  // Containers — pre-populated
  const [containers, setContainers] = useState<DraftContainer[]>(() =>
    [...existingContainers]
      .sort((a, b) => a.order - b.order)
      .map(c => ({
        tempId: c.id,
        persistedId: c.id,
        label: c.label,
        description: c.description ?? '',
        max_cards: c.max_cards != null ? String(c.max_cards) : '',
        weight: String(c.weight),
      }))
  )

  // Destructive change confirmation
  const [pendingSubmit, setPendingSubmit] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  if (!experiment) return null

  // ---- Container helpers -------------------------------------------------

  function addContainer() {
    setContainers(prev => [...prev, { tempId: uuidv4(), persistedId: null, label: '', description: '', max_cards: '', weight: '1' }])
  }
  function removeContainer(tempId: string) {
    setContainers(prev => prev.filter(c => c.tempId !== tempId))
  }
  function updateContainer(tempId: string, field: keyof DraftContainer, value: string) {
    setContainers(prev => prev.map(c => c.tempId === tempId ? { ...c, [field]: value } : c))
  }
  function moveContainer(index: number, direction: 'up' | 'down') {
    setContainers(prev => {
      const next = [...prev]
      const target = direction === 'up' ? index - 1 : index + 1
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
  }

  // ---- Validate ----------------------------------------------------------

  function validate(): string | null {
    if (!name.trim()) return 'Experiment name is required.'
    if (exerciseType === 'container') {
      if (containers.length === 0) return 'Add at least one container, or switch to Free Canvas mode.'
      if (containers.find(c => !c.label.trim())) return 'All containers must have a label.'
    }
    if (cards.length === 0) return 'This experiment has no cards. Add cards on the Cards tab before saving.'
    return null
  }

  // ---- Submit flow -------------------------------------------------------

  function handleSubmitClick(e: FormEvent) {
    e.preventDefault()
    const err = validate()
    if (err) { setFormError(err); return }
    setFormError(null)

    if (hasCompletedSessions) {
      // Warn before overwriting results
      setPendingSubmit(true)
      setShowConfirm(true)
    } else {
      void doSave()
    }
  }

  async function doSave() {
    setSubmitting(true)
    setShowConfirm(false)
    const now = new Date().toISOString()

    // Update experiment metadata
    storage.saveExperiment({
      ...experiment!,
      name: name.trim(),
      description: description.trim() || null,
      participant_instructions: instructions.trim() || null,
      exercise_type: exerciseType,
      updated_at: now,
    })

    // Replace containers entirely for container mode
    if (exerciseType === 'container') {
      // Delete all existing containers first
      for (const c of existingContainers) {
        storage.deleteContainer(c.id)
      }
      // Re-save with new order and values
      const newContainers: Container[] = containers.map((c, idx) => ({
        id: c.persistedId ?? uuidv4(),
        experiment_id: experiment!.id,
        label: c.label.trim(),
        description: c.description.trim() || null,
        max_cards: c.max_cards !== '' ? parseInt(c.max_cards, 10) : null,
        weight: c.weight !== '' ? parseFloat(c.weight) : 1,
        order: idx,
        created_at: now,
      }))
      storage.saveContainers(newContainers)
    }

    refreshExp()
    refreshContainers()
    setSubmitting(false)
    setPendingSubmit(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
    navigate(`/experiments/${experiment!.id}/overview`)
  }

  // ---- Render ------------------------------------------------------------

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <Button
          label="← Overview"
          variant="ghost"
          onClick={() => navigate(`/experiments/${experimentId}/overview`)}
        />
        <h1 className={styles.pageTitle}>Edit settings</h1>
      </div>

      {hasCompletedSessions && (
        <div className={styles.warningBanner}>
          <strong>{completedSessionCount} completed {completedSessionCount === 1 ? 'session' : 'sessions'}</strong> already recorded.
          Changing containers or exercise type may affect how existing results are interpreted.
          You will be asked to confirm before saving.
        </div>
      )}

      <form className={styles.form} onSubmit={handleSubmitClick} noValidate>
        {/* Basic info */}
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Basic information</h2>
          <TextInput
            label="Experiment name"
            value={name}
            onChange={setName}
            isRequired
            width="100%"
          />
          <TextArea
            label="Description"
            value={description}
            onChange={setDescription}
            rows={3}
            isOptional
            width="100%"
          />
          <TextArea
            label="Participant instructions"
            value={instructions}
            onChange={setInstructions}
            rows={4}
            isOptional
            width="100%"
          />
        </section>

        {/* Exercise type */}
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Exercise type</h2>
          <RadioList
            label="Exercise type"
            isLabelHidden
            value={exerciseType}
            onChange={v => setExerciseType(v as ExerciseType)}
          >
            <RadioListItem
              value="container"
              label="Container sort"
              description="Participants drag cards into named buckets with optional capacity limits."
            />
            <RadioListItem
              value="free_canvas"
              label="Free canvas"
              description="Participants arrange cards freely to show grouping and spatial relationships."
            />
          </RadioList>
        </section>

        {/* Containers */}
        {exerciseType === 'container' && (
          <section className={styles.section}>
            <div className={styles.sectionHeaderRow}>
              <h2 className={styles.sectionTitle}>Containers</h2>
              <Button
                label="+ Add container"
                variant="secondary"
                size="sm"
                onClick={addContainer}
              />
            </div>
            <p className={styles.sectionHint}>Changes here take effect immediately for new sessions. Existing results are based on the containers at the time participants completed them.</p>
            {containers.length === 0 ? (
              <p className={styles.emptyContainers}>No containers yet.</p>
            ) : (
              <div className={styles.containerList}>
                {containers.map((c, idx) => (
                  <ContainerRow key={c.tempId} container={c} index={idx} total={containers.length}
                    onChange={updateContainer} onRemove={removeContainer}
                    onMoveUp={i => moveContainer(i, 'up')} onMoveDown={i => moveContainer(i, 'down')} />
                ))}
              </div>
            )}
          </section>
        )}

        {formError && <p className={styles.formError} role="alert">{formError}</p>}
        {saved && <p className={styles.savedMsg} role="status">✓ Settings saved</p>}

        <div className={styles.formActions}>
          <Button
            label="Cancel"
            variant="secondary"
            onClick={() => navigate(`/experiments/${experimentId}/overview`)}
          />
          <Button
            label={submitting ? 'Saving…' : 'Save settings'}
            type="submit"
            variant="primary"
            isDisabled={submitting}
            isLoading={submitting}
          />
        </div>
      </form>

      {/* Destructive-change confirmation dialog */}
      {showConfirm && pendingSubmit && (
        <AlertDialog
          isOpen
          onOpenChange={open => { if (!open) { setShowConfirm(false); setPendingSubmit(false) } }}
          title="Save changes?"
          description={`This experiment has ${completedSessionCount} completed ${completedSessionCount === 1 ? 'session' : 'sessions'}. Changing containers or the exercise type won't delete existing data, but the results view may show containers that no longer exist.`}
          actionLabel="Yes, save changes"
          cancelLabel="Cancel"
          onAction={() => void doSave()}
          actionVariant="primary"
        />
      )}
    </div>
  )
}
