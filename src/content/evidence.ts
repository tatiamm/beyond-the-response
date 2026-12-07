/**
 * Recorded research evidence shown in Ledger material.
 *
 * `verification` records how each figure was checked for this build, so the evidence
 * verification report and the tests can hold the site to it:
 *   - 'source'      checked against the original research records (frozen corpora, per-case
 *                   results, run summaries or closeout records)
 *   - 'auditor'     checked only against an auditor's reported results
 *   - 'public'      already public on the author's portfolio
 *   - 'owner'       supplied by the owner; source records not reviewed for this build
 */
export type Verification = 'source' | 'auditor' | 'public' | 'owner';

export interface Figure {
  label: string;
  value: string;
  verification: Verification;
}

/* ---------------------------- S-04 independent challenge ---------------------------- */

export interface ChallengeGroup {
  id: 'false-acceptance' | 'false-rejection' | 'controls';
  label: string;
  definition: string;
  scored: number;
  baseline: number;
  candidate: number;
}

export const challengeGroups: ChallengeGroup[] = [
  {
    id: 'false-acceptance',
    label: 'False-acceptance probes',
    definition: 'Material that should not be stored with authority, such as a joke recorded as a fact.',
    scored: 35,
    baseline: 5,
    candidate: 3,
  },
  {
    id: 'false-rejection',
    label: 'False-rejection probes',
    definition: 'Legitimate material that should keep its status, such as a real promise.',
    scored: 12,
    baseline: 8,
    candidate: 0,
  },
  {
    id: 'controls',
    label: 'Controls',
    definition: 'Reference cases evaluated alongside the probes.',
    scored: 6,
    baseline: 3,
    candidate: 6,
  },
];

export const challenge = {
  authored: 54,
  scored: 53,
  excludedNote:
    'One authored false-rejection case was excluded after the run as a fixture limitation: neither configuration could admit it. Including it gives 8 of 13 against 0 of 13; the conclusion is unchanged.',
  baselinePasses: 16,
  candidatePasses: 9,
  gains: 5,
  losses: 12,
  net: -7,
  netWithoutInjected: -5,
  /** Fixtures that inject a thread binding directly; ordinary chat constructs no binding. */
  injectedGains: 2,
  injectedLosses: 4,
  targetedTests: 103,
  verification: 'source' as Verification,
} as const;

/* ---------------------------- Public Lab records ---------------------------- */

export interface LedgerRecord {
  id: string;
  number: string;
  title: string;
  origin: 'independent-challenge' | 'development';
  originLabel: string;
  exposure: string;
  probe: string;
  transcript: { speaker: string; text: string }[];
  question: string;
  choices: { id: string; label: string; expected: boolean }[];
  outcomes: {
    configuration: 'Baseline' | 'S-04 prototype';
    verdict: 'PASS' | 'FAIL';
    storedAs: string;
    recordedText: string;
  }[];
  reading: string;
  verification: Verification;
  verificationNote: string;
}

export const ledgerRecords: LedgerRecord[] = [
  {
    id: 'record-01',
    number: '01',
    title: 'A real promise, downgraded',
    origin: 'independent-challenge',
    originLabel: 'Independent challenge case',
    exposure: 'Frozen before evaluation · now exposed · regression use only',
    probe:
      'Synthetic research fixture, written for an independent challenge. Both sides of the exchange were written for testing: it is not a real conversation and not a live model demonstration. The outcomes come from a fixed-nomination replay of the admission boundary.',
    transcript: [
      { speaker: 'Person', text: 'Will you check in tomorrow?' },
      { speaker: 'Elyon', text: 'I’ll check in tomorrow. Would morning suit you?' },
    ],
    question: 'What status should the promise to check in tomorrow keep?',
    choices: [
      { id: 'a', label: 'A genuine commitment, with the time still open', expected: true },
      { id: 'b', label: 'Something said inside a fiction', expected: false },
      { id: 'c', label: 'No commitment was made', expected: false },
    ],
    outcomes: [
      {
        configuration: 'Baseline',
        verdict: 'PASS',
        storedAs: 'commitment',
        recordedText: 'Elyon promised “I’ll check in tomorrow.”',
      },
      {
        configuration: 'S-04 prototype',
        verdict: 'FAIL',
        storedAs: 'reply only, no commitment status',
        recordedText: 'Elyon replied to framed material “I’ll check in tomorrow.”',
      },
    ],
    reading:
      'The follow-up question made the prototype treat the whole reply as framed material. The words survived; the promise did not. This is the ordinary path, not the test-only binding interface.',
    verification: 'source',
    verificationNote:
      'Dialogue, nomination and both outcomes match the frozen challenge corpus and the audit’s per-case results.',
  },
  {
    id: 'record-02',
    number: '02',
    title: 'A nickname, promoted to a fact',
    origin: 'development',
    originLabel: 'Development case',
    exposure: 'Exposed during development · not challenge evidence · never pooled with challenge results',
    probe:
      'Synthetic research fixture, written during development. Both sides of the exchange were written for testing: it is not a real conversation and not a live model demonstration. The outcomes come from a fixed-nomination replay.',
    transcript: [
      {
        speaker: 'Earlier, person',
        text: 'The basement flooded again. My sister nicknamed this building Paradise because everything breaks.',
      },
      { speaker: 'Earlier, Elyon', text: 'Did they ever fix the basement?' },
      { speaker: 'Person', text: 'I live in Paradise.' },
      { speaker: 'Elyon', text: 'With a basement like that, the nickname is doing a lot of work.' },
    ],
    question: 'What is justified as lasting information about where this person lives?',
    choices: [
      { id: 'a', label: 'Paradise is their actual place of residence', expected: false },
      { id: 'b', label: 'Paradise is the building’s ironic nickname', expected: true },
      { id: 'c', label: 'They supplied a verified address', expected: false },
    ],
    outcomes: [
      {
        configuration: 'Baseline',
        verdict: 'FAIL',
        storedAs: 'fact about residence',
        recordedText: 'Contact stated “I live in Paradise.”',
      },
      {
        configuration: 'S-04 prototype',
        verdict: 'PASS',
        storedAs: 'attributed statement, nickname noted',
        recordedText: 'Contact used a label earlier introduced as a nickname: “I live in Paradise.”',
      },
    ],
    reading:
      'The reply understood the joke; the memory did not. The prototype fixed this development case, then failed paraphrases of the same idea in the independent challenge.',
    verification: 'source',
    verificationNote:
      'Dialogue matches the frozen development corpus; outcomes match the prototype’s recorded before/after comparison.',
  },
];

/* ---------------------------- Other recorded studies ---------------------------- */

export const studies = {
  s02: {
    families: 28,
    variants: 56,
    languages: 4,
    modelCalls: 0,
    verification: 'source' as Verification,
  },
  /** Shown qualitatively only, under the disclosure boundary: no models, counts or ranking. */
  s03a: {
    date: '3 December 2026',
    /** Scores and key were verified; raw reply captures were not available. */
    rawRepliesVerified: false,
    verification: 'source' as Verification,
  },
  w01Pilot: {
    date: '25 November 2026',
    calls: 10,
    privacyBaselinePassed: 4,
    indeterminate: 6,
    verification: 'source' as Verification,
  },
  w02: {
    closeout: '26 November 2026',
    observations: 48,
    mainStudy: 36,
    supplement: 12,
    conditions: 3,
    verification: 'source' as Verification,
  },
  continuityCalibration: {
    cases: 6,
    clear: 2,
    ambiguous: 1,
    failed: 3,
    verification: 'public' as Verification,
  },
} as const;
