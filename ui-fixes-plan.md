# UI Fixes Plan

## Overview

Three targeted UI fixes across two pages:

1. **Results table header misalignment** — the header columns don't line up with the data columns in the results table.
2. **Card set selector broken hover + invisible remove icon** — the delete button on each set tab renders incorrectly because an Astryx `Button` component is used instead of a plain `<button>` with the `.setTabDelete` class; the hover state doesn't work as intended and the icon is hard to see.
3. **Delete set needs confirmation** — deleting a card set currently fires immediately with no confirmation; `ConfirmModal` already exists and should be wired in.

---

## Sub-Task 1 — Fix Results Table Header Alignment

**Status:** [ ] pending

### Intent
The header row and each data row are both flex containers, but they use different gap values and different child structures. The header defines three independent right-side columns (`Consensus`, `Strength`, `In Must Have`) each with `width: 120px`, while the data row groups all three signals into a single `.cardItemSignals` flex container — so there's no per-column alignment possible. The fix is to give `.cardItemSignals` the same fixed widths and individual sizing that the header columns have, so each signal aligns precisely under its header.

### Expected Outcomes
- "CONSENSUS", "STRENGTH", and "IN MUST HAVE" headers are pixel-aligned above their respective data columns.
- No layout shifts at any content length (long container labels truncate gracefully).

### Todo List
1. In `ExperimentResultsPage.module.css`, change `.resultsHeader` gap from `var(--space-2)` to `var(--space-4)` to match `.cardItem`.
2. Keep `.headerCol:not(:first-child)` at `width: 120px` — adjust specific widths per-column if needed after visual check.
3. In `.cardItemSignals`, remove `gap: var(--space-3)` and instead give each child element an explicit matching width:
   - `.consensusBadge` / `.noData` wrapper: `width: 120px` (aligns under CONSENSUS column)
   - `.consensusPct`: `width: 120px`, `text-align: right` (aligns under STRENGTH — currently this is percent, but it maps to the % value shown under STRENGTH)
   - `.strengthPill`: `width: 120px`, `text-align: center` (aligns under IN MUST HAVE / Strength)
4. Add `overflow: hidden; text-overflow: ellipsis; white-space: nowrap` to `.consensusBadge` so long container labels truncate rather than break alignment.

### Relevant Context
- [`src/pages/researcher/ExperimentResultsPage.module.css`](src/pages/researcher/ExperimentResultsPage.module.css) — `.resultsHeader`, `.headerCol`, `.cardItem`, `.cardItemSignals`, `.consensusBadge`, `.consensusPct`, `.strengthPill`
- [`src/pages/researcher/ExperimentResultsPage.tsx`](src/pages/researcher/ExperimentResultsPage.tsx) — `ResultsHeader` component (lines 29–71), `ConsensusCard` component (lines 77–155)

---

## Sub-Task 2 — Fix Card Set Selector Hover and Remove Icon

**Status:** [ ] pending

### Intent
The delete button on each set tab is rendered using the Astryx `Button` component (`isIconOnly`, `variant="ghost"`). This component renders its own DOM structure and ignores the `.setTabDelete` CSS class entirely — so the carefully crafted joined-pill shape (border-radius, border-left removal, hover colors) never applies. The fix is to replace the Astryx `Button` with a plain `<button>` element that carries the `.setTabDelete` class directly, and populate it with the `✕` character. This makes the CSS already defined in `.setTabDelete` and `.setTabDelete:hover` work correctly.

Additionally, the delete button is currently always visible. The intent of the "x" on a tab is usually to appear only on hover of the wrapper so the UI is less noisy. We should make `.setTabDelete` hidden by default (`opacity: 0`) and show it on `.setTabWrapper:hover .setTabDelete`.

### Expected Outcomes
- Each set tab renders as a joined pill: the label on the left, the `✕` as a right-side joined segment.
- On hover of the tab wrapper, the `✕` becomes visible.
- The `✕` button shows danger colors on hover of the `✕` itself.
- The joined-pill border shape (flat on the inner join, rounded on outer edges) renders correctly.

### Todo List
1. In `ExperimentCardsPage.tsx`, inside `SetTabBar`, replace the Astryx `<Button isIconOnly ...>✕</Button>` with a plain `<button type="button" className={styles.setTabDelete} onClick={() => onDeleteSet(set)} aria-label={...}>✕</button>`.
2. In `ExperimentCardsPage.module.css`, add `opacity: 0; transition: opacity var(--transition-fast);` to `.setTabDelete`.
3. Add `.setTabWrapper:hover .setTabDelete { opacity: 1; }` so the delete button fades in on hover of the wrapper.
4. Verify `.setTabWrapper .setTab` still has right-side radius removed (already present on lines 320–323).

### Relevant Context
- [`src/pages/researcher/ExperimentCardsPage.tsx`](src/pages/researcher/ExperimentCardsPage.tsx) — `SetTabBar` component (lines 176–258), specifically the `Button` for delete (lines 223–232)
- [`src/pages/researcher/ExperimentCardsPage.module.css`](src/pages/researcher/ExperimentCardsPage.module.css) — `.setTabWrapper`, `.setTabDelete`, `.setTabDelete:hover` (lines 314–344)

---

## Sub-Task 3 — Add Confirmation Before Deleting a Card Set

**Status:** [ ] pending

### Intent
`handleDeleteSet` in `ExperimentCardsPage` currently fires immediately — no confirmation. Since deleting a set un-assigns all cards in that set, this is a destructive action that warrants confirmation. `ConfirmModal` already exists at `src/components/ConfirmModal.tsx` and renders an Astryx `AlertDialog` for danger actions.

### Expected Outcomes
- Clicking the `✕` on a set tab opens a confirmation dialog: "Delete set?" with the set name, warning that cards will be unassigned.
- Clicking "Delete" in the dialog proceeds with deletion.
- Clicking "Cancel" closes the dialog and does nothing.

### Todo List
1. In `ExperimentCardsPage.tsx`, import `ConfirmModal` from `@/components/ConfirmModal`.
2. Add state to `SetTabBar`: `const [pendingDelete, setPendingDelete] = useState<CardSet | null>(null)`.
3. Change the `✕` button's `onClick` to `() => setPendingDelete(set)` instead of calling `onDeleteSet(set)` directly.
4. Render `ConfirmModal` conditionally when `pendingDelete !== null`:
   - `title`: `"Delete "${pendingDelete.name}"?"`
   - `message`: `"All cards in this set will be unassigned. This cannot be undone."`
   - `confirmLabel`: `"Delete set"`
   - `onConfirm`: calls `onDeleteSet(pendingDelete)` then `setPendingDelete(null)`
   - `onCancel`: calls `setPendingDelete(null)`
5. No changes needed to `ConfirmModal` itself.

### Relevant Context
- [`src/components/ConfirmModal.tsx`](src/components/ConfirmModal.tsx) — existing component, use as-is
- [`src/pages/researcher/ExperimentCardsPage.tsx`](src/pages/researcher/ExperimentCardsPage.tsx) — `SetTabBar` (lines 176–258), `handleDeleteSet` (lines 383–394)
