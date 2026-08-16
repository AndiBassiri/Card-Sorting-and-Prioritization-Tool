import { useState, type ChangeEvent, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { v4 as uuidv4 } from 'uuid'
import { storage } from '@/lib/storage'
import { validateCardImport, type RawCard } from '@/lib/utils/validateCardImport'
import type { CanvasConfig, CanvasSubtype, Container, ExerciseType } from '@/lib/models'
import { Button } from '@astryxdesign/core/Button'
import { TextInput } from '@astryxdesign/core/TextInput'
import { TextArea } from '@astryxdesign/core/TextArea'
import { NumberInput } from '@astryxdesign/core/NumberInput'
import { RadioList, RadioListItem } from '@astryxdesign/core/RadioList'
import styles from './CreateExperimentPage.module.css'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface DraftContainer {
  tempId: string
  label: string
  description: string
  max_cards: string   // '' means unlimited
  weight: string
}

// ---------------------------------------------------------------------------
// Container editor row
// ---------------------------------------------------------------------------

function ContainerRow({
  container,
  index,
  total,
  onChange,
  onRemove,
  onMoveUp,
  onMoveDown,
}: {
  container: DraftContainer
  index: number
  total: number
  onChange: (tempId: string, field: keyof DraftContainer, value: string) => void
  onRemove: (tempId: string) => void
  onMoveUp: (index: number) => void
  onMoveDown: (index: number) => void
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
// Card import preview
// ---------------------------------------------------------------------------

function CardPreview({ cards, errors }: { cards: RawCard[]; errors: string[] }) {
  if (errors.length > 0) {
    return (
      <div className={styles.importErrors}>
        <p className={styles.importErrorTitle}>
          {errors.length} validation {errors.length === 1 ? 'error' : 'errors'}:
        </p>
        <ul className={styles.importErrorList}>
          {errors.map((err, i) => (
            <li key={i}>{err}</li>
          ))}
        </ul>
      </div>
    )
  }

  if (cards.length === 0) return null

  return (
    <div className={styles.importPreview}>
      <p className={styles.importPreviewTitle}>
        {cards.length} {cards.length === 1 ? 'card' : 'cards'} ready to import
      </p>
      <div className={styles.importPreviewList}>
        {cards.map((card, i) => (
          <div key={card.id} className={styles.importPreviewCard}>
            <span className={styles.importPreviewIndex}>{i + 1}</span>
            <div>
              <strong>{card.label}</strong>
              {card.description && (
                <p className={styles.importPreviewDesc}>{card.description}</p>
              )}
              {card.metadata && (
                <p className={styles.importPreviewMeta}>
                  {Object.entries(card.metadata)
                    .map(([k, v]) => `${k}: ${v}`)
                    .join(' · ')}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Create Experiment page
// ---------------------------------------------------------------------------

export default function CreateExperimentPage() {
  const navigate = useNavigate()

  // Basic info
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [instructions, setInstructions] = useState('')
  const [exerciseType, setExerciseType] = useState<ExerciseType>('container')
  const [canvasSubtype, setCanvasSubtype] = useState<CanvasSubtype>('axis_map')
  const [xMinLabel, setXMinLabel] = useState('Low')
  const [xMaxLabel, setXMaxLabel] = useState('High')
  const [yMinLabel, setYMinLabel] = useState('Less important')
  const [yMaxLabel, setYMaxLabel] = useState('More important')
  const [affinityOrientation, setAffinityOrientation] = useState<'vertical' | 'horizontal'>('vertical')
  const [affinityLabels, setAffinityLabels] = useState<[string, string, string]>(['', '', ''])

  // Containers
  const [containers, setContainers] = useState<DraftContainer[]>([
    { tempId: uuidv4(), label: 'High priority', description: '', max_cards: '3', weight: '3' },
    { tempId: uuidv4(), label: 'Useful', description: '', max_cards: '4', weight: '2' },
    { tempId: uuidv4(), label: 'Low priority', description: '', max_cards: '3', weight: '1' },
  ])

  // Card import
  const [importedCards, setImportedCards] = useState<RawCard[]>([])
  const [importErrors, setImportErrors] = useState<string[]>([])
  const [importFileName, setImportFileName] = useState<string | null>(null)

  // Form state
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  // ---- Container helpers -------------------------------------------------

  function addContainer() {
    setContainers(prev => [
      ...prev,
      { tempId: uuidv4(), label: '', description: '', max_cards: '', weight: '1' },
    ])
  }

  function removeContainer(tempId: string) {
    setContainers(prev => prev.filter(c => c.tempId !== tempId))
  }

  function updateContainer(
    tempId: string,
    field: keyof DraftContainer,
    value: string
  ) {
    setContainers(prev =>
      prev.map(c => (c.tempId === tempId ? { ...c, [field]: value } : c))
    )
  }

  function moveContainer(index: number, direction: 'up' | 'down') {
    setContainers(prev => {
      const next = [...prev]
      const target = direction === 'up' ? index - 1 : index + 1
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
  }

  // ---- Card import -------------------------------------------------------

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setImportFileName(file.name)
    setImportErrors([])
    setImportedCards([])

    try {
      const text = await file.text()
      const parsed = JSON.parse(text) as unknown
      const result = validateCardImport(parsed)
      setImportedCards(result.cards)
      setImportErrors(result.errors)
    } catch {
      setImportErrors(['Invalid JSON — the file could not be parsed.'])
    }

    // Reset the input so the same file can be re-selected after edits
    e.target.value = ''
  }

  // ---- Submit ------------------------------------------------------------

  async function handleSubmit(e: FormEvent, asDraft: boolean) {
    e.preventDefault()
    setFormError(null)

    if (!name.trim()) {
      setFormError('Experiment name is required.')
      return
    }
    if (exerciseType === 'container') {
      if (containers.length === 0) {
        setFormError('Add at least one container, or switch to Free Canvas mode.')
        return
      }
      const emptyLabel = containers.find(c => !c.label.trim())
      if (emptyLabel) {
        setFormError('All containers must have a label.')
        return
      }
    }
    if (importedCards.length === 0) {
      setFormError('Import at least one card before saving.')
      return
    }
    if (importErrors.length > 0) {
      setFormError('Fix the card import errors before saving.')
      return
    }

    setSubmitting(true)

    const now = new Date().toISOString()
    const experimentId = uuidv4()

    const canvasConfig: CanvasConfig | null = exerciseType === 'free_canvas'
      ? canvasSubtype === 'axis_map'
        ? {
            subtype: 'axis_map',
            x_min_label: xMinLabel.trim() || 'Low',
            x_max_label: xMaxLabel.trim() || 'High',
            y_min_label: yMinLabel.trim() || 'Less important',
            y_max_label: yMaxLabel.trim() || 'More important',
          }
        : {
            subtype: 'affinity_map',
            orientation: affinityOrientation,
            section_labels: affinityLabels.some(label => label.trim())
              ? affinityLabels.map(label => label.trim()) as [string, string, string]
              : null,
          }
      : null

    try {
      await storage.saveExperiment({
        id: experimentId,
        name: name.trim(),
        description: description.trim() || null,
        participant_instructions: instructions.trim() || null,
        exercise_type: exerciseType,
        canvas_config: canvasConfig,
        status: asDraft ? 'draft' : 'draft',
        created_at: now,
        updated_at: now,
      })

    // Save cards
    const cardEntities = importedCards.map((raw, idx) => ({
      id: uuidv4(),
      experiment_id: experimentId,
      set_id: null,
      label: raw.label,
      description: raw.description ?? null,
      metadata: raw.metadata ?? null,
      order: idx,
      created_at: now,
    }))
      await storage.saveCards(cardEntities)

    // Save containers (container mode only)
    if (exerciseType === 'container') {
      const containerEntities: Container[] = containers.map((c, idx) => ({
        id: uuidv4(),
        experiment_id: experimentId,
        label: c.label.trim(),
        description: c.description.trim() || null,
        max_cards: c.max_cards !== '' ? parseInt(c.max_cards, 10) : null,
        weight: c.weight !== '' ? parseFloat(c.weight) : 1,
        order: idx,
        created_at: now,
      }))
        await storage.saveContainers(containerEntities)
      }
      navigate(`/experiments/${experimentId}/overview`)
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Unable to create the experiment.')
    } finally {
      setSubmitting(false)
    }
  }

  // ---- Render ------------------------------------------------------------

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <Button
          label="← Experiments"
          variant="ghost"
          onClick={() => navigate('/experiments')}
        />
        <h1 className={styles.pageTitle}>New experiment</h1>
      </div>

      <form
        className={styles.form}
        onSubmit={e => {
          void handleSubmit(e, false)
        }}
        noValidate
      >
        {/* ---- Section: Basic info --------------------------------------- */}
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Basic information</h2>

          <TextInput
            label="Experiment name"
            value={name}
            onChange={setName}
            placeholder="e.g. Agent Observability Prioritization"
            isRequired
            width="100%"
          />

          <TextArea
            label="Description"
            value={description}
            onChange={setDescription}
            placeholder="Internal notes about the research goal (not shown to participants)"
            rows={3}
            isOptional
            width="100%"
          />

          <TextArea
            label="Participant instructions"
            value={instructions}
            onChange={setInstructions}
            placeholder="Instructions shown to participants before the exercise begins"
            rows={4}
            isOptional
            width="100%"
          />
        </section>

        {/* ---- Section: Exercise type ------------------------------------ */}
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
              description="Participants drag cards into named buckets (e.g. High / Medium / Low priority). Cards can also be reordered within each bucket."
            />
            <RadioListItem
              value="free_canvas"
              label="Free canvas"
              description="Participants arrange cards freely on an open canvas. Useful for understanding grouping and spatial relationships."
            />
          </RadioList>
        </section>

        {exerciseType === 'free_canvas' && (
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Canvas template</h2>
            <RadioList
              label="Canvas template"
              isLabelHidden
              value={canvasSubtype}
              onChange={value => setCanvasSubtype(value as CanvasSubtype)}
            >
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
                <RadioList
                  label="Guide orientation"
                  value={affinityOrientation}
                  onChange={value => setAffinityOrientation(value as 'vertical' | 'horizontal')}
                >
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

        {/* ---- Section: Containers (container mode only) ----------------- */}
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
            <p className={styles.sectionHint}>
              Define the buckets participants will sort cards into. Set a max-cards
              limit to enforce prioritization. Weight is used in aggregate scoring
              (higher = more important).
            </p>

            {containers.length === 0 ? (
              <p className={styles.emptyContainers}>
                No containers yet — click "Add container" to start.
              </p>
            ) : (
              <div className={styles.containerList}>
                {containers.map((c, idx) => (
                  <ContainerRow
                    key={c.tempId}
                    container={c}
                    index={idx}
                    total={containers.length}
                    onChange={updateContainer}
                    onRemove={removeContainer}
                    onMoveUp={i => moveContainer(i, 'up')}
                    onMoveDown={i => moveContainer(i, 'down')}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {/* ---- Section: Card import -------------------------------------- */}
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Cards</h2>
          <p className={styles.sectionHint}>
            Upload a <code>.json</code> file containing the cards for this
            experiment.{' '}
            <a
              href="#format"
              onClick={e => e.preventDefault()}
              className={styles.formatHintToggle}
              aria-label="Show expected JSON format"
            >
              Expected format ↓
            </a>
          </p>

          <div className={styles.formatHint} id="format">
            <pre className={styles.formatCode}>{`{
  "cards": [
    {
      "id": "card-001",
      "label": "Execution success rate",
      "description": "Percentage of successful runs.",
      "metadata": { "category": "Reliability" }
    }
  ]
}`}</pre>
          </div>

          <label className={styles.fileLabel}>
            <span className={styles.fileButton}>
              {importFileName ? `Replace file: ${importFileName}` : 'Choose JSON file'}
            </span>
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className={styles.fileInput}
              aria-label="Upload cards JSON file"
            />
          </label>

          <CardPreview cards={importedCards} errors={importErrors} />
        </section>

        {/* ---- Form actions ---------------------------------------------- */}
        {formError && (
          <p className={styles.formError} role="alert">
            {formError}
          </p>
        )}

        <div className={styles.formActions}>
          <Button
            label="Cancel"
            variant="secondary"
            onClick={() => navigate('/experiments')}
          />
          <Button
            label={submitting ? 'Saving…' : 'Save experiment'}
            type="submit"
            variant="primary"
            isDisabled={submitting}
            isLoading={submitting}
          />
        </div>
      </form>
    </div>
  )
}
