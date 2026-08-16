import { Navigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import { isAuthenticated } from '@/lib/auth'

interface ResearcherRouteProps {
  children: ReactNode
}

/**
 * Wraps researcher-only routes.
 * Redirects to /#/login if the researcher is not authenticated.
 * Participant routes must never be wrapped by this component.
 */
export default function ResearcherRoute({ children }: ResearcherRouteProps) {
  if (!isAuthenticated()) {
    return <Navigate to="/login" replace />
  }
  return <>{children}</>
}
