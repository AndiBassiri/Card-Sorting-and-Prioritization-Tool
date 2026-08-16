import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Button } from '@astryxdesign/core/Button'
import { Token } from '@astryxdesign/core/Token'
import { useExperiment, useCards, useSessions } from '@/hooks/useStorage'
import { storage } from '@/lib/storage'
import type { ExperimentStatus } from '@/lib/models'
import styles from './ExperimentOverviewPage.module.css'

const STATUS_COLOR: Record<string, 'gray' | 'blue' | 'purple'> = {
  draft: 'gray',
  open: 'blue',
  closed: 'purple',
}

export default function ExperimentOverviewPage() {
  const { experimentId } = useParams<{ experimentId: string }>()
  const { experiment, refresh } = useExperiment(experimentId)
  const { cards } = useCards(experimentId)
  const { sessions } = useSessions(experimentId)
  const [copied, setCopied] = useState(false)
  const [statusSaving, setStatusSaving] = useState(false)

  if (!experiment) return null

  const completedSessions = sessions.filter(s => s.status === 'completed').length
  const inProgressSessions = sessions.filter(s => s.status === 'in_progress').length

  const participantLink = `${window.location.origin}${window.location.pathname}#/participate/${experiment.id}`

  async function handleCopyLink() {
    await navigator.clipboard.writeText(participantLink)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  async function handleToggleStatus() {
    if (!experiment) return
    setStatusSaving(true)
    const next: ExperimentStatus =
      experiment.status === 'open' ? 'closed' : 'open'
    await storage.setExperimentStatus(experiment.id, next)
    await refresh()
    setStatusSaving(false)
  }

  const isOpen = experiment.status === 'open'
  const created = new Date(experiment.created_at).toLocaleDateString('en-US', {
    month: 'long', day: 'numeric', year: 'numeric',
  })

  return (
    <div className={styles.page}>
      {/* Closed notice */}
      {experiment.status === 'closed' && (
        <div className={styles.closedBanner} role="status">
          This experiment is closed — participants cannot submit new responses.
        </div>
      )}

      {/* Two-column layout */}
      <div className={styles.grid}>
        {/* Left: details */}
        <div className={styles.details}>
          {experiment.description && (
            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>Description</h2>
              <p className={styles.sectionBody}>{experiment.description}</p>
            </section>
          )}

          {experiment.participant_instructions && (
            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>Participant instructions</h2>
              <p className={styles.sectionBody}>{experiment.participant_instructions}</p>
            </section>
          )}

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Configuration</h2>
            <dl className={styles.defList}>
              <div className={styles.defRow}>
                <dt>Exercise type</dt>
                <dd>{experiment.exercise_type === 'container' ? 'Container sort' : 'Free canvas'}</dd>
              </div>
              <div className={styles.defRow}>
                <dt>Status</dt>
                <dd>
                  <Token
                    label={experiment.status}
                    color={STATUS_COLOR[experiment.status] ?? 'gray'}
                    size="sm"
                  />
                </dd>
              </div>
              <div className={styles.defRow}>
                <dt>Created</dt>
                <dd>{created}</dd>
              </div>
            </dl>
          </section>
        </div>

        {/* Right: actions + stats */}
        <div className={styles.sidebar}>
          <section className={styles.statsCard}>
            <div className={styles.stat}>
              <span className={styles.statValue}>{cards.length}</span>
              <span className={styles.statLabel}>{cards.length === 1 ? 'Card' : 'Cards'}</span>
            </div>
            <div className={styles.statDivider} />
            <div className={styles.stat}>
              <span className={styles.statValue}>{completedSessions}</span>
              <span className={styles.statLabel}>
                Completed {completedSessions === 1 ? 'response' : 'responses'}
              </span>
            </div>
            {inProgressSessions > 0 && (
              <>
                <div className={styles.statDivider} />
                <div className={styles.stat}>
                  <span className={styles.statValue}>{inProgressSessions}</span>
                  <span className={styles.statLabel}>In progress</span>
                </div>
              </>
            )}
          </section>

          <section className={styles.actionsCard}>
            <h2 className={styles.actionsTitle}>Participant link</h2>
            <p className={styles.actionsHint}>
              Share this link with participants. Anyone with the link can take
              part while the experiment is open.
            </p>
            <div className={styles.linkBox}>
              <a
                href={participantLink}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.linkText}
              >
                {participantLink}
              </a>
            </div>
            <Button
              label={copied ? '✓ Copied!' : 'Copy link'}
              variant="secondary"
              onClick={() => void handleCopyLink()}
              isDisabled={copied}
            />
          </section>

          <section className={styles.actionsCard}>
            <h2 className={styles.actionsTitle}>Experiment status</h2>
            <p className={styles.actionsHint}>
              {isOpen
                ? 'The experiment is open. Participants can view and submit responses.'
                : experiment.status === 'draft'
                  ? 'The experiment is a draft. Open it when ready to collect responses.'
                  : 'The experiment is closed. No new responses will be accepted.'}
            </p>
            <Button
              label={isOpen ? 'Close experiment' : 'Open experiment'}
              variant={isOpen ? 'secondary' : 'primary'}
              onClick={handleToggleStatus}
              isDisabled={statusSaving}
              isLoading={statusSaving}
            />
          </section>
        </div>
      </div>
    </div>
  )
}
