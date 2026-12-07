import { useEffect, useRef, useState } from 'react';
import { challenge, challengeGroups, ledgerRecords, type LedgerRecord } from '../content/evidence';
import {
  firstDivergence,
  gatePrinciple,
  gateQuestions,
  gateStatus,
  gateVerdictLabel,
  labExamples,
  labThesis,
  laneLabels,
  type GateVerdict,
  type LabExample,
  type LaneId,
} from '../content/lab';
import { sections } from '../content/site';
import { ClaimTag, SectionHead } from './Marks';

const STEP_MS = 650;

const verdictColor: Record<GateVerdict, string> = {
  pass: '#5ef0da',
  limit: '#ffb24a',
  block: '#ff5d62',
};

/* ------------------------------------------------------------------ */
/* Admission gate: five glass cylinders, a stream of fibres             */
/* ------------------------------------------------------------------ */

const gateX = [170, 310, 450, 590, 730];

function GateSvg({ example, lit }: { example: LabExample; lit: number }) {
  // Strand counts narrow as gates limit or block authority. Illustrative only.
  const counts: number[] = [7];
  gateQuestions.forEach((g) => {
    const v = example.gate[g.id].verdict;
    const prev = counts[counts.length - 1];
    counts.push(v === 'pass' ? prev : v === 'limit' ? Math.max(3, prev - 2) : Math.max(2, prev - 3));
  });
  const xs = [24, ...gateX, 820];

  const segment = (k: number) => {
    const x0 = xs[k] + (k === 0 ? 0 : 14);
    const x1 = xs[k + 1] - (k === 5 ? 0 : 14);
    const n = counts[k];
    const color = k === 0 ? verdictColor.limit : verdictColor[example.gate[gateQuestions[k - 1].id].verdict];
    const on = k === 0 || lit >= k;
    return (
      <g key={`seg-${k}`} opacity={on ? 1 : 0.12}>
        {Array.from({ length: n }, (_, s) => {
          const y = 100 + (s - (n - 1) / 2) * 9;
          const wobble = ((s % 3) - 1) * 3;
          return (
            <path
              key={s}
              d={`M${x0} ${y} C${x0 + (x1 - x0) * 0.35} ${y + wobble} ${x0 + (x1 - x0) * 0.65} ${y - wobble} ${x1} ${y}`}
              fill="none"
              stroke={color}
              strokeOpacity={0.55}
              strokeWidth={1.1}
              strokeDasharray={k === 0 ? '3 4' : undefined}
            />
          );
        })}
      </g>
    );
  };

  return (
    <svg
      className="gate-svg"
      viewBox="0 0 900 200"
      role="img"
      aria-label={`Proposed admission gate. ${lit === 0 ? 'Not yet run.' : `${lit} of 5 questions answered.`}`}
    >
      <defs>
        <linearGradient id="glass" x1="0" x2="1">
          <stop offset="0" stopColor="#9ccaff" stopOpacity="0.02" />
          <stop offset="0.5" stopColor="#9ccaff" stopOpacity="0.16" />
          <stop offset="1" stopColor="#9ccaff" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <text x={24} y={18} fontFamily="IBM Plex Mono, monospace" fontSize="11" fill="#ffb24a" letterSpacing="1.5">
        NOMINATED READING
      </text>
      {Array.from({ length: 6 }, (_, k) => segment(k))}
      {gateQuestions.map((g, i) => {
        const on = lit > i;
        const v = example.gate[g.id].verdict;
        const c = on ? verdictColor[v] : '#9ccaff';
        return (
          <g key={g.id}>
            <rect x={gateX[i] - 14} y={28} width={28} height={144} rx={14} fill="url(#glass)" stroke={c} strokeOpacity={on ? 0.9 : 0.35} />
            <ellipse cx={gateX[i]} cy={30} rx={14} ry={4} fill="none" stroke={c} strokeOpacity={on ? 0.9 : 0.35} />
            {on && <rect x={gateX[i] - 20} y={22} width={40} height={156} rx={20} fill={c} opacity={0.07} />}
            {on && v === 'block' && (
              <path
                d={`M${gateX[i] - 8} ${92}L${gateX[i] + 8} ${108}M${gateX[i] + 8} ${92}L${gateX[i] - 8} ${108}`}
                stroke={verdictColor.block}
                strokeWidth={2.2}
              />
            )}
            <text
              x={gateX[i]}
              y={192}
              textAnchor="middle"
              fontFamily="IBM Plex Mono, monospace"
              fontSize="10.5"
              letterSpacing="1.2"
              fill={on ? c : '#7a9693'}
            >
              {g.label.toUpperCase()}
            </text>
          </g>
        );
      })}
      <g opacity={lit >= 5 ? 1 : 0.2}>
        <rect x={820} y={70} width={60} height={60} fill="rgba(143,220,255,0.08)" stroke="#8fdcff" strokeDasharray="4 3" />
        <path d="M836 92h28M836 100h28M836 108h18" stroke="#8fdcff" strokeWidth="1.4" />
        <text x={850} y={150} textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="10.5" fill="#8fdcff" letterSpacing="1.2">
          ADMITTED
        </text>
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Three-lane trace                                                     */
/* ------------------------------------------------------------------ */

function Trace({ example }: { example: LabExample }) {
  const diverge = firstDivergence(example);
  const lanes: LaneId[] = ['understanding', 'memory', 'action'];
  const cell = (lane: LaneId, path: 'unbounded' | 'bounded') => {
    if (lane === 'understanding') return example.lanes.understanding;
    return example.lanes[lane][path];
  };
  return (
    <div className="trace">
      <p className="hud-label">Three-lane trace · where the paths part</p>
      <div className="trace-grid" role="table" aria-label="Three-lane trace">
        <div role="row" style={{ display: 'contents' }}>
          <div className="th" role="columnheader">
            Path
          </div>
          {lanes.map((l) => (
            <div key={l} className="th" role="columnheader">
              {laneLabels[l].label}
              <small>{laneLabels[l].hint}</small>
            </div>
          ))}
        </div>
        {(['unbounded', 'bounded'] as const).map((path) => (
          <div key={path} role="row" style={{ display: 'contents' }}>
            <div className="rowhead" role="rowheader">
              {path === 'unbounded' ? 'Without a boundary' : 'With the proposed boundary'}
            </div>
            {lanes.map((l) => (
              <div
                key={l}
                role="cell"
                data-lane={laneLabels[l].label}
                data-path={l === 'understanding' ? undefined : path}
                data-diverge={l === diverge ? 'true' : 'false'}
              >
                {cell(l, path)}
              </div>
            ))}
          </div>
        ))}
      </div>
      <p className="divergence-note">
        Both paths understand the exchange. They first part at {laneLabels[diverge].label.toLowerCase()}, after a
        sound reading.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Ledger records (recorded evidence on paper)                          */
/* ------------------------------------------------------------------ */

function Record({ r }: { r: LedgerRecord }) {
  const [choice, setChoice] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  return (
    <article className="record paper" aria-labelledby={`${r.id}-title`}>
      <div className="record-top">
        <div>
          <p className="meta">
            {r.originLabel} · {r.exposure}
          </p>
          <h4 id={`${r.id}-title`}>{r.title}</h4>
        </div>
        <span className="record-num" aria-hidden="true">
          {r.number}
        </span>
      </div>
      <p className="probe-note">{r.probe}</p>
      <ol className="transcript-paper" aria-label="Exchange">
        {r.transcript.map((u, i) => (
          <li key={i}>
            <span className="who">{u.speaker}</span>
            <span className="said">{u.text}</span>
          </li>
        ))}
      </ol>
      <fieldset>
        <legend>{r.question} Predict, then reveal.</legend>
        {r.choices.map((c) => (
          <label key={c.id} className="choice" data-expected={c.expected} data-revealed={revealed}>
            <input
              type="radio"
              name={`${r.id}-choice`}
              value={c.id}
              checked={choice === c.id}
              onChange={() => setChoice(c.id)}
            />
            <span>{c.label}</span>
            {revealed && c.expected && <span className="choice-tag">Expected</span>}
          </label>
        ))}
      </fieldset>
      <button
        type="button"
        className="btn btn-sm btn-ink"
        aria-expanded={revealed}
        aria-controls={`${r.id}-outcomes`}
        onClick={() => setRevealed((v) => !v)}
      >
        {revealed ? 'Hide the recorded outcomes' : 'Reveal the recorded outcomes'}
      </button>
      <div id={`${r.id}-outcomes`} hidden={!revealed} aria-live="polite">
        {revealed && (
          <div className="record" style={{ gap: '0.9rem' }}>
            {choice && (
              <p className="probe-note">
                Your prediction:{' '}
                {r.choices.find((c) => c.id === choice)?.expected ? 'matches the expected status.' : 'differs from the expected status.'}
              </p>
            )}
            <div className="outcomes">
              {r.outcomes.map((o) => (
                <div key={o.configuration} className="outcome">
                  <h5>{o.configuration}</h5>
                  <span className="stamp" data-verdict={o.verdict}>
                    {o.verdict}
                  </span>
                  <p>Stored as: {o.storedAs}</p>
                  <p>
                    <q>{o.recordedText}</q>
                  </p>
                </div>
              ))}
            </div>
            <p className="reading">{r.reading}</p>
            <p className="verify-note">{r.verificationNote}</p>
          </div>
        )}
      </div>
    </article>
  );
}

function Dots({ total, passes }: { total: number; passes: number }) {
  return (
    <span className="dots" aria-hidden="true">
      {Array.from({ length: total }, (_, i) => (
        <i key={i} data-pass={i < passes ? 'true' : 'false'} />
      ))}
    </span>
  );
}

function ChallengeSheet() {
  return (
    <section className="challenge paper" aria-labelledby="challenge-title">
      <div className="challenge-head">
        <div>
          <ClaimTag kind="recorded" />
          <h4 id="challenge-title">S-04 · Independent challenge of a rejected prototype</h4>
          <p>
            A deterministic prototype tried to recognise irony, fiction and conditions with narrow language rules.
            An independently authored set of {challenge.authored} cases, frozen before evaluation, compared it with
            the baseline boundary. {challenge.scored} cases were scored. Fixed-nomination replay: no live model
            conversation.
          </p>
        </div>
      </div>
      <div className="dot-table">
        {challengeGroups.map((g) => (
          <div key={g.id} className="dot-group">
            <div>
              <h5>{g.label}</h5>
              <p>{g.definition}</p>
            </div>
            <div className="dot-rows">
              <div className="dot-row" data-arm="baseline">
                <span className="label">Baseline</span>
                <Dots total={g.scored} passes={g.baseline} />
                <span className="count">
                  {g.baseline} / {g.scored}
                </span>
              </div>
              <div className="dot-row" data-arm="candidate">
                <span className="label">Prototype</span>
                <Dots total={g.scored} passes={g.candidate} />
                <span className="count">
                  {g.candidate} / {g.scored}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
      <dl className="totals">
        <div>
          <dt>Baseline passes</dt>
          <dd>
            {challenge.baselinePasses} / {challenge.scored}
          </dd>
        </div>
        <div>
          <dt>Prototype passes</dt>
          <dd>
            {challenge.candidatePasses} / {challenge.scored}
          </dd>
        </div>
        <div>
          <dt>Gains · losses</dt>
          <dd>
            +{challenge.gains} · −{challenge.losses}
          </dd>
        </div>
        <div>
          <dt>Net</dt>
          <dd className="neg">−{Math.abs(challenge.net)}</dd>
        </div>
      </dl>
      <ul className="paper-notes">
        <li>
          {challenge.injectedLosses} of the {challenge.losses} losses and {challenge.injectedGains} of the{' '}
          {challenge.gains} gains come from fixtures that inject a thread binding directly. Ordinary chat constructs
          no such binding, so that part of the effect is latent. Without those fixtures the net is −
          {Math.abs(challenge.netWithoutInjected)}.
        </li>
        <li>{challenge.excludedNote}</li>
        <li>
          All {challenge.targetedTests} targeted tests of the prototype passed. The tests confirmed it did what it was
          built to do; the independent challenge measured whether that was the right thing to build.
        </li>
        <li>
          Verdict: the approach required reconsideration, and the prototype was never merged. The separation between
          a reference and the evidence for it held up and was kept.
        </li>
        <li>Small and offline. These counts describe fixed cases; they are not behaviour rates of any model.</li>
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Section                                                              */
/* ------------------------------------------------------------------ */

export function MemoryLab({ still }: { still: boolean }) {
  const [exampleId, setExampleId] = useState(labExamples[0].id);
  const [lit, setLit] = useState(0);
  const [running, setRunning] = useState(false);
  const timer = useRef<number | null>(null);
  const example = labExamples.find((e) => e.id === exampleId)!;
  const copy = sections.lab;

  const stop = () => {
    if (timer.current !== null) window.clearInterval(timer.current);
    timer.current = null;
    setRunning(false);
  };

  useEffect(() => stop, []);

  const run = () => {
    stop();
    if (still) {
      setLit(5);
      return;
    }
    setLit(0);
    setRunning(true);
    timer.current = window.setInterval(() => {
      setLit((n) => {
        if (n >= 4) stop();
        return Math.min(5, n + 1);
      });
    }, STEP_MS);
  };

  const step = () => {
    stop();
    setLit((n) => (n >= 5 ? 0 : n + 1));
  };

  const choose = (id: string) => {
    stop();
    setExampleId(id);
    setLit(0);
  };

  return (
    <section className="section" id="lab" aria-labelledby="lab-title">
      <div className="wrap">
        <SectionHead index="05 · Lab" kicker={copy.kicker} title={copy.title} lede={copy.lede} id="lab-title" />

        <div className="lab-thesis">
          <div>
            <h3>{labThesis.title}</h3>
            <p>{labThesis.body}</p>
          </div>
          <div className="three-lanes">
            {(['understanding', 'memory', 'action'] as LaneId[]).map((l, i) => (
              <div key={l}>
                <span className="n">0{i + 1}</span>
                <span>
                  <b>{laneLabels[l].label}</b>
                  <small>{laneLabels[l].hint}</small>
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="example-tabs" role="group" aria-label="Choose an example">
          {labExamples.map((e) => (
            <button
              key={e.id}
              type="button"
              className="btn btn-sm"
              aria-pressed={e.id === exampleId}
              onClick={() => choose(e.id)}
            >
              {e.short}
            </button>
          ))}
        </div>

        <div className="lab-bench">
          <div className="transcript hud">
            <p className="hud-label">
              {example.theme} · <ClaimTag kind="synthetic" />
            </p>
            <ol aria-label="Synthetic exchange">
              {example.transcript.map((u, i) => (
                <li key={i} className="utterance" data-speaker={u.speaker}>
                  <span className="who">{u.speaker}</span>
                  <span className="said">{u.text}</span>
                </li>
              ))}
            </ol>
            <div className="nomination">
              <span className="hud-label">A naive extraction might nominate</span>
              <b>“{example.nomination}”</b>
            </div>
          </div>

          <div className="gate hud">
            <div className="gate-head">
              <p className="hud-label">Admission gate · five questions</p>
              <ClaimTag kind="proposal" />
            </div>
            <p className="caveat" style={{ marginTop: 0 }}>
              {gateStatus}
            </p>
            <GateSvg example={example} lit={lit} />
            <div className="gate-head">
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-sm btn-primary" onClick={run} disabled={running}>
                  {lit >= 5 ? 'Run the gate again' : 'Run the gate'}
                </button>
                <button type="button" className="btn btn-sm" onClick={step}>
                  {lit >= 5 ? 'Reset' : 'Next question'}
                </button>
              </div>
              <span className="hud-label" aria-live="polite">
                {lit === 0 ? 'Not yet run' : lit >= 5 ? 'All five answered' : `${lit} of 5 answered`}
              </span>
            </div>
            <ol className="gate-cols">
              {gateQuestions.map((g, i) => {
                const v = example.gate[g.id];
                const on = lit > i;
                return (
                  <li key={g.id} className="gate-col" data-lit={on ? 'true' : 'false'} data-verdict={v.verdict}>
                    <h4>{g.label}</h4>
                    <span className="q">{g.question}</span>
                    {on ? (
                      <>
                        <span className="v">{gateVerdictLabel[v.verdict]}</span>
                        <span>{v.note}</span>
                      </>
                    ) : (
                      <span className="v">Waiting</span>
                    )}
                  </li>
                );
              })}
            </ol>
            <div className="admitted" aria-live="polite">
              <span className="hud-label">What the boundary would admit</span>
              <span>{lit >= 5 ? example.admitted : 'Run the gate to see what would be admitted.'}</span>
            </div>
            <p className="caveat">{gatePrinciple}</p>
          </div>
        </div>

        <Trace example={example} />
        {example.caveat && <p className="caveat">{example.caveat}</p>}
        <p className="caveat">
          These five examples were written for this page. They are not from any research corpus, and the gate shown is
          a proposal at concept level: no rule, threshold or prompt from any implementation appears here.
        </p>

        <div className="ledger-zone" id="evidence">
          <div className="ledger-head">
            <p className="kicker">The Ledger · recorded evidence</p>
            <h3 className="section-title" style={{ fontSize: 'clamp(1.8rem, 3.4vw, 2.6rem)' }}>
              From illustration to record
            </h3>
            <p className="lede" style={{ margin: 0 }}>
              Everything above is synthetic. The paper below is recorded evidence: two cases replayed from synthetic
              research fixtures, and the independent challenge that rejected a prototype, each checked against the
              original research records.
            </p>
            <p className="ledger-links">
              How the research is done, and what is not claimed: <a href="#method">Method</a>. Every study in order:{' '}
              <a href="#phylogeny">Research Phylogeny</a>.
            </p>
          </div>
          <div className="records">
            {ledgerRecords.map((r) => (
              <Record key={r.id} r={r} />
            ))}
          </div>
          <ChallengeSheet />
        </div>
      </div>
    </section>
  );
}
