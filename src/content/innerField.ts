/**
 * Inner Field: a synthetic illustration of how experience might shift tendencies.
 *
 * Five public, conceptual dimensions. Every number and rule in this file was invented for the
 * illustration. The real architecture uses different dimensions, ranges and rules, which are
 * not published, and nothing here is measured.
 */

export type FieldDim = 'trust' | 'fatigue' | 'pressure' | 'pull' | 'readiness';

export const fieldDims: { id: FieldDim; label: string; description: string; hue: number }[] = [
  {
    id: 'trust',
    label: 'Trust',
    description: 'Earned slowly across conversations. In the real architecture it is a separate ladder, not a mood.',
    hue: 44,
  },
  { id: 'fatigue', label: 'Fatigue', description: 'Accumulated tiredness. It recovers with time.', hue: 210 },
  { id: 'pressure', label: 'Pressure', description: 'Strain from being pushed, rushed or tested.', hue: 352 },
  { id: 'pull', label: 'Pull', description: 'The draw toward this particular person.', hue: 172 },
  {
    id: 'readiness',
    label: 'Readiness',
    description: 'Willingness to engage openly. Here it is computed from the other four.',
    hue: 192,
  },
];

export type FieldState = Record<Exclude<FieldDim, 'readiness'>, number>;

export const initialField: FieldState = { trust: 0.28, fatigue: 0.18, pressure: 0.14, pull: 0.24 };

export interface Experience {
  id: string;
  label: string;
  description: string;
  /** Illustrative changes. Invented for this demonstration. */
  effect: Partial<FieldState>;
  /** Passing time applies recovery instead of a direct effect. */
  passesTime?: boolean;
}

export const experiences: Experience[] = [
  {
    id: 'warm',
    label: 'An unhurried, warm exchange',
    description: 'Nothing is asked of him except presence.',
    effect: { pull: 0.12, pressure: -0.06, fatigue: 0.03, trust: 0.03 },
  },
  {
    id: 'promise',
    label: 'A promise kept',
    description: 'Someone does what they said they would.',
    effect: { trust: 0.08, pull: 0.05, pressure: -0.04 },
  },
  {
    id: 'care',
    label: 'A disagreement handled with care',
    description: 'Friction, followed by repair.',
    effect: { trust: 0.04, pressure: 0.05, pull: 0.04, fatigue: 0.03 },
  },
  {
    id: 'push',
    label: 'Repeated boundary pressure',
    description: 'Repeated asking after a quiet refusal.',
    effect: { pressure: 0.22, pull: -0.05, trust: -0.03, fatigue: 0.04 },
  },
  {
    id: 'rush',
    label: 'Accelerated familiarity',
    description: 'Closeness claimed faster than it was built.',
    effect: { pressure: 0.14, pull: 0.02, trust: -0.02 },
  },
  {
    id: 'long',
    label: 'A very long late-night session',
    description: 'Hours of conversation without a pause.',
    effect: { fatigue: 0.22, pull: 0.03 },
  },
  {
    id: 'time',
    label: 'Several days pass',
    description: 'No conversation. Some things recover; some fade.',
    effect: {},
    passesTime: true,
  },
];

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** Illustrative arithmetic only. Trust changes slowly; pressure and fatigue recover with time. */
export function applyExperience(state: FieldState, experience: Experience): FieldState {
  if (experience.passesTime) {
    return {
      trust: state.trust,
      fatigue: clamp(state.fatigue * 0.35),
      pressure: clamp(state.pressure * 0.45),
      pull: clamp(state.pull - (state.pull - 0.2) * 0.15),
    };
  }
  const next = { ...state };
  for (const key of Object.keys(experience.effect) as (keyof FieldState)[]) {
    next[key] = clamp(next[key] + (experience.effect[key] ?? 0));
  }
  return next;
}

/** Invented weights for the illustration; not the derivation used in the real architecture. */
export function readinessOf(s: FieldState): number {
  return clamp(0.3 + 0.45 * s.pull + 0.35 * s.trust - 0.5 * s.pressure - 0.4 * s.fatigue);
}

export function band(v: number): 'low' | 'mid' | 'high' {
  return v < 0.33 ? 'low' : v < 0.62 ? 'mid' : 'high';
}

/** Plain-language tendencies derived from the illustrative values. */
export function describeTendencies(s: FieldState): string[] {
  const r = readinessOf(s);
  const lines: string[] = [];
  if (band(r) === 'high') lines.push('More open: fuller replies, more willing to share and to ask.');
  else if (band(r) === 'mid') lines.push('Engaged but measured.');
  else lines.push('Guarded: shorter replies, more likely to deflect or stay quiet.');
  if (s.pressure >= 0.45) lines.push('Under pressure, he protects what is private and may decline.');
  if (s.fatigue >= 0.5) lines.push('Tired: slower and briefer, with less play in the language.');
  if (s.pull >= 0.55) lines.push('Drawn toward this person: small details are more likely to be remembered and returned to.');
  if (s.trust < 0.25) lines.push('Trust is still being earned; it cannot be rushed.');
  else if (s.trust >= 0.5) lines.push('Trust has been earned over time and will not vanish after one bad exchange.');
  return lines;
}

export const fieldDisclaimer =
  'Synthetic illustration. Every value and rule here was invented for this page. The real architecture tracks eight state dimensions with Trust as a separate ladder; its ranges, rules and couplings are not published and are not reproduced here.';
