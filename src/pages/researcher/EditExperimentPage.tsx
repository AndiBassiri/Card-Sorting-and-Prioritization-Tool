import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { v4 as uuidv4 } from 'uuid'
import { storage } from '@/lib/storage'
import { useExperiment, useCards, useContainers, useSessions } from '@/hooks/useStorage'
import type { CanvasConfig, CanvasSubtype, Container, ExerciseType } from '@/lib/models'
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

  const responseCount = sessions.length
  const hasResponses = responseCount > 0

  // Basic info — pre-populated from experiment
  const [name, setName] = useState(() => experiment?.name ?? '')
  const [description, setDescription] = useState(() => experiment?.description ?? '')
  const [instructions, setInstructions] = useState(() => experiment?.participant_instructions ?? '')
  const [exerciseType, setExerciseType] = useState<ExerciseType>(() => experiment?.exercise_type ?? 'container')
  const [canvasSubtype, setCanvasSubtype] = useState<CanvasSubtype>('axis_map')
  const [xMinLabel, setXMinLabel] = useState('Low')
  const [xMaxLabel, setXMaxLabel] = useState('High')
  const [yMinLabel, setYMinLabel] = useState('Less important')
  const [yMaxLabel, setYMaxLabel] = useState('More important')
  const [affinityOrientation, setAffinityOrientation] = useState<'vertical' | 'horizontal'>('vertical')
  const [affinityLabels, setAffinityLabels] = useState<[string, string, string]>(['', '', ''])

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

  const hydratedExperimentId = useRef<string | null>(null)
  useEffect(() => {
    if (!experiment || hydratedExperimentId.current === experiment.id) return
    hydratedExperimentId.current = experiment.id
    setName(experiment.name)
    setDescription(experiment.description ?? '')
    setInstructions(experiment.participant_instructions ?? '')
    setExerciseType(experiment.exercise_type)
    if (experiment.canvas_config?.subtype === 'axis_map') {
      setCanvasSubtype('axis_map')
      setXMinLabel(experiment.canvas_config.x_min_label)
      setXMaxLabel(experiment.canvas_config.x_max_label)
      setYMinLabel(experiment.canvas_config.y_min_label)
      setYMaxLabel(experiment.canvas_config.y_max_label)
    } else if (experiment.canvas_config?.subtype === 'affinity_map') {
      setCanvasSubtype('affinity_map')
      setAffinityOrientation(experiment.canvas_config.orientation)
      setAffinityLabels(experiment.canvas_config.section_labels ?? ['', '', ''])
    }
  }, [experiment])

  const hydratedContainersFor = useRef<string | null>(null)
  useEffect(() => {
    if (!experimentId || hydratedContainersFor.current === experimentId || existingContainers.length === 0) return
    hydratedContainersFor.current = experimentId
    setContainers([...existingContainers].sort((a, b) => a.order - b.order).map(container => ({
      tempId: container.id,
      persistedId: container.id,
      label: container.label,
      description: container.description ?? '',
      max_cards: container.max_cards != null ? String(container.max_cards) : '',
      weight: String(container.weight),
    })))
  }, [experimentId, existingContainers])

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

  function buildCanvasConfig(): CanvasConfig | null {
    if (exerciseType !== 'free_canvas') return null
    if (canvasSubtype === 'axis_map') {
      return {
        subtype: 'axis_map',
        x_min_label: xMinLabel.trim() || 'Low',
        x_max_label: xMaxLabel.trim() || 'High',
        y_min_label: yMinLabel.trim() || 'Less important',
        y_max_label: yMaxLabel.trim() || 'More important',
      }
    }
    return {
      subtype: 'affinity_map',
      orientation: affinityOrientation,
      section_labels: affinityLabels.some(label => label.trim())
        ? affinityLabels.map(label => label.trim()) as [string, string, string]
        : null,
    }
  }

  function isStructuralChange(): boolean {
    if (!experiment) return false
    if (experiment.exercise_type !== exerciseType) return true
    if (JSON.stringify(experiment.canvas_config) !== JSON.stringify(buildCanvasConfig())) return true
    const before = [...existingContainers].sort((a, b) => a.order - b.order).map(container => ({
      id: container.id,
      label: container.label,
      description: container.description ?? '',
      max_cards: container.max_cards == null ? '' : String(container.max_cards),
      weight: String(container.weight),
    }))
    const after = containers.map(container => ({
      id: container.persistedId,
      label: container.label.trim(),
      description: container.description.trim(),
      max_cards: container.max_cards,
      weight: container.weight || '1',
    }))
    return JSON.stringify(before) !== JSON.stringify(after)
  }

  // ---- Submit flow -------------------------------------------------------

  function handleSubmitClick(e: FormEvent) {
    e.preventDefault()
    const err = validate()
    if (err) { setFormError(err); return }
    setFormError(null)

    const structuralChange = isStructuralChange()
    if (hasResponses && structuralChange) {
      setPendingSubmit(true)
      setShowConfirm(true)
    } else {
      void doSave(false, structuralChange)
    }
  }

  async function doSave(resetResponses: boolean, structuralChange: boolean) {
    setSubmitting(true)
    setShowConfirm(false)
    const now = new Date().toISOString()

    try {
      if (resetResponses) {
        await storage.resetResponsesForExperiment(experiment!.id)
      }

      await storage.saveExperiment({
        ...experiment!,
        name: name.trim(),
        description: description.trim() || null,
        participant_instructions: instructions.trim() || null,
        exercise_type: exerciseType,
        canvas_config: buildCanvasConfig(),
        updated_at: now,
      })

      if (structuralChange) {
        await Promise.all(existingContainers.map(container => storage.deleteContainer(container.id)))
      }
      if (structuralChange && exerciseType === 'container') {
        const newContainers: Container[] = containers.map((container, index) => ({
          id: container.persistedId ?? uuidv4(),
          experiment_id: experiment!.id,
          label: container.label.trim(),
          description: container.description.trim() || null,
          max_cards: container.max_cards !== '' ? parseInt(container.max_cards, 10) : null,
          weight: container.weight !== '' ? parseFloat(container.weight) : 1,
          order: index,
          created_at: now,
        }))
        await storage.saveContainers(newContainers)
      }

      await refreshExp()
      await refreshContainers()
      setPendingSubmit(false)
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
      navigate(`/experiments/${experiment!.id}/overview`)
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Unable to save these settings.')
    } finally {
      setSubmitting(false)
    }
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

      {hasResponses && (
        <div className={styles.warningBanner}>
          <strong>{responseCount} {responseCount === 1 ? 'response' : 'responses'}</strong> already recorded.
          Structural changes require deleting all responses before the new structure is applied.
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

        {exerciseType === 'free_canvas' && (
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Canvas template</h2>
            <RadioList label="Canvas template" isLabelHidden value={canvasSubtype} onChange={value => setCanvasSubtype(value as CanvasSubtype)}>
              <RadioListItem value="axis_map" label="Axis map" description="Arrange cards along two labeled axes." />
              <RadioListItem value="affinity_map" label="Three-section affinity map" description="Arrange cards freely with three visual guide sections." />
            </RadioList>
            {canvasSubtype === 'axis_map' ? (
              <div className={styles.containerList}>
                <TextInput label="Horizontal axis — left" value={xMinLabel} onChange={setXMinLabel} width="100%" />
                <TextInput label="Horizontal axis — right" value={xMaxLabel} onChange={setXMaxLabel} width="100%" />
                <TextInput label="Vertical axis — bottom" value={yMinLabel} onChange={setYMinLabel} width="100%" />
                <TextInput label="Vertical axis — top" value={yMaxLabel} onChange={setYMaxLabel} width="100%" />
              </div>
            ) : (
              <div className={styles.containerList}>
                <RadioList label="Guide orientation" value={affinityOrientation} onChange={value => setAffinityOrientation(value as 'vertical' | 'horizontal')}>
                  <RadioListItem value="vertical" label="Vertical sections" />
                  <RadioListItem value="horizontal" label="Horizontal sections" />
                </RadioList>
                {affinityLabels.map((label, index) => (
                  <TextInput
                    key={index}
                    label={`Section ${index + 1} label`}
                    value={label}
                    onChange={value => setAffinityLabels(current => current.map((item, itemIndex) => itemIndex === index ? value : item) as [string, string, string])}
                    isOptional
                    width="100%"
                  />
                ))}
              </div>
            )}
          </section>
        )}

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
          title="Reset responses and save?"
          description={`This structural change will permanently delete all ${responseCount} recorded ${responseCount === 1 ? 'response' : 'responses'} before applying the new experiment structure. This cannot be undone.`}
          actionLabel="Reset responses and save"
          cancelLabel="Cancel"
          onAction={() => void doSave(true, true)}
          actionVariant="destructive"
        />
      )}
    </div>
  )
}
