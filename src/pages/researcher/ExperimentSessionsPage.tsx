import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useSessions } from '@/hooks/useStorage'
import { storage } from '@/lib/storage'
import type { Session } from '@/lib/models'
import ConfirmModal from '@/components/ConfirmModal'
import { Button } from '@astryxdesign/core/Button'
import { Token } from '@astryxdesign/core/Token'
import styles from './ExperimentSessionsPage.module.css'

const SESSION_COLOR: Record<string, 'green' | 'blue' | 'gray'> = {
  completed: 'green',
  in_progress: 'blue',
  abandoned: 'gray',
}

/** Mask an email: p***@domain.com */
function maskEmail(email: string): string {
  const [local, domain] = email.split('@')
  if (!domain) return `${local[0]}***`
  return `${local[0]}***@${domain}`
}

function formatDuration(startedAt: string | null, completedAt: string | null): string {
  if (!startedAt || !completedAt) return '—'
  const ms = new Date(completedAt).getTime() - new Date(startedAt).getTime()
  const minutes = Math.floor(ms / 60000)
  const seconds = Math.floor((ms % 60000) / 1000)
  if (minutes === 0) return `${seconds}s`
  return `${minutes}m ${seconds}s`
}

function formatDate(iso: string | null): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  })
}

export default function ExperimentSessionsPage() {
  const { experimentId } = useParams<{ experimentId: string }>()
  const { sessions, refresh } = useSessions(experimentId)
  const navigate = useNavigate()
  const [pendingDelete, setPendingDelete] = useState<Session | null>(null)

  const sorted = [...sessions].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  )

  function handleDeleteConfirm() {
    if (!pendingDelete) return
    storage.deleteAllPlacementsForSession(pendingDelete.id)
    storage.deleteSession(pendingDelete.id)
    setPendingDelete(null)
    refresh()
  }

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <h2 className={styles.pageTitle}>Sessions</h2>
        <span className={styles.count}>
          {sessions.length} total · {sessions.filter(s => s.status === 'completed').length} completed
        </span>
      </div>

      {sessions.length === 0 ? (
        <div className={styles.empty}>
          <p>No sessions yet. Share the participant link to start collecting responses.</p>
        </div>
      ) : (
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th className={styles.th}>Participant</th>
                <th className={styles.th}>Status</th>
                <th className={styles.th}>Started</th>
                <th className={styles.th}>Completed</th>
                <th className={styles.th}>Duration</th>
                <th className={`${styles.th} ${styles.thActions}`} aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {sorted.map(session => (
                <tr
                  key={session.id}
                  className={styles.row}
                  onClick={() =>
                    navigate(
                      `/experiments/${experimentId}/sessions/${session.id}`
                    )
                  }
                  role="button"
                  tabIndex={0}
                  onKeyDown={e => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      navigate(
                        `/experiments/${experimentId}/sessions/${session.id}`
                      )
                    }
                  }}
                  aria-label={`View session for ${maskEmail(session.email)}`}
                >
                  <td className={styles.td}>
                    <span className={styles.email}>{maskEmail(session.email)}</span>
                  </td>
                  <td className={styles.td}>
                    <Token
                      label={session.status.replace('_', ' ')}
                      color={SESSION_COLOR[session.status] ?? 'gray'}
                      size="sm"
                    />
                  </td>
                  <td className={`${styles.td} ${styles.tdMuted}`}>
                    {formatDate(session.started_at)}
                  </td>
                  <td className={`${styles.td} ${styles.tdMuted}`}>
                    {formatDate(session.completed_at)}
                  </td>
                  <td className={`${styles.td} ${styles.tdMuted}`}>
                    {formatDuration(session.started_at, session.completed_at)}
                  </td>
                  <td className={`${styles.td} ${styles.tdActions}`}>
                    <Button
                      label="Delete"
                      variant="destructive"
                      size="sm"
                      onClick={e => { e.stopPropagation(); setPendingDelete(session) }}
                      aria-label={`Delete session for ${maskEmail(session.email)}`}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pendingDelete && (
        <ConfirmModal
          title="Delete session?"
          message={`The session for ${maskEmail(pendingDelete.email)} and all its card placements will be permanently deleted. This cannot be undone.`}
          confirmLabel="Delete session"
          onConfirm={handleDeleteConfirm}
          onCancel={() => setPendingDelete(null)}
        />
      )}
    </div>
  )
}
