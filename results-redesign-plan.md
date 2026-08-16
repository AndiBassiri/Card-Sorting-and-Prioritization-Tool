# Results Page Redesign Plan

## Overview

The current results page surfaces raw aggregation data (counts, percentages, weighted scores) but
does not translate that data into actionable insights for researchers. The researcher's primary
question is: **"Where do participants agree a card belongs, and how strongly do they agree?"**

The redesign replaces the dense, analytics-style table with a card-centric layout that leads with
consensus signals. The weighted average score, formula note, and distribution bar are removed or
demoted — they add noise rather than clarity.

The existing `CardAggregate` data model already contains everything needed; the changes are
primarily in presentation and computed signals derived from existing fields.

---

## Sub-Tasks

---

### Sub-Task 1 — Add consensus metrics to `aggregateResults`

**Intent**
The `CardAggregate` interface needs two new derived fields that the redesigned UI will use as
primary signals:

- `consensusContainerId: string | null` — the container ID where the plurality of participants
  placed this card (ties broken by container weight; null if 0 placements).
- `consensusPct: number` — the percentage of completed sessions that placed the card in
  `consensusContainerId` (0 if unplaced across all sessions).
- `consensusStrength: 'strong' | 'moderate' | 'split'` — a categorical label derived from
  `consensusPct`:
  - `strong` ≥ 60 %
  - `moderate` 40–59 %
  - `split` < 40 %

These fields are pure derived calculations from the already-computed `countByContainer` and
`totalSessions` fields — no new data fetching required.

**Expected Outcomes**
- `CardAggregate` has the three new fields above.
- `aggregateResults` populates them for every card.
- No existing fields are changed or removed.

**Todo List**
1. Add the three new fields to the `CardAggregate` interface in
   `src/lib/utils/aggregateResults.ts`.
2. In the per-card loop inside `aggregateResults`, after `countByContainer` is fully populated,
   compute `consensusContainerId` by finding the container with the highest count (use container
   weight as a tiebreaker, favour the higher-weight container).
3. Compute `consensusPct` from `countByContainer[consensusContainerId] / totalCompleted * 100`,
   rounded to the nearest integer.
4. Derive `consensusStrength` from the `consensusPct` thresholds above.

**Relevant Context**
- File: `src/lib/utils/aggregateResults.ts`
- Interface: `CardAggregate`
- Function: `aggregateResults` — the per-card loop runs from line 63 to line 139.
- The `topContainer` (highest-weight container) already exists; `consensusContainerId` is
  different — it is the container where the *most votes* landed, which may not be the
  highest-weight one.

**Status** `[ ] pending`

---

### Sub-Task 2 — Redesign the results page layout

**Intent**
Replace the table-centric layout with a card-list layout that puts consensus front and centre.
Each card item shows: the card label, the consensus container badge (coloured by container),
the consensus percentage as a bold number, the consensus strength label, and a compact
secondary breakdown showing how remaining placements split across other containers.

The formula note, "Avg score", "Top %", and the distribution bar column are removed. The
`<select>` sort dropdown is replaced by clickable column headers above the list. A filter
dropdown for consensus container is kept.

Layout change summary:
- Remove: `<table>` structure, `DistributionBar` component, `CardDetailPanel` component,
  formula note block, "Avg score" column, "Top %" column, sort `<select>` control.
- Add: `ConsensusCard` list-item component with a consensus badge, percentage, strength pill,
  and a compact horizontal breakdown showing secondary placements as labelled chips.
- Add: `ResultsHeader` column-header row above the list with sortable columns that toggle
  sort direction on click and show an arrow indicator for the active sort.
- Keep: set tab bar, filter dropdown, empty/no-data states, "no completed sessions" guard.

The sortable column headers replace the sort dropdown entirely. The columns are:
- **Card** — alphabetical sort on the card label
- **Consensus** — sort by `consensusPct` descending/ascending (strongest first by default)
- **Strength** — sort by `consensusStrength` (strong → moderate → split, then reverse)
- **Top-container placements** — sort by `topPriorityPct` descending/ascending

Clicking a column header that is already active toggles the direction (desc → asc → desc).
Clicking a new column header sets it as active with its default direction (desc for all numeric
columns, asc for alphabetical).

**Expected Outcomes**
- The results page renders a vertical list of card items below a sticky header row.
- The header row has four labelled column headers; the active sort column shows an up/down arrow.
- Each item leads with a coloured container badge (the consensus container label) and a large
  consensus percentage.
- A strength pill ("Strong", "Moderate", "Split") gives an at-a-glance quality signal.
- A secondary breakdown row under each card shows the distribution across all containers as
  labelled percentage chips (e.g. "High 83% · Useful 17%"), replacing the graphical distribution
  bar.
- The sort `<select>` dropdown is gone.
- No formula note, no avg score column, no distribution bar.

**Todo List**
1. Delete the `DistributionBar` and `CardDetailPanel` component functions from the page file.
2. Delete the formula note JSX block and the entire sort `<select>` control group.
3. Write a new `ConsensusCard` component in the page file that accepts a `CardAggregate` and
   the `containers` array (sorted by weight desc), and renders:
   - Card label (and metadata subtitle if present)
   - Consensus container badge: a pill/chip styled with the container's colour (use container
     index for colour, same approach as the current bar segments) showing the container label.
   - Consensus percentage as a prominent number (e.g. "83%").
   - Strength pill: "Strong", "Moderate", or "Split" using different surface colours.
   - Secondary breakdown: a row of small labelled chips showing `containerLabel pct%` for every
     container that received at least one placement, in descending order of count.
4. Write a `ResultsHeader` component that renders a header row with four clickable column cells.
   Each cell receives: the column label, the active `sortKey`, a `sortDir` ('asc'|'desc') and an
   `onClick` handler. The active column shows an arrow icon (▲ or ▼). Inactive columns show a
   neutral sort icon (↕) to indicate they are clickable.
5. Replace the sort `<select>` state (`sortKey: SortKey`) with two pieces of state:
   `sortCol: 'alpha' | 'consensus' | 'strength' | 'top'` (default `'consensus'`) and
   `sortDir: 'asc' | 'desc'` (default `'desc'`). Derive the effective `SortKey` from these two
   values inside a `useMemo` before passing to `sortAggregates`.
6. Update the `SortKey` type in `aggregateResults.ts` to: `'alpha'`, `'consensus_desc'`,
   `'consensus_asc'`, `'strength_desc'`, `'strength_asc'`, `'top_desc'`, `'top_asc'`.
   Remove `'score_desc'`, `'score_asc'`, `'top_pct_desc'`, `'consensus'`, `'disagreement'`.
   Update `sortAggregates` to handle the new keys:
   - `consensus_desc/asc` — sort by `consensusPct`
   - `strength_desc/asc` — sort by mapped strength value (strong=2, moderate=1, split=0)
   - `top_desc/asc` — sort by `topPriorityPct`
   - `alpha` — alphabetical by `card.label`
7. Rename the filter label from "Filter by container" to "Filter by consensus container".
   Update `filterContainerId` filter logic to check `agg.consensusContainerId` directly
   instead of re-computing the max from `countByContainer`.
8. Replace the `<table>` / `<tbody>` structure with: `<ResultsHeader />` + a `<div>` list
   rendering `ConsensusCard` for each aggregate.
9. Remove the `expandedCardId` state and expand/collapse logic — no longer needed.

**Relevant Context**
- File: `src/pages/researcher/ExperimentResultsPage.tsx`
- File: `src/pages/researcher/ExperimentResultsPage.module.css`
- File: `src/lib/utils/aggregateResults.ts` (SortKey type + sortAggregates must be updated)
- Container colour scheme: the current `.distBarSegment` nth-child approach assigns colours by
  index; apply the same logic to container badges using a CSS custom property `--container-index`.
- The `filterContainerId` filter logic currently checks `countByContainer` for max entry; update
  it to check `agg.consensusContainerId` instead — simpler and consistent with the new label.
- Default sort on load: `sortCol = 'consensus'`, `sortDir = 'desc'` (strongest consensus first).

**Status** `[ ] pending`

---

### Sub-Task 3 — Update CSS for the new layout

**Intent**
Replace the table-specific CSS with styles for the new card-list layout and the clickable column
header row. Reuse existing token variables — no raw hex or px values.

**Expected Outcomes**
- The results list renders cleanly with clear visual hierarchy.
- The `ResultsHeader` row aligns visually with the `ConsensusCard` items beneath it; column
  headers are clearly interactive (cursor pointer, hover state).
- The active sort column header shows a directional arrow; inactive columns show a neutral icon.
- Consensus container badges are distinctly coloured per container (using the same index-based
  colour scheme already used for the distribution bar).
- Strength pills have three distinct surface treatments: strong = accent-muted, moderate = a
  neutral surface, split = a warning-surface or border treatment.
- The secondary breakdown chips are visually de-emphasised relative to the consensus badge.
- The layout is responsive and works on narrower viewports.

**Todo List**
1. Remove all table-related CSS classes from `ExperimentResultsPage.module.css`:
   `.tableWrapper`, `.table`, `.th`, `.thCard`, `.thNum`, `.thDist`, `.row`, `.rowExpanded`,
   `.td`, `.tdCard`, `.tdNum`, `.tdScore`, `.tdDist`, `.detailTr`, `.detailTd`,
   `.detailPanel`, `.detailGrid`, `.detailRow`, `.detailLabel`, `.detailLabelMuted`,
   `.detailBarTrack`, `.detailBarFill`, `.detailBarFillMuted`, `.detailCount`, `.detailPct`,
   `.distBar`, `.distBarSegment`.
   Also remove `.formulaNote` and the sort control group styles if they become unused.
2. Add styles for the new components:
   - `.resultsWrapper` — outer container wrapping the header + list; border + border-radius,
     overflow hidden (so header and list share the same rounded card border).
   - `.resultsHeader` — header row: flex row, same horizontal padding as `.cardItem`, border-bottom,
     surface background.
   - `.headerCol` — individual header cell: flex item, font-size xs, uppercase, font-weight 600,
     letter-spacing, cursor pointer, hover colour change, transition.
   - `.headerColActive` — applied to the active sort column; accent colour.
   - `.headerColIcon` — inline sort arrow/icon, margin-left spacing-1.
   - `.cardList` — vertical flex column, no gap (borders between items act as separators).
   - `.cardItem` — list row: white/bg background, border-bottom (except last child), padding,
     flex row, align-items center, gap between sections.
   - `.cardItemMain` — flex 1, flex column: label + breakdown chips row.
   - `.cardItemSignals` — flex-shrink 0, flex row, align-items center, gap: consensus badge +
     consensus pct + strength pill.
   - `.consensusBadge` — pill with container-index-based background colour, white text, font-weight
     600, padding, border-radius full.
   - `.consensusBadge[data-index="0"]`, `[data-index="1"]`, `[data-index="2"]`, `[data-index="3"]`
     — colour assignments mirroring the former dist-bar segment colours.
   - `.consensusPct` — large, bold number, font-variant-numeric tabular-nums, min-width so
     values align across rows.
   - `.strengthPill` — base pill styles: border-radius full, padding, font-size xs, font-weight 500.
   - `.strengthPillStrong` — accent-muted background, accent text.
   - `.strengthPillModerate` — surface background, muted text.
   - `.strengthPillSplit` — border + border-strong colour, muted text (no fill — visually softest).
   - `.breakdown` — flex row, flex-wrap, gap spacing-2, margin-top spacing-1.
   - `.breakdownChip` — font-size xs, color text-muted.
3. Keep all existing classes that are still used: `.page`, `.pageHeader`, `.pageTitle`,
   `.pageSubtitle`, `.setTabBar`, `.setTab`, `.setTabActive`, `.empty`, `.controls`,
   `.controlGroup`, `.controlLabel`, `.select`, `.noData`, `.cardLabel`, `.cardMeta`.
   Remove `.clearFilter` and `.pctSub` if no longer referenced after the redesign.

**Relevant Context**
- File: `src/pages/researcher/ExperimentResultsPage.module.css`
- Token convention: all values must use `var(--color-*)`, `var(--spacing-*)`, `var(--radius-*)`,
  `var(--font-size-*)` etc. No raw hex or px.
- Colour palette for container badges: accent (index 0), secondary (index 1), text-subtle
  (index 2), border-strong (index 3+) — same as the former `.distBarSegment` colours.
- The `.resultsWrapper` + `.resultsHeader` pattern ensures the header row and list card visually
  belong together (shared outer border) without needing a `<table>` element.

**Status** `[ ] pending`

---

## Implementation Notes

- Sub-Tasks 1 → 2 → 3 should be implemented in order. Sub-task 1 must complete first since
  the new UI fields depend on it.
- After Sub-task 1, the existing table-based page will still work — the new fields are additive.
- After Sub-tasks 2 and 3 the old table and CSS are fully replaced.
- The seed data (6 completed sessions) already produces interesting consensus signals
  (e.g. "Execution success rate" → High Priority 83%, "Token consumption" → split across all
  three containers) which will clearly demonstrate the new design.
