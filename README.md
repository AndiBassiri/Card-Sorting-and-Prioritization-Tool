# Card Sorting & Prioritization Research App

A self-contained web application for conducting card-sorting and prioritization research exercises with participants. Built for UX researchers who need to collect, compare, and analyze how participants rank and categorize items.

Deployed to **GitHub Pages** — no server required. All data persists in `localStorage`.

---

## Quick Start

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) and log in with the researcher password (`wxoresearcher` in development).

---

## Researcher Login

The researcher interface is protected by a single shared password. The password is stored as a SHA-256 hash in the environment variable `VITE_RESEARCHER_PASSWORD_HASH`.

**Default password:** `wxoresearcher`

**To change the password:**

```bash
echo -n "your-new-password" | shasum -a 256
```

Copy the resulting hash into `.env`:

```
VITE_RESEARCHER_PASSWORD_HASH=<hash>
```

The session ends when the browser tab is closed (uses `sessionStorage`).

---

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `VITE_RESEARCHER_PASSWORD_HASH` | Yes | SHA-256 hash of the researcher password |

Copy `.env.example` to `.env` and fill in values before running locally.

---

## Participant Access

Each experiment has a single shareable link:

```
/#/participate/:experimentId
```

Participants visit the link, enter their email, and complete the exercise. They can return to the same link at any time to resume or restart (while the experiment is open).

No login or pre-registration is required for participants.

---

## Deployment to GitHub Pages

A GitHub Actions workflow (`.github/workflows/deploy.yml`) automatically builds and deploys to the `gh-pages` branch on every push to `main`.

**Manual steps:**

1. Fork or clone this repository
2. Go to **Settings → Pages** and set the source to the `gh-pages` branch
3. Add `VITE_RESEARCHER_PASSWORD_HASH` as a **repository secret** (Settings → Secrets → Actions)
4. Push to `main` — the workflow handles the rest

---

## Data Persistence

All data is stored in `localStorage` under keys prefixed with `cardsorting_`. Data persists between browser sessions on the same device and browser.

The storage layer is behind a `StorageAdapter` interface (`src/lib/storage/types.ts`). A Supabase or other backend adapter can be substituted without changing any UI code.

**Seed data** is automatically loaded on first run: an "Agent Observability Prioritization" demo experiment with 10 cards and 3 containers.

---

## Architecture

```
src/
  lib/
    models/       TypeScript entity interfaces (Experiment, Card, Container, Session, Placement)
    storage/      Data-access layer — LocalStorageAdapter + StorageAdapter interface
    auth/         Password gate (SHA-256 comparison, sessionStorage session)
    utils/        Helpers: card import validation, aggregate scoring, email masking
  components/
    ui/           Reusable primitives (Button, Badge, Card, Modal, etc.)
    researcher/   Researcher-only components
    participant/  Participant-only components
  pages/
    researcher/   Route-level pages for the researcher interface
    participant/  Route-level pages for the participant flow
  hooks/          React hooks wrapping the storage adapter
  App.tsx         HashRouter + route tree
```

### Routing

Hash-based routing (`/#/...`) is used so the app works on GitHub Pages static hosting without any server-side redirect configuration.

| Route | Description |
|---|---|
| `/#/` | Redirects to `/#/experiments` |
| `/#/login` | Researcher password login |
| `/#/experiments` | Experiment dashboard |
| `/#/experiments/new` | Create experiment |
| `/#/experiments/:id/overview` | Experiment overview + open/close controls |
| `/#/experiments/:id/cards` | Card list |
| `/#/experiments/:id/sessions` | Session list |
| `/#/experiments/:id/sessions/:sessionId` | Session detail / replay |
| `/#/experiments/:id/results` | Aggregate results + analysis |
| `/#/participate/:experimentId` | Participant exercise (always public) |

---

## Data Model

### Experiment
| Field | Type | Notes |
|---|---|---|
| `id` | `string` | UUID |
| `name` | `string` | |
| `description` | `string \| null` | |
| `participant_instructions` | `string \| null` | Shown to participants before exercise |
| `exercise_type` | `'container' \| 'free_canvas'` | |
| `status` | `'draft' \| 'open' \| 'closed'` | Controls participant access |
| `created_at` | `string` | ISO-8601 |
| `updated_at` | `string` | ISO-8601 |

### Card
| Field | Type | Notes |
|---|---|---|
| `id` | `string` | UUID |
| `experiment_id` | `string` | |
| `label` | `string` | Short name shown on card face |
| `description` | `string \| null` | Supporting text |
| `metadata` | `Record<string, string> \| null` | Arbitrary key/value (e.g. category, persona) |
| `order` | `number` | Display order in unassigned pool |

### Container
| Field | Type | Notes |
|---|---|---|
| `id` | `string` | UUID |
| `experiment_id` | `string` | |
| `label` | `string` | e.g. "High Priority" |
| `description` | `string \| null` | |
| `max_cards` | `number \| null` | Capacity limit; null = unlimited |
| `weight` | `number` | Used in aggregate scoring formula |
| `order` | `number` | Display order |

### Session
| Field | Type | Notes |
|---|---|---|
| `id` | `string` | UUID |
| `experiment_id` | `string` | |
| `email` | `string` | Lowercased; unique per experiment |
| `status` | `'pending' \| 'in_progress' \| 'completed'` | |
| `started_at` | `string \| null` | ISO-8601 |
| `completed_at` | `string \| null` | ISO-8601 |
| `created_at` | `string` | ISO-8601 |

### Placement
| Field | Type | Notes |
|---|---|---|
| `id` | `string` | UUID |
| `session_id` | `string` | |
| `card_id` | `string` | |
| `container_id` | `string \| null` | null = unassigned pool |
| `rank` | `number \| null` | Position within container (0-based) |
| `updated_at` | `string` | ISO-8601; updated on each autosave |

---

## Aggregate Scoring Formula

For container experiments, each card is assigned an **average priority score**:

```
avgScore = sum(containerWeight × timesPlaced) / totalCompletedSessions
```

Where `containerWeight` is the numeric weight configured on each container (e.g. High Priority = 3, Useful = 2, Low Priority = 1).

The formula is documented inline in the Results view.

---

## Key Assumptions

1. **Single-device data** — `localStorage` does not sync across devices. Researchers and participants should use the same browser/device for a session.
2. **No participant authentication** — participants are identified by email per experiment. Anyone with the link and a valid email address can participate.
3. **Researcher password is shared** — there is one password for all researchers. It should be changed if compromised.
4. **No email is sent** — participants are directed to the link out-of-band (Slack, email, etc.). The app does not send invitations.
5. **Completed sessions are immutable by default** — a participant can only modify their responses via "Start Over", which deletes all placements and resets their session.
6. **Free canvas mode** stores normalized coordinates (0–1 range) to support cross-screen comparison in future analysis.
