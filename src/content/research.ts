import type { ClaimKind, Disclosure, Status } from './types';

/**
 * The research phylogeny: architectural evolution and the parallel research tracks.
 * Rejected branches stay visible. Dates are month-level and approximate where marked.
 */

export type Lane = 'architecture' | 'continuity' | 'memory' | 'world' | 'agency';

export const lanes: { id: Lane; label: string; question: string }[] = [
  { id: 'architecture', label: 'Architecture', question: 'How should the whole system be organised?' },
  { id: 'continuity', label: 'Continuity', question: 'Does the same presence return after a gap?' },
  { id: 'memory', label: 'Memory integrity', question: 'What should be remembered, and with what authority?' },
  { id: 'world', label: 'World grounding', question: 'What is verified, and what was only claimed?' },
  { id: 'agency', label: 'Agency', question: 'When should he act, and when stay silent?' },
];

/** Stage types. Kits and protocols are never shown as results. */
export type StageType =
  | 'mechanism' // built mechanism (status says how far it is activated in the code)
  | 'study' // executed study with recorded outcomes
  | 'preparation' // preparation kit, frozen inputs or protocol; no result
  | 'rejected' // rejected prototype or approach; stays visible
  | 'specification' // design or specification; not built
  | 'decision' // architectural decision
  | 'future'; // planned or hypothetical

export const stageTypeLabel: Record<StageType, string> = {
  mechanism: 'Built mechanism',
  study: 'Executed study',
  preparation: 'Preparation or protocol',
  rejected: 'Rejected approach',
  specification: 'Specification or design',
  decision: 'Research decision',
  future: 'Future hypothesis',
};

export interface Stage extends Disclosure {
  id: string;
  code?: string;
  title: string;
  lane: Lane;
  type: StageType;
  kind: ClaimKind;
  /** Horizontal position, 0–100, on a time axis that widens around December 2026. */
  x: number;
  /** Vertical offset from the lane line, in lane units (negative is up). */
  dy?: number;
  date: string;
  parents?: string[];
  summary: string;
  outcome: string;
  status?: Status;
  /** Limits a reader must keep in mind. */
  limits?: string;
}

export const stages: Stage[] = [
  /* Architecture */
  {
    id: 'canon',
    title: 'Canonical character and documentation',
    lane: 'architecture',
    type: 'mechanism',
    kind: 'architecture',
    x: 4,
    date: 'Mar–Apr 2026',
    summary: 'A canonical documentation set separating who the character is from how the system enforces it.',
    outcome: 'Character defines truth; the system defines enforcement.',
    status: { implementation: 'built', deployment: 'core', validation: 'none' },
  },
  {
    id: 'foundation',
    title: 'Foundation: inner state and behavioural envelope',
    lane: 'architecture',
    type: 'mechanism',
    kind: 'architecture',
    x: 13,
    date: 'Apr–May 2026',
    parents: ['canon'],
    summary: 'Eight state dimensions, narrow behavioural classifiers, stance and an envelope that bounds behaviour.',
    outcome: 'The substrate became more interesting than the character.',
    status: { implementation: 'built', deployment: 'core', validation: 'none' },
  },
  {
    id: 'scripted',
    title: 'Scripted fallback dialogue',
    lane: 'architecture',
    type: 'rejected',
    kind: 'recorded',
    x: 22,
    dy: -0.55,
    date: 'Removed Oct 2026',
    parents: ['foundation'],
    summary: 'Pre-written fallback lines that kept replies safe when generation failed.',
    outcome: 'Removed. He speaks only through state, memory and the model.',
    newDisclosure: true,
  },
  {
    id: 'vitality',
    title: 'Dialogue vitality audit',
    lane: 'architecture',
    type: 'study',
    kind: 'recorded',
    x: 25,
    date: 'Jul 2026',
    parents: ['foundation'],
    summary: 'A structural audit of why conversations went quiet.',
    outcome:
      'Safeguards could only subtract; almost nothing invited participation. The architecture was rebalanced rather than warmed up.',
    newDisclosure: true,
  },
  {
    id: 'roadmap',
    title: 'Evolution roadmap and status discipline',
    lane: 'architecture',
    type: 'decision',
    kind: 'recorded',
    x: 36,
    date: 'Oct 2026',
    parents: ['vitality'],
    summary: 'Milestones from a reproducible baseline to embodiment, with a status vocabulary of designed, implemented, deployed and verified in use.',
    outcome: 'Merged is not landed: new behaviour ships switched off; activation is a separate decision.',
  },
  {
    id: 'line',
    title: 'The Line: reproducible baseline instrument',
    lane: 'architecture',
    type: 'preparation',
    kind: 'architecture',
    x: 40,
    dy: 0.55,
    date: 'Oct 2026',
    parents: ['roadmap'],
    summary:
      'An experimental instrument: pre-written scenes in which the real engine chooses which variant plays, compared against a control.',
    outcome: 'A baseline for measurement, not a product.',
  },
  {
    id: 'unified',
    title: 'Unified cognitive architecture',
    lane: 'architecture',
    type: 'specification',
    kind: 'proposal',
    x: 50,
    date: 'Nov 2026',
    parents: ['roadmap'],
    summary:
      'One identity across many interaction histories; typed memory with provenance; a causal world; a transient workspace and a finite reflective cycle.',
    outcome: 'Design target. Not built.',
    status: { implementation: 'designed', deployment: 'not-deployed', validation: 'none' },
    newDisclosure: true,
  },
  {
    id: 'self-model',
    title: 'Self-history and practical self-model',
    lane: 'architecture',
    type: 'future',
    kind: 'speculative',
    x: 95,
    date: 'Future',
    parents: ['unified'],
    summary: 'Revisable, evidence-linked self-beliefs, so change in the character can be traced to events.',
    outcome: 'Open. Depends on trustworthy memory.',
  },

  /* Continuity */
  {
    id: 'persist',
    title: 'Persistent state across sessions',
    lane: 'continuity',
    type: 'mechanism',
    kind: 'architecture',
    x: 16,
    date: 'May 2026',
    summary: 'Four of the eight dimensions persist and change with elapsed time; a session summary carries history forward.',
    outcome: 'Time passes for him between conversations.',
    status: { implementation: 'built', deployment: 'core', validation: 'none' },
  },
  {
    id: 'bridge',
    title: 'Returning-context bridge',
    lane: 'continuity',
    type: 'rejected',
    kind: 'recorded',
    x: 30,
    dy: -0.55,
    date: 'Sep 2026',
    parents: ['persist'],
    summary: 'Two instruction variants meant to reconnect a returning conversation with what it was about.',
    outcome:
      'As reported in the author’s portfolio: a six-run calibration gave 2 clear, 1 ambiguous and 3 failed. Replaced by the anchor.',
    limits:
      'Six runs, scored by an AI evaluator: a small calibration, not an evaluation. Taken from the portfolio account and not re-verified against source records for this page.',
  },
  {
    id: 'anchor',
    title: 'Returning-context anchor',
    lane: 'continuity',
    type: 'mechanism',
    kind: 'architecture',
    x: 33,
    date: 'Sep 2026',
    parents: ['persist'],
    summary: 'A redesigned mechanism after the bridge; the remaining hypothesis was salience.',
    outcome:
      'Implemented, offline-tested and deployed to an isolated environment, with behavioural validation pending, as of 26 September 2026 (portfolio account). Current state not re-checked.',
    status: { implementation: 'built', deployment: 'isolated', validation: 'pending' },
  },
  {
    id: 'continuity-eval',
    title: 'Do people notice continuity?',
    lane: 'continuity',
    type: 'future',
    kind: 'speculative',
    x: 95,
    date: 'Future',
    parents: ['anchor'],
    summary: 'The substrate is instrumented; whether returning people notice it has not been shown.',
    outcome: 'Open.',
  },

  /* Memory integrity */
  {
    id: 'memory-core',
    title: 'Durable facts, threads and residue',
    lane: 'memory',
    type: 'mechanism',
    kind: 'architecture',
    x: 24,
    date: 'Jun–Aug 2026',
    summary: 'Extraction of facts, commitments, open threads and relational residue from accepted exchanges.',
    outcome: 'In the core code path. Its authority rules became the research question.',
    status: { implementation: 'built', deployment: 'core', validation: 'none' },
  },
  {
    id: 'eligibility',
    title: 'Memory Eligibility',
    lane: 'memory',
    type: 'mechanism',
    kind: 'architecture',
    x: 56,
    date: 'Nov 2026',
    parents: ['memory-core'],
    summary:
      'A deterministic admission boundary: an authentic utterance is evidence that something was said, not that it is true.',
    outcome:
      'Merged and off by default in the code; project records of 6 December 2026 state that it is not activated and that documented activation blockers remain open. Measured on same-author offline sets.',
    status: { implementation: 'built', deployment: 'default-off', validation: 'offline-fixtures' },
    limits: 'All earlier test sets were written by one author or are now consumed.',
  },
  {
    id: 's01',
    code: 'S-01',
    title: 'Semantic and pragmatic architecture audit',
    lane: 'memory',
    type: 'study',
    kind: 'recorded',
    x: 62,
    date: 'Dec 2026',
    parents: ['eligibility'],
    summary: 'Mapped where meaning can be lost between reply, extraction, admission, storage and recall.',
    outcome: 'Interpretation can fail at several observable boundaries even when the reply looks right.',
  },
  {
    id: 's02',
    newDisclosure: true,
    code: 'S-02',
    title: 'Frozen offline pilot',
    lane: 'memory',
    type: 'study',
    kind: 'recorded',
    x: 67,
    date: 'Dec 2026',
    parents: ['s01'],
    summary:
      '28 synthetic families, 56 variants in four languages, replayed deterministically through the pinned system. No model calls: offline replay, not a real-model evaluation.',
    outcome:
      'Failures occurred after a sound reading: irony promoted to fact, fiction turned into a joint decision, provenance lost in one summary path.',
    limits: 'Scripted fixtures measure code behaviour, not model quality or real-world rates.',
  },
  {
    id: 's03a-prep',
    code: 'S-03A',
    title: 'Calibration preparation',
    lane: 'memory',
    type: 'preparation',
    kind: 'proposal',
    x: 71,
    dy: 0.6,
    date: 'Dec 2026',
    parents: ['s02'],
    summary: 'Calibration families frozen before any model result; a zero-spend execution route; local preflight only.',
    outcome: 'A kit, not a result.',
  },
  {
    id: 's03a',
    code: 'S-03A',
    title: 'Exploratory comparison',
    lane: 'memory',
    type: 'study',
    kind: 'recorded',
    x: 74,
    date: '3 Dec 2026',
    parents: ['s03a-prep'],
    summary:
      'A small exploratory comparison of replies written with neutral instructions and with Elyon’s conversational prompt, blind-rated by AI evaluators.',
    outcome:
      'Replies could locate the right referent and still act on it inappropriately, for example by reopening a topic the person had asked to leave closed. No robust benefit of the conversational prompt appeared.',
    limits:
      'Very small and exploratory: single draws, correlated AI evaluators, no human adjudication. Raw replies were not re-verified for this site. No model ranking or general effect follows.',
  },
  {
    id: 's03b',
    code: 'S-03B',
    title: 'Offline follow-up and addendum',
    lane: 'memory',
    type: 'study',
    kind: 'recorded',
    x: 78,
    date: 'Dec 2026',
    parents: ['s03a'],
    summary: 'Located the first boundary where interpretation went wrong, using fixed inputs and the pinned system.',
    outcome:
      'In these cases authority went wrong at admission and provenance. Missing context explained one case, not the others.',
    limits: 'A handful of development variants with fixed outputs. Whether richer context changes real nominations is untested.',
  },
  {
    id: 's04',
    code: 'S-04',
    title: 'Semantic memory boundary prototype',
    lane: 'memory',
    type: 'rejected',
    kind: 'recorded',
    x: 82,
    date: 'Dec 2026',
    parents: ['s03b'],
    summary: 'Narrow deterministic rules for naming, fiction cues and conditions.',
    outcome:
      'Passed its 103 targeted tests, then failed an independent challenge: 5 cases improved, 12 regressed. Rejected.',
    limits: 'Fixed-nomination verifier audit. Case counts are not model or production rates.',
  },
  {
    id: 'model-only',
    title: 'Trust the model’s interpretation',
    lane: 'memory',
    type: 'rejected',
    kind: 'recorded',
    x: 85,
    dy: -0.62,
    date: 'Dec 2026',
    parents: ['s04'],
    summary: 'Accept a structured model reading once its quote checks out.',
    outcome: 'Rejected: a citation can be authentic while its interpretation is wrong.',
  },
  {
    id: 's05a',
    code: 'S-05A',
    title: 'Hybrid semantic architecture',
    lane: 'memory',
    type: 'specification',
    kind: 'proposal',
    x: 88,
    date: '6 Dec 2026',
    parents: ['s04'],
    summary:
      'The model proposes a reading; a deterministic boundary authenticates evidence and limits each memory’s effects. Patterns may block, never grant.',
    outcome: 'Architecture specification completed · Experimental validation pending.',
    status: { implementation: 'specified', deployment: 'not-deployed', validation: 'pending' },
    limits: 'Not implemented. No model results. All documented activation blockers remain open.',
  },
  {
    id: 's05-review',
    title: 'Independent architecture review',
    lane: 'memory',
    type: 'study',
    kind: 'recorded',
    x: 90,
    dy: 0.62,
    date: '6 Dec 2026',
    parents: ['s05a'],
    summary: 'A read-only review of the specification against the pinned system, dated the same day.',
    outcome:
      'The direction is sound; the specification is not yet sufficient. Conditional go: the next stage may begin only in an offline, deterministic, zero-spend phase, once the review’s conditions are met. Real-model phases are no-go until the specification is amended and separately authorised.',
    limits: 'Used here at verdict level only. A review is not an experimental result.',
    newDisclosure: true,
  },
  {
    id: 's05b',
    code: 'S-05B',
    title: 'Offline conformance and sealed evaluation',
    lane: 'memory',
    type: 'future',
    kind: 'proposal',
    x: 96,
    date: 'Planned',
    parents: ['s05a'],
    summary:
      'An offline, zero-spend conformance phase first; later, an independently authored, sealed evaluation in four languages, if separately authorised.',
    outcome: 'Not started as of 6 December 2026, as far as the records show. It may begin only under the review’s conditions.',
  },

  /* World grounding */
  {
    id: 'w01',
    code: 'W-01',
    title: 'World Ledger',
    lane: 'world',
    type: 'mechanism',
    kind: 'architecture',
    x: 52,
    date: 'Nov 2026',
    summary: 'A synthetic, versioned ledger of his world, built in stages with an isolated verification harness.',
    outcome:
      'Merged and off by default in the code. Per project records of 6 December 2026, the runtime grounding path has no world source connected.',
    status: { implementation: 'built', deployment: 'default-off', validation: 'exploratory' },
  },
  {
    id: 'w01-pilot',
    newDisclosure: true,
    code: 'W-01',
    title: 'Ten-call model-behaviour pilot',
    lane: 'world',
    type: 'study',
    kind: 'recorded',
    x: 56,
    dy: 0.6,
    date: '25 Nov 2026',
    parents: ['w01'],
    summary: 'A synthetic pilot of whether a model distinguishes verified world state from claims.',
    outcome:
      'Four privacy-only baseline cases passed; six full-criteria cases remained indeterminate under the frozen grader. Indeterminate is not a pass.',
    limits: 'Synthetic, prompt-only, ten calls. Not production validation.',
  },
  {
    id: 'w02',
    newDisclosure: true,
    code: 'W-02',
    title: 'Structured world grounding',
    lane: 'world',
    type: 'study',
    kind: 'recorded',
    x: 59,
    dy: -0.6,
    date: '26 Nov 2026',
    parents: ['w01'],
    summary:
      'Compared no verified state, verified state written as prose, and structured grounding: 48 synthetic observations across a main study and a separately run supplement.',
    outcome:
      'Descriptive closeout. In token use and latency, the two grounded conditions differed more from the ungrounded one than from each other. Reply quality was not judged: independent semantic annotation was pending at closeout.',
    limits:
      'Small synthetic sample, one model, two collection stages that may confound results. Descriptive only; not production activation of world grounding.',
  },
  {
    id: 'web',
    title: 'Grounding in the wider world',
    lane: 'world',
    type: 'future',
    kind: 'speculative',
    x: 95,
    date: 'Future',
    parents: ['w02'],
    summary: 'Web grounding and world continuity are later roadmap milestones.',
    outcome: 'Not started.',
  },

  /* Agency */
  {
    id: 'stance',
    title: 'Stance, refusal and silence',
    lane: 'agency',
    type: 'mechanism',
    kind: 'architecture',
    x: 14,
    date: 'May 2026',
    summary: 'He may disagree, withhold or stay silent.',
    outcome: 'In the core code path.',
    status: { implementation: 'built', deployment: 'core', validation: 'none' },
  },
  {
    id: 'initiative-design',
    title: 'Initiative design: a reason of his own',
    lane: 'agency',
    type: 'specification',
    kind: 'proposal',
    x: 42,
    date: 'Oct–Nov 2026',
    parents: ['stance'],
    summary: 'Reaching out only for a motive of his own; wanting is not deciding; long silence is acceptable.',
    outcome: 'Owner-approved design.',
  },
  {
    id: 'initiative',
    title: 'Initiative v1',
    lane: 'agency',
    type: 'mechanism',
    kind: 'architecture',
    x: 60,
    date: 'Nov–Dec 2026',
    parents: ['initiative-design'],
    summary: 'Motive-based initiative: he may reach out when a reason of his own has formed, and silence remains a valid outcome.',
    outcome: 'Merged and off by default in the code. Not evaluated.',
    status: { implementation: 'built', deployment: 'default-off', validation: 'none' },
    newDisclosure: true,
  },
  {
    id: 'initiative-eval',
    title: 'Evaluate motive-based initiative',
    lane: 'agency',
    type: 'future',
    kind: 'speculative',
    x: 95,
    date: 'Future',
    parents: ['initiative'],
    summary: 'Would initiative feel like his own reason, and would it stay rare and grounded?',
    outcome: 'Open. Initiative depends on admitted, trustworthy memory.',
  },
];

/** Cross-lane influences drawn as faint links. */
export const crossLinks: [string, string][] = [
  ['roadmap', 'eligibility'],
  ['unified', 's05a'],
  ['memory-core', 'initiative'],
];

export const TODAY_X = 91.5;
