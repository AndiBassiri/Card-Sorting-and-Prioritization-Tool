import { Outlet } from 'react-router-dom'
import { AppShell } from '@astryxdesign/core/AppShell'

export default function ParticipantLayout() {
  return (
    <AppShell contentPadding={0} height="fill">
      <Outlet />
    </AppShell>
  )
}
