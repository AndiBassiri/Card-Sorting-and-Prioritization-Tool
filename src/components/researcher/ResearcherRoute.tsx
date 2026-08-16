import { Navigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import { isAuthenticated } from '@/lib/auth'
import { useEffect, useState } from 'react'

interface ResearcherRouteProps {
  children: ReactNode
}

/**
 * Wraps researcher-only routes.
 * Redirects to /#/login if the researcher is not authenticated.
 * Participant routes must never be wrapped by this component.
 */
export default function ResearcherRoute({ children }: ResearcherRouteProps) {
  const [authenticated, setAuthenticated] = useState<boolean | null>(null)

  useEffect(() => {
    let active = true
    void isAuthenticated().then(value => {
      if (active) setAuthenticated(value)
    })
    return () => { active = false }
  }, [])

  if (authenticated === null) return null

  if (!authenticated) {
    return <Navigate to="/login" replace />
  }
  return <>{children}</>
}
