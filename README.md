# Card Sorting & Prioritization Tool

A multi-participant research application for card sorting, prioritization, axis mapping, and affinity mapping. Researchers configure studies and review shared results; participants use an experiment link and their email address to save and resume a response.

The production frontend is published at [andibassiri.github.io/Card-Sorting-and-Prioritization-Tool](https://andibassiri.github.io/Card-Sorting-and-Prioritization-Tool/). GitHub Pages hosts the static Vite application, while Supabase provides shared persistence, authentication, row-level security, and participant operations.

## Features

- Container studies with researcher-defined categories, capacities, and scoring weights
- Free Canvas studies with two templates:
  - **Axis Map:** two centered axes with researcher-defined left, right, top, and bottom labels
  - **Three-Section Affinity Map:** three vertical columns or horizontal bands with optional labels; guides are visual only and never snap or classify cards
- Multiple card sets per experiment with participant progress saved between sets
- Debounced autosave, explicit save status, cross-browser resume, and start-over support
- Researcher session replay and aggregate results
- Free Canvas relationship networks based on nearest-neighbor placement patterns; Axis Map studies also summarize average position and dispersion
- Two seeded demo studies installed by the initial database migration

## Prerequisites

- Node.js 22
- npm
- A Supabase project, or Docker for the Supabase local development stack
- The [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started), which can be run with `npx supabase`

## Local Setup

Install dependencies and create a local environment file:

```bash
npm install
cp .env.example .env.local
```

### Option 1: Use a hosted Supabase project

1. Create a Supabase project. The production project is expected to be named `card-sorting-master` in `us-east-2`; another name or region is fine for development.
2. Copy the project URL and browser-safe publishable key from the Supabase project settings into `.env.local`. Older projects may label the publishable key as the `anon` key.
3. Link the repository and apply its committed migrations:

```bash
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase db push
```

### Option 2: Use Supabase locally

Start the local stack and recreate the database from the committed migrations:

```bash
npx supabase start
npx supabase db reset
npx supabase status
```

Copy the local API URL and publishable/anon key reported by `supabase status` into `.env.local`. Local Studio is available at the URL printed by the same command.

### Create the researcher identity

The researcher login looks password-only in the app, but authenticates a single hidden, confirmed Supabase Auth user. Create that user in **Authentication → Users** with:

- The same email used for `VITE_RESEARCHER_AUTH_EMAIL`
- The password researchers will enter in the app
- Email marked as confirmed

For the initial deployment, use the password `wxoresearcher`. You can create or update the hidden identity with the idempotent setup helper:

```bash
SUPABASE_URL=https://your-project-ref.supabase.co \
SUPABASE_SECRET_KEY=your-server-side-secret-key \
RESEARCHER_AUTH_EMAIL=researcher@card-sorting.invalid \
RESEARCHER_PASSWORD=wxoresearcher \
npm run setup:researcher
```

Run this only in a trusted terminal. `SUPABASE_SECRET_KEY` is server-side setup material and must never be placed in `.env.local`, a `VITE_*` variable, GitHub Actions variables, or the browser bundle.

The helper assigns the immutable app-metadata role `researcher`. If you create the user manually, assign the role in the Supabase SQL editor by replacing the example address and running:

```sql
update auth.users
set raw_app_meta_data =
  coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"researcher"}'::jsonb
where lower(email) = lower('researcher@card-sorting.invalid');
```

Disable public user sign-up in the project’s Auth settings. Participants do not create Auth accounts; only the hidden researcher identity signs in through Supabase Auth. The researcher session uses `sessionStorage`, so closing the tab signs the researcher out.

Start the application:

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

## Environment Variables

| Variable                        | Required | Description                                                        |
| ------------------------------- | -------: | ------------------------------------------------------------------ |
| `VITE_SUPABASE_URL`             |      Yes | Supabase project API URL                                           |
| `VITE_SUPABASE_PUBLISHABLE_KEY` |      Yes | Browser-safe Supabase publishable key (or local/legacy `anon` key) |
| `VITE_RESEARCHER_AUTH_EMAIL`    |      Yes | Email of the hidden, confirmed researcher Auth identity            |

All three values are embedded into the browser bundle. This is expected: authorization is enforced by database grants, row-level security, and narrowly scoped participant functions. Never put a Supabase secret key or service-role key in a `VITE_*` variable.

## Researcher and Participant Access

Researchers use `/#/login` and enter only the password for the hidden Auth identity. Authenticated users must have `app_metadata.role = "researcher"` to receive researcher data access.

Each open experiment has a participant URL:

```text
/#/participate/:experimentId
```

Participants enter an email address to create or resume a response. No verification email is sent and no participant Auth account is created. Consequently, anyone who knows an experiment link and another participant’s email can resume, restart, or overwrite that response. Do not describe the participant flow as identity verification, and avoid using the tool for data that requires stronger access controls.

## Shared Persistence and Security

The application reads and writes shared Supabase data asynchronously. Researcher views refetch current results, and participant changes surface saving, saved, failure, and retry states. Browser `localStorage` data from earlier versions is not migrated.

The schema is managed by timestamped files in `supabase/migrations/` and includes experiments, card sets, cards, containers, sessions, and placements. Free Canvas placements store normalized card-center coordinates from `0` to `1`, allowing replay and aggregation across screen sizes.

Anonymous browser clients have no direct table access. They can execute only these validated database functions:

- `get_participant_experiment`
- `open_participant_session`
- `save_participant_progress`
- `restart_participant_session`
- `complete_participant_session`

The functions validate experiment status, session and email consistency, referenced cards and containers, container capacities, coordinate bounds, and completion requirements. Authenticated researchers with the required app-metadata role receive RLS-protected management access.

Changing cards, containers, the exercise type/template, axes, or guides after responses exist requires destructive confirmation. A confirmed structural edit atomically removes affected sessions and placements before applying the change.

## Results

Container studies calculate each card’s average priority score across completed sessions:

```text
average score = sum(container weight for each placement) / completed sessions
```

Free Canvas studies calculate spatial relationships separately for each card set. For each completed response, every card uses up to its three nearest neighbors. Pair scores are averaged across completed responses and classified as strong (at least 70%), moderate (40–69%), or weak (below 40%). The network initially shows strong and moderate edges, with controls for revealing weaker relationships. Axis Map results additionally show average normalized position, dispersion, and participant-level points.

## Architecture

```text
src/
  lib/
    models/       Shared domain and canvas configuration types
    supabase/     Browser client and asynchronous data repositories
    auth/         Password-only researcher sign-in and tab-scoped session
    utils/        Import, scoring, relationship, and display helpers
  components/
    researcher/   Researcher management and result components
    participant/  Container and Free Canvas exercise components
  pages/          Hash-routed researcher and participant screens
  hooks/          Query and mutation hooks for async repositories
supabase/
  migrations/     Schema, RLS, functions, and idempotent demo data
```

Hash routing keeps static GitHub Pages URLs reload-safe. Important routes include:

| Route                                    | Description                             |
| ---------------------------------------- | --------------------------------------- |
| `/#/login`                               | Researcher password login               |
| `/#/experiments`                         | Researcher experiment dashboard         |
| `/#/experiments/new`                     | Create a container or Free Canvas study |
| `/#/experiments/:id/overview`            | Study settings and open/close controls  |
| `/#/experiments/:id/cards`               | Card and card-set management            |
| `/#/experiments/:id/sessions`            | Participant sessions                    |
| `/#/experiments/:id/sessions/:sessionId` | Exact response replay                   |
| `/#/experiments/:id/results`             | Aggregate results and analysis          |
| `/#/participate/:experimentId`           | Public participant flow                 |

## GitHub Pages Deployment

The workflow in `.github/workflows/deploy.yml` runs for pushes to `main` and can also be started manually. It installs with Node 22, lints, tests, builds, uploads `dist` as a Pages artifact, and deploys through GitHub’s official Pages actions. It does not publish or modify a `gh-pages` branch.

Configure the repository once:

1. In **Settings → Pages**, choose **GitHub Actions** as the build and deployment source.
2. In **Settings → Secrets and variables → Actions → Variables**, add `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and `VITE_RESEARCHER_AUTH_EMAIL` with the production project values.
3. Confirm the production Supabase project has the migrations, hidden researcher identity, role metadata, confirmed email, and disabled public sign-up described above.
4. Push to `main` or run **Deploy to GitHub Pages** from the Actions tab.

The workflow uses `contents: read`, `pages: write`, and `id-token: write` permissions and deploys through the protected `github-pages` environment. Enforce HTTPS in the Pages settings after the first successful deployment.

## Validation

Run the same checks used by deployment:

```bash
npm run lint
npm exec vitest -- run --passWithNoTests
npm run build
```

Before accepting a production deployment, verify that the live URL returns the application, assets load under the repository subpath, a hash route reloads successfully, the researcher login works, and a participant response submitted from another browser appears in researcher results.

## Privacy and Operational Notes

- Participant emails are stored in Supabase and act as resume keys; they are not verified identities.
- The application sends no invitations or email. Distribute experiment links out of band.
- The single researcher password is shared by everyone with researcher access. Rotate it in Supabase if it is disclosed.
- Completed responses can be reset only through the explicit start-over flow or by an authorized researcher operation.
- Supabase backups, retention, privacy notices, and regional requirements remain the project owner’s responsibility.
