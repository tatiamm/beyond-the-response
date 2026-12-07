import type { ClaimKind, Disclosure, Status } from './types';

/**
 * Elyon Engine at architecture level: real component names, responsibilities and status.
 * Proprietary formulas, thresholds, algorithms, prompts and code are deliberately absent.
 */

export type DomainId = 'identity' | 'state' | 'memory' | 'continuity' | 'world' | 'agency' | 'adaptation';

export interface Domain {
  id: DomainId;
  name: string;
  question: string;
  summary: string;
}

export const domains: Domain[] = [
  {
    id: 'identity',
    name: 'Identity',
    question: 'What stays fixed while everything else changes?',
    summary:
      'A canonical character and a set of identity invariants that the rest of the system may not quietly rewrite. Character defines truth; the system defines enforcement.',
  },
  {
    id: 'state',
    name: 'Inner state',
    question: 'What is it like inside, right now?',
    summary:
      'Eight state dimensions that change with what happens and shape behaviour, never surfacing as numbers in conversation.',
  },
  {
    id: 'memory',
    name: 'Memory',
    question: 'What happened, and with what authority?',
    summary:
      'Extraction of facts, commitments, threads and summaries from each accepted exchange, with an admission boundary under research.',
  },
  {
    id: 'continuity',
    name: 'Continuity',
    question: 'Is it the same presence after a gap?',
    summary:
      'Persistent state that changes with elapsed time, session summaries and a returning-context mechanism. Further continuity features are built and off by default.',
  },
  {
    id: 'world',
    name: 'World grounding',
    question: 'What is verified, and what was only claimed?',
    summary:
      'A versioned ledger of the character’s own world, kept apart from what conversation claims about it.',
  },
  {
    id: 'agency',
    name: 'Agency',
    question: 'Can it act from a reason of its own, including choosing not to act?',
    summary:
      'Stance, refusal and silence are in the core code path. Motive-based initiative is built and off by default.',
  },
  {
    id: 'adaptation',
    name: 'Adaptation',
    question: 'How does accumulated experience change future behaviour?',
    summary:
      'A trust ladder earned through conversations, a behavioural envelope, and state that carries consequences forward.',
  },
];

export type ComponentLens = 'existing' | 'dormant' | 'finding' | 'target';

export interface ArchComponent extends Disclosure {
  id: string;
  name: string;
  domain: DomainId;
  kind: ClaimKind;
  lens: ComponentLens;
  responsibility: string;
  status: Status;
  /** Plain statement of what is and is not established. */
  note?: string;
}

export const components: ArchComponent[] = [
  // Identity
  {
    id: 'canon',
    name: 'Canon and persona layer',
    domain: 'identity',
    kind: 'architecture',
    lens: 'existing',
    responsibility:
      'Holds the canonical character: identity, history, values, voice and how he relates to others. Documentation stabilises intent; runtime enforces it; neither silently replaces the other.',
    status: { implementation: 'built', deployment: 'core', validation: 'none' },
  },
  {
    id: 'invariants',
    name: 'Identity invariants and identity facts',
    domain: 'identity',
    kind: 'architecture',
    lens: 'existing',
    responsibility:
      'Fixed points the character keeps through change. A guard that keeps identity facts from being overwritten casually is built and off by default.',
    status: { implementation: 'built', deployment: 'core', validation: 'none' },
    newDisclosure: true,
  },
  {
    id: 'self-model',
    name: 'Self-history and revisable self-beliefs',
    domain: 'identity',
    kind: 'proposal',
    lens: 'target',
    responsibility:
      'Self-beliefs as evidence-linked, revisable records, so a change in the character can be traced to something that happened.',
    status: { implementation: 'designed', deployment: 'not-deployed', validation: 'none' },
    note: 'Design target in the unified cognitive architecture. Not built.',
    newDisclosure: true,
  },
  // State
  {
    id: 'inner-state',
    name: 'Inner state (eight dimensions)',
    domain: 'state',
    kind: 'architecture',
    lens: 'existing',
    responsibility:
      'Tracks eight dimensions of internal condition. Four persist across sessions and change with elapsed time; four belong to a single session.',
    status: { implementation: 'built', deployment: 'core', validation: 'none' },
  },
  {
    id: 'envelope',
    name: 'Behavioural envelope',
    domain: 'state',
    kind: 'architecture',
    lens: 'existing',
    responsibility:
      'Translates state and trust into behavioural bounds (length, openness, pacing, stance) rather than scripted lines.',
    status: { implementation: 'built', deployment: 'core', validation: 'none' },
    newDisclosure: true,
  },
  // Memory
  {
    id: 'memory-pipeline',
    name: 'Memory pipeline',
    domain: 'memory',
    kind: 'architecture',
    lens: 'existing',
    responsibility:
      'Extracts durable facts, commitments, open threads and relational residue from accepted exchanges, and retrieves them into later conversations. Dated event memory is built and off by default.',
    status: { implementation: 'built', deployment: 'core', validation: 'none' },
  },
  {
    id: 'memory-eligibility',
    name: 'Memory Eligibility (admission boundary)',
    domain: 'memory',
    kind: 'architecture',
    lens: 'dormant',
    responsibility:
      'A deterministic boundary that decides what an exchange is evidence of before anything is stored with authority: something said is not automatically something true.',
    status: { implementation: 'built', deployment: 'default-off', validation: 'offline-fixtures' },
    note: 'Merged and off by default in the code. Project records of 6 December 2026 state that it is not activated and that documented activation blockers remain open.',
  },
  {
    id: 's04',
    name: 'Deterministic semantic patterns (S-04)',
    domain: 'memory',
    kind: 'recorded',
    lens: 'finding',
    responsibility:
      'A research prototype that tried to recognise irony, fiction and conditions with narrow language rules.',
    status: { implementation: 'prototype', deployment: 'not-deployed', validation: 'independent-challenge' },
    note: 'Rejected after an independent challenge. Never merged.',
  },
  {
    id: 's05a',
    name: 'Hybrid admission architecture (S-05A)',
    domain: 'memory',
    kind: 'proposal',
    lens: 'target',
    responsibility:
      'Proposed: the model nominates meaning; a deterministic boundary authenticates evidence and limits what each memory may do.',
    status: { implementation: 'specified', deployment: 'not-deployed', validation: 'pending' },
    note: 'Architecture specification completed · Experimental validation pending. Not implemented.',
  },
  // Continuity
  {
    id: 'session-continuity',
    name: 'Session state, summaries and dated memory',
    domain: 'continuity',
    kind: 'architecture',
    lens: 'existing',
    responsibility:
      'Stored state seeds each session when it opens and receives the session’s changes when it closes, and a summary is written at close. Keeping earlier summaries, and dated event memory, are built and off by default.',
    status: { implementation: 'built', deployment: 'core', validation: 'none' },
    newDisclosure: true,
  },
  {
    id: 'returning-context',
    name: 'Returning-context anchor',
    domain: 'continuity',
    kind: 'architecture',
    lens: 'existing',
    responsibility:
      'Helps a returning conversation pick up what it was actually about, instead of answering “About what?”.',
    status: { implementation: 'built', deployment: 'isolated', validation: 'pending' },
    note: 'An earlier bridge design failed a small six-run calibration. The author’s portfolio account of 26 September 2026 reports the anchor as implemented, offline-tested and deployed to an isolated environment, with behavioural validation pending. Its current state was not re-checked.',
  },
  // World
  {
    id: 'w01',
    name: 'World Ledger (W-01)',
    domain: 'world',
    kind: 'architecture',
    lens: 'dormant',
    responsibility:
      'A versioned ledger of the character’s own world (equipment, tasks, events), so the world can remember itself and claims can be checked against it.',
    status: { implementation: 'built', deployment: 'default-off', validation: 'exploratory' },
    note: 'Built in stages and off by default. Project records of 6 December 2026 state that its grounding path has no world source connected. A synthetic ten-call pilot is not production validation.',
  },
  {
    id: 'w02',
    name: 'Structured world grounding (W-02)',
    domain: 'world',
    kind: 'recorded',
    lens: 'finding',
    responsibility:
      'A research comparison of three ways to give the model world state: unverified context, verified state in prose, and structured grounding.',
    status: { implementation: 'prototype', deployment: 'not-deployed', validation: 'exploratory' },
    note: 'Descriptive closeout; independent semantic annotation was pending at closeout.',
  },
  // Agency
  {
    id: 'stance',
    name: 'Stance, refusal and silence',
    domain: 'agency',
    kind: 'architecture',
    lens: 'existing',
    responsibility:
      'The character may disagree, withhold or stay silent. Silence is treated as a valid action, not a failure to respond.',
    status: { implementation: 'built', deployment: 'core', validation: 'none' },
  },
  {
    id: 'initiative',
    name: 'Initiative v1',
    domain: 'agency',
    kind: 'architecture',
    lens: 'dormant',
    responsibility:
      'Motive-based initiative: the character may reach out only when a reason of his own has formed, and silence remains a valid outcome.',
    status: { implementation: 'built', deployment: 'default-off', validation: 'none' },
    note: 'Merged and off by default in the code. Not evaluated. Merged code is not production activation.',
    newDisclosure: true,
  },
  // Adaptation
  {
    id: 'trust',
    name: 'Trust ladder',
    domain: 'adaptation',
    kind: 'architecture',
    lens: 'existing',
    responsibility:
      'A separate, slowly earned ladder that sets floors for how guarded the character remains. It is not one of the state dimensions.',
    status: { implementation: 'built', deployment: 'core', validation: 'none' },
    note: 'Its floors are in the core code path. Applying changes in trust is built and off by default in the code.',
  },
  {
    id: 'classifiers',
    name: 'Narrow behavioural classifiers',
    domain: 'adaptation',
    kind: 'architecture',
    lens: 'existing',
    responsibility:
      'Detect patterns of pressure, manipulation and other interaction conditions, and feed them to state rather than to scripted replies.',
    status: { implementation: 'built', deployment: 'core', validation: 'none' },
    newDisclosure: true,
  },
  {
    id: 'unified',
    name: 'Unified cognitive architecture',
    domain: 'adaptation',
    kind: 'proposal',
    lens: 'target',
    responsibility:
      'Target design: one identity and one causal world; typed memory with provenance; a transient workspace (explicitly not conscious access); a finite reflective cycle.',
    status: { implementation: 'designed', deployment: 'not-deployed', validation: 'none' },
    note: 'Design target. Not built.',
    newDisclosure: true,
  },
];

/** Relationships between domains in the introductory map (qualitative only). */
export const domainLinks: { from: DomainId; to: DomainId; label: string }[] = [
  { from: 'memory', to: 'state', label: 'stored state seeds each new session' },
  { from: 'state', to: 'memory', label: 'a closing session writes its changes back' },
  { from: 'state', to: 'agency', label: 'state bounds behaviour; it does not script it' },
  { from: 'world', to: 'state', label: 'conditions in his world reach state through one channel' },
  { from: 'memory', to: 'continuity', label: 'continuity depends on trustworthy memory' },
  { from: 'adaptation', to: 'state', label: 'trust sets floors under state' },
  { from: 'identity', to: 'agency', label: 'identity constrains what he will do' },
  { from: 'continuity', to: 'identity', label: 'recognising himself across time' },
];

export const lensLabels: Record<ComponentLens, { label: string; description: string }> = {
  existing: {
    label: 'Existing architecture',
    description: 'Built and in the core code path. Production use was not verified for this page.',
  },
  dormant: {
    label: 'Dormant mechanisms',
    description: 'Built and merged, off by default in the code. Activation is a separate decision.',
  },
  finding: { label: 'Research findings', description: 'Prototypes and studies with recorded outcomes.' },
  target: { label: 'Design targets', description: 'Specified or designed, not implemented.' },
};

/* ------------------------------------------------------------------ */
/* Technical deep dive                                                  */
/* ------------------------------------------------------------------ */

export interface FlowStage extends Disclosure {
  id: string;
  label: string;
  phase: 'turn' | 'close' | 'between' | 'dormant';
  detail: string;
}

/** Information flow through one exchange and across sessions, at architecture level. */
export const flowStages: FlowStage[] = [
  {
    id: 'input',
    label: 'Message arrives',
    phase: 'turn',
    detail: 'A message reaches the runtime with its conversation and session identity.',
  },
  {
    id: 'classify',
    label: 'Narrow classifiers',
    phase: 'turn',
    detail:
      'Pattern detectors look for pressure, manipulation and other interaction conditions. Their output changes state, never the words directly.',
    newDisclosure: true,
  },
  {
    id: 'state-read',
    label: 'State and trust',
    phase: 'turn',
    detail: 'The current inner state, held above trust floors, sets the behavioural envelope for this reply.',
  },
  {
    id: 'recall',
    label: 'Memory recall',
    phase: 'turn',
    detail:
      'Relevant facts, threads and summaries are retrieved, each carrying where it came from.',
  },
  {
    id: 'compose',
    label: 'Context assembly',
    phase: 'turn',
    detail:
      'Canon, envelope, memory and world context are assembled under a budget. What is trimmed first is itself a design decision.',
    newDisclosure: true,
  },
  {
    id: 'model',
    label: 'Language model',
    phase: 'turn',
    detail:
      'The reply comes from the model. Canned dialogue was removed: he speaks only through state, memory and model, never from a script.',
  },
  {
    id: 'validity',
    label: 'Reply validity',
    phase: 'turn',
    detail: 'Checks reject broken, truncated or degenerate replies before anything is accepted.',
    newDisclosure: true,
  },
  {
    id: 'extract',
    label: 'Memory candidates',
    phase: 'turn',
    detail: 'Following each accepted exchange, memory candidates are proposed from it, each with its source.',
    newDisclosure: true,
  },
  {
    id: 'admit',
    label: 'Admission boundary',
    phase: 'dormant',
    detail:
      'Memory Eligibility: decides what the exchange is evidence of before storage. Built, off by default.',
  },
  {
    id: 'store',
    label: 'Persistence',
    phase: 'turn',
    detail: 'Facts, commitments, threads and residue are stored with their source and time.',
  },
  {
    id: 'close',
    label: 'Session close',
    phase: 'close',
    detail:
      'A summary is written and the session’s state changes are written back to the persistent dimensions.',
  },
  {
    id: 'time',
    label: 'Elapsed time',
    phase: 'between',
    detail:
      'Between sessions, persistent dimensions change with elapsed time, so the next conversation opens somewhere new.',
  },
  {
    id: 'initiative',
    label: 'Initiative',
    phase: 'dormant',
    detail:
      'Initiative is motive-based: he may reach out when a reason of his own has formed, and silence remains a valid outcome. Built, off by default.',
    newDisclosure: true,
  },
  {
    id: 'world',
    label: 'World ledger',
    phase: 'dormant',
    detail:
      'A versioned record of his world. Per project records, the runtime grounding path has no world source connected.',
  },
];

export interface StateDimension {
  name: string;
  role: string;
  persistence: 'persistent' | 'session' | 'derived';
}

/** The eight state dimensions, with qualitative roles only. No ranges, thresholds or rules. */
export const stateDimensions: StateDimension[] = [
  { name: 'Vigilance', role: 'Watchfulness toward risk and pressure.', persistence: 'persistent' },
  { name: 'Composure', role: 'How steady he remains within a conversation.', persistence: 'session' },
  {
    name: 'Relational pull',
    role: 'The draw toward this particular person, built slowly over time.',
    persistence: 'persistent',
  },
  { name: 'Self-protection', role: 'How much he shields what is private.', persistence: 'session' },
  {
    name: 'Disclosure tension',
    role: 'The build-up between wanting to share and holding back.',
    persistence: 'session',
  },
  {
    name: 'Anomaly pressure',
    role: 'Strain from things that do not fit, including conditions in his world.',
    persistence: 'session',
  },
  {
    name: 'Contact readiness',
    role: 'Willingness to engage openly. A baseline persists; the current value is derived from the other dimensions.',
    persistence: 'persistent',
  },
  { name: 'Internal fatigue', role: 'Accumulated tiredness that recovers with time.', persistence: 'persistent' },
];

export const statePrinciples: { text: string; newDisclosure?: boolean }[] = [
  { text: 'Numbers never appear in his words. State shapes behaviour; it is not reported.' },
  { text: 'Trust is a separate ladder. It sets floors under state rather than acting as a ninth dimension.' },
  { text: 'Stored state seeds each session when it opens; the session writes its changes back when it closes.', newDisclosure: true },
  { text: 'Persistent dimensions change with elapsed time between sessions; session dimensions start fresh.' },
  { text: 'Conditions in his world reach state through one channel only, so the world cannot silently steer him.', newDisclosure: true },
  { text: 'State changes need causes. A change should be traceable to something that happened.' },
];

export interface LifecycleStep {
  id: string;
  label: string;
  detail: string;
  status: 'core' | 'dormant' | 'proposed';
}

export const memoryLifecycle: LifecycleStep[] = [
  {
    id: 'formation',
    label: 'Formation',
    detail: 'Following each accepted exchange, memory candidates are proposed from it.',
    status: 'core',
  },
  {
    id: 'admission',
    label: 'Admission',
    detail:
      'The boundary decides what the exchange is evidence of: said, believed, promised, imagined or corrected. Built and off by default; a hybrid design is specified.',
    status: 'dormant',
  },
  {
    id: 'persistence',
    label: 'Persistence',
    detail: 'Stored by kind (fact, commitment, open thread, summary) with its source and time.',
    status: 'core',
  },
  {
    id: 'retrieval',
    label: 'Retrieval',
    detail: 'Recalled into later conversations with its provenance. Remembering serves the conversation; it is not a duty to mention.',
    status: 'core',
  },
  {
    id: 'revision',
    label: 'Revision',
    detail:
      'Corrections and closures should supersede earlier records without erasing their history. Thread closure is built and off by default; cross-session correction is part of the open research.',
    status: 'proposed',
  },
];

export interface Decision extends Disclosure {
  title: string;
  context: string;
  decision: string;
}

export const decisions: Decision[] = [
  {
    title: 'Protection versus participation',
    context:
      'A July 2026 dialogue audit found conversations going quiet. The cause was structural: many safeguards could only ever subtract, and almost nothing invited participation.',
    decision:
      'Rebalance the architecture rather than add warmth. Depth is not solved by adding warmth.',
    newDisclosure: true,
  },
  {
    title: 'He speaks only from the model',
    context: 'Pre-written fallback lines kept the character safe but made him partly scripted.',
    decision: 'Canned dialogue producers were removed. What he says must come from state, memory and the model.',
    newDisclosure: true,
  },
  {
    title: 'Merged is not landed',
    context: 'Code that is merged can look finished while doing nothing, or do something nobody validated.',
    decision:
      'New behaviour ships switched off. Activation is a separate decision that needs evidence.',
  },
  {
    title: 'A summary is not new evidence',
    context: 'Derived text tends to launder uncertain material into apparent fact.',
    decision: 'Provenance must survive every transformation; derived material keeps its source.',
  },
  {
    title: 'Patterns may block, never grant',
    context:
      'The S-04 prototype showed that language rules both miss paraphrases and block sincere material.',
    decision:
      'Rules can veto authority but cannot prove a reading is correct. Meaning is a measured input.',
  },
  {
    title: 'A metric that hid progress',
    context:
      'A lifetime-average trust gate was diluted by development sessions, so earned trust could not show.',
    decision:
      'Trust progression was redesigned around conversations rather than a lifetime average. Parts of the change are built and off by default.',
    newDisclosure: true,
  },
];

export const challenges: string[] = [
  'Telling what was said from what is true, and keeping each with the right authority.',
  'Carrying provenance through summaries, retries and later transformations.',
  'Resolving references across sessions without inventing the missing link.',
  'Letting fiction, irony and conditions stay what they are without suppressing sincere memory.',
  'Measuring whether continuity is noticed by people, not only whether it exists in the data.',
  'Activating dormant mechanisms only when the evidence, not the merge, says they are ready.',
];

/** Approximate scale of the implementation, rounded, from a dated read-only inspection. */
export const scale = {
  pullRequests: '300+',
  months: 'about nine',
  linesOfTypeScript: 'about 100,000',
  testFiles: 'about 300',
  inspected: '6 December 2026',
  note: 'Rounded, from a read-only inspection on 6 December 2026: pull requests from March to December 2026; application TypeScript, excluding tests. These figures indicate implementation scale, not quality or research validity.',
  newDisclosure: true,
} as const;

/* ------------------------------------------------------------------ */
/* Topology: a design target, drawn as Blueprint                        */
/* ------------------------------------------------------------------ */

export const topology = {
  title: 'One identity, many interaction histories',
  status: 'Design target · not built',
  intro:
    'The design target is one canonical identity and one world, with each person’s interaction history kept distinct: its own history, its own trust and its own open threads. The identity and the world are shared; what happened in one history is not.',
  relationships: [
    { id: 'a', label: 'History A', detail: 'Months of conversation. Trust earned slowly; several threads still open.' },
    { id: 'b', label: 'History B', detail: 'A few weeks old. Still guarded; little has been shared yet.' },
    { id: 'c', label: 'History C', detail: 'Quiet for a long time. The history remains, but trust has to be re-earned.' },
  ],
  membrane:
    'Something told in confidence in History A does not cross into History B. Each history sits inside its own membrane: the identity is the same everywhere, but what one person shared stays with that person.',
  caveat:
    'The three histories are invented for illustration. The topology is a research design target for continuity across separate histories, not a running system or a product feature.',
  newDisclosure: true,
};
