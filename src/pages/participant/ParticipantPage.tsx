import { useState, type FormEvent } from 'react'
import { useParams } from 'react-router-dom'
import { useExperiment, useCards, useContainers, useCardSets } from '@/hooks/useStorage'
import { storage } from '@/lib/storage'
import type { Session } from '@/lib/models'
import ContainerExercise from './ContainerExercise'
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
}: {
  experimentName: string
  onSubmit: (email: string) => void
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
}: {
  session: Session
  isOpen: boolean
  onResume: () => void
  onStartOver: () => void
}) {
  const [confirmingStartOver, setConfirmingStartOver] = useState(false)
  const isCompleted = session.status === 'completed'

  return (
    <div className={styles.centeredPage}>
      <div className={styles.card}>
        <h1 className={styles.welcomeTitle}>Welcome back</h1>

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
  onBegin,
}: {
  experimentName: string
  instructions: string | null
  onBegin: () => void
}) {
  return (
    <div className={styles.centeredPage}>
      <div className={styles.card}>
        <h1 className={styles.studyTitle}>{experimentName}</h1>
        {instructions ? (
          <div className={styles.instructionsBox}>
            <p className={styles.instructionsText}>{instructions}</p>
          </div>
        ) : (
          <p className={styles.bodyText}>
            Sort the cards into the categories that best reflect your priorities.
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
}: {
  cardCount: number
  isOpen: boolean
  onStartOver: () => void
}) {
  const [confirmingStartOver, setConfirmingStartOver] = useState(false)

  return (
    <div className={styles.centeredPage}>
      <div className={styles.card}>
        <div className={styles.completeIcon} aria-hidden="true">✓</div>
        <h1 className={styles.welcomeTitle}>Thank you!</h1>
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
  const { experiment } = useExperiment(experimentId)
  const { cards } = useCards(experimentId)
  const { containers } = useContainers(experimentId)
  const { cardSets } = useCardSets(experimentId)

  const [step, setStep] = useState<Step>('email')
  const [session, setSession] = useState<Session | null>(null)
  const [activeSetIndex, setActiveSetIndex] = useState(0)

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
  function handleEmailSubmit(email: string) {
    if (!experimentId) return
    const existingSession = storage.getSessionByEmail(experimentId, email)

    if (existingSession) {
      setSession(existingSession)
      if (!isOpen) {
        // Closed experiment: only show complete or a closed message
        if (existingSession.status === 'completed') {
          setStep('complete')
        } else {
          setStep('email') // stay — closed notice handled via experiment status
        }
      } else if (existingSession.status === 'completed') {
        setStep('welcome_back')
      } else if (existingSession.status === 'in_progress' || existingSession.status === 'pending') {
        setStep('welcome_back')
      }
    } else {
      if (!isOpen) {
        // Don't create sessions for closed experiments
        return
      }
      const newSession = storage.upsertSessionForEmail(experimentId, email)
      setSession(newSession)
      setStep('instructions')
    }
  }

  // ---- Resume ------------------------------------------------------------
  function handleResume() {
    if (!session) return
    if (session.status === 'pending') {
      storage.updateSessionStatus(session.id, 'in_progress', {
        started_at: new Date().toISOString(),
      })
      setSession({ ...session, status: 'in_progress', started_at: new Date().toISOString() })
    }
    setStep('exercise')
  }

  // ---- Start over --------------------------------------------------------
  function handleStartOver() {
    if (!session) return
    storage.deleteAllPlacementsForSession(session.id)
    // Reset the session by saving it directly with cleared completed_at
    const now = new Date().toISOString()
    const resetSession = {
      ...session,
      status: 'in_progress' as const,
      started_at: now,
      completed_at: null,
    }
    storage.saveSession(resetSession)
    setSession(resetSession)
    setStep('exercise')
  }

  // ---- Begin (from instructions) ----------------------------------------
  function handleBegin() {
    if (!session) return
    const now = new Date().toISOString()
    storage.updateSessionStatus(session.id, 'in_progress', { started_at: now })
    setSession({ ...session, status: 'in_progress', started_at: now })
    setStep('exercise')
  }

  // ---- Complete ----------------------------------------------------------
  function handleComplete() {
    if (!session) return
    const now = new Date().toISOString()
    storage.updateSessionStatus(session.id, 'completed', { completed_at: now })
    setSession({ ...session, status: 'completed', completed_at: now })
    setStep('complete')
  }

  // ---- Set complete (advance to next set, or finish if last) -------------
  function handleSetComplete() {
    const sortedSets = [...cardSets].sort((a, b) => a.order - b.order)
    const isLastSet = activeSetIndex >= sortedSets.length - 1
    if (isLastSet) {
      handleComplete()
    } else {
      setActiveSetIndex(prev => prev + 1)
    }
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
        />
      )

    case 'welcome_back':
      return (
        <WelcomeBackStep
          session={session!}
          isOpen={isOpen}
          onResume={handleResume}
          onStartOver={handleStartOver}
        />
      )

    case 'instructions':
      return (
        <InstructionsStep
          experimentName={experiment.name}
          instructions={experiment.participant_instructions}
          onBegin={handleBegin}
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
            session={session!}
            cards={exerciseCards}
            containers={exerciseContainers}
            onSetComplete={hasMultipleSets && activeSetIndex < sortedSets.length - 1 ? handleSetComplete : undefined}
          />
        </div>
      ) : (
        // Free canvas placeholder
        <div className={styles.centeredPage}>
          <div className={styles.card}>
            <p>Free canvas mode coming soon.</p>
            <Button label="Submit" variant="primary" onClick={handleComplete} />
          </div>
        </div>
      )
    }

    case 'complete':
      return (
        <CompleteStep
          cardCount={cards.length}
          isOpen={isOpen}
          onStartOver={handleStartOver}
        />
      )
  }
}
