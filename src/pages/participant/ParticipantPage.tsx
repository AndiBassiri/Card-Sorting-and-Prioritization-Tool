import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useParams } from 'react-router-dom'
import { useParticipantExperiment } from '@/hooks/useStorage'
import { storage } from '@/lib/storage'
import type { Placement, Session } from '@/lib/models'
import ContainerExercise, { type ContainerPlacementDraft } from './ContainerExercise'
import FreeCanvasExercise, { type CanvasPlacementDraft } from './FreeCanvasExercise'
import { Button } from '@astryxdesign/core/Button'
import { TextInput } from '@astryxdesign/core/TextInput'
import { AlertDialog } from '@astryxdesign/core/AlertDialog'
import styles from './ParticipantPage.module.css'

// ---------------------------------------------------------------------------
// Step types
// ---------------------------------------------------------------------------
type Step = 'email' | 'welcome_back' | 'instructions' | 'exercise' | 'complete'

// ---------------------------------------------------------------------------
// Email entry
// ---------------------------------------------------------------------------
function EmailStep({
  experimentName,
  onSubmit,
  serverError,
}: {
  experimentName: string
  onSubmit: (email: string) => void
  serverError?: string | null
}) {
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const trimmed = email.trim()
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Please enter a valid email address.')
      return
    }
    onSubmit(trimmed)
  }

  return (
    <div className={styles.centeredPage}>
      <div className={styles.card}>
        <h1 className={styles.studyTitle}>{experimentName}</h1>
        <p className={styles.subtitle}>Enter your email to begin</p>
        {serverError && <p className={styles.bodyText} role="alert">{serverError}</p>}
        <form onSubmit={handleSubmit} className={styles.form} noValidate>
          <TextInput
            label="Email address"
            type="email"
            value={email}
            onChange={v => { setEmail(v); setError(null) }}
            placeholder="you@example.com"
            isRequired
            hasAutoFocus
            status={error ? { type: 'error', message: error } : undefined}
            width="100%"
          />
          <Button label="Continue" type="submit" variant="primary" width="100%" />
        </form>
        <p className={styles.privacyNote}>
          Your email is used only to track your response in this study.
        </p>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Welcome back (returning participant)
// ---------------------------------------------------------------------------
function WelcomeBackStep({
  session,
  isOpen,
  onResume,
  onStartOver,
  errorMessage,
}: {
  session: Session
  isOpen: boolean
  onResume: () => void
  onStartOver: () => void
  errorMessage?: string | null
}) {
  const [confirmingStartOver, setConfirmingStartOver] = useState(false)
  const isCompleted = session.status === 'completed'

  return (
    <div className={styles.centeredPage}>
      <div className={styles.card}>
        <h1 className={styles.welcomeTitle}>Welcome back</h1>
        {errorMessage && <p className={styles.bodyText} role="alert">{errorMessage}</p>}

        {isCompleted ? (
          <>
            <p className={styles.bodyText}>
              You've already submitted a response for this study.
            </p>
            {isOpen && (
              <p className={styles.bodyText}>
                You can start over if you'd like to update your answers.
              </p>
            )}
          </>
        ) : (
          <p className={styles.bodyText}>
            You have an unfinished response. Pick up where you left off, or start fresh.
          </p>
        )}

        <div className={styles.buttonGroup}>
          {(!isCompleted || isOpen) && (
            <>
              {!isCompleted && (
                <Button label="Resume" variant="primary" onClick={onResume} />
              )}
              {isOpen && (
                <Button label="Start over" variant="secondary" onClick={() => setConfirmingStartOver(true)} />
              )}
            </>
          )}
        </div>

        {confirmingStartOver && (
          <AlertDialog
            isOpen
            onOpenChange={open => { if (!open) setConfirmingStartOver(false) }}
            title="Start over?"
            description="This will delete your current answers. Are you sure?"
            actionLabel="Yes, start over"
            cancelLabel="Cancel"
            onAction={onStartOver}
            actionVariant="destructive"
          />
        )}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Instructions
// ---------------------------------------------------------------------------
function InstructionsStep({
  experimentName,
  instructions,
  isFreeCanvas,
  onBegin,
  errorMessage,
}: {
  experimentName: string
  instructions: string | null
  isFreeCanvas: boolean
  onBegin: () => void
  errorMessage?: string | null
}) {
  return (
    <div className={styles.centeredPage}>
      <div className={styles.card}>
        <h1 className={styles.studyTitle}>{experimentName}</h1>
        {errorMessage && <p className={styles.bodyText} role="alert">{errorMessage}</p>}
        {instructions ? (
          <div className={styles.instructionsBox}>
            <p className={styles.instructionsText}>{instructions}</p>
          </div>
        ) : (
          <p className={styles.bodyText}>
            {isFreeCanvas
              ? 'Arrange every card on the canvas to show how the items relate to one another.'
              : 'Sort the cards into the categories that best reflect your priorities.'}
          </p>
        )}
        <Button label="Begin exercise" variant="primary" onClick={onBegin} />
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Complete / thank-you
// ---------------------------------------------------------------------------
function CompleteStep({
  cardCount,
  isOpen,
  onStartOver,
  errorMessage,
}: {
  cardCount: number
  isOpen: boolean
  onStartOver: () => void
  errorMessage?: string | null
}) {
  const [confirmingStartOver, setConfirmingStartOver] = useState(false)

  return (
    <div className={styles.centeredPage}>
      <div className={styles.card}>
        <div className={styles.completeIcon} aria-hidden="true">✓</div>
        <h1 className={styles.welcomeTitle}>Thank you!</h1>
        {errorMessage && <p className={styles.bodyText} role="alert">{errorMessage}</p>}
        <p className={styles.bodyText}>
          Your response has been saved. You sorted {cardCount} cards.
        </p>
        {isOpen && (
          <Button label="Start over" variant="ghost" onClick={() => setConfirmingStartOver(true)} />
        )}
        {confirmingStartOver && (
          <AlertDialog
            isOpen
            onOpenChange={open => { if (!open) setConfirmingStartOver(false) }}
            title="Start over?"
            description="This will delete your current answers. Are you sure?"
            actionLabel="Yes, start over"
            cancelLabel="Cancel"
            onAction={onStartOver}
            actionVariant="destructive"
          />
        )}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Closed experiment
// ---------------------------------------------------------------------------
function ClosedStep({ experimentName }: { experimentName: string }) {
  return (
    <div className={styles.centeredPage}>
      <div className={styles.card}>
        <h1 className={styles.studyTitle}>{experimentName}</h1>
        <p className={styles.bodyText}>
          This study is no longer accepting responses. Thank you for your interest.
        </p>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Main participant page
// ---------------------------------------------------------------------------
export default function ParticipantPage() {
  const { experimentId } = useParams<{ experimentId: string }>()
  const { bundle, isLoading } = useParticipantExperiment(experimentId)

  const [step, setStep] = useState<Step>('email')
  const [session, setSession] = useState<Session | null>(null)
  const [participantEmail, setParticipantEmail] = useState('')
  const [placements, setPlacements] = useState<Placement[]>([])
  const placementsRef = useRef<Placement[]>([])
  const [activeSetIndex, setActiveSetIndex] = useState(0)
  const [actionError, setActionError] = useState<string | null>(null)
  const activeExperimentId = useRef(experimentId)

  useEffect(() => {
    if (activeExperimentId.current === experimentId) return
    activeExperimentId.current = experimentId
    setStep('email')
    setSession(null)
    setParticipantEmail('')
    setPlacements([])
    placementsRef.current = []
    setActiveSetIndex(0)
    setActionError(null)
  }, [experimentId])

  function applySessionBundle(next: { session: Session; placements: Placement[] }) {
    setSession(next.session)
    setPlacements(next.placements)
    placementsRef.current = next.placements
  }

  if (isLoading) return null

  const experiment = bundle?.experiment ?? null
  const cards = bundle?.cards ?? []
  const containers = bundle?.containers ?? []
  const cardSets = bundle?.cardSets ?? []

  if (!experiment) {
    return (
      <div className={styles.centeredPage}>
        <div className={styles.card}>
          <h1 className={styles.studyTitle}>Experiment not found</h1>
          <p className={styles.bodyText}>
            This link does not match an active experiment.
          </p>
        </div>
      </div>
    )
  }

  const isOpen = experiment.status === 'open'

  // ---- Email submission --------------------------------------------------
  async function handleEmailSubmit(email: string) {
    if (!experimentId) return
    setActionError(null)
    try {
      const opened = await storage.openParticipantSession(experimentId, email)
      setParticipantEmail(email.trim().toLowerCase())
      applySessionBundle(opened)
      if (opened.is_new) setStep('instructions')
      else setStep('welcome_back')
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to open this response.')
    }
  }

  // ---- Resume ------------------------------------------------------------
  async function handleResume() {
    if (!session || !experimentId) return
    setActionError(null)
    try {
      if (session.status === 'pending') {
        applySessionBundle(await storage.saveParticipantProgress(
          experimentId,
          participantEmail,
          session.id,
          [],
        ))
      }
      setStep('exercise')
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to resume this response.')
    }
  }

  // ---- Start over --------------------------------------------------------
  async function handleStartOver() {
    if (!session || !experimentId) return
    setActionError(null)
    try {
      applySessionBundle(await storage.restartParticipantSession(
        experimentId,
        participantEmail,
        session.id,
      ))
      setActiveSetIndex(0)
      setStep('exercise')
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to restart this response.')
    }
  }

  // ---- Begin (from instructions) ----------------------------------------
  async function handleBegin() {
    await handleResume()
  }

  // ---- Complete ----------------------------------------------------------
  async function handleComplete() {
    if (!session || !experimentId) return
    setActionError(null)
    try {
      applySessionBundle(await storage.completeParticipantSession(
        experimentId,
        participantEmail,
        session.id,
      ))
      setStep('complete')
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to submit this response.')
      throw error
    }
  }

  // ---- Set complete (advance to next set, or finish if last) -------------
  async function handleSetComplete() {
    const sortedSets = [...cardSets].sort((a, b) => a.order - b.order)
    const isLastSet = activeSetIndex >= sortedSets.length - 1
    if (isLastSet) {
      await handleComplete()
    } else {
      setActiveSetIndex(prev => prev + 1)
    }
  }

  async function persistDrafts(drafts: Array<ContainerPlacementDraft | CanvasPlacementDraft>) {
    if (!session || !experimentId) return
    const now = new Date().toISOString()
    const patch = drafts.map(draft => {
      const existing = placementsRef.current.find(item => item.card_id === draft.card_id)
      return {
        id: existing?.id ?? crypto.randomUUID(),
        session_id: session.id,
        card_id: draft.card_id,
        container_id: 'container_id' in draft ? draft.container_id : null,
        rank: 'rank' in draft ? draft.rank : null,
        x: 'x' in draft ? draft.x : null,
        y: 'y' in draft ? draft.y : null,
        updated_at: now,
      } satisfies Placement
    })
    const saved = await storage.saveParticipantProgress(
      experimentId,
      participantEmail,
      session.id,
      patch,
    )
    applySessionBundle(saved)
  }

  // ---- Closed experiment: show form but block creation -------------------
  if (!isOpen && step === 'email') {
    return <ClosedStep experimentName={experiment.name} />
  }

  switch (step) {
    case 'email':
      return (
        <EmailStep
          experimentName={experiment.name}
          onSubmit={handleEmailSubmit}
          serverError={actionError}
        />
      )

    case 'welcome_back':
      return (
        <WelcomeBackStep
          session={session!}
          isOpen={isOpen}
          onResume={handleResume}
          onStartOver={handleStartOver}
          errorMessage={actionError}
        />
      )

    case 'instructions':
      return (
        <InstructionsStep
          experimentName={experiment.name}
          instructions={experiment.participant_instructions}
          isFreeCanvas={experiment.exercise_type === 'free_canvas'}
          onBegin={handleBegin}
          errorMessage={actionError}
        />
      )

    case 'exercise': {
      const sortedSets = [...cardSets].sort((a, b) => a.order - b.order)
      const hasMultipleSets = sortedSets.length > 1
      const activeSet = hasMultipleSets ? sortedSets[activeSetIndex] : null

      // Filter cards to the active set; containers are shared across all sets
      const exerciseCards = activeSet
        ? cards.filter(c => c.set_id === activeSet.id)
        : cards
      const exerciseContainers = containers

      return experiment.exercise_type === 'container' ? (
        <div className={styles.exerciseWrapper}>
          {hasMultipleSets && (
            <div className={styles.setTabBar}>
              {sortedSets.map((set, idx) => (
                <button
                  key={set.id}
                  type="button"
                  className={`${styles.setTab} ${idx === activeSetIndex ? styles.setTabActive : ''}`}
                  onClick={() => setActiveSetIndex(idx)}
                  aria-pressed={idx === activeSetIndex}
                >
                  {set.name}
                </button>
              ))}
            </div>
          )}
          {activeSet?.description && (
            <p className={styles.setDescription}>{activeSet.description}</p>
          )}
          <ContainerExercise
            key={activeSet?.id ?? 'default'}
            cards={exerciseCards}
            containers={exerciseContainers}
            initialPlacements={placements}
            onSave={persistDrafts}
            onSetComplete={handleSetComplete}
          />
        </div>
      ) : (
        <FreeCanvasExercise
          key={activeSet?.id ?? 'default'}
          experiment={experiment}
          cards={exerciseCards}
          placements={placements.filter(item => exerciseCards.some(card => card.id === item.card_id))}
          onSave={persistDrafts}
          onSetComplete={handleSetComplete}
        />
      )
    }

    case 'complete':
      return (
        <CompleteStep
          cardCount={cards.length}
          isOpen={isOpen}
          onStartOver={handleStartOver}
          errorMessage={actionError}
        />
      )
  }
}
