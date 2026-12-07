import type { ClaimKind } from './types';

/**
 * Site copy. Nothing here may claim consciousness, AGI, autonomy in the human sense, validated
 * cognitive properties, a path to superintelligence or human peer review.
 */

/**
 * Owner-review build: shows the preview strip, new-disclosure markers and test hooks. The
 * publication build (`vite build`, mode "production") and the standalone preview of it
 * (mode "standalone") turn them off; `npm run build:review` and development keep them.
 */
export const PREVIEW = import.meta.env.MODE !== 'production' && import.meta.env.MODE !== 'standalone';

export const site = {
  title: 'Beyond the Response',
  umbrella: 'Beyond the Response · Identity, Memory and the Evolution of AI',
  author: 'Tatiana Makarova',
  version: 'v0.4.2',
  previewNotice: PREVIEW ? 'Owner-review build v0.4.2 · not for publication' : '',
};

export const nav = [
  { href: '#continuity', label: 'Continuity' },
  { href: '#presence', label: 'Presence' },
  { href: '#elyon', label: 'Inside Elyon' },
  { href: '#field', label: 'Inner Field' },
  { href: '#lab', label: 'Lab' },
  { href: '#phylogeny', label: 'Phylogeny' },
  { href: '#horizon', label: 'Horizon' },
] as const;

/** Secondary routes from the hero; the Continuity Weave stays the primary action. */
export const journeys = [
  { href: '#elyon', label: 'Explore Elyon', hint: 'Inside the architecture' },
  { href: '#lab', label: 'Run an experiment', hint: 'Memory Integrity Lab' },
  { href: '#evidence', label: 'Review the evidence', hint: 'Recorded findings and method' },
] as const;

export const opening = {
  lines: ['Every conversation ends.', 'Something should remain.'],
  question: 'What makes intelligence continuous?',
};

export const hero = {
  eyebrow: 'Independent AI research · Tatiana Makarova',
  title: 'What makes intelligence continuous?',
  subtitle: 'Exploring identity, memory and the evolution of artificial intelligence.',
  engine: 'Elyon Engine is my experimental cognitive architecture and research environment.',
  philosophy:
    'I am interested in artificial intelligence that does more than respond: systems with persistent identity, accumulated experience and a history that shapes what they do next. I study how memory, continuity, self-modelling and agency could make behaviour more coherent, individual and human-like, and how such systems might evolve over the long term.',
  interests: [
    'Individuality',
    'Persistent identity',
    'Human-like behaviour',
    'Accumulated experience',
    'Self-modelling',
    'Agency',
    'Long-term AI evolution',
  ],
};

export const materials: { kind: ClaimKind; name: string; description: string }[] = [
  { kind: 'architecture', name: 'Instrument', description: 'Architecture that exists in Elyon Engine.' },
  { kind: 'recorded', name: 'Ledger', description: 'Recorded evidence: frozen, measured, attributable.' },
  { kind: 'synthetic', name: 'Signal', description: 'Synthetic illustration with invented values.' },
  { kind: 'proposal', name: 'Blueprint', description: 'Designed or specified, not built.' },
  { kind: 'speculative', name: 'Horizon', description: 'Open questions and hypotheses.' },
];

export const sections = {
  continuity: {
    kicker: 'Centrepiece · Synthetic illustration',
    title: 'Continuity Weave',
    lede: 'A conversation ends; a system that continues should not start again from nothing. Step through four synthetic sessions and watch what persists between them, what is remembered, and what is revised.',
  },
  elyon: {
    kicker: 'Existing architecture',
    title: 'Inside Elyon',
    lede: 'Elyon Engine is a substantial, built architecture: a canonical identity, an eight-dimensional inner state, a memory pipeline, continuity across sessions, a world ledger and mechanisms for stance and initiative. Some parts are in the core code path, some are built and off by default, and some exist only as designs. Each is marked.',
  },
  field: {
    kicker: 'Synthetic illustration',
    title: 'Inner Field',
    lede: 'Introduce experiences and watch illustrative tendencies shift. The field shows the idea that state carries consequences forward and shapes behaviour without scripting it. It is not the implementation.',
  },
  lab: {
    kicker: 'Lab · Memory integrity',
    title: 'Memory Integrity Lab',
    lede: 'The Lab studies one question in depth: which parts of an exchange deserve to become memory, and with what authority?',
  },
  phylogeny: {
    kicker: 'Research history',
    title: 'Research Phylogeny',
    lede: 'How the architecture evolved, and how each research line branched, failed, narrowed and continued. Rejected approaches stay visible: they are part of the evidence.',
  },
  horizon: {
    kicker: 'Open questions',
    title: 'Research Horizon',
    lede: 'Questions that are not answered here, and may not be answered by this project at all.',
  },
};

export const authorship =
  'I direct the research, formulate questions, define objectives, review results and make architectural decisions. Implementation and evaluation are AI-assisted.';

export const methodPrinciples: { title: string; text: string }[] = [
  { title: 'Freeze before evaluating', text: 'Cases, expectations and hashes are fixed before any result is seen.' },
  {
    title: 'Exposed is not held out',
    text: 'Once a test set has been seen, it serves regression only. New evidence needs new, independently authored cases.',
  },
  {
    title: 'Offline first, at zero cost',
    text: 'Deterministic replay comes before any model call. Model runs need a separate decision.',
  },
  { title: 'Failures stay visible', text: 'Rejected prototypes and failed calibrations are reported with their numbers.' },
  {
    title: 'Merged is not landed',
    text: 'Built, off by default, active and validated are different states, and are reported separately.',
  },
];

export const notClaimed: string[] = [
  'No claim of consciousness, sentience, AGI or a path to superintelligence.',
  'No claim of autonomy in the human sense, or of validated cognitive properties.',
  'Not human peer-reviewed. Evaluations so far use automated checks and AI evaluators.',
  'Synthetic illustrations show ideas, not measurements.',
  'Merged code is not production activation, and this page does not verify what is active in production.',
  'Elyon is a research environment, not a companion product.',
];

export const verificationNote =
  'Study figures on this page were checked against the original research records, except the continuity calibration, which is taken from the author’s earlier portfolio account. Architecture statuses describe the codebase and project records as inspected on 6 December 2026; production activation was not verified. Small studies are reported descriptively; no figure here is a production rate or a model ranking.';
