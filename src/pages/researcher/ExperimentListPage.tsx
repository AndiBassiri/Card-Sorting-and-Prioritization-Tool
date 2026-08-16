import { useNavigate } from 'react-router-dom'
import { useExperiments, useCards, useSessions } from '@/hooks/useStorage'
import type { Experiment } from '@/lib/models'
import { Button } from '@astryxdesign/core/Button'
import { ClickableCard } from '@astryxdesign/core/ClickableCard'
import { Token } from '@astryxdesign/core/Token'
import styles from './ExperimentListPage.module.css'

const STATUS_COLOR: Record<Experiment['status'], 'gray' | 'blue' | 'purple'> = {
  draft: 'gray',
  open: 'blue',
  closed: 'purple',
}

// ---------------------------------------------------------------------------
// Experiment summary card
// ---------------------------------------------------------------------------

function ExperimentCard({ experiment }: { experiment: Experiment }) {
  const navigate = useNavigate()
  const { cards } = useCards(experiment.id)
  const { sessions } = useSessions(experiment.id)
  const completedSessions = sessions.filter(s => s.status === 'completed').length

  const created = new Date(experiment.created_at).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
  const updated = new Date(experiment.updated_at).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })

  return (
    <ClickableCard
      label={`Open experiment: ${experiment.name}`}
      href={`/experiments/${experiment.id}/overview`}
      onClick={() => navigate(`/experiments/${experiment.id}/overview`)}
      elevation="low"
      padding={4}
    >
      <div className={styles.cardHeader}>
        <h2 className={styles.cardTitle}>{experiment.name}</h2>
        <Token
          label={experiment.status}
          color={STATUS_COLOR[experiment.status]}
          size="sm"
        />
      </div>

      {experiment.description && (
        <p className={styles.cardDescription}>{experiment.description}</p>
      )}

      <div className={styles.cardMeta}>
        <span className={styles.metaItem}>
          <span className={styles.metaValue}>{cards.length}</span>
          <span className={styles.metaLabel}>
            {cards.length === 1 ? 'card' : 'cards'}
          </span>
        </span>
        <span className={styles.metaDivider} aria-hidden="true" />
        <span className={styles.metaItem}>
          <span className={styles.metaValue}>{completedSessions}</span>
          <span className={styles.metaLabel}>
            {completedSessions === 1 ? 'response' : 'responses'}
          </span>
        </span>
        <span className={styles.metaDivider} aria-hidden="true" />
        <span className={styles.metaItem}>
          <span className={styles.metaLabel}>
            {experiment.exercise_type === 'container' ? 'Container sort' : 'Free canvas'}
          </span>
        </span>
      </div>

      <div className={styles.cardFooter}>
        <span className={styles.footerDate}>Created {created}</span>
        <span className={styles.footerDate}>Updated {updated}</span>
      </div>
    </ClickableCard>
  )
}

// ---------------------------------------------------------------------------
// Experiment list page
// ---------------------------------------------------------------------------

export default function ExperimentListPage() {
  const { experiments } = useExperiments()
  const navigate = useNavigate()

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Experiments</h1>
          <p className={styles.pageSubtitle}>
            {experiments.length === 0
              ? 'No experiments yet — create one to get started.'
              : `${experiments.length} ${experiments.length === 1 ? 'experiment' : 'experiments'}`}
          </p>
        </div>
        <Button
          label="+ New experiment"
          variant="primary"
          onClick={() => navigate('/experiments/new')}
        />
      </div>

      {experiments.length === 0 ? (
        <div className={styles.empty}>
          <p className={styles.emptyText}>
            Create your first experiment to start collecting participant data.
          </p>
          <Button
            label="Create experiment"
            variant="primary"
            onClick={() => navigate('/experiments/new')}
          />
        </div>
      ) : (
        <div className={styles.grid}>
          {experiments
            .slice()
            .sort(
              (a, b) =>
                new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
            )
            .map(exp => (
              <ExperimentCard key={exp.id} experiment={exp} />
            ))}
        </div>
      )}
    </div>
  )
}
