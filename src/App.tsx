import { HashRouter, Routes, Route, Navigate, Link } from 'react-router-dom'
import { Theme } from '@astryxdesign/core/theme'
import { neutralTheme } from '@astryxdesign/theme-neutral/built'
import { LinkProvider } from '@astryxdesign/core/Link'
import ResearcherRoute from '@/components/researcher/ResearcherRoute'
import ResearcherLayout from '@/components/researcher/ResearcherLayout'
import LoginPage from '@/pages/researcher/LoginPage'
import ExperimentListPage from '@/pages/researcher/ExperimentListPage'
import CreateExperimentPage from '@/pages/researcher/CreateExperimentPage'
import ExperimentLayout from '@/pages/researcher/ExperimentLayout'
import ExperimentOverviewPage from '@/pages/researcher/ExperimentOverviewPage'
import ExperimentCardsPage from '@/pages/researcher/ExperimentCardsPage'
import ExperimentSessionsPage from '@/pages/researcher/ExperimentSessionsPage'
import ExperimentResultsPage from '@/pages/researcher/ExperimentResultsPage'
import SessionDetailPage from '@/pages/researcher/SessionDetailPage'
import EditExperimentPage from '@/pages/researcher/EditExperimentPage'
import ParticipantLayout from '@/components/participant/ParticipantLayout'
import ParticipantPage from '@/pages/participant/ParticipantPage'

export default function App() {
  return (
    <Theme theme={neutralTheme} mode="system">
    <HashRouter>
      <LinkProvider component={Link}>
      <Routes>
        {/* Default redirect */}
        <Route path="/" element={<Navigate to="/experiments" replace />} />

        {/* Login — public */}
        <Route path="/login" element={<LoginPage />} />

        {/* Researcher routes — all behind auth gate + shared layout */}
        <Route
          element={
            <ResearcherRoute>
              <ResearcherLayout />
            </ResearcherRoute>
          }
        >
          <Route path="/experiments" element={<ExperimentListPage />} />
          <Route path="/experiments/new" element={<CreateExperimentPage />} />
          <Route path="/experiments/:experimentId" element={<ExperimentLayout />}>
            <Route index element={<Navigate to="overview" replace />} />
            <Route path="overview" element={<ExperimentOverviewPage />} />
            <Route path="cards" element={<ExperimentCardsPage />} />
            <Route path="settings" element={<EditExperimentPage />} />
            <Route path="sessions" element={<ExperimentSessionsPage />} />
            <Route path="sessions/:sessionId" element={<SessionDetailPage />} />
            <Route path="results" element={<ExperimentResultsPage />} />
          </Route>
        </Route>

        {/* Participant routes — always public, no auth gate */}
        <Route path="/participate" element={<ParticipantLayout />}>
          <Route path=":experimentId" element={<ParticipantPage />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/experiments" replace />} />
      </Routes>
      </LinkProvider>
    </HashRouter>
    </Theme>
  )
}
