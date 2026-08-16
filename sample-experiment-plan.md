# Sample Experiment — Seed Data Plan

## Overview

Add a second seed experiment ("UX Feature Prioritization") to the project. The experiment is
`status: 'open'` (never closed), uses the `container` exercise type, has 4 card sets with
5 cards each (20 cards total), 3 priority containers, and 10 completed participant sessions
plus 1 in-progress session — giving rich, realistic aggregate results.

All data lives in `src/lib/storage/seed.ts` and `src/lib/storage/index.ts`. The SEED_VERSION
must be bumped so existing browsers reload the extended demo data automatically.

---

## Sub-Tasks

---

### Sub-Task 1 — Define the second experiment's static data in seed.ts

**Intent**
Extend `src/lib/storage/seed.ts` with a fully self-contained second experiment block:
experiment record, 4 card sets, 20 cards (5 per set), 3 containers, 11 sessions
(10 completed + 1 in-progress), and all placements. All IDs use a stable `seed-exp-002`
prefix so they never collide with the existing `seed-exp-001` data.

**Expected Outcomes**
- Six new exported arrays/constants appended to `seed.ts`:
  - `SEED_EXPERIMENT_2`
  - `SEED_CARD_SETS_2`
  - `SEED_CARDS_2`
  - `SEED_CONTAINERS_2`
  - `SEED_SESSIONS_2`
  - `SEED_PLACEMENTS_2`
- The experiment theme is "UX Feature Prioritization" — participants sort 20 UX/product
  features across 4 thematic sets into Must Have / Nice to Have / Out of Scope containers.
- 10 completed sessions have varied, realistic placements that produce a mix of strong
  consensus, moderate agreement, and genuine split cards.
- 1 in-progress session (S11) has no placements.
- The `_pid` counter from the first experiment continues uninterrupted (the helper function
  already uses a module-level counter, so the second block re-uses the same `placements()`
  and `pid()` helpers — no duplication needed).

**Todo List**
1. Append the experiment constant `SEED_EXPERIMENT_2` (id=`seed-exp-002`, status=`open`).
2. Append 4 card set constants (`seed-set-2a` … `seed-set-2d`) each with 5 card IDs:
   - Set A "Information Architecture" — navigation, search, wayfinding, hierarchy cards
   - Set B "Interaction Design" — micro-interactions, gestures, keyboard shortcuts cards
   - Set C "Visual Design" — theming, typography, colour tokens, density cards
   - Set D "Accessibility" — screen reader, keyboard nav, contrast, ARIA labels cards
3. Append 20 card constants with realistic UX product labels and descriptions.
4. Append 3 container constants (`seed-con-2a` = Must Have / `seed-con-2b` = Nice to Have /
   `seed-con-2c` = Out of Scope) with weights 3/2/1 and `max_cards: 5`.
5. Append 11 session constants (S1_2 … S10_2 completed, S11_2 in-progress) with masked
   emails and realistic start/completed timestamps spread across April–May 2025.
6. Append placements for all 10 completed sessions × 20 cards = 200 placement records.
   Design the assignments so:
   - ~5 cards have strong consensus (≥8/10 sessions in the same container).
   - ~8 cards have moderate agreement (5–7/10 sessions in one container).
   - ~7 cards are genuinely split (no container gets >4/10 sessions).

**Relevant Context**
- File: `src/lib/storage/seed.ts`
- The module-level `_pid` counter and `placements()` helper are already defined at line 342;
  the second experiment block simply reuses them — do NOT re-declare.
- All containers for EXP 2 have `max_cards: 5`. With 5 cards per set and 3 containers,
  each session's placements must distribute the 5 cards across the 3 containers without
  exceeding the cap (e.g. 2+2+1, 3+1+1, etc.). Do not place more than 5 cards in any
  single container for a given session.
- Model types in `src/lib/models/index.ts`.

**Status** — [x] done

---

### Sub-Task 2 — Wire the second experiment into the seed loader

**Intent**
Import the new exports from `seed.ts` and add them to the `loadSeed()` function in
`src/lib/storage/index.ts`, and bump `SEED_VERSION` so any browser that already has
version 3 data re-runs the seed on next load.

**Expected Outcomes**
- `index.ts` imports `SEED_EXPERIMENT_2`, `SEED_CARD_SETS_2`, `SEED_CARDS_2`,
  `SEED_CONTAINERS_2`, `SEED_SESSIONS_2`, `SEED_PLACEMENTS_2`.
- `loadSeed()` wipes and reloads the second experiment's keys just like it does for the
  first (using `KEYS.sets`, `KEYS.cards`, `KEYS.containers`, `KEYS.sessions`).
- Placement keys for seed sessions `seed-session-2-01` … `seed-session-2-11` are also
  cleared in the wipe loop.
- `SEED_VERSION` is bumped from `'3'` to `'4'`.

**Todo List**
1. Add the new imports to the import statement in `src/lib/storage/index.ts`.
2. Inside `loadSeed()`, after the existing wipe/reload block for experiment 1, add a
   parallel wipe/reload block for experiment 2.
3. Change `SEED_VERSION = '3'` to `SEED_VERSION = '4'`.

**Relevant Context**
- File: `src/lib/storage/index.ts`
- The wipe loop currently iterates `seed-session-0${i}` for i = 1..10; the second
  experiment's sessions use IDs like `seed-session-2-01` … `seed-session-2-11`, so a
  separate loop is needed.
- After this sub-task is done, refreshing the app in a browser should show both seed
  experiments in the Experiment List page.

**Status** — [x] done
