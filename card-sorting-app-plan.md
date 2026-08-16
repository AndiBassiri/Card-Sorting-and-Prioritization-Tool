# Card Sorting & Prioritization Research App — Build Plan

## Top-Level Overview

Build a self-contained, client-side React/TypeScript/Vite web application for conducting card-sorting and prioritization research exercises. The app is deployed to GitHub Pages with **no external backend** — all data is persisted in `localStorage` behind a clean repository abstraction so a real backend can be swapped in later.

**Authentication:** A single shared password gates the researcher interface. Participants access sessions via a shareable experiment link — no pre-registration or login required.

**Participant flow:** The researcher shares one generic link per experiment (e.g. in Slack). Any participant clicks it, enters their email, and a session is automatically created for them. They can return to the same link at any time to resume or modify their responses until the experiment is closed.

**Exercise types (MVP):** Container/prioritization mode (Phase 1–3). Free-canvas mode (Phase 4).

**Routing:** Hash-based (`/#/...`) so GitHub Pages static hosting works without server-side rewrites.

---

## Architecture Overview

```
src/
  lib/
    storage/          # Data-access layer (localStorage adapter, future: Supabase adapter)
    auth/             # Password gate logic
    models/           # TypeScript types for all entities
    utils/            # Helpers (token generation, normalization, scoring)
  components/
    ui/               # Reusable primitives (Button, Card, Badge, etc.)
    researcher/       # Researcher-only components
    participant/      # Participant-only components
  pages/
    researcher/       # Researcher route pages
    participant/      # Participant route pages
  hooks/              # Custom React hooks wrapping the storage layer
  App.tsx             # Router root + auth gate
```

---

## Participant Session Lifecycle

```
Researcher shares /#/participate/:experimentId
       ↓
Participant enters email
       ↓
App checks: existing session for this email + experiment?
  ├── No  → create new session → show instructions → Begin
  └── Yes → show "Welcome back" → Resume / Start Over / View Results (if completed)
       ↓
Exercise (drag-and-drop sorting)
  └── autosaves every placement change
       ↓
Participant submits → session marked completed
       ↓
Thank-you screen (can still return to review, not re-submit, unless Start Over chosen)
```

**Experiment status rules:**
- `open` — participants can enter, resume, and start over freely
- `closed` — new sessions blocked; existing in-progress sessions blocked; completed sessions viewable (read-only thank-you)
- Researcher closes/reopens the experiment from the Overview tab

---

## Data Model Changes vs. Original Design

| Field | Change |
|---|---|
| `Experiment.status` | **New** — `'draft' \| 'open' \| 'closed'` |
| `Session.email` | **New** — participant email, lowercased; replaces `participant_code` as the primary participant identifier |
| `Session.participant_token` | **Removed** — no longer used for URL routing; the experiment ID is the URL key |
| Participant route | **Changed** — `/#/participate/:experimentId` (stable, shareable) instead of `/#/participate/:token` |
| "Start New Session" button | **Removed** from researcher UI — sessions are self-service by participants |
| "Copy participant link" | **Simplified** — copies `/#/participate/:experimentId`; one link per experiment |

---

## Sub-Tasks

---

### Sub-Task 1 — Project Scaffold & Tooling

**Intent:** Establish the project foundation so every subsequent sub-task has a working dev environment, consistent code style, and correct build output for GitHub Pages.

**Expected Outcomes:**
- `npm run dev` starts a local dev server
- `npm run build` produces a `dist/` folder deployable to GitHub Pages
- TypeScript, ESLint, and path aliases are configured
- Base CSS reset and design tokens are in place
- Hash router renders a placeholder home route

**Todo List:**
1. Initialise the project with `npm create vite@latest` using the React + TypeScript template
2. Add dependencies: `react-router-dom` (hash router), `@dnd-kit/core` + `@dnd-kit/sortable` (drag-and-drop), `uuid` (token generation), `zustand` (lightweight state), `clsx` (class utility)
3. Add dev dependencies: `eslint`, `prettier`
4. Configure `vite.config.ts` with `base: './'` for GitHub Pages compatibility
5. Set up `tsconfig.json` path aliases (`@/` → `src/`)
6. Create `src/lib/models/index.ts` with all TypeScript entity interfaces (Experiment, Card, Container, Session, Placement)
7. Create a global CSS file with design tokens (colour palette, typography scale, spacing scale) matching a professional research-tool aesthetic
8. Set up `HashRouter` in `App.tsx` with placeholder routes
9. Add a `.gitignore` and a starter `README.md` documenting assumptions

**Relevant Context:** `base: './'` is required for asset paths to resolve correctly on GitHub Pages.

**Status:** [-] in progress

---

### Sub-Task 2 — Data Layer (localStorage Adapter)

**Intent:** Create the persistence abstraction that all features depend on. Everything reads/writes through this layer so the storage implementation is never scattered across components.

**Expected Outcomes:**
- A `StorageAdapter` interface defines all CRUD operations
- A `LocalStorageAdapter` implements the interface and is the default
- All entities are namespaced under a single `cardsorting_` key prefix
- Seed data (demo experiment with cards and containers) is loaded on first run
- A `useStorage` hook (or repository pattern) exposes the adapter to React

**Todo List:**
1. Define `StorageAdapter` interface in `src/lib/storage/types.ts` covering:
   - experiments CRUD (including `setStatus(id, status)`)
   - cards CRUD per experiment
   - containers CRUD per experiment
   - sessions CRUD per experiment, including `getSessionByEmail(experimentId, email)` and `upsertSessionForEmail(experimentId, email)` (create-or-return)
   - placements CRUD per session
2. Implement `LocalStorageAdapter` in `src/lib/storage/localStorageAdapter.ts` — serialize/deserialize JSON, handle missing keys gracefully
3. Write seed data in `src/lib/storage/seed.ts` — "Agent Observability Prioritization" experiment (`status: 'open'`) with 10 cards and 3 containers (High priority/weight 3, Useful/weight 2, Low priority/weight 1)
4. Detect first run (no data key present) and load seed automatically
5. Export a singleton `storage` instance from `src/lib/storage/index.ts`
6. Create React hooks: `useExperiments`, `useExperiment`, `useCards`, `useContainers`, `useSessions`, `usePlacements` — each wraps the adapter and triggers re-renders on mutation

**Relevant Context:** `src/lib/models/index.ts` (from Sub-Task 1). Keep the adapter interface minimal and complete — it is the contract future backends must fulfill. `upsertSessionForEmail` must be idempotent: calling it twice with the same email returns the same session.

**Status:** [ ] pending

---

### Sub-Task 3 — Authentication Gate

**Intent:** Protect all researcher routes behind a single shared password without requiring a backend. Participants bypass authentication entirely.

**Expected Outcomes:**
- Visiting `/#/` or any `/#/experiments/*` route while unauthenticated redirects to `/#/login`
- A correct password (compared against `VITE_RESEARCHER_PASSWORD_HASH` env variable) grants access and stores a session flag
- Participant routes (`/#/participate/:experimentId`) are fully public — no password required
- The login page is clean and minimal

**Todo List:**
1. Add `VITE_RESEARCHER_PASSWORD_HASH` to `.env.example` (document how to generate the SHA-256 hash)
2. Write `src/lib/auth/auth.ts` — `login(password): boolean`, `logout()`, `isAuthenticated(): boolean` using `sessionStorage` so the session ends when the browser tab closes
3. Create `<ResearcherRoute>` wrapper component that checks auth and redirects to login if not authenticated
4. Build the `/#/login` page — password input, submit button, error state for wrong password
5. Add logout action accessible from the researcher nav

**Relevant Context:** Participant routes must never be wrapped by `<ResearcherRoute>`.

**Status:** [ ] pending

---

### Sub-Task 4 — Researcher Dashboard (Experiment List)

**Intent:** Give researchers an immediate overview of all experiments and a clear path to creating new ones.

**Expected Outcomes:**
- `/#/experiments` lists all experiments as cards showing: name, description, card count, session count, status badge (`open` / `closed` / `draft`), created date, last modified date
- "New Experiment" button navigates to the creation flow
- Clicking an experiment navigates to `/#/experiments/:id`
- The seed experiment is visible on first load
- Empty state when no experiments exist

**Todo List:**
1. Build `ExperimentCard` component — displays experiment summary fields including status badge, hover state, click navigates to experiment
2. Build `ExperimentListPage` (`/#/experiments`) — fetches all experiments, renders grid of `ExperimentCard`, "New Experiment" CTA
3. Set `/#/experiments` as the default redirect after login
4. Style with the research-tool aesthetic: clean whitespace, typographic hierarchy, muted palette with clear action colours

**Relevant Context:** `useExperiments` hook (Sub-Task 2). Status badge colours: `draft` → muted grey, `open` → accent blue, `closed` → secondary purple.

**Status:** [ ] pending

---

### Sub-Task 5 — Create Experiment Flow

**Intent:** Allow researchers to define a new experiment end-to-end: basic info, exercise type, containers, and card import.

**Expected Outcomes:**
- `/#/experiments/new` renders a multi-step or single-page creation form
- Researcher can enter name, description, and participant instructions
- Researcher selects exercise type: "Container" or "Free Canvas"
- For Container type: researcher can add/remove/reorder containers, set label, description, max cards (optional), and weight
- Researcher can upload a JSON file of cards; the file is validated and cards are previewed before saving
- Useful validation errors are shown for malformed JSON
- Saving creates the experiment (status `draft`) and navigates to `/#/experiments/:id/overview`
- Experiment can also be saved as a draft and continued later

**Todo List:**
1. Build `ExperimentForm` with sections: Basic Info, Exercise Type, Containers (conditional), Card Import
2. Build `ContainerEditor` sub-component — drag-to-reorder list of containers with inline editing of label, max cards, weight; add/remove buttons
3. Build `CardImporter` sub-component — file input that accepts `.json`, parses and validates against the card schema (id, label, description required; metadata optional), shows preview list, shows field-level errors
4. Write JSON validation utility in `src/lib/utils/validateCardImport.ts`
5. On submit: write experiment, cards, and containers to storage in one transaction-like sequence
6. Handle the "Free Canvas" path: containers section is hidden; exercise type stored on the experiment record

**Relevant Context:** `StorageAdapter` (Sub-Task 2). Card schema defined in `src/lib/models/index.ts`. New experiments start as `draft`; researcher explicitly opens them when ready.

**Status:** [ ] pending

---

### Sub-Task 6 — Experiment Workspace (Overview, Cards, Sessions, Results tabs)

**Intent:** Give each experiment its own workspace with tabbed navigation across the four research views, and give the researcher controls to open/close the experiment.

**Expected Outcomes:**
- `/#/experiments/:id` renders a persistent experiment header (name, type, session count, status badge) and tab nav
- `/#/experiments/:id/overview`:
  - Description, type, card count, completed/total session count, participant instructions
  - **"Open experiment"** / **"Close experiment"** toggle button (controls `experiment.status`)
  - **"Copy participant link"** button — copies `/#/participate/:id` to clipboard; one link, always the same
  - Status note: "Experiment is closed — participants cannot submit new responses"
- `/#/experiments/:id/cards` — read-only list of all cards (label, description, metadata chips)
- `/#/experiments/:id/sessions` — table of all sessions showing: participant email (masked as `p***@domain.com`), status badge, started date, completed date, duration; clicking a row navigates to session detail / replay
- `/#/experiments/:id/results` — placeholder for Sub-Task 9

**Todo List:**
1. Build `ExperimentLayout` with persistent header and `<Outlet>` for tab content
2. Build tab nav component linking to the four child routes
3. Build `ExperimentOverviewPage` — assembles summary stats, renders Open/Close toggle, renders Copy Link button
4. Build `ExperimentCardsPage` — card list with metadata display
5. Build `ExperimentSessionsPage` — sessions table with masked email, status badge, formatted dates, click-through to detail
6. Register nested routes in the router

**Relevant Context:** `useExperiment`, `useCards`, `useSessions` hooks. Email masking is display-only; full email is stored in storage. Open/Close calls `storage.setStatus(id, ...)`.

**Status:** [ ] pending

---

### Sub-Task 7 — Participant Experience (Email Entry → Instructions → Exercise → Complete)

**Intent:** Build the participant-facing flow accessible via a single shareable link. No pre-registration. Participants self-identify with email and can freely resume or restart until the experiment is closed.

**Expected Outcomes:**
- `/#/participate/:experimentId` is the single shareable URL
- Closed experiment → friendly "This study is no longer accepting responses" page
- Invalid experiment ID → clear error page
- Open experiment, no existing session for this email → show instructions → Begin
- Open experiment, existing **in-progress** session → "Welcome back — you have an unfinished response. Resume or Start Over."
- Open experiment, existing **completed** session → "You've already submitted. You can review your answers or Start Over."
- **Start Over** deletes all placements for the existing session and resets status to `in_progress`, then launches the exercise fresh
- Completed sessions where experiment is now closed → read-only thank-you, no Start Over option
- No researcher navigation visible at any point

**Todo List:**
1. Build `ParticipantLayout` — full-viewport, no researcher nav, minimal branding
2. Build `ParticipantEmailPage` — email input form; on submit calls `upsertSessionForEmail`; validates email format; lowercases before lookup; routes to the correct next step based on session state + experiment status
3. Build `ParticipantWelcomeBackPage` — shown when returning participant has an existing session; displays appropriate message for in-progress vs. completed; Resume and Start Over buttons; Start Over requires a confirmation step ("This will delete your current answers")
4. Build `ParticipantInstructionsPage` — shows experiment title and researcher instructions; Begin button transitions to the exercise
5. Build `ParticipantCompletePage` — thank-you message with summary ("You sorted X cards"); prevents re-submission (but allows Start Over if experiment is open)
6. Wire up routing: `/#/participate/:experimentId` → email entry → welcome-back or instructions → exercise → complete

**Relevant Context:** `upsertSessionForEmail` (Sub-Task 2) is the key storage call. Email is stored lowercased. The participant's session ID is held in component state / sessionStorage for the duration of their visit — not in the URL.

**Status:** [ ] pending

---

### Sub-Task 8 — Container Exercise (Drag-and-Drop)

**Intent:** Build the core interactive container-sorting exercise that participants complete.

**Expected Outcomes:**
- Unassigned cards area and configured containers are rendered
- Cards are draggable between the unassigned area and any container via mouse and touch
- Cards are reorderable within a container (rank is stored)
- Container capacity is shown ("3 / 5 cards") and enforced — full containers visually indicate their state and reject drops with an explanation
- Every placement change autosaves (debounced 800ms) as a `Placement` record
- "Finish Exercise" button warns if unassigned cards remain, then marks session complete and navigates to the complete page
- Researcher can reopen a completed session and see a read-only replay of the final arrangement

**Todo List:**
1. Set up `@dnd-kit/core` `DndContext` wrapping the exercise canvas
2. Build `UnassignedArea` droppable — renders cards not yet assigned to any container
3. Build `ContainerZone` droppable + sortable — renders label, capacity indicator (`x / max`), full-state visual, card list; rejects drops when at capacity and shows tooltip/message
4. Build `DraggableCard` — renders label and description; drag handle; visual state for dragging, placed, disabled
5. Implement drop handler: update placement record (container, rank), enforce capacity, re-rank siblings
6. Implement autosave hook: debounce placement writes to storage; show subtle "Saving..." / "Saved" indicator
7. Build `FinishButton` with confirmation modal listing unassigned cards if any remain
8. Build read-only `SessionReplayView` for researcher inspection — same layout as exercise but non-interactive

**Relevant Context:** `@dnd-kit/sortable` for within-container reordering. `Placement` model includes `container_id`, `rank`, `session_id`, `card_id`. Capacity enforcement is in the drop handler, not the UI alone. The session ID is passed into this component from the participant flow (Sub-Task 7).

**Status:** [ ] pending

---

### Sub-Task 9 — Research Results (Aggregate Analysis)

**Intent:** Help researchers identify patterns across participant sessions through an aggregate card table, distribution visualizations, and sorting/filtering controls.

**Expected Outcomes:**
- `/#/experiments/:id/results` shows a full aggregate analysis view
- Only **completed** sessions are included in aggregate calculations
- Card-level table: one row per card — card label, sessions evaluated, count per container, percentage per container, average priority score (weighted by container weight), top-priority count/percentage, rank variability
- Score formula is documented inline (tooltip or footnote)
- Each card row has an inline distribution bar showing container split at a glance
- Researcher can sort by: highest score, lowest score, top-priority %, most consensus, most disagreement, alphabetical, card metadata category
- Filter by container (show only cards most often placed in a given container)
- Clicking a card row expands a detail panel with the full distribution visualization

**Todo List:**
1. Write `src/lib/utils/aggregateResults.ts` — pure function taking sessions (completed only) + placements + containers + cards; returns per-card aggregate stats (counts, percentages, weighted score, rank variance)
2. Build `ResultsTable` component — sortable columns, filter controls, row expansion
3. Build `DistributionBar` component — horizontal bar segments per container, labelled with count and percentage, accessible (not colour-only)
4. Build `CardDetailPanel` — expanded view showing full distribution and individual session placements for that card
5. Document score formula: `avgScore = sum(containerWeight * timesPlaced) / totalSessions`
6. Wire into `ExperimentResultsPage`

**Relevant Context:** `aggregateResults` must be a pure function so it is testable and reusable. Container weights come from the `Container` model. Only completed sessions count — in-progress sessions are excluded from aggregate results.

**Status:** [ ] pending

---

### Sub-Task 10 — GitHub Pages Deployment

**Intent:** Ensure the app builds correctly and is deployable to GitHub Pages with zero server-side configuration.

**Expected Outcomes:**
- `npm run build` produces a `dist/` folder that works when served from a GitHub Pages subdirectory
- A GitHub Actions workflow (`.github/workflows/deploy.yml`) builds and deploys to the `gh-pages` branch on push to `main`
- Hash-based routing means direct URL access works without 404s
- `README.md` documents: local dev setup, how to set the researcher password, GitHub Pages deployment steps, key architecture decisions and assumptions

**Todo List:**
1. Confirm `vite.config.ts` has `base: './'`
2. Create `.github/workflows/deploy.yml` using `actions/checkout`, `actions/setup-node`, `npm ci`, `npm run build`, and `peaceiris/actions-gh-pages`
3. Add `.env.example` with `VITE_RESEARCHER_PASSWORD_HASH` and `VITE_APP_BASE_URL`
4. Write `README.md` covering: project overview, local setup, environment variables, password setup instructions, deployment, data model, architecture assumptions

**Relevant Context:** GitHub Pages serves from a static directory. Hash routing (`/#/...`) avoids the 404-on-refresh problem inherent to HTML5 history routing on static hosts.

**Status:** [ ] pending

---

## Implementation Order

Sub-tasks are ordered by dependency:

```
1 (scaffold) → 2 (data layer) → 3 (auth) → 4 (dashboard) → 5 (create experiment)
→ 6 (experiment workspace) → 7 (participant entry) → 8 (container exercise)
→ 9 (results) → 10 (deployment)
```

Each sub-task produces a working, runnable state — no sub-task leaves the app broken.
