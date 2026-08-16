import type { Experiment, Card, CardSet, Container, Session, Placement } from '@/lib/models'

// ---------------------------------------------------------------------------
// Demo experiment: "Agent Observability Prioritization"
// ---------------------------------------------------------------------------
// All IDs are stable strings so placements, sessions, and containers all
// cross-reference each other correctly at seed time.
// ---------------------------------------------------------------------------

const EXP_ID = 'seed-exp-001'

// ---------------------------------------------------------------------------
// Card sets
// ---------------------------------------------------------------------------

const SET_A_ID = 'seed-set-001' // Operational metrics
const SET_B_ID = 'seed-set-002' // Quality & experience metrics

export const SEED_CARD_SETS: CardSet[] = [
  {
    id: SET_A_ID,
    experiment_id: EXP_ID,
    name: 'Operational metrics',
    description: null,
    order: 0,
    created_at: '2025-01-15T09:00:00.000Z',
  },
  {
    id: SET_B_ID,
    experiment_id: EXP_ID,
    name: 'Quality & experience',
    description: null,
    order: 1,
    created_at: '2025-01-15T09:00:00.000Z',
  },
]

// ---------------------------------------------------------------------------
// Experiment
// ---------------------------------------------------------------------------

export const SEED_EXPERIMENT: Experiment = {
  id: EXP_ID,
  name: 'Agent Observability Prioritization',
  description:
    'Help us understand which observability metrics matter most for your role. ' +
    'This study is split into two sets: operational metrics (reliability, performance, cost) ' +
    'and quality & experience metrics (accuracy, satisfaction, transparency). ' +
    'Sort the cards in each set into priority buckets based on your day-to-day work.',
  participant_instructions:
    'You will work through two sets of observability metric cards. ' +
    'For each set, drag every card into the bucket that best reflects its priority for you — ' +
    'High priority, Useful, or Low priority. ' +
    'When a set is complete a "Next set" button will appear. ' +
    'There are no right or wrong answers — we want your honest opinion.',
  exercise_type: 'container',
  status: 'open',
  created_at: '2025-01-15T09:00:00.000Z',
  updated_at: '2025-03-10T14:22:00.000Z',
}

// ---------------------------------------------------------------------------
// Containers — shared across all sets
// ---------------------------------------------------------------------------

const CON_HIGH   = 'seed-con-1'
const CON_USEFUL = 'seed-con-2'
const CON_LOW    = 'seed-con-3'

export const SEED_CONTAINERS: Container[] = [
  {
    id: CON_HIGH,
    experiment_id: EXP_ID,
    label: 'High priority',
    description: 'Metrics you must have visible at all times.',
    max_cards: 2,
    weight: 3,
    order: 0,
    created_at: '2025-01-15T09:00:00.000Z',
  },
  {
    id: CON_USEFUL,
    experiment_id: EXP_ID,
    label: 'Useful',
    description: 'Helpful for diagnosing issues but not critical.',
    max_cards: 2,
    weight: 2,
    order: 1,
    created_at: '2025-01-15T09:00:00.000Z',
  },
  {
    id: CON_LOW,
    experiment_id: EXP_ID,
    label: 'Low priority',
    description: 'Metrics you rarely need to check.',
    max_cards: 2,
    weight: 1,
    order: 2,
    created_at: '2025-01-15T09:00:00.000Z',
  },
]

// ---------------------------------------------------------------------------
// Cards — Set A: Operational metrics
// ---------------------------------------------------------------------------

const CARD_A1 = 'seed-card-a1'
const CARD_A2 = 'seed-card-a2'
const CARD_A3 = 'seed-card-a3'
const CARD_A4 = 'seed-card-a4'
const CARD_A5 = 'seed-card-a5'
const CARD_A6 = 'seed-card-a6'

// ---------------------------------------------------------------------------
// Cards — Set B: Quality & experience
// ---------------------------------------------------------------------------

const CARD_B1 = 'seed-card-b1'
const CARD_B2 = 'seed-card-b2'
const CARD_B3 = 'seed-card-b3'
const CARD_B4 = 'seed-card-b4'
const CARD_B5 = 'seed-card-b5'
const CARD_B6 = 'seed-card-b6'

export const SEED_CARDS: Card[] = [
  // --- Set A ---
  {
    id: CARD_A1,
    experiment_id: EXP_ID,
    set_id: SET_A_ID,
    label: 'Execution success rate',
    description: 'Percentage of workflow executions that complete successfully without errors.',
    metadata: { category: 'Reliability' },
    order: 0,
    created_at: '2025-01-15T09:00:00.000Z',
  },
  {
    id: CARD_A2,
    experiment_id: EXP_ID,
    set_id: SET_A_ID,
    label: 'Average execution duration',
    description: 'Mean time taken for a workflow to run from start to finish.',
    metadata: { category: 'Performance' },
    order: 1,
    created_at: '2025-01-15T09:00:00.000Z',
  },
  {
    id: CARD_A3,
    experiment_id: EXP_ID,
    set_id: SET_A_ID,
    label: 'Token consumption',
    description: 'Total number of LLM tokens consumed per workflow run.',
    metadata: { category: 'Cost' },
    order: 2,
    created_at: '2025-01-15T09:00:00.000Z',
  },
  {
    id: CARD_A4,
    experiment_id: EXP_ID,
    set_id: SET_A_ID,
    label: 'Cost per execution',
    description: 'Average cost in USD associated with running the workflow once.',
    metadata: { category: 'Cost' },
    order: 3,
    created_at: '2025-01-15T09:00:00.000Z',
  },
  {
    id: CARD_A5,
    experiment_id: EXP_ID,
    set_id: SET_A_ID,
    label: 'Failed workflow count',
    description: 'Total number of workflow executions that ended in failure within a time period.',
    metadata: { category: 'Reliability' },
    order: 4,
    created_at: '2025-01-15T09:00:00.000Z',
  },
  {
    id: CARD_A6,
    experiment_id: EXP_ID,
    set_id: SET_A_ID,
    label: 'Most common failure mode',
    description: 'The error type or step that causes the most workflow failures.',
    metadata: { category: 'Reliability' },
    order: 5,
    created_at: '2025-01-15T09:00:00.000Z',
  },
  // --- Set B ---
  {
    id: CARD_B1,
    experiment_id: EXP_ID,
    set_id: SET_B_ID,
    label: 'Agent response accuracy',
    description: 'How often the agent produces a correct or acceptable output.',
    metadata: { category: 'Quality' },
    order: 0,
    created_at: '2025-01-15T09:00:00.000Z',
  },
  {
    id: CARD_B2,
    experiment_id: EXP_ID,
    set_id: SET_B_ID,
    label: 'Human intervention rate',
    description: 'How often a human must step in to correct or complete an agent task.',
    metadata: { category: 'Quality' },
    order: 1,
    created_at: '2025-01-15T09:00:00.000Z',
  },
  {
    id: CARD_B3,
    experiment_id: EXP_ID,
    set_id: SET_B_ID,
    label: 'User satisfaction score',
    description: 'End-user ratings of the agent\'s helpfulness and output quality.',
    metadata: { category: 'Experience' },
    order: 2,
    created_at: '2025-01-15T09:00:00.000Z',
  },
  {
    id: CARD_B4,
    experiment_id: EXP_ID,
    set_id: SET_B_ID,
    label: 'Model usage breakdown',
    description: 'Which AI models are being invoked and how frequently.',
    metadata: { category: 'Transparency' },
    order: 3,
    created_at: '2025-01-15T09:00:00.000Z',
  },
  {
    id: CARD_B5,
    experiment_id: EXP_ID,
    set_id: SET_B_ID,
    label: 'Hallucination rate',
    description: 'Frequency at which the agent generates factually incorrect or fabricated content.',
    metadata: { category: 'Quality' },
    order: 4,
    created_at: '2025-01-15T09:00:00.000Z',
  },
  {
    id: CARD_B6,
    experiment_id: EXP_ID,
    set_id: SET_B_ID,
    label: 'Tool call success rate',
    description: 'Percentage of external tool or API calls made by the agent that succeed.',
    metadata: { category: 'Reliability' },
    order: 5,
    created_at: '2025-01-15T09:00:00.000Z',
  },
]

// ---------------------------------------------------------------------------
// Sessions — 6 completed participants + 1 in-progress
// ---------------------------------------------------------------------------

const S1 = 'seed-session-01'
const S2 = 'seed-session-02'
const S3 = 'seed-session-03'
const S4 = 'seed-session-04'
const S5 = 'seed-session-05'
const S6 = 'seed-session-06'
const S7 = 'seed-session-07' // in-progress

export const SEED_SESSIONS: Session[] = [
  {
    id: S1,
    experiment_id: EXP_ID,
    email: 'a***@acme.com',
    status: 'completed',
    started_at: '2025-03-01T10:05:00.000Z',
    completed_at: '2025-03-01T10:22:00.000Z',
    created_at: '2025-03-01T10:04:00.000Z',
  },
  {
    id: S2,
    experiment_id: EXP_ID,
    email: 'b***@acme.com',
    status: 'completed',
    started_at: '2025-03-02T14:11:00.000Z',
    completed_at: '2025-03-02T14:29:00.000Z',
    created_at: '2025-03-02T14:10:00.000Z',
  },
  {
    id: S3,
    experiment_id: EXP_ID,
    email: 'c***@research.io',
    status: 'completed',
    started_at: '2025-03-03T09:33:00.000Z',
    completed_at: '2025-03-03T09:51:00.000Z',
    created_at: '2025-03-03T09:32:00.000Z',
  },
  {
    id: S4,
    experiment_id: EXP_ID,
    email: 'd***@research.io',
    status: 'completed',
    started_at: '2025-03-04T16:02:00.000Z',
    completed_at: '2025-03-04T16:18:00.000Z',
    created_at: '2025-03-04T16:01:00.000Z',
  },
  {
    id: S5,
    experiment_id: EXP_ID,
    email: 'e***@techcorp.dev',
    status: 'completed',
    started_at: '2025-03-05T11:44:00.000Z',
    completed_at: '2025-03-05T12:01:00.000Z',
    created_at: '2025-03-05T11:43:00.000Z',
  },
  {
    id: S6,
    experiment_id: EXP_ID,
    email: 'f***@techcorp.dev',
    status: 'completed',
    started_at: '2025-03-06T13:20:00.000Z',
    completed_at: '2025-03-06T13:39:00.000Z',
    created_at: '2025-03-06T13:19:00.000Z',
  },
  {
    id: S7,
    experiment_id: EXP_ID,
    email: 'g***@acme.com',
    status: 'in_progress',
    started_at: '2025-03-10T14:05:00.000Z',
    completed_at: null,
    created_at: '2025-03-10T14:04:00.000Z',
  },
]

// ---------------------------------------------------------------------------
// Placements
// ---------------------------------------------------------------------------
// Each completed session places all 12 cards (6 per set) into the 3 shared
// containers. Each container holds max 2 cards per set, so participants fill
// all 6 container slots (2 High + 2 Useful + 2 Low) for each set per session.
//
// Varied perspectives produce interesting aggregate results:
//   - Strong consensus: "Execution success rate" and "Agent response accuracy"
//     both land in High priority for 5 of 6 participants.
//   - Genuine disagreement: "Token consumption", "User satisfaction score",
//     and "Model usage breakdown" split across all 3 buckets.
// ---------------------------------------------------------------------------

let _pid = 1
function pid(): string {
  return `seed-placement-${String(_pid++).padStart(3, '0')}`
}

function placements(
  sessionId: string,
  assignments: Array<{ cardId: string; containerId: string; rank: number }>
): Placement[] {
  const now = '2025-03-10T14:00:00.000Z'
  return assignments.map(({ cardId, containerId, rank }) => ({
    id: pid(),
    session_id: sessionId,
    card_id: cardId,
    container_id: containerId,
    rank,
    updated_at: now,
  }))
}

export const SEED_PLACEMENTS: Placement[] = [
  // ── Session 1 — reliability + quality focus ───────────────────────────────
  ...placements(S1, [
    // Set A: operational
    { cardId: CARD_A1, containerId: CON_HIGH,   rank: 0 }, // success rate   → High
    { cardId: CARD_A5, containerId: CON_HIGH,   rank: 1 }, // failed count   → High
    { cardId: CARD_A2, containerId: CON_USEFUL, rank: 0 }, // duration       → Useful
    { cardId: CARD_A3, containerId: CON_USEFUL, rank: 1 }, // tokens         → Useful
    { cardId: CARD_A4, containerId: CON_LOW,    rank: 0 }, // cost/exec      → Low
    { cardId: CARD_A6, containerId: CON_LOW,    rank: 1 }, // failure mode   → Low
    // Set B: quality & experience
    { cardId: CARD_B1, containerId: CON_HIGH,   rank: 0 }, // accuracy       → High
    { cardId: CARD_B2, containerId: CON_HIGH,   rank: 1 }, // human rate     → High
    { cardId: CARD_B5, containerId: CON_USEFUL, rank: 0 }, // hallucination  → Useful
    { cardId: CARD_B6, containerId: CON_USEFUL, rank: 1 }, // tool success   → Useful
    { cardId: CARD_B3, containerId: CON_LOW,    rank: 0 }, // satisfaction   → Low
    { cardId: CARD_B4, containerId: CON_LOW,    rank: 1 }, // model usage    → Low
  ]),

  // ── Session 2 — performance focus ────────────────────────────────────────
  ...placements(S2, [
    // Set A
    { cardId: CARD_A1, containerId: CON_HIGH,   rank: 0 }, // success rate   → High
    { cardId: CARD_A2, containerId: CON_HIGH,   rank: 1 }, // duration       → High
    { cardId: CARD_A5, containerId: CON_USEFUL, rank: 0 }, // failed count   → Useful
    { cardId: CARD_A6, containerId: CON_USEFUL, rank: 1 }, // failure mode   → Useful
    { cardId: CARD_A3, containerId: CON_LOW,    rank: 0 }, // tokens         → Low
    { cardId: CARD_A4, containerId: CON_LOW,    rank: 1 }, // cost/exec      → Low
    // Set B
    { cardId: CARD_B1, containerId: CON_HIGH,   rank: 0 }, // accuracy       → High
    { cardId: CARD_B5, containerId: CON_HIGH,   rank: 1 }, // hallucination  → High
    { cardId: CARD_B2, containerId: CON_USEFUL, rank: 0 }, // human rate     → Useful
    { cardId: CARD_B6, containerId: CON_USEFUL, rank: 1 }, // tool success   → Useful
    { cardId: CARD_B3, containerId: CON_LOW,    rank: 0 }, // satisfaction   → Low
    { cardId: CARD_B4, containerId: CON_LOW,    rank: 1 }, // model usage    → Low
  ]),

  // ── Session 3 — cost-conscious + transparency focus ───────────────────────
  ...placements(S3, [
    // Set A
    { cardId: CARD_A1, containerId: CON_HIGH,   rank: 0 }, // success rate   → High
    { cardId: CARD_A4, containerId: CON_HIGH,   rank: 1 }, // cost/exec      → High (outlier)
    { cardId: CARD_A3, containerId: CON_USEFUL, rank: 0 }, // tokens         → Useful
    { cardId: CARD_A5, containerId: CON_USEFUL, rank: 1 }, // failed count   → Useful
    { cardId: CARD_A2, containerId: CON_LOW,    rank: 0 }, // duration       → Low
    { cardId: CARD_A6, containerId: CON_LOW,    rank: 1 }, // failure mode   → Low
    // Set B
    { cardId: CARD_B1, containerId: CON_HIGH,   rank: 0 }, // accuracy       → High
    { cardId: CARD_B4, containerId: CON_HIGH,   rank: 1 }, // model usage    → High (outlier)
    { cardId: CARD_B2, containerId: CON_USEFUL, rank: 0 }, // human rate     → Useful
    { cardId: CARD_B3, containerId: CON_USEFUL, rank: 1 }, // satisfaction   → Useful
    { cardId: CARD_B5, containerId: CON_LOW,    rank: 0 }, // hallucination  → Low
    { cardId: CARD_B6, containerId: CON_LOW,    rank: 1 }, // tool success   → Low
  ]),

  // ── Session 4 — reliability + human-in-loop focus ────────────────────────
  ...placements(S4, [
    // Set A
    { cardId: CARD_A5, containerId: CON_HIGH,   rank: 0 }, // failed count   → High
    { cardId: CARD_A6, containerId: CON_HIGH,   rank: 1 }, // failure mode   → High
    { cardId: CARD_A1, containerId: CON_USEFUL, rank: 0 }, // success rate   → Useful
    { cardId: CARD_A2, containerId: CON_USEFUL, rank: 1 }, // duration       → Useful
    { cardId: CARD_A3, containerId: CON_LOW,    rank: 0 }, // tokens         → Low
    { cardId: CARD_A4, containerId: CON_LOW,    rank: 1 }, // cost/exec      → Low
    // Set B
    { cardId: CARD_B2, containerId: CON_HIGH,   rank: 0 }, // human rate     → High
    { cardId: CARD_B1, containerId: CON_HIGH,   rank: 1 }, // accuracy       → High
    { cardId: CARD_B5, containerId: CON_USEFUL, rank: 0 }, // hallucination  → Useful
    { cardId: CARD_B3, containerId: CON_USEFUL, rank: 1 }, // satisfaction   → Useful
    { cardId: CARD_B4, containerId: CON_LOW,    rank: 0 }, // model usage    → Low
    { cardId: CARD_B6, containerId: CON_LOW,    rank: 1 }, // tool success   → Low
  ]),

  // ── Session 5 — UX + end-user experience focus ───────────────────────────
  ...placements(S5, [
    // Set A
    { cardId: CARD_A2, containerId: CON_HIGH,   rank: 0 }, // duration       → High
    { cardId: CARD_A1, containerId: CON_HIGH,   rank: 1 }, // success rate   → High
    { cardId: CARD_A6, containerId: CON_USEFUL, rank: 0 }, // failure mode   → Useful
    { cardId: CARD_A5, containerId: CON_USEFUL, rank: 1 }, // failed count   → Useful
    { cardId: CARD_A4, containerId: CON_LOW,    rank: 0 }, // cost/exec      → Low
    { cardId: CARD_A3, containerId: CON_LOW,    rank: 1 }, // tokens         → Low
    // Set B
    { cardId: CARD_B3, containerId: CON_HIGH,   rank: 0 }, // satisfaction   → High (outlier)
    { cardId: CARD_B1, containerId: CON_HIGH,   rank: 1 }, // accuracy       → High
    { cardId: CARD_B2, containerId: CON_USEFUL, rank: 0 }, // human rate     → Useful
    { cardId: CARD_B5, containerId: CON_USEFUL, rank: 1 }, // hallucination  → Useful
    { cardId: CARD_B6, containerId: CON_LOW,    rank: 0 }, // tool success   → Low
    { cardId: CARD_B4, containerId: CON_LOW,    rank: 1 }, // model usage    → Low
  ]),

  // ── Session 6 — tooling + divergent cost view ────────────────────────────
  ...placements(S6, [
    // Set A
    { cardId: CARD_A1, containerId: CON_HIGH,   rank: 0 }, // success rate   → High
    { cardId: CARD_A3, containerId: CON_HIGH,   rank: 1 }, // tokens         → High (outlier)
    { cardId: CARD_A2, containerId: CON_USEFUL, rank: 0 }, // duration       → Useful
    { cardId: CARD_A4, containerId: CON_USEFUL, rank: 1 }, // cost/exec      → Useful
    { cardId: CARD_A5, containerId: CON_LOW,    rank: 0 }, // failed count   → Low (outlier)
    { cardId: CARD_A6, containerId: CON_LOW,    rank: 1 }, // failure mode   → Low
    // Set B
    { cardId: CARD_B6, containerId: CON_HIGH,   rank: 0 }, // tool success   → High (outlier)
    { cardId: CARD_B1, containerId: CON_HIGH,   rank: 1 }, // accuracy       → High
    { cardId: CARD_B4, containerId: CON_USEFUL, rank: 0 }, // model usage    → Useful
    { cardId: CARD_B2, containerId: CON_USEFUL, rank: 1 }, // human rate     → Useful
    { cardId: CARD_B3, containerId: CON_LOW,    rank: 0 }, // satisfaction   → Low (outlier)
    { cardId: CARD_B5, containerId: CON_LOW,    rank: 1 }, // hallucination  → Low (outlier)
  ]),
]

// ---------------------------------------------------------------------------
// Demo experiment 2: "UX Feature Prioritization"
// ---------------------------------------------------------------------------
// 4 card sets × 5 cards = 20 cards total
// 3 containers: Must Have (weight 3) / Nice to Have (weight 2) / Out of Scope (weight 1)
// max_cards: 5 per container
// 10 completed sessions + 1 in-progress
// ---------------------------------------------------------------------------

const EXP2_ID = 'seed-exp-002'

// ---------------------------------------------------------------------------
// Card sets
// ---------------------------------------------------------------------------

const SET_2A_ID = 'seed-set-2a' // Information Architecture
const SET_2B_ID = 'seed-set-2b' // Interaction Design
const SET_2C_ID = 'seed-set-2c' // Visual Design
const SET_2D_ID = 'seed-set-2d' // Accessibility

export const SEED_CARD_SETS_2: CardSet[] = [
  {
    id: SET_2A_ID,
    experiment_id: EXP2_ID,
    name: 'Information Architecture',
    description: null,
    order: 0,
    created_at: '2025-04-01T09:00:00.000Z',
  },
  {
    id: SET_2B_ID,
    experiment_id: EXP2_ID,
    name: 'Interaction Design',
    description: null,
    order: 1,
    created_at: '2025-04-01T09:00:00.000Z',
  },
  {
    id: SET_2C_ID,
    experiment_id: EXP2_ID,
    name: 'Visual Design',
    description: null,
    order: 2,
    created_at: '2025-04-01T09:00:00.000Z',
  },
  {
    id: SET_2D_ID,
    experiment_id: EXP2_ID,
    name: 'Accessibility',
    description: null,
    order: 3,
    created_at: '2025-04-01T09:00:00.000Z',
  },
]

// ---------------------------------------------------------------------------
// Experiment
// ---------------------------------------------------------------------------

export const SEED_EXPERIMENT_2: Experiment = {
  id: EXP2_ID,
  name: 'UX Feature Prioritization',
  description:
    'Help us decide which UX improvements to ship next. ' +
    'This study covers four areas: information architecture, interaction design, ' +
    'visual design, and accessibility. ' +
    'Sort each feature card into the bucket that best matches your view of its importance.',
  participant_instructions:
    'You will work through four sets of UX feature cards. ' +
    'For each set, drag every card into the bucket that best reflects its priority — ' +
    'Must Have, Nice to Have, or Out of Scope. ' +
    'When a set is complete a "Next set" button will appear. ' +
    'There are no right or wrong answers — we want your honest perspective.',
  exercise_type: 'container',
  status: 'open',
  created_at: '2025-04-01T09:00:00.000Z',
  updated_at: '2025-05-20T16:00:00.000Z',
}

// ---------------------------------------------------------------------------
// Containers — shared across all sets
// ---------------------------------------------------------------------------

const CON2_MUST   = 'seed-con-2a'
const CON2_NICE   = 'seed-con-2b'
const CON2_OUT    = 'seed-con-2c'

export const SEED_CONTAINERS_2: Container[] = [
  {
    id: CON2_MUST,
    experiment_id: EXP2_ID,
    label: 'Must Have',
    description: 'Critical features we cannot ship without.',
    max_cards: 5,
    weight: 3,
    order: 0,
    created_at: '2025-04-01T09:00:00.000Z',
  },
  {
    id: CON2_NICE,
    experiment_id: EXP2_ID,
    label: 'Nice to Have',
    description: 'Valuable but not blocking — great for a follow-up release.',
    max_cards: 5,
    weight: 2,
    order: 1,
    created_at: '2025-04-01T09:00:00.000Z',
  },
  {
    id: CON2_OUT,
    experiment_id: EXP2_ID,
    label: 'Out of Scope',
    description: 'Not needed for now — revisit in a future cycle.',
    max_cards: 5,
    weight: 1,
    order: 2,
    created_at: '2025-04-01T09:00:00.000Z',
  },
]

// ---------------------------------------------------------------------------
// Cards — Set A: Information Architecture (5 cards)
// ---------------------------------------------------------------------------

const CARD_2A1 = 'seed-card-2a1'
const CARD_2A2 = 'seed-card-2a2'
const CARD_2A3 = 'seed-card-2a3'
const CARD_2A4 = 'seed-card-2a4'
const CARD_2A5 = 'seed-card-2a5'

// ---------------------------------------------------------------------------
// Cards — Set B: Interaction Design (5 cards)
// ---------------------------------------------------------------------------

const CARD_2B1 = 'seed-card-2b1'
const CARD_2B2 = 'seed-card-2b2'
const CARD_2B3 = 'seed-card-2b3'
const CARD_2B4 = 'seed-card-2b4'
const CARD_2B5 = 'seed-card-2b5'

// ---------------------------------------------------------------------------
// Cards — Set C: Visual Design (5 cards)
// ---------------------------------------------------------------------------

const CARD_2C1 = 'seed-card-2c1'
const CARD_2C2 = 'seed-card-2c2'
const CARD_2C3 = 'seed-card-2c3'
const CARD_2C4 = 'seed-card-2c4'
const CARD_2C5 = 'seed-card-2c5'

// ---------------------------------------------------------------------------
// Cards — Set D: Accessibility (5 cards)
// ---------------------------------------------------------------------------

const CARD_2D1 = 'seed-card-2d1'
const CARD_2D2 = 'seed-card-2d2'
const CARD_2D3 = 'seed-card-2d3'
const CARD_2D4 = 'seed-card-2d4'
const CARD_2D5 = 'seed-card-2d5'

export const SEED_CARDS_2: Card[] = [
  // --- Set A: Information Architecture ---
  {
    id: CARD_2A1,
    experiment_id: EXP2_ID,
    set_id: SET_2A_ID,
    label: 'Global navigation redesign',
    description: 'Restructure the top-level nav so users can reach any section in two clicks or fewer.',
    metadata: { category: 'Navigation' },
    order: 0,
    created_at: '2025-04-01T09:00:00.000Z',
  },
  {
    id: CARD_2A2,
    experiment_id: EXP2_ID,
    set_id: SET_2A_ID,
    label: 'Full-text search',
    description: 'Allow users to search across all content with instant, ranked results.',
    metadata: { category: 'Search' },
    order: 1,
    created_at: '2025-04-01T09:00:00.000Z',
  },
  {
    id: CARD_2A3,
    experiment_id: EXP2_ID,
    set_id: SET_2A_ID,
    label: 'Breadcrumb trail',
    description: 'Show the user\'s current location within the hierarchy on every page.',
    metadata: { category: 'Wayfinding' },
    order: 2,
    created_at: '2025-04-01T09:00:00.000Z',
  },
  {
    id: CARD_2A4,
    experiment_id: EXP2_ID,
    set_id: SET_2A_ID,
    label: 'Content taxonomy & tagging',
    description: 'Introduce a structured tagging system so items can be filtered and cross-linked.',
    metadata: { category: 'Hierarchy' },
    order: 3,
    created_at: '2025-04-01T09:00:00.000Z',
  },
  {
    id: CARD_2A5,
    experiment_id: EXP2_ID,
    set_id: SET_2A_ID,
    label: 'Sitemap / "where am I" overlay',
    description: 'An on-demand visual overview of the full information architecture.',
    metadata: { category: 'Wayfinding' },
    order: 4,
    created_at: '2025-04-01T09:00:00.000Z',
  },
  // --- Set B: Interaction Design ---
  {
    id: CARD_2B1,
    experiment_id: EXP2_ID,
    set_id: SET_2B_ID,
    label: 'Drag-and-drop reordering',
    description: 'Let users reorder list items and dashboard widgets by dragging.',
    metadata: { category: 'Interaction' },
    order: 0,
    created_at: '2025-04-01T09:00:00.000Z',
  },
  {
    id: CARD_2B2,
    experiment_id: EXP2_ID,
    set_id: SET_2B_ID,
    label: 'Inline editing',
    description: 'Edit text or values in place without navigating to a separate form.',
    metadata: { category: 'Interaction' },
    order: 1,
    created_at: '2025-04-01T09:00:00.000Z',
  },
  {
    id: CARD_2B3,
    experiment_id: EXP2_ID,
    set_id: SET_2B_ID,
    label: 'Keyboard shortcut system',
    description: 'Expose a consistent set of keyboard shortcuts for power users.',
    metadata: { category: 'Efficiency' },
    order: 2,
    created_at: '2025-04-01T09:00:00.000Z',
  },
  {
    id: CARD_2B4,
    experiment_id: EXP2_ID,
    set_id: SET_2B_ID,
    label: 'Contextual micro-animations',
    description: 'Small motion cues (loading spinners, confirmation flashes) to confirm actions.',
    metadata: { category: 'Feedback' },
    order: 3,
    created_at: '2025-04-01T09:00:00.000Z',
  },
  {
    id: CARD_2B5,
    experiment_id: EXP2_ID,
    set_id: SET_2B_ID,
    label: 'Swipe gestures on mobile',
    description: 'Support swipe-to-dismiss, swipe-to-action patterns on touch devices.',
    metadata: { category: 'Mobile' },
    order: 4,
    created_at: '2025-04-01T09:00:00.000Z',
  },
  // --- Set C: Visual Design ---
  {
    id: CARD_2C1,
    experiment_id: EXP2_ID,
    set_id: SET_2C_ID,
    label: 'Dark mode support',
    description: 'Provide a full dark colour scheme switchable by user preference or system setting.',
    metadata: { category: 'Theming' },
    order: 0,
    created_at: '2025-04-01T09:00:00.000Z',
  },
  {
    id: CARD_2C2,
    experiment_id: EXP2_ID,
    set_id: SET_2C_ID,
    label: 'Typography scale refresh',
    description: 'Update heading and body type sizes, weights, and line-heights across the product.',
    metadata: { category: 'Typography' },
    order: 1,
    created_at: '2025-04-01T09:00:00.000Z',
  },
  {
    id: CARD_2C3,
    experiment_id: EXP2_ID,
    set_id: SET_2C_ID,
    label: 'Design token library',
    description: 'Centralise colour, spacing, and radius values into a token system consumed by all components.',
    metadata: { category: 'Tokens' },
    order: 2,
    created_at: '2025-04-01T09:00:00.000Z',
  },
  {
    id: CARD_2C4,
    experiment_id: EXP2_ID,
    set_id: SET_2C_ID,
    label: 'Compact / comfortable density toggle',
    description: 'Let users choose between a spacious layout and a dense information-heavy view.',
    metadata: { category: 'Density' },
    order: 3,
    created_at: '2025-04-01T09:00:00.000Z',
  },
  {
    id: CARD_2C5,
    experiment_id: EXP2_ID,
    set_id: SET_2C_ID,
    label: 'Custom brand theming',
    description: 'Allow enterprise customers to apply their own logo, colours, and fonts.',
    metadata: { category: 'Theming' },
    order: 4,
    created_at: '2025-04-01T09:00:00.000Z',
  },
  // --- Set D: Accessibility ---
  {
    id: CARD_2D1,
    experiment_id: EXP2_ID,
    set_id: SET_2D_ID,
    label: 'Screen-reader landmark roles',
    description: 'Add proper ARIA landmark roles so screen-reader users can skip to main content.',
    metadata: { category: 'Screen Reader' },
    order: 0,
    created_at: '2025-04-01T09:00:00.000Z',
  },
  {
    id: CARD_2D2,
    experiment_id: EXP2_ID,
    set_id: SET_2D_ID,
    label: 'Full keyboard navigation',
    description: 'Ensure every interactive element is reachable and operable by keyboard alone.',
    metadata: { category: 'Keyboard' },
    order: 1,
    created_at: '2025-04-01T09:00:00.000Z',
  },
  {
    id: CARD_2D3,
    experiment_id: EXP2_ID,
    set_id: SET_2D_ID,
    label: 'WCAG AA colour contrast audit',
    description: 'Identify and fix all text/background combinations that fail the 4.5:1 contrast ratio.',
    metadata: { category: 'Contrast' },
    order: 2,
    created_at: '2025-04-01T09:00:00.000Z',
  },
  {
    id: CARD_2D4,
    experiment_id: EXP2_ID,
    set_id: SET_2D_ID,
    label: 'Descriptive ARIA labels on icons',
    description: 'Attach meaningful aria-label attributes to all icon-only buttons and controls.',
    metadata: { category: 'ARIA' },
    order: 3,
    created_at: '2025-04-01T09:00:00.000Z',
  },
  {
    id: CARD_2D5,
    experiment_id: EXP2_ID,
    set_id: SET_2D_ID,
    label: 'Focus-visible ring style',
    description: 'Provide a clearly visible custom focus ring that meets WCAG 2.2 Focus Appearance criteria.',
    metadata: { category: 'Keyboard' },
    order: 4,
    created_at: '2025-04-01T09:00:00.000Z',
  },
]

// ---------------------------------------------------------------------------
// Sessions — 10 completed + 1 in-progress
// ---------------------------------------------------------------------------

const S1_2  = 'seed-session-2-01'
const S2_2  = 'seed-session-2-02'
const S3_2  = 'seed-session-2-03'
const S4_2  = 'seed-session-2-04'
const S5_2  = 'seed-session-2-05'
const S6_2  = 'seed-session-2-06'
const S7_2  = 'seed-session-2-07'
const S8_2  = 'seed-session-2-08'
const S9_2  = 'seed-session-2-09'
const S10_2 = 'seed-session-2-10'
const S11_2 = 'seed-session-2-11' // in-progress

export const SEED_SESSIONS_2: Session[] = [
  {
    id: S1_2,
    experiment_id: EXP2_ID,
    email: 'a***@design.co',
    status: 'completed',
    started_at: '2025-04-07T10:10:00.000Z',
    completed_at: '2025-04-07T10:31:00.000Z',
    created_at: '2025-04-07T10:09:00.000Z',
  },
  {
    id: S2_2,
    experiment_id: EXP2_ID,
    email: 'b***@design.co',
    status: 'completed',
    started_at: '2025-04-08T14:05:00.000Z',
    completed_at: '2025-04-08T14:27:00.000Z',
    created_at: '2025-04-08T14:04:00.000Z',
  },
  {
    id: S3_2,
    experiment_id: EXP2_ID,
    email: 'c***@product.io',
    status: 'completed',
    started_at: '2025-04-09T09:45:00.000Z',
    completed_at: '2025-04-09T10:03:00.000Z',
    created_at: '2025-04-09T09:44:00.000Z',
  },
  {
    id: S4_2,
    experiment_id: EXP2_ID,
    email: 'd***@product.io',
    status: 'completed',
    started_at: '2025-04-10T11:22:00.000Z',
    completed_at: '2025-04-10T11:41:00.000Z',
    created_at: '2025-04-10T11:21:00.000Z',
  },
  {
    id: S5_2,
    experiment_id: EXP2_ID,
    email: 'e***@ux.studio',
    status: 'completed',
    started_at: '2025-04-14T15:30:00.000Z',
    completed_at: '2025-04-14T15:52:00.000Z',
    created_at: '2025-04-14T15:29:00.000Z',
  },
  {
    id: S6_2,
    experiment_id: EXP2_ID,
    email: 'f***@ux.studio',
    status: 'completed',
    started_at: '2025-04-15T09:00:00.000Z',
    completed_at: '2025-04-15T09:20:00.000Z',
    created_at: '2025-04-15T08:59:00.000Z',
  },
  {
    id: S7_2,
    experiment_id: EXP2_ID,
    email: 'g***@research.io',
    status: 'completed',
    started_at: '2025-04-21T13:15:00.000Z',
    completed_at: '2025-04-21T13:36:00.000Z',
    created_at: '2025-04-21T13:14:00.000Z',
  },
  {
    id: S8_2,
    experiment_id: EXP2_ID,
    email: 'h***@research.io',
    status: 'completed',
    started_at: '2025-04-22T10:40:00.000Z',
    completed_at: '2025-04-22T11:00:00.000Z',
    created_at: '2025-04-22T10:39:00.000Z',
  },
  {
    id: S9_2,
    experiment_id: EXP2_ID,
    email: 'i***@techcorp.dev',
    status: 'completed',
    started_at: '2025-05-05T14:00:00.000Z',
    completed_at: '2025-05-05T14:22:00.000Z',
    created_at: '2025-05-05T13:59:00.000Z',
  },
  {
    id: S10_2,
    experiment_id: EXP2_ID,
    email: 'j***@techcorp.dev',
    status: 'completed',
    started_at: '2025-05-06T09:30:00.000Z',
    completed_at: '2025-05-06T09:51:00.000Z',
    created_at: '2025-05-06T09:29:00.000Z',
  },
  {
    id: S11_2,
    experiment_id: EXP2_ID,
    email: 'k***@design.co',
    status: 'in_progress',
    started_at: '2025-05-20T15:10:00.000Z',
    completed_at: null,
    created_at: '2025-05-20T15:09:00.000Z',
  },
]

// ---------------------------------------------------------------------------
// Placements for experiment 2
// ---------------------------------------------------------------------------
// Each completed session places all 20 cards (5 per set) into the 3 shared
// containers. max_cards = 5, so a participant can place all 5 cards from a
// set into a single container if desired.
//
// Consensus patterns designed in:
//   Strong (≥8/10): full-text search (2A2), keyboard navigation (2D2),
//     WCAG contrast audit (2D3), design token library (2C3), inline editing (2B2)
//   Moderate (5–7/10): global nav redesign (2A1), breadcrumb trail (2A3),
//     dark mode (2C1), screen-reader landmarks (2D1), drag-and-drop (2B1),
//     keyboard shortcuts (2B3), focus-visible ring (2D5), ARIA labels (2D4)
//   Split (<5/10 in any one bucket): taxonomy (2A4), sitemap overlay (2A5),
//     micro-animations (2B4), swipe gestures (2B5), typography (2C2),
//     density toggle (2C4), custom theming (2C5)
// ---------------------------------------------------------------------------

export const SEED_PLACEMENTS_2: Placement[] = [
  // ── Session 1 — IA + accessibility purist ────────────────────────────────
  ...placements(S1_2, [
    // Set A
    { cardId: CARD_2A2, containerId: CON2_MUST, rank: 0 }, // search          → Must
    { cardId: CARD_2A1, containerId: CON2_MUST, rank: 1 }, // global nav      → Must
    { cardId: CARD_2A3, containerId: CON2_NICE, rank: 0 }, // breadcrumb      → Nice
    { cardId: CARD_2A4, containerId: CON2_NICE, rank: 1 }, // taxonomy        → Nice
    { cardId: CARD_2A5, containerId: CON2_OUT,  rank: 0 }, // sitemap         → Out
    // Set B
    { cardId: CARD_2B2, containerId: CON2_MUST, rank: 0 }, // inline editing  → Must
    { cardId: CARD_2B3, containerId: CON2_MUST, rank: 1 }, // shortcuts       → Must
    { cardId: CARD_2B1, containerId: CON2_NICE, rank: 0 }, // drag-and-drop   → Nice
    { cardId: CARD_2B4, containerId: CON2_OUT,  rank: 0 }, // micro-anim      → Out
    { cardId: CARD_2B5, containerId: CON2_OUT,  rank: 1 }, // swipe           → Out
    // Set C
    { cardId: CARD_2C3, containerId: CON2_MUST, rank: 0 }, // tokens          → Must
    { cardId: CARD_2C1, containerId: CON2_NICE, rank: 0 }, // dark mode       → Nice
    { cardId: CARD_2C2, containerId: CON2_NICE, rank: 1 }, // typography      → Nice
    { cardId: CARD_2C4, containerId: CON2_OUT,  rank: 0 }, // density         → Out
    { cardId: CARD_2C5, containerId: CON2_OUT,  rank: 1 }, // custom theming  → Out
    // Set D
    { cardId: CARD_2D2, containerId: CON2_MUST, rank: 0 }, // keyboard nav    → Must
    { cardId: CARD_2D3, containerId: CON2_MUST, rank: 1 }, // contrast audit  → Must
    { cardId: CARD_2D1, containerId: CON2_MUST, rank: 2 }, // landmarks       → Must
    { cardId: CARD_2D4, containerId: CON2_NICE, rank: 0 }, // ARIA labels     → Nice
    { cardId: CARD_2D5, containerId: CON2_NICE, rank: 1 }, // focus ring      → Nice
  ]),

  // ── Session 2 — interaction design focus ─────────────────────────────────
  ...placements(S2_2, [
    // Set A
    { cardId: CARD_2A2, containerId: CON2_MUST, rank: 0 }, // search          → Must
    { cardId: CARD_2A1, containerId: CON2_MUST, rank: 1 }, // global nav      → Must
    { cardId: CARD_2A3, containerId: CON2_NICE, rank: 0 }, // breadcrumb      → Nice
    { cardId: CARD_2A5, containerId: CON2_NICE, rank: 1 }, // sitemap         → Nice
    { cardId: CARD_2A4, containerId: CON2_OUT,  rank: 0 }, // taxonomy        → Out
    // Set B
    { cardId: CARD_2B1, containerId: CON2_MUST, rank: 0 }, // drag-and-drop   → Must
    { cardId: CARD_2B2, containerId: CON2_MUST, rank: 1 }, // inline editing  → Must
    { cardId: CARD_2B3, containerId: CON2_MUST, rank: 2 }, // shortcuts       → Must
    { cardId: CARD_2B4, containerId: CON2_NICE, rank: 0 }, // micro-anim      → Nice
    { cardId: CARD_2B5, containerId: CON2_NICE, rank: 1 }, // swipe           → Nice
    // Set C
    { cardId: CARD_2C3, containerId: CON2_MUST, rank: 0 }, // tokens          → Must
    { cardId: CARD_2C1, containerId: CON2_MUST, rank: 1 }, // dark mode       → Must
    { cardId: CARD_2C2, containerId: CON2_NICE, rank: 0 }, // typography      → Nice
    { cardId: CARD_2C4, containerId: CON2_NICE, rank: 1 }, // density         → Nice
    { cardId: CARD_2C5, containerId: CON2_OUT,  rank: 0 }, // custom theming  → Out
    // Set D
    { cardId: CARD_2D2, containerId: CON2_MUST, rank: 0 }, // keyboard nav    → Must
    { cardId: CARD_2D3, containerId: CON2_MUST, rank: 1 }, // contrast audit  → Must
    { cardId: CARD_2D4, containerId: CON2_NICE, rank: 0 }, // ARIA labels     → Nice
    { cardId: CARD_2D1, containerId: CON2_NICE, rank: 1 }, // landmarks       → Nice
    { cardId: CARD_2D5, containerId: CON2_NICE, rank: 2 }, // focus ring      → Nice
  ]),

  // ── Session 3 — enterprise customer perspective ───────────────────────────
  ...placements(S3_2, [
    // Set A
    { cardId: CARD_2A2, containerId: CON2_MUST, rank: 0 }, // search          → Must
    { cardId: CARD_2A4, containerId: CON2_MUST, rank: 1 }, // taxonomy        → Must
    { cardId: CARD_2A1, containerId: CON2_NICE, rank: 0 }, // global nav      → Nice
    { cardId: CARD_2A3, containerId: CON2_NICE, rank: 1 }, // breadcrumb      → Nice
    { cardId: CARD_2A5, containerId: CON2_OUT,  rank: 0 }, // sitemap         → Out
    // Set B
    { cardId: CARD_2B2, containerId: CON2_MUST, rank: 0 }, // inline editing  → Must
    { cardId: CARD_2B3, containerId: CON2_NICE, rank: 0 }, // shortcuts       → Nice
    { cardId: CARD_2B1, containerId: CON2_NICE, rank: 1 }, // drag-and-drop   → Nice
    { cardId: CARD_2B5, containerId: CON2_NICE, rank: 2 }, // swipe           → Nice
    { cardId: CARD_2B4, containerId: CON2_OUT,  rank: 0 }, // micro-anim      → Out
    // Set C
    { cardId: CARD_2C5, containerId: CON2_MUST, rank: 0 }, // custom theming  → Must (outlier)
    { cardId: CARD_2C3, containerId: CON2_MUST, rank: 1 }, // tokens          → Must
    { cardId: CARD_2C1, containerId: CON2_NICE, rank: 0 }, // dark mode       → Nice
    { cardId: CARD_2C4, containerId: CON2_NICE, rank: 1 }, // density         → Nice
    { cardId: CARD_2C2, containerId: CON2_OUT,  rank: 0 }, // typography      → Out
    // Set D
    { cardId: CARD_2D3, containerId: CON2_MUST, rank: 0 }, // contrast audit  → Must
    { cardId: CARD_2D2, containerId: CON2_MUST, rank: 1 }, // keyboard nav    → Must
    { cardId: CARD_2D1, containerId: CON2_MUST, rank: 2 }, // landmarks       → Must
    { cardId: CARD_2D4, containerId: CON2_NICE, rank: 0 }, // ARIA labels     → Nice
    { cardId: CARD_2D5, containerId: CON2_NICE, rank: 1 }, // focus ring      → Nice
  ]),

  // ── Session 4 — power user / efficiency focus ────────────────────────────
  ...placements(S4_2, [
    // Set A
    { cardId: CARD_2A2, containerId: CON2_MUST, rank: 0 }, // search          → Must
    { cardId: CARD_2A1, containerId: CON2_MUST, rank: 1 }, // global nav      → Must
    { cardId: CARD_2A4, containerId: CON2_NICE, rank: 0 }, // taxonomy        → Nice
    { cardId: CARD_2A3, containerId: CON2_OUT,  rank: 0 }, // breadcrumb      → Out (outlier)
    { cardId: CARD_2A5, containerId: CON2_OUT,  rank: 1 }, // sitemap         → Out
    // Set B
    { cardId: CARD_2B3, containerId: CON2_MUST, rank: 0 }, // shortcuts       → Must
    { cardId: CARD_2B2, containerId: CON2_MUST, rank: 1 }, // inline editing  → Must
    { cardId: CARD_2B1, containerId: CON2_MUST, rank: 2 }, // drag-and-drop   → Must
    { cardId: CARD_2B4, containerId: CON2_NICE, rank: 0 }, // micro-anim      → Nice
    { cardId: CARD_2B5, containerId: CON2_OUT,  rank: 0 }, // swipe           → Out
    // Set C
    { cardId: CARD_2C3, containerId: CON2_MUST, rank: 0 }, // tokens          → Must
    { cardId: CARD_2C4, containerId: CON2_MUST, rank: 1 }, // density         → Must (outlier)
    { cardId: CARD_2C1, containerId: CON2_NICE, rank: 0 }, // dark mode       → Nice
    { cardId: CARD_2C2, containerId: CON2_NICE, rank: 1 }, // typography      → Nice
    { cardId: CARD_2C5, containerId: CON2_OUT,  rank: 0 }, // custom theming  → Out
    // Set D
    { cardId: CARD_2D2, containerId: CON2_MUST, rank: 0 }, // keyboard nav    → Must
    { cardId: CARD_2D5, containerId: CON2_MUST, rank: 1 }, // focus ring      → Must
    { cardId: CARD_2D3, containerId: CON2_MUST, rank: 2 }, // contrast audit  → Must
    { cardId: CARD_2D4, containerId: CON2_NICE, rank: 0 }, // ARIA labels     → Nice
    { cardId: CARD_2D1, containerId: CON2_NICE, rank: 1 }, // landmarks       → Nice
  ]),

  // ── Session 5 — visual / brand-heavy perspective ─────────────────────────
  ...placements(S5_2, [
    // Set A
    { cardId: CARD_2A1, containerId: CON2_MUST, rank: 0 }, // global nav      → Must
    { cardId: CARD_2A2, containerId: CON2_MUST, rank: 1 }, // search          → Must
    { cardId: CARD_2A3, containerId: CON2_MUST, rank: 2 }, // breadcrumb      → Must
    { cardId: CARD_2A4, containerId: CON2_NICE, rank: 0 }, // taxonomy        → Nice
    { cardId: CARD_2A5, containerId: CON2_NICE, rank: 1 }, // sitemap         → Nice
    // Set B
    { cardId: CARD_2B2, containerId: CON2_MUST, rank: 0 }, // inline editing  → Must
    { cardId: CARD_2B4, containerId: CON2_MUST, rank: 1 }, // micro-anim      → Must (outlier)
    { cardId: CARD_2B1, containerId: CON2_NICE, rank: 0 }, // drag-and-drop   → Nice
    { cardId: CARD_2B5, containerId: CON2_NICE, rank: 1 }, // swipe           → Nice
    { cardId: CARD_2B3, containerId: CON2_OUT,  rank: 0 }, // shortcuts       → Out (outlier)
    // Set C
    { cardId: CARD_2C1, containerId: CON2_MUST, rank: 0 }, // dark mode       → Must
    { cardId: CARD_2C5, containerId: CON2_MUST, rank: 1 }, // custom theming  → Must (outlier)
    { cardId: CARD_2C3, containerId: CON2_MUST, rank: 2 }, // tokens          → Must
    { cardId: CARD_2C2, containerId: CON2_NICE, rank: 0 }, // typography      → Nice
    { cardId: CARD_2C4, containerId: CON2_OUT,  rank: 0 }, // density         → Out
    // Set D
    { cardId: CARD_2D3, containerId: CON2_MUST, rank: 0 }, // contrast audit  → Must
    { cardId: CARD_2D2, containerId: CON2_MUST, rank: 1 }, // keyboard nav    → Must
    { cardId: CARD_2D1, containerId: CON2_NICE, rank: 0 }, // landmarks       → Nice
    { cardId: CARD_2D4, containerId: CON2_NICE, rank: 1 }, // ARIA labels     → Nice
    { cardId: CARD_2D5, containerId: CON2_OUT,  rank: 0 }, // focus ring      → Out (outlier)
  ]),

  // ── Session 6 — mobile-first perspective ─────────────────────────────────
  ...placements(S6_2, [
    // Set A
    { cardId: CARD_2A2, containerId: CON2_MUST, rank: 0 }, // search          → Must
    { cardId: CARD_2A3, containerId: CON2_MUST, rank: 1 }, // breadcrumb      → Must
    { cardId: CARD_2A1, containerId: CON2_NICE, rank: 0 }, // global nav      → Nice
    { cardId: CARD_2A5, containerId: CON2_NICE, rank: 1 }, // sitemap         → Nice
    { cardId: CARD_2A4, containerId: CON2_OUT,  rank: 0 }, // taxonomy        → Out
    // Set B
    { cardId: CARD_2B5, containerId: CON2_MUST, rank: 0 }, // swipe           → Must (outlier)
    { cardId: CARD_2B2, containerId: CON2_MUST, rank: 1 }, // inline editing  → Must
    { cardId: CARD_2B1, containerId: CON2_NICE, rank: 0 }, // drag-and-drop   → Nice
    { cardId: CARD_2B4, containerId: CON2_NICE, rank: 1 }, // micro-anim      → Nice
    { cardId: CARD_2B3, containerId: CON2_OUT,  rank: 0 }, // shortcuts       → Out
    // Set C
    { cardId: CARD_2C1, containerId: CON2_MUST, rank: 0 }, // dark mode       → Must
    { cardId: CARD_2C3, containerId: CON2_MUST, rank: 1 }, // tokens          → Must
    { cardId: CARD_2C4, containerId: CON2_NICE, rank: 0 }, // density         → Nice
    { cardId: CARD_2C2, containerId: CON2_NICE, rank: 1 }, // typography      → Nice
    { cardId: CARD_2C5, containerId: CON2_OUT,  rank: 0 }, // custom theming  → Out
    // Set D
    { cardId: CARD_2D2, containerId: CON2_MUST, rank: 0 }, // keyboard nav    → Must
    { cardId: CARD_2D3, containerId: CON2_MUST, rank: 1 }, // contrast audit  → Must
    { cardId: CARD_2D5, containerId: CON2_MUST, rank: 2 }, // focus ring      → Must
    { cardId: CARD_2D1, containerId: CON2_NICE, rank: 0 }, // landmarks       → Nice
    { cardId: CARD_2D4, containerId: CON2_NICE, rank: 1 }, // ARIA labels     → Nice
  ]),

  // ── Session 7 — minimal / pragmatic perspective ───────────────────────────
  ...placements(S7_2, [
    // Set A
    { cardId: CARD_2A2, containerId: CON2_MUST, rank: 0 }, // search          → Must
    { cardId: CARD_2A1, containerId: CON2_MUST, rank: 1 }, // global nav      → Must
    { cardId: CARD_2A3, containerId: CON2_NICE, rank: 0 }, // breadcrumb      → Nice
    { cardId: CARD_2A4, containerId: CON2_OUT,  rank: 0 }, // taxonomy        → Out
    { cardId: CARD_2A5, containerId: CON2_OUT,  rank: 1 }, // sitemap         → Out
    // Set B
    { cardId: CARD_2B2, containerId: CON2_MUST, rank: 0 }, // inline editing  → Must
    { cardId: CARD_2B1, containerId: CON2_MUST, rank: 1 }, // drag-and-drop   → Must
    { cardId: CARD_2B3, containerId: CON2_NICE, rank: 0 }, // shortcuts       → Nice
    { cardId: CARD_2B4, containerId: CON2_OUT,  rank: 0 }, // micro-anim      → Out
    { cardId: CARD_2B5, containerId: CON2_OUT,  rank: 1 }, // swipe           → Out
    // Set C
    { cardId: CARD_2C3, containerId: CON2_MUST, rank: 0 }, // tokens          → Must
    { cardId: CARD_2C2, containerId: CON2_MUST, rank: 1 }, // typography      → Must (outlier)
    { cardId: CARD_2C1, containerId: CON2_NICE, rank: 0 }, // dark mode       → Nice
    { cardId: CARD_2C4, containerId: CON2_OUT,  rank: 0 }, // density         → Out
    { cardId: CARD_2C5, containerId: CON2_OUT,  rank: 1 }, // custom theming  → Out
    // Set D
    { cardId: CARD_2D3, containerId: CON2_MUST, rank: 0 }, // contrast audit  → Must
    { cardId: CARD_2D2, containerId: CON2_MUST, rank: 1 }, // keyboard nav    → Must
    { cardId: CARD_2D4, containerId: CON2_MUST, rank: 2 }, // ARIA labels     → Must
    { cardId: CARD_2D1, containerId: CON2_NICE, rank: 0 }, // landmarks       → Nice
    { cardId: CARD_2D5, containerId: CON2_NICE, rank: 1 }, // focus ring      → Nice
  ]),

  // ── Session 8 — holistic balanced perspective ────────────────────────────
  ...placements(S8_2, [
    // Set A
    { cardId: CARD_2A1, containerId: CON2_MUST, rank: 0 }, // global nav      → Must
    { cardId: CARD_2A2, containerId: CON2_MUST, rank: 1 }, // search          → Must
    { cardId: CARD_2A4, containerId: CON2_MUST, rank: 2 }, // taxonomy        → Must (outlier)
    { cardId: CARD_2A3, containerId: CON2_NICE, rank: 0 }, // breadcrumb      → Nice
    { cardId: CARD_2A5, containerId: CON2_NICE, rank: 1 }, // sitemap         → Nice
    // Set B
    { cardId: CARD_2B2, containerId: CON2_MUST, rank: 0 }, // inline editing  → Must
    { cardId: CARD_2B3, containerId: CON2_MUST, rank: 1 }, // shortcuts       → Must
    { cardId: CARD_2B1, containerId: CON2_NICE, rank: 0 }, // drag-and-drop   → Nice
    { cardId: CARD_2B4, containerId: CON2_NICE, rank: 1 }, // micro-anim      → Nice
    { cardId: CARD_2B5, containerId: CON2_OUT,  rank: 0 }, // swipe           → Out
    // Set C
    { cardId: CARD_2C3, containerId: CON2_MUST, rank: 0 }, // tokens          → Must
    { cardId: CARD_2C1, containerId: CON2_MUST, rank: 1 }, // dark mode       → Must
    { cardId: CARD_2C2, containerId: CON2_NICE, rank: 0 }, // typography      → Nice
    { cardId: CARD_2C5, containerId: CON2_NICE, rank: 1 }, // custom theming  → Nice (outlier)
    { cardId: CARD_2C4, containerId: CON2_OUT,  rank: 0 }, // density         → Out
    // Set D
    { cardId: CARD_2D2, containerId: CON2_MUST, rank: 0 }, // keyboard nav    → Must
    { cardId: CARD_2D3, containerId: CON2_MUST, rank: 1 }, // contrast audit  → Must
    { cardId: CARD_2D1, containerId: CON2_MUST, rank: 2 }, // landmarks       → Must
    { cardId: CARD_2D5, containerId: CON2_NICE, rank: 0 }, // focus ring      → Nice
    { cardId: CARD_2D4, containerId: CON2_NICE, rank: 1 }, // ARIA labels     → Nice
  ]),

  // ── Session 9 — content-heavy / information-dense user ───────────────────
  ...placements(S9_2, [
    // Set A
    { cardId: CARD_2A2, containerId: CON2_MUST, rank: 0 }, // search          → Must
    { cardId: CARD_2A4, containerId: CON2_MUST, rank: 1 }, // taxonomy        → Must
    { cardId: CARD_2A3, containerId: CON2_MUST, rank: 2 }, // breadcrumb      → Must
    { cardId: CARD_2A1, containerId: CON2_NICE, rank: 0 }, // global nav      → Nice
    { cardId: CARD_2A5, containerId: CON2_NICE, rank: 1 }, // sitemap         → Nice
    // Set B
    { cardId: CARD_2B2, containerId: CON2_MUST, rank: 0 }, // inline editing  → Must
    { cardId: CARD_2B1, containerId: CON2_MUST, rank: 1 }, // drag-and-drop   → Must
    { cardId: CARD_2B3, containerId: CON2_NICE, rank: 0 }, // shortcuts       → Nice
    { cardId: CARD_2B5, containerId: CON2_NICE, rank: 1 }, // swipe           → Nice
    { cardId: CARD_2B4, containerId: CON2_OUT,  rank: 0 }, // micro-anim      → Out
    // Set C
    { cardId: CARD_2C4, containerId: CON2_MUST, rank: 0 }, // density         → Must (outlier)
    { cardId: CARD_2C3, containerId: CON2_MUST, rank: 1 }, // tokens          → Must
    { cardId: CARD_2C2, containerId: CON2_NICE, rank: 0 }, // typography      → Nice
    { cardId: CARD_2C1, containerId: CON2_NICE, rank: 1 }, // dark mode       → Nice
    { cardId: CARD_2C5, containerId: CON2_OUT,  rank: 0 }, // custom theming  → Out
    // Set D
    { cardId: CARD_2D2, containerId: CON2_MUST, rank: 0 }, // keyboard nav    → Must
    { cardId: CARD_2D3, containerId: CON2_MUST, rank: 1 }, // contrast audit  → Must
    { cardId: CARD_2D5, containerId: CON2_NICE, rank: 0 }, // focus ring      → Nice
    { cardId: CARD_2D1, containerId: CON2_NICE, rank: 1 }, // landmarks       → Nice
    { cardId: CARD_2D4, containerId: CON2_NICE, rank: 2 }, // ARIA labels     → Nice
  ]),

  // ── Session 10 — legal / compliance-conscious user ───────────────────────
  ...placements(S10_2, [
    // Set A
    { cardId: CARD_2A2, containerId: CON2_MUST, rank: 0 }, // search          → Must
    { cardId: CARD_2A1, containerId: CON2_MUST, rank: 1 }, // global nav      → Must
    { cardId: CARD_2A3, containerId: CON2_NICE, rank: 0 }, // breadcrumb      → Nice
    { cardId: CARD_2A4, containerId: CON2_NICE, rank: 1 }, // taxonomy        → Nice
    { cardId: CARD_2A5, containerId: CON2_OUT,  rank: 0 }, // sitemap         → Out
    // Set B
    { cardId: CARD_2B2, containerId: CON2_MUST, rank: 0 }, // inline editing  → Must
    { cardId: CARD_2B3, containerId: CON2_NICE, rank: 0 }, // shortcuts       → Nice
    { cardId: CARD_2B1, containerId: CON2_NICE, rank: 1 }, // drag-and-drop   → Nice
    { cardId: CARD_2B4, containerId: CON2_NICE, rank: 2 }, // micro-anim      → Nice (outlier)
    { cardId: CARD_2B5, containerId: CON2_OUT,  rank: 0 }, // swipe           → Out
    // Set C
    { cardId: CARD_2C3, containerId: CON2_MUST, rank: 0 }, // tokens          → Must
    { cardId: CARD_2C2, containerId: CON2_MUST, rank: 1 }, // typography      → Must (outlier)
    { cardId: CARD_2C1, containerId: CON2_NICE, rank: 0 }, // dark mode       → Nice
    { cardId: CARD_2C4, containerId: CON2_NICE, rank: 1 }, // density         → Nice
    { cardId: CARD_2C5, containerId: CON2_OUT,  rank: 0 }, // custom theming  → Out
    // Set D
    { cardId: CARD_2D3, containerId: CON2_MUST, rank: 0 }, // contrast audit  → Must
    { cardId: CARD_2D2, containerId: CON2_MUST, rank: 1 }, // keyboard nav    → Must
    { cardId: CARD_2D1, containerId: CON2_MUST, rank: 2 }, // landmarks       → Must
    { cardId: CARD_2D4, containerId: CON2_MUST, rank: 3 }, // ARIA labels     → Must
    { cardId: CARD_2D5, containerId: CON2_NICE, rank: 0 }, // focus ring      → Nice
  ]),
]
