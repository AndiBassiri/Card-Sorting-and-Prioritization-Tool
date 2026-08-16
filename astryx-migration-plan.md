# Astryx Design System Migration Plan

## Overview

Migrate the CardSortingMaster research app to the Astryx v0.4.1 design system
(156 components, CSS Modules preserved alongside, neutral theme).

**Approach:** Follow the Astryx-recommended frame-first, incremental migration.
No big-bang rewrites. Each sub-task targets one layer of the app, keeps
existing routing and business logic intact, and leaves every other surface
untouched until its own sub-task.

**Key constraints from AGENTS.md:**

- No raw `<div>` for layout/spacing — use Astryx layout components instead.
- Custom styles must use `var(--color-*|--spacing-*|--radius-*)` tokens — no
  hardcoded hex or px values.
- StyleX compiler is **not** needed — components ship pre-compiled; swizzle is
  out of scope for this plan.
- The neutral theme is already installed. Use the pre-built path
  (`/built` + `theme.css`) for optimal performance.

**Token name mapping** (old project vars → Astryx equivalents, for reference
during sub-tasks):

| Old project token | Astryx token |
|---|---|
| `--color-bg` | `--color-background-body` |
| `--color-surface` | `--color-background-surface` |
| `--color-text` | `--color-text-primary` |
| `--color-text-muted` | `--color-text-secondary` |
| `--color-accent` | `--color-accent` |
| `--color-danger` | `--color-error` |
| `--color-border` | `--color-border` |
| `--space-4` | `--spacing-4` |
| `--radius-md` | `--radius-element` |
| `--radius-lg` | `--radius-container` |
| `--shadow-sm` | `--shadow-low` |
| `--shadow-md` | `--shadow-med` |

---

## Sub-Task 1 — Foundation: CSS Imports & Theme Provider

**Status:** `[x] done`

### Intent
Wire the two required Astryx base CSS files and wrap the app root in
`<Theme>` with the neutral theme. Nothing visible changes yet — this just
ensures every subsequent sub-task has styled Astryx components from the start.
Run the foundation smoke test to confirm the layer order is correct before
touching any UI.

### Expected Outcomes
- `src/main.tsx` imports `@astryxdesign/core/reset.css` and
  `@astryxdesign/core/astryx.css` after `./index.css`.
- `src/App.tsx` wraps its router in `<Theme theme={neutralTheme} mode="system">`.
- `@astryxdesign/theme-neutral/theme.css` is imported.
- `npx astryx doctor` shows no failures.
- Foundation smoke test passes: a `<Button label="test" variant="primary" />`
  rendered anywhere has non-zero `paddingInline`.

### Todo List
- [x] In `src/main.tsx` add these imports after `./index.css`.
- [x] In `src/App.tsx` import `Theme` from `@astryxdesign/core/theme` and
  `neutralTheme` from `@astryxdesign/theme-neutral/built`, then wrap the
  router JSX in `<Theme theme={neutralTheme} mode="system">`.
- [x] Audit `src/index.css` for any unlayered resets — wrapped in `@layer reset`.
- [x] `npm run build` — zero TypeScript or Vite errors.
- [x] Add `<LinkProvider component={Link}>` in `App.tsx` for router-aware `href` props.

---

## Sub-Task 2 — Shell: Replace ResearcherLayout with AppShell + TopNav

**Status:** `[x] done`

### Expected Outcomes
- `src/components/researcher/ResearcherLayout.tsx` uses `AppShell`, `TopNav`,
  `TopNavHeading`, `TopNavItem`, and `Button`.
- Navigation links use `href` via `LinkProvider`.
- "Sign out" action uses Astryx `Button` variant `"ghost"`.
- `ResearcherLayout.module.css` is deleted.

---

## Sub-Task 3 — Shell: ParticipantLayout

**Status:** `[x] done`

### Expected Outcomes
- `src/components/participant/ParticipantLayout.tsx` uses `AppShell`
  with no sideNav and no topNav (`contentPadding={0} height="fill"`).
- `ParticipantLayout.module.css` is deleted.

---

## Sub-Task 4 — Shared Primitive: ConfirmModal → Astryx AlertDialog + Dialog

**Status:** `[x] done`

### Expected Outcomes
- `src/components/ConfirmModal.tsx` uses `AlertDialog` (danger=true) or
  `Dialog` (danger=false).
- External API (`title`, `message`, `onConfirm`, `onCancel`, `danger`,
  `confirmLabel`, `cancelLabel`) preserved — all call sites unchanged.
- `ConfirmModal.module.css` deleted.

---

## Sub-Task 5 — Page Primitives: Buttons & Form Inputs (Researcher Pages)

**Status:** `[x] done`

### Expected Outcomes
- No raw `<button>` elements in `src/pages/researcher/`.
- No raw `<input type="text">` or `<textarea>` in researcher pages.
- All pages use `Button`, `TextInput`, `TextArea`, `NumberInput`,
  `RadioList`/`RadioListItem`.
- `AlertDialog` inline in `EditExperimentPage`.

---

## Sub-Task 6 — Page Layout: Status Badges, Cards, and Lists

**Status:** `[x] done`

### Expected Outcomes
- Experiment status indicators use `Token`.
- `ExperimentListPage` uses `ClickableCard` + `Token`.
- `ExperimentSessionsPage` session status uses `Token`.
- `ExperimentLayout` status badge uses `Token`.

---

## Sub-Task 7 — Participant Page: Card Sorting Surface

**Status:** `[x] done`

### Expected Outcomes
- `ParticipantPage.tsx` uses `Button`, `TextInput`, `AlertDialog`.
- `ContainerExercise.tsx` action buttons use `Button`.
- dnd-kit drag logic and `.cardsorting-ghost` ghost CSS untouched.

---

## Sub-Task 8 — Cleanup: Token Aliases in index.css

**Status:** `[x] done`

### Expected Outcomes
- `src/index.css` `:root` block replaced with thin aliases mapping legacy
  project tokens to Astryx `var(--token)` references.
- All CSS Module files continue to resolve to Astryx theme values.
- Both light and dark modes resolve correctly.

---

## Bug Fixes Applied (post-migration)

**Status:** `[x] done`

- `src/lib/storage/localStorageAdapter.ts` — fixed TS2783: duplicate `set_id`
  in object spread. Refactored to spread first, then conditionally assign
  `set_id` if missing from stored data.
- `src/pages/researcher/CreateExperimentPage.tsx` — fixed TS2345: added
  missing `set_id: null` to `cardEntities` map so objects satisfy `Card[]`.
- `npm run build` now exits with code 0, zero TypeScript errors.

---

## Notes for Implementation

- Always read `npx astryx component <Name>` before writing any component usage.
- For each sub-task, run `npm run build` before moving on.
- Do not use StyleX (`stylex.create`) in this app — it requires a Vite plugin.
  Use `className` with `var(--token-name)` in CSS Modules, or the `xstyle`
  prop only if a StyleX Vite plugin is later added.
- The AGENTS.md file at the project root is the authoritative quick reference.
  Re-read it before each sub-task.
- `npx astryx search "<thing>"` is useful when unsure which component to use.
- `TextInput`/`TextArea` `onChange` receives the value string directly, not an
  event — use `onChange={setValue}`.
- `AlertDialog` requires `isOpen` + `onOpenChange` + `description` (not
  `message`).
- `Token` `color` prop: `draft→gray`, `open→blue`, `closed→purple`,
  `completed→green`, `in_progress→blue`.
- The chunk size advisory from Vite is expected — Astryx ships pre-compiled
  components (~611 KB). Code-split with dynamic imports if needed.
