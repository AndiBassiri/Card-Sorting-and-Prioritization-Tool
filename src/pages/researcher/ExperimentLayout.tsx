import { useState } from 'react'
import { NavLink, Outlet, useParams, Navigate, useNavigate } from 'react-router-dom'
import { useExperiment, useSessions } from '@/hooks/useStorage'
import { storage } from '@/lib/storage'
import ConfirmModal from '@/components/ConfirmModal'
import { Button } from '@astryxdesign/core/Button'
import { Token } from '@astryxdesign/core/Token'
import styles from './ExperimentLayout.module.css'

type ExperimentStatus = 'draft' | 'open' | 'closed'
const STATUS_COLOR: Record<ExperimentStatus, 'gray' | 'blue' | 'purple'> = {
  draft: 'gray',
  open: 'blue',
  closed: 'purple',
}

function StatusBadge({ status }: { status: string }) {
  const color = STATUS_COLOR[status as ExperimentStatus] ?? 'gray'
  return <Token label={status} color={color} size="sm" />
}

export default function ExperimentLayout() {
  const { experimentId } = useParams<{ experimentId: string }>()
  const navigate = useNavigate()
  const { experiment } = useExperiment(experimentId)
  const { sessions } = useSessions(experimentId)
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  if (!experiment) {
    return <Navigate to="/experiments" replace />
  }

  function handleDeleteConfirm() {
    if (!experimentId) return
    storage.deleteCardsForExperiment(experimentId)
    storage.deleteContainersForExperiment(experimentId)
    for (const set of storage.getCardSets(experimentId)) {
      storage.deleteCardSet(set.id, experimentId)
    }
    for (const session of storage.getSessions(experimentId)) {
      storage.deleteAllPlacementsForSession(session.id)
      storage.deleteSession(session.id)
    }
    storage.deleteExperiment(experimentId)
    navigate('/experiments', { replace: true })
  }

  const completedCount = sessions.filter(s => s.status === 'completed').length

  const tabs = [
    { to: 'overview', label: 'Overview' },
    { to: 'cards', label: 'Cards' },
    { to: 'sessions', label: `Sessions (${sessions.length})` },
    { to: 'results', label: 'Results' },
  ]

  return (
    <div className={styles.layout}>
      {/* Sticky header + tabs */}
      <div className={styles.stickyTop}>
        <div className={styles.header}>
          <div className={styles.headerMain}>
            <div className={styles.headerInfo}>
              <div className={styles.titleRow}>
                <h1 className={styles.title}>{experiment.name}</h1>
                <StatusBadge status={experiment.status} />
              </div>
              <div className={styles.meta}>
                <span className={styles.metaItem}>
                  {experiment.exercise_type === 'container' ? 'Container sort' : 'Free canvas'}
                </span>
                <span className={styles.metaDot} aria-hidden="true">·</span>
                <span className={styles.metaItem}>
                  {completedCount} completed {completedCount === 1 ? 'response' : 'responses'}
                </span>
              </div>
            </div>
            <div className={styles.headerActions}>
              <Button
                label="Edit settings"
                variant="secondary"
                onClick={() => navigate(`/experiments/${experimentId}/settings`)}
              />
              <Button
                label="Delete"
                variant="destructive"
                onClick={() => setConfirmingDelete(true)}
              />
            </div>
          </div>
        </div>

        {/* Tab navigation */}
        <nav className={styles.tabs} aria-label="Experiment sections">
          {tabs.map(tab => (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={({ isActive }) =>
                `${styles.tab} ${isActive ? styles.tabActive : ''}`
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </nav>
      </div>

      {/* Tab content */}
      <div className={styles.content}>
        <Outlet />
      </div>

      {confirmingDelete && (
        <ConfirmModal
          title="Delete experiment?"
          message={`"${experiment.name}" and all its cards, containers, and participant responses will be permanently deleted. This cannot be undone.`}
          confirmLabel="Delete experiment"
          onConfirm={handleDeleteConfirm}
          onCancel={() => setConfirmingDelete(false)}
        />
      )}
    </div>
  )
}
