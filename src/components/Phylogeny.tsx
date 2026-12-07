import { useEffect, useRef, useState } from 'react';
import {
  crossLinks,
  lanes,
  stages,
  stageTypeLabel,
  TODAY_X,
  type Lane,
  type Stage,
  type StageType,
} from '../content/research';
import { sections } from '../content/site';
import { ClaimTag, ReviewDot, ReviewMark, SectionHead, StatusChips } from './Marks';

const LEFT = 150;
const RIGHT = 985;
const TOP = 62;
const LANE_H = 110;
const DY = 34;
const HEIGHT = TOP + LANE_H * lanes.length + 10;

const X = (u: number) => LEFT + (u / 100) * (RIGHT - LEFT);
const laneIndex = (l: Lane) => lanes.findIndex((x) => x.id === l);
const laneY = (l: Lane) => TOP + LANE_H * laneIndex(l) + LANE_H / 2;
const pos = (s: Stage) => ({ x: X(s.x), y: laneY(s.lane) + (s.dy ?? 0) * (DY / 0.6) });

const ticks: [string, number][] = [
  ['Mar', 4],
  ['May', 13],
  ['Jul', 25],
  ['Sep', 31],
  ['Oct', 36],
  ['Nov', 48],
  ['Dec', 62],
];

const shortLabel: Record<string, string> = {
  canon: 'Canon',
  foundation: 'Foundation',
  scripted: 'Scripted lines',
  vitality: 'Vitality audit',
  roadmap: 'Roadmap',
  line: 'The Line',
  unified: 'Unified design',
  'self-model': 'Self-model',
  persist: 'Persistent state',
  bridge: 'Bridge',
  anchor: 'Anchor',
  'continuity-eval': 'Noticed?',
  'memory-core': 'Memory core',
  eligibility: 'Eligibility',
  'model-only': 'Model only',
  's05-review': 'Review',
  'w01-pilot': 'W-01 pilot',
  web: 'Wider world',
  stance: 'Stance',
  'initiative-design': 'Initiative design',
  initiative: 'Initiative v1',
  'initiative-eval': 'Evaluate',
};
const labelOf = (s: Stage) => shortLabel[s.id] ?? s.code ?? s.title;

const C = {
  instrument: '#9ccaff',
  amber: '#ffb24a',
  paper: '#f2ede2',
  gold: '#f2c46d',
  crimson: '#ff5d62',
  blueprint: '#8fdcff',
  horizon: '#e7a6ff',
  abyss: '#041217',
  signal: '#5ef0da',
};

function Glyph({ s, x, y }: { s: Stage; x: number; y: number }) {
  switch (s.type) {
    case 'mechanism': {
      const off = s.status && (s.status.deployment === 'default-off' || s.status.deployment === 'isolated');
      return off ? (
        <g>
          <circle cx={x} cy={y} r={7.5} fill={C.abyss} stroke={C.amber} strokeWidth={1.8} />
          <circle cx={x} cy={y} r={2.2} fill={C.amber} />
        </g>
      ) : (
        <g>
          <circle cx={x} cy={y} r={14} fill="rgba(156,202,255,0.12)" />
          <circle cx={x} cy={y} r={7} fill={C.instrument} />
        </g>
      );
    }
    case 'study':
      return <rect x={x - 7} y={y - 7} width={14} height={14} fill={C.paper} stroke={C.gold} strokeWidth={1.6} />;
    case 'preparation':
      return (
        <rect
          x={x - 6}
          y={y - 6}
          width={12}
          height={12}
          fill="none"
          stroke={C.blueprint}
          strokeWidth={1.3}
          strokeDasharray="2.5 2"
        />
      );
    case 'rejected':
      return (
        <g>
          <circle cx={x} cy={y} r={8} fill="rgba(255,93,98,0.12)" stroke={C.crimson} strokeWidth={1.6} />
          <path d={`M${x - 4} ${y - 4}L${x + 4} ${y + 4}M${x + 4} ${y - 4}L${x - 4} ${y + 4}`} stroke={C.crimson} strokeWidth={1.7} />
        </g>
      );
    case 'specification':
      return (
        <path
          d={`M${x} ${y - 10}L${x + 10} ${y}L${x} ${y + 10}L${x - 10} ${y}Z`}
          fill="rgba(143,220,255,0.08)"
          stroke={C.blueprint}
          strokeWidth={1.4}
          strokeDasharray="3 2.5"
        />
      );
    case 'decision':
      return <path d={`M${x} ${y - 8}L${x + 8} ${y}L${x} ${y + 8}L${x - 8} ${y}Z`} fill={C.gold} />;
    default:
      return (
        <g>
          <circle cx={x} cy={y} r={9} fill="none" stroke={C.horizon} strokeWidth={1.3} strokeDasharray="2.5 3" />
          <rect x={x - 3} y={y - 1} width={6} height={5} fill={C.horizon} opacity={0.8} />
          <path d={`M${x - 2} ${y - 1}v-1.6a2 2 0 0 1 4 0v1.6`} fill="none" stroke={C.horizon} strokeWidth={1} />
        </g>
      );
  }
}

function LegendGlyph({ type }: { type: StageType }) {
  const fake = {
    id: 'legend',
    title: '',
    lane: 'architecture',
    type,
    kind: 'architecture',
    x: 0,
    date: '',
    summary: '',
    outcome: '',
    status:
      type === 'mechanism' ? { implementation: 'built', deployment: 'core', validation: 'none' } : undefined,
  } as Stage;
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <Glyph s={fake} x={12} y={12} />
    </svg>
  );
}

/** Which inline nodes take their label below the line, alternating within a lane to avoid collisions. */
const labelBelow: Record<string, boolean> = (() => {
  const out: Record<string, boolean> = {};
  for (const l of lanes) {
    const inline = stages.filter((s) => s.lane === l.id && !s.dy).sort((a, b) => a.x - b.x);
    inline.forEach((s, i) => (out[s.id] = i % 2 === 1));
    // Hand-tuned where neighbouring off-line nodes would collide with an alternating label.
    if (l.id === 'architecture') out.vitality = true;
    if (l.id === 'memory') out.s05a = false;
    stages.filter((s) => s.lane === l.id && s.dy).forEach((s) => (out[s.id] = (s.dy ?? 0) > 0));
  }
  return out;
})();

function edgePath(a: { x: number; y: number }, b: { x: number; y: number }) {
  const mx = (a.x + b.x) / 2;
  return `M${a.x} ${a.y} C${mx} ${a.y} ${mx} ${b.y} ${b.x} ${b.y}`;
}

const chronological = [...stages].sort((a, b) => a.x - b.x || laneIndex(a.lane) - laneIndex(b.lane));

export function Phylogeny() {
  const [sel, setSel] = useState('s05a');
  const scroller = useRef<HTMLDivElement>(null);
  // The chart scrolls sideways only on narrow screens; only then is it a keyboard stop with that label.
  const [scrollable, setScrollable] = useState(false);

  // On narrow screens, open the chart on the recent, dense part of the research rather than on March.
  useEffect(() => {
    const el = scroller.current;
    if (!el || el.scrollWidth <= el.clientWidth) return;
    const x = (X(stages.find((s) => s.id === 's04')!.x) / 1000) * el.scrollWidth;
    el.scrollLeft = Math.max(0, x - el.clientWidth / 2);
  }, []);
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const check = () => setScrollable(el.scrollWidth > el.clientWidth + 1);
    check();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const stage = stages.find((s) => s.id === sel)!;
  const copy = sections.phylogeny;
  const byId = (id: string) => stages.find((s) => s.id === id)!;
  const idx = chronological.findIndex((s) => s.id === sel);
  const related = new Set<string>([sel, ...(stage.parents ?? []), ...stages.filter((s) => s.parents?.includes(sel)).map((s) => s.id)]);
  const todayX = X(TODAY_X);

  const legendTypes: StageType[] = ['mechanism', 'study', 'preparation', 'decision', 'specification', 'rejected', 'future'];

  return (
    <section className="section" id="phylogeny" aria-labelledby="phylogeny-title">
      <div className="wrap">
        <SectionHead index="06 · Phylogeny" kicker={copy.kicker} title={copy.title} lede={copy.lede} id="phylogeny-title" />
        <div className="phylo">
          <ul className="phylo-legend" aria-label="Legend">
            {legendTypes.map((t) => (
              <li key={t}>
                <LegendGlyph type={t} />
                {stageTypeLabel[t]}
              </li>
            ))}
            <li>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx={12} cy={12} r={7.5} fill={C.abyss} stroke={C.amber} strokeWidth={1.8} />
              </svg>
              Built, off by default
            </li>
          </ul>

          <div className="phylo-stage">
            <div
              className="phylo-scroll"
              ref={scroller}
              tabIndex={scrollable ? 0 : undefined}
              role="region"
              aria-label={scrollable ? 'Research phylogeny chart, scrolls sideways' : 'Research phylogeny chart'}
            >
              <svg
                className="phylo-svg"
                viewBox={`0 0 1000 ${HEIGHT}`}
                role="img"
                aria-label="Research phylogeny: five research lanes from March 2026 to the future, with rejected branches marked. The list below the chart gives the same stages as buttons."
              >
                {/* Future region */}
                <rect x={todayX} y={TOP - 8} width={RIGHT - todayX + 10} height={HEIGHT - TOP} fill="rgba(231,166,255,0.05)" />
                {/* Ticks */}
                {ticks.map(([label, u]) => (
                  <g key={label}>
                    <line x1={X(u)} y1={TOP - 14} x2={X(u)} y2={HEIGHT - 6} stroke="rgba(160,220,225,0.07)" />
                    <text className="tick" x={X(u)} y={TOP - 22} textAnchor="middle">
                      {label}
                    </text>
                  </g>
                ))}
                <text className="tick" x={X(95)} y={TOP - 22} textAnchor="middle" fill={C.horizon}>
                  Future
                </text>
                <text className="tick" x={LEFT} y={20}>
                  2026 · the axis widens from November, where most studies happened
                </text>

                {/* Lanes */}
                {lanes.map((l) => (
                  <g key={l.id}>
                    <line
                      x1={LEFT - 6}
                      y1={laneY(l.id)}
                      x2={RIGHT}
                      y2={laneY(l.id)}
                      stroke="rgba(160,220,225,0.16)"
                    />
                    <text className="lane-label" x={14} y={laneY(l.id) + 4}>
                      {l.label}
                    </text>
                  </g>
                ))}

                {/* Today */}
                <line x1={todayX} y1={TOP - 14} x2={todayX} y2={HEIGHT - 6} stroke={C.gold} strokeOpacity={0.7} strokeDasharray="3 3" />
                <text className="today" x={todayX - 6} y={TOP - 22} textAnchor="end">
                  Today · 6 Dec 2026
                </text>

                {/* Cross-lane influences */}
                {crossLinks.map(([a, b]) => (
                  <path
                    key={`${a}-${b}`}
                    d={edgePath(pos(byId(a)), pos(byId(b)))}
                    fill="none"
                    stroke={C.gold}
                    strokeOpacity={0.28}
                    strokeDasharray="1 4"
                  />
                ))}

                {/* Parent edges */}
                {stages.flatMap((s) =>
                  (s.parents ?? []).map((p) => {
                    const on = related.has(s.id) && related.has(p) && (s.id === sel || p === sel);
                    const color = s.type === 'rejected' ? C.crimson : s.type === 'future' ? C.horizon : C.instrument;
                    return (
                      <path
                        key={`${p}-${s.id}`}
                        d={edgePath(pos(byId(p)), pos(s))}
                        fill="none"
                        stroke={on ? C.signal : color}
                        strokeOpacity={on ? 0.9 : 0.35}
                        strokeWidth={on ? 1.6 : 1}
                        strokeDasharray={s.type === 'future' || s.type === 'specification' ? '4 4' : undefined}
                      />
                    );
                  }),
                )}

                {/* Nodes */}
                {stages.map((s) => {
                  const p = pos(s);
                  const below = labelBelow[s.id];
                  const selected = s.id === sel;
                  return (
                    <g key={s.id} className="node" onClick={() => setSel(s.id)}>
                      <title>{`${s.code ? `${s.code} · ` : ''}${s.title} (${stageTypeLabel[s.type]})`}</title>
                      <circle cx={p.x} cy={p.y} r={16} fill="transparent" />
                      {selected && <circle cx={p.x} cy={p.y} r={15} fill="none" stroke={C.signal} strokeWidth={1.6} />}
                      <Glyph s={s} x={p.x} y={p.y} />
                      <text
                        className="node-code"
                        x={p.x}
                        y={below ? p.y + 24 : p.y - 16}
                        textAnchor="middle"
                        style={selected ? { fill: '#e3efee' } : undefined}
                      >
                        {labelOf(s)}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
            <div className="phylo-lane-tags" aria-hidden="true">
              {lanes.map((l) => (
                <span key={l.id} style={{ top: `${(laneY(l.id) / HEIGHT) * 100}%` }}>
                  {l.label}
                </span>
              ))}
            </div>
            <p className="phylo-hint">Select a stage · scroll sideways on small screens</p>
          </div>

          <div className="phylo-bottom">
            <div className="phylo-detail hud" data-type={stage.type} aria-live="polite">
              <p className="type-line">
                <span>{stageTypeLabel[stage.type]}</span>
                {stage.code && <span>· {stage.code}</span>}
                <span>· {stage.date}</span>
                <span>· {lanes.find((l) => l.id === stage.lane)?.label}</span>
              </p>
              <h3>{stage.title}</h3>
              <p>
                <ClaimTag kind={stage.kind} /> <ReviewMark show={stage.newDisclosure} />
              </p>
              <p>{stage.summary}</p>
              <p className="outcome-line">{stage.outcome}</p>
              {stage.status && <StatusChips status={stage.status} />}
              {stage.limits && <p className="limits">{stage.limits}</p>}
              <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.8rem' }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={idx <= 0}
                  onClick={() => setSel(chronological[idx - 1].id)}
                >
                  ← Earlier
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={idx >= chronological.length - 1}
                  onClick={() => setSel(chronological[idx + 1].id)}
                >
                  Later →
                </button>
              </div>
            </div>

            <div className="phylo-list">
              <details>
                <summary>All stages, by lane</summary>
                <div className="lanes-list">
                  {lanes.map((l) => (
                    <div key={l.id}>
                      <h4>{l.label}</h4>
                      <ol>
                        {stages
                          .filter((s) => s.lane === l.id)
                          .sort((a, b) => a.x - b.x)
                          .map((s) => (
                            <li key={s.id}>
                              <button
                                type="button"
                                className="stage-btn"
                                data-type={s.type}
                                aria-pressed={s.id === sel}
                                onClick={() => setSel(s.id)}
                              >
                                <span className="d">{s.date}</span>
                                <span className="t">
                                  {s.code ? `${s.code} · ` : ''}
                                  {s.title}
                                  <span className="visually-hidden">, {stageTypeLabel[s.type]}</span>
                                </span>
                                <ReviewDot show={s.newDisclosure} />
                              </button>
                            </li>
                          ))}
                      </ol>
                    </div>
                  ))}
                </div>
              </details>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
