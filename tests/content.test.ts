import { describe, expect, it } from 'vitest';
import { components, domainLinks, domains, flowStages, stateDimensions } from '../src/content/architecture';
import { challenge, challengeGroups, ledgerRecords, studies } from '../src/content/evidence';
import { hypotheses, openQuestions } from '../src/content/horizon';
import {
  applyExperience,
  experiences,
  initialField,
  readinessOf,
} from '../src/content/innerField';
import { firstDivergence, gateQuestions, gateStatus, labExamples } from '../src/content/lab';
import { crossLinks, lanes, stages, TODAY_X } from '../src/content/research';
import { materials, notClaimed } from '../src/content/site';
import { deploymentLabel, type ClaimKind } from '../src/content/types';
import { gaps, mechanismStatusLabel, sessions, weaveSteps } from '../src/content/weave';

const S05A = 'Architecture specification completed · Experimental validation pending';

describe('S-05A status', () => {
  it('uses the exact owner-approved wording everywhere it appears', () => {
    expect(components.find((c) => c.id === 's05a')?.note).toContain(S05A);
    expect(stages.find((s) => s.id === 's05a')?.outcome).toContain(S05A);
    expect(gateStatus).toContain(S05A);
  });

  it('is never shown as built, running or validated', () => {
    const c = components.find((x) => x.id === 's05a')!;
    expect(c.status).toEqual({ implementation: 'specified', deployment: 'not-deployed', validation: 'pending' });
    expect(c.kind).toBe('proposal');
  });
});

describe('S-04 independent challenge arithmetic', () => {
  const sum = (k: 'scored' | 'baseline' | 'candidate') => challengeGroups.reduce((n, g) => n + g[k], 0);

  it('group totals add up to the reported totals', () => {
    expect(sum('scored')).toBe(challenge.scored);
    expect(sum('baseline')).toBe(challenge.baselinePasses);
    expect(sum('candidate')).toBe(challenge.candidatePasses);
  });

  it('matches the recorded figures', () => {
    expect(challenge.authored).toBe(54);
    expect(challenge.scored).toBe(53);
    expect([challenge.baselinePasses, challenge.candidatePasses]).toEqual([16, 9]);
    expect([challenge.gains, challenge.losses, challenge.net]).toEqual([5, 12, -7]);
    expect(challenge.targetedTests).toBe(103);
  });

  it('net change is consistent with gains and losses, with and without injected-binding fixtures', () => {
    expect(challenge.candidatePasses - challenge.baselinePasses).toBe(challenge.net);
    expect(challenge.gains - challenge.losses).toBe(challenge.net);
    expect(
      challenge.gains - challenge.injectedGains - (challenge.losses - challenge.injectedLosses),
    ).toBe(challenge.netWithoutInjected);
  });

  it('every recorded figure on the site was checked against source records or is already public', () => {
    expect(challenge.verification).toBe('source');
    for (const r of ledgerRecords) expect(r.verification).toBe('source');
    for (const s of Object.values(studies)) expect(['source', 'public']).toContain(s.verification);
  });
});

describe('architecture content', () => {
  it('keeps status consistent with each lens', () => {
    for (const c of components) {
      if (c.lens === 'existing') expect(['core', 'isolated']).toContain(c.status.deployment);
      if (c.lens === 'dormant') expect(c.status.deployment).toBe('default-off');
      if (c.lens === 'target') {
        expect(['designed', 'specified']).toContain(c.status.implementation);
        expect(c.status.deployment).toBe('not-deployed');
      }
      if (c.lens === 'finding') expect(c.status.implementation).toBe('prototype');
    }
  });

  it('marks dormant mechanisms as off by default wherever they are described', () => {
    for (const c of components.filter((x) => x.lens === 'dormant')) {
      expect(c.note ?? '').toMatch(/off by default/i);
    }
    for (const f of flowStages.filter((x) => x.phase === 'dormant')) {
      expect(f.detail).toMatch(/off by default|no world source/i);
    }
  });

  it('never claims live or production activation that was not verified', () => {
    const texts = [
      ...components.flatMap((c) => [c.responsibility, c.note ?? '']),
      ...flowStages.map((f) => f.detail),
      ...stages.flatMap((s) => [s.summary, s.outcome, s.limits ?? '']),
      ...weaveSteps.map((w) => w.body),
      ...Object.values(deploymentLabel),
      ...Object.values(mechanismStatusLabel),
    ];
    for (const t of texts) {
      expect(t).not.toMatch(/\brunning\b|\bRunning\b|deployed behaviour|active in production|in production use/);
    }
    // "Deployed" appears only for the isolated environment, with its dated source, or when the
    // roadmap's own status vocabulary is quoted.
    for (const t of texts.filter((x) => /(?<!not )deployed/i.test(x) && !/verified in use/.test(x))) {
      expect(t).toMatch(/isolated environment/i);
    }
  });

  it('references only known domains', () => {
    const ids = new Set(domains.map((d) => d.id));
    for (const c of components) expect(ids.has(c.domain)).toBe(true);
    for (const l of domainLinks) expect(ids.has(l.from) && ids.has(l.to)).toBe(true);
  });

  it('describes eight state dimensions qualitatively, with no numbers', () => {
    expect(stateDimensions).toHaveLength(8);
    for (const d of stateDimensions) expect(d.role).not.toMatch(/\d/);
  });
});

describe('research phylogeny', () => {
  const ids = new Set(stages.map((s) => s.id));

  it('has valid parents, cross links and positions', () => {
    for (const s of stages) {
      for (const p of s.parents ?? []) expect(ids.has(p)).toBe(true);
      expect(s.x).toBeGreaterThanOrEqual(0);
      expect(s.x).toBeLessThanOrEqual(100);
      expect(lanes.some((l) => l.id === s.lane)).toBe(true);
    }
    for (const [a, b] of crossLinks) expect(ids.has(a) && ids.has(b)).toBe(true);
  });

  it('keeps rejected approaches visible and places future work after today', () => {
    expect(stages.filter((s) => s.type === 'rejected').length).toBeGreaterThanOrEqual(3);
    for (const s of stages.filter((x) => x.type === 'future')) expect(s.x).toBeGreaterThan(TODAY_X);
    for (const s of stages.filter((x) => x.type !== 'future')) expect(s.x).toBeLessThan(TODAY_X);
  });

  it('never presents a preparation kit as a result', () => {
    for (const s of stages.filter((x) => x.type === 'preparation')) {
      expect(s.kind).not.toBe('recorded');
    }
  });
});

describe('claim kinds', () => {
  it('uses all five materials across the site', () => {
    const used = new Set<ClaimKind>([
      ...components.map((c) => c.kind),
      ...stages.map((s) => s.kind),
      ...materials.map((m) => m.kind),
    ]);
    expect([...used].sort()).toEqual(['architecture', 'proposal', 'recorded', 'speculative', 'synthetic']);
  });
});

describe('Memory Integrity Lab examples', () => {
  it('answers all five gate questions for every example', () => {
    for (const e of labExamples) {
      for (const g of gateQuestions) expect(e.gate[g.id]).toBeDefined();
      expect(['memory', 'action']).toContain(firstDivergence(e));
    }
  });

  it('keeps synthetic examples apart from recorded cases', () => {
    const recorded = ledgerRecords.flatMap((r) => r.transcript.map((t) => t.text));
    for (const e of labExamples) for (const t of e.transcript) expect(recorded).not.toContain(t.text);
  });
});

describe('Inner Field illustration', () => {
  it('keeps every value within bounds whatever is introduced', () => {
    let s = initialField;
    for (let round = 0; round < 12; round++) {
      for (const e of experiences) {
        s = applyExperience(s, e);
        for (const v of Object.values(s)) {
          expect(v).toBeGreaterThanOrEqual(0);
          expect(v).toBeLessThanOrEqual(1);
        }
        expect(readinessOf(s)).toBeGreaterThanOrEqual(0);
        expect(readinessOf(s)).toBeLessThanOrEqual(1);
      }
    }
  });

  it('lets fatigue and pressure recover with time while trust holds', () => {
    const tired = { trust: 0.5, fatigue: 0.8, pressure: 0.7, pull: 0.4 };
    const after = applyExperience(tired, experiences.find((e) => e.passesTime)!);
    expect(after.fatigue).toBeLessThan(tired.fatigue);
    expect(after.pressure).toBeLessThan(tired.pressure);
    expect(after.trust).toBe(tired.trust);
  });
});

describe('Continuity Weave', () => {
  it('steps move forward in time and stay inside the timeline', () => {
    for (let i = 1; i < weaveSteps.length; i++) expect(weaveSteps[i].at).toBeGreaterThan(weaveSteps[i - 1].at);
    for (const s of weaveSteps) {
      expect(s.at).toBeGreaterThan(0);
      expect(s.at).toBeLessThan(1);
    }
  });

  it('names the Inner Field experiences without echoing classifier targets', () => {
    const labels = experiences.map((e) => e.label);
    expect(labels).toContain('Repeated boundary pressure');
    expect(labels).toContain('Accelerated familiarity');
    expect(labels.join(' ')).not.toMatch(/intimacy|reveal something private/i);
  });

  it('alternates sessions and gaps without overlap', () => {
    for (let i = 0; i < gaps.length; i++) {
      expect(gaps[i].start).toBe(sessions[i].end);
      expect(gaps[i].end).toBe(sessions[i + 1].start);
    }
  });
});

describe('claims boundary', () => {
  it('states what is not claimed', () => {
    const all = notClaimed.join(' ');
    expect(all).toMatch(/consciousness/);
    expect(all).toMatch(/AGI/);
    expect(all).toMatch(/peer-reviewed/);
    expect(all).toMatch(/companion product/);
  });

  it('frames hypotheses and questions as open, not as findings', () => {
    expect(hypotheses).toHaveLength(6);
    for (const h of hypotheses) expect(h.question.trim().endsWith('?')).toBe(true);
    for (const q of openQuestions) expect(q.trim().endsWith('?')).toBe(true);
  });
});
