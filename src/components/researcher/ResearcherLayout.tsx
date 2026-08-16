import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { logout } from '@/lib/auth'
import { AppShell } from '@astryxdesign/core/AppShell'
import { TopNav, TopNavHeading, TopNavItem } from '@astryxdesign/core/TopNav'
import { Button } from '@astryxdesign/core/Button'

export default function ResearcherLayout() {
  const navigate = useNavigate()
  const location = useLocation()

  async function handleLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  const topNav = (
    <TopNav
      label="Researcher navigation"
      heading={
        <TopNavHeading
          heading="Research Platform"
          headingHref="/experiments"
        />
      }
      startContent={
        <TopNavItem
          label="Experiments"
          href="/experiments"
          isSelected={location.pathname.startsWith('/experiments')}
        />
      }
      endContent={
        <Button
          label="Sign out"
          variant="ghost"
          size="sm"
          onClick={handleLogout}
        />
      }
    />
  )

  return (
    <AppShell topNav={topNav} contentPadding={6} height="auto">
      <Outlet />
    </AppShell>
  )
}
