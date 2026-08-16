# Experiment UI Enhancements Plan

## Top-Level Overview

Three independent UI improvements to the researcher's experiment detail view and the participant card-sorting flow:

1. **Move "Edit settings" button to the experiment header** — relocate the button from `ExperimentOverviewPage`'s sidebar into `ExperimentLayout`'s header row (next to the name and status badge), then delete the now-empty Settings card from the Overview page.
2. **Participant link opens in a new tab** — wrap the URL text in `ExperimentOverviewPage` inside an `<a target="_blank">` so a researcher can click it directly.
3. **Card sets (multiple sets per experiment)** — introduce a `CardSet` concept. Each set has its own independent pool of cards **and** its own independent containers. On the participant side, sets are shown as tabs; completing a set's containers shows a done banner with a "Next set" button if more sets remain. On the researcher side, the Cards management page gains a set selector. The Results page gains a set selector too, showing cards/containers scoped to the selected set.

**Confirmed design decisions:**
- Each set has its own containers (not shared across sets).
- "Next set" appears only when all containers in the current set are completely full.
- Results page shows a per-set selector; results are scoped to the selected set.
- Cards with `set_id = null` remain uncategorized / compatible with existing seed data.

---

## Sub-Tasks

---

### Sub-Task 1 — Move "Edit settings" button to the experiment header

**Intent**  
The "Edit settings" button is currently isolated in a sidebar card on the Overview page. Moving it to `ExperimentLayout`'s shared header makes it accessible from every tab (Overview, Cards, Sessions, Results), reduces visual clutter on the Overview page, and removes the settings card entirely.

**Expected Outcomes**  
- An "Edit settings" button appears in the `ExperimentLayout` header row alongside the experiment name and status badge.
- The Settings section card (`<section className={styles.actionsCard}>` for "Settings") is removed from `ExperimentOverviewPage`.
- All other content on the Overview page is unchanged.
- The button navigates to `/experiments/:experimentId/settings` as before.

**Todo List**  
1. In `src/pages/researcher/ExperimentLayout.tsx`: import `useNavigate`, add an "Edit settings" button to the `.headerMain` row (after the title row / meta line), styled as a small secondary/ghost button.
2. In `src/pages/researcher/ExperimentLayout.module.css`: update `.headerMain` to be `justify-content: space-between` and add a `.headerActions` rule to position the button flush right.
3. In `src/pages/researcher/ExperimentOverviewPage.tsx`: remove the entire `<section className={styles.actionsCard}>` block that contains the "Settings" heading and "Edit settings" button.
4. In `src/pages/researcher/ExperimentOverviewPage.module.css`: remove any CSS that was solely for `.settingsButton` if it is no longer used.

**Relevant Context**  
- `src/pages/researcher/ExperimentLayout.tsx` — `headerMain` / `titleRow` divs; `useNavigate` not yet imported here
- `src/pages/researcher/ExperimentOverviewPage.tsx` — settings card block, `settingsButton` style
- `src/pages/researcher/ExperimentLayout.module.css` — existing `.headerMain` flex layout

**Status** — `[x] done`

---

### Sub-Task 2 — Participant link opens in a new tab

**Intent**  
Researchers currently see the participant URL displayed as `<code>` text with a "Copy link" button but cannot click the URL itself. Making the URL a hyperlink (`<a target="_blank">`) adds a natural affordance for quickly previewing the participant view.

**Expected Outcomes**  
- The participant link text in `ExperimentOverviewPage` is a clickable `<a>` element.
- Clicking the link opens the participant URL in a new browser tab.
- The copy-to-clipboard button remains and behaves as before.
- The visual treatment of the link stays consistent with the existing `linkBox` style.

**Todo List**  
1. In `src/pages/researcher/ExperimentOverviewPage.tsx`: replace the `<code className={styles.linkText}>` inside `.linkBox` with `<a href={participantLink} target="_blank" rel="noopener noreferrer" className={styles.linkText}>`.
2. In `src/pages/researcher/ExperimentOverviewPage.module.css`: update `.linkText` to include `word-break: break-all` and link-style affordances (color, underline-on-hover) so it looks intentionally clickable.

**Relevant Context**  
- `src/pages/researcher/ExperimentOverviewPage.tsx` — `linkBox` / `linkText` block at lines 126–128
- `src/pages/researcher/ExperimentOverviewPage.module.css` — `.linkText` rule

**Status** — `[x] done`

---

### Sub-Task 3 — Multiple card sets: data model + storage

**Intent**  
Introduce a `CardSet` entity. Each set is an independent slice of an experiment with its own cards and its own containers. The `Card` and `Container` models each gain a nullable `set_id` field for backward compatibility. Storage gains full CRUD for sets and the `useCardSets` hook.

**Expected Outcomes**  
- `src/lib/models/index.ts` has a new `CardSet` interface (`id`, `experiment_id`, `name`, `order`, `created_at`).
- `Card` interface has a new `set_id: string | null` field.
- `Container` interface has a new `set_id: string | null` field.
- `StorageAdapter` gains `getCardSets`, `saveCardSet`, `deleteCardSet` methods.
- `LocalStorageAdapter` implements those methods (key `cardsorting_sets_{experimentId}`).
- `useStorage.ts` exports a `useCardSets(experimentId)` hook.
- All existing reads of `getCards` and `getContainers` remain backward compatible — cards/containers with `set_id = null` are treated as uncategorized (not broken by the new field).

**Todo List**  
1. `src/lib/models/index.ts`: add `CardSet` interface; add `set_id: string | null` to `Card`; add `set_id: string | null` to `Container`.
2. `src/lib/storage/types.ts`: add `getCardSets(experimentId): CardSet[]`, `saveCardSet(set: CardSet): void`, `deleteCardSet(id: string, experimentId: string): void` to `StorageAdapter`; import `CardSet` from models.
3. `src/lib/storage/localStorageAdapter.ts`: implement the three new methods; add `set_id: null` defaulting in `getCards` and `getContainers` reads so old data without the field still deserializes correctly.
4. `src/hooks/useStorage.ts`: add `useCardSets(experimentId)` hook following the same `useState + useEffect` pattern as `useCards`.

**Relevant Context**  
- `src/lib/models/index.ts` — existing `Card` and `Container` interfaces
- `src/lib/storage/types.ts` — `StorageAdapter` interface; already imports `Card`, `Container` from models
- `src/lib/storage/localStorageAdapter.ts` — `getCards`/`saveCard` as implementation reference; localStorage key pattern
- `src/hooks/useStorage.ts` — `useCards` hook as pattern reference

**Status** — `[x] done`

---

### Sub-Task 4 — Card sets UI: researcher Cards page

**Intent**  
The researcher needs to create and manage sets, assign cards and containers to them. The `ExperimentCardsPage` gains a set-selector tab row at the top. When a set tab is active, only that set's cards and containers are shown. A "+ New set" action creates a set inline. Deleting a set moves its cards/containers back to uncategorized.

**Expected Outcomes**  
- A set-selector tab row appears above the card list: "All" + one tab per set + "+ New set" button.
- Selecting a set tab filters the card list to only cards with that `set_id`.
- The "Add card" form automatically assigns `set_id` when a specific set tab is selected.
- A "New set" inline form prompts for a name and calls `storage.saveCardSet`.
- A delete control on each set tab removes the set and nullifies `set_id` on its cards and containers.
- The existing card editing, add, CSV import, and reorder features are preserved.

**Todo List**  
1. In `src/pages/researcher/ExperimentCardsPage.tsx`: import `useCardSets`; add `activeSetId` state (`null` = "All"); render the set-selector tab bar; filter displayed cards by `activeSetId`; pass `set_id: activeSetId` when creating new cards; add new-set creation and set deletion handlers.
2. In `src/pages/researcher/ExperimentCardsPage.module.css`: add `.setTabs`, `.setTab`, `.setTabActive`, `.setTabNew` styles for the set-selector bar.

**Relevant Context**  
- `src/pages/researcher/ExperimentCardsPage.tsx` — existing card list, add-card form, inline edit state
- `src/hooks/useStorage.ts` — `useCardSets` (added in Sub-Task 3)
- `src/lib/storage/types.ts` — `saveCardSet`, `deleteCardSet` (added in Sub-Task 3)

**Status** — `[x] done`

---

### Sub-Task 5 — Card sets UI: participant view (tabs + "Next set" flow)

**Intent**  
From the participant's perspective, sets appear as tabs at the top of the exercise view. Each set's `ContainerExercise` uses only that set's cards and containers. When all containers in the current set are full, the done banner shows. If another set exists, a "Next set →" button appears in the banner. Clicking it advances to the next tab. The session is marked `completed` only after the final set's containers are all full.

**Expected Outcomes**  
- If the experiment has zero or one set (or all cards are uncategorized), the participant view is unchanged.
- If multiple sets exist, a tab row appears above the exercise. The participant can click any tab to switch sets freely.
- The done banner for a non-final set shows "Next set →" alongside the existing checkmark message.
- The done banner for the final set shows the normal "All sections are full" message without a "Next set" button.
- The session is marked `completed` only when the final set's containers are all full (or the single/uncategorized set completes as today).
- Placements for different sets are independent (each set's cards are a separate pool passed to `ContainerExercise`).

**Todo List**  
1. In `src/pages/participant/ContainerExercise.tsx`: add optional `onSetComplete?: () => void` prop. When `allContainersFull` triggers: if `onSetComplete` is provided, call it instead of directly marking the session completed (that responsibility moves to the parent for multi-set experiments); if `onSetComplete` is not provided, retain the existing behavior (mark session completed directly).
2. In `src/pages/participant/ParticipantPage.tsx`: import `useCardSets` and `useContainers` (already imported); compute sets from `useCardSets`; manage `activeSetIndex` state; in the `exercise` step render the set tab row when `sets.length > 1`, then render `ContainerExercise` with only the active set's cards and containers; pass `onSetComplete` callback that advances `activeSetIndex` (or marks session complete if on the last set).
3. In `src/pages/participant/ParticipantPage.module.css`: add `.setTabBar`, `.setTab`, `.setTabActive` styles.
4. In `src/pages/participant/ContainerExercise.module.css`: add `.nextSetButton` style for the "Next set →" button inside the done banner.

**Relevant Context**  
- `src/pages/participant/ContainerExercise.tsx` — `allContainersFull` effect at line 104–115, `doneBanner` at line 289
- `src/pages/participant/ParticipantPage.tsx` — `exercise` step rendering `ContainerExercise` at line 406; `useContainers` already imported
- `src/hooks/useStorage.ts` — `useCardSets` (added in Sub-Task 3)

**Status** — `[x] done`

---

### Sub-Task 6 — Results page: per-set selector

**Intent**  
The Results page currently aggregates all cards and containers for the experiment. With sets, it should show a set selector at the top (matching the pattern used in the researcher Cards page). When a set is selected, only that set's cards and containers feed into `aggregateResults`, and the distribution bars, scores, and breakdowns reflect only that slice of data.

**Expected Outcomes**  
- A set-selector tab row appears at the top of `ExperimentResultsPage` (visible only when the experiment has sets).
- Selecting a set tab filters `cards` and `containers` passed to `aggregateResults` to only those with that `set_id`.
- The existing sort options, distribution bars, and detail panels work unchanged within the selected set scope.
- If the experiment has no sets, the page renders exactly as today.

**Todo List**  
1. In `src/pages/researcher/ExperimentResultsPage.tsx`: import `useCardSets`; add `activeSetId` state; render the set-selector tab row when sets exist; derive `filteredCards` and `filteredContainers` from the selected set; pass those to `aggregateResults` instead of the raw `cards`/`containers`.
2. In `src/pages/researcher/ExperimentResultsPage.module.css`: add `.setTabs`, `.setTab`, `.setTabActive` styles (can mirror the cards page styles).

**Relevant Context**  
- `src/pages/researcher/ExperimentResultsPage.tsx` — `useCards`, `useContainers` imports at top; `aggregateResults` call in the render
- `src/hooks/useStorage.ts` — `useCardSets` (added in Sub-Task 3)

**Status** — `[x] done`
