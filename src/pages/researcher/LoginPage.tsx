import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { login } from '@/lib/auth'
import { TextInput } from '@astryxdesign/core/TextInput'
import { Button } from '@astryxdesign/core/Button'
import { Banner } from '@astryxdesign/core/Banner'
import styles from './LoginPage.module.css'

export default function LoginPage() {
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    const ok = await login(password)
    setLoading(false)
    if (ok) {
      navigate('/experiments', { replace: true })
    } else {
      setError('Incorrect password. Please try again.')
      setPassword('')
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.header}>
          <div className={styles.logo} aria-hidden="true">⬡</div>
          <h1 className={styles.title}>Research Platform</h1>
          <p className={styles.subtitle}>Researcher access</p>
        </div>

        <form onSubmit={handleSubmit} className={styles.form} noValidate>
          {error && (
            <Banner
              status="error"
              title={error}
            />
          )}

          <TextInput
            label="Password"
            type="password"
            value={password}
            onChange={setPassword}
            placeholder="Enter researcher password"
            isRequired
            isDisabled={loading}
            hasAutoFocus
            status={error ? { type: 'error' } : undefined}
            width="100%"
          />

          <Button
            label={loading ? 'Signing in…' : 'Sign in'}
            type="submit"
            variant="primary"
            isDisabled={loading || !password}
            isLoading={loading}
            width="100%"
          />
        </form>
      </div>
    </div>
  )
}
