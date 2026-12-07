/**
 * Continuity Weave: a synthetic story across four sessions. The people, events and values are
 * invented. Each step names the architectural mechanism it illustrates and that mechanism's
 * status in the code, so the illustration never implies that a dormant or proposed part is active.
 */

export type MechanismStatus = 'core' | 'isolated' | 'dormant' | 'proposed';

export const mechanismStatusLabel: Record<MechanismStatus, string> = {
  core: 'In the core code path',
  isolated: 'Isolated environment (Sep 2026 account)',
  dormant: 'Built, off by default',
  proposed: 'Proposed, not built',
};

/** Timeline spans, as fractions of the weave's width. */
export const sessions = [
  { id: 's1', label: 'Session 1', start: 0.03, end: 0.22 },
  { id: 's2', label: 'Session 2', start: 0.31, end: 0.5 },
  { id: 's3', label: 'Session 3', start: 0.58, end: 0.74 },
  { id: 's4', label: 'Session 4', start: 0.84, end: 0.97 },
];

export const gaps = [
  { label: 'Two days pass', start: 0.22, end: 0.31 },
  { label: 'A week passes', start: 0.5, end: 0.58 },
  { label: 'A month passes', start: 0.74, end: 0.84 },
];

/** Memory threads: born at an event, carried forward, possibly superseded or closed. */
export interface Thread {
  id: string;
  label: string;
  born: number;
  /** Where the thread is superseded (kept faint as history) or closed. */
  ends?: number;
  endKind?: 'superseded' | 'closed';
  lane: number;
}

export const threads: Thread[] = [
  { id: 'nights', label: 'Works night shifts', born: 0.1, ends: 0.64, endKind: 'superseded', lane: 0 },
  { id: 'exam', label: 'An exam they are dreading', born: 0.16, ends: 0.89, endKind: 'closed', lane: 1 },
  { id: 'evenings', label: 'Works evening shifts (corrected)', born: 0.64, lane: 0 },
  { id: 'garden', label: 'Started a balcony garden', born: 0.42, lane: 2 },
];

export interface WeaveStep {
  id: string;
  at: number;
  title: string;
  body: string;
  mechanism: string;
  status: MechanismStatus;
}

export const weaveSteps: WeaveStep[] = [
  {
    id: 'open-1',
    at: 0.04,
    title: 'A first conversation',
    body: 'Nothing is known yet. Identity is already there: the same canonical character every session starts from.',
    mechanism: 'Canon and identity invariants',
    status: 'core',
  },
  {
    id: 'form-1',
    at: 0.16,
    title: 'Experience becomes memory',
    body: 'They mention night shifts and an exam they are dreading. Each accepted exchange is proposed as memory, with its source and time.',
    mechanism: 'Memory pipeline',
    status: 'core',
  },
  {
    id: 'close-1',
    at: 0.22,
    title: 'The session closes',
    body: 'A summary is written. The session’s changes in state are written back to the dimensions that persist.',
    mechanism: 'Session close and write-back',
    status: 'core',
  },
  {
    id: 'gap-1',
    at: 0.265,
    title: 'Time passes for him too',
    body: 'Between sessions, persistent dimensions change with elapsed time. Session strands end; persistent strands continue.',
    mechanism: 'Elapsed-time change',
    status: 'core',
  },
  {
    id: 'open-2',
    at: 0.32,
    title: 'The next conversation opens somewhere new',
    body: 'Stored state seeds the session when it opens. He does not start from the same blank place as last time.',
    mechanism: 'Stored state seeds the session',
    status: 'core',
  },
  {
    id: 'return-2',
    at: 0.37,
    title: '“How did it go?”',
    body: 'They return to the exam without naming it. The returning-context mechanism helps him pick up what the conversation was actually about.',
    mechanism: 'Returning-context anchor',
    status: 'isolated',
  },
  {
    id: 'correct-3',
    at: 0.64,
    title: 'A correction',
    body: '“Evening shifts, actually, not nights.” The new record becomes current. The old one stays in history, marked as corrected, rather than being erased or left in conflict.',
    mechanism: 'Revision across sessions',
    status: 'proposed',
  },
  {
    id: 'gap-3',
    at: 0.79,
    title: 'A long gap',
    body: 'A month passes. Fatigue has long recovered. What accumulated over several conversations does not reset.',
    mechanism: 'Persistent state across sessions',
    status: 'core',
  },
  {
    id: 'close-thread-4',
    at: 0.89,
    title: 'A thread closes',
    body: 'The exam is over. A closed thread stops inviting questions, but the history of having asked remains.',
    mechanism: 'Open threads and closure',
    status: 'dormant',
  },
  {
    id: 'whole',
    at: 0.97,
    title: 'One continuous line',
    body: 'Four sessions, three gaps, one presence. Continuity is not one mechanism; it is what remains when memory, state, time and identity hold together.',
    mechanism: 'Continuity as a whole',
    status: 'core',
  },
];

export const weaveDisclaimer =
  'Synthetic illustration: invented sessions and values. Mechanism names and their status in the code (6 December 2026) are real; production use was not verified, and the curves are not measurements.';
