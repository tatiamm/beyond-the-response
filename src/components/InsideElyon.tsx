import { useId, useRef, useState, type KeyboardEvent } from 'react';
import {
  challenges,
  components,
  decisions,
  domainLinks,
  domains,
  flowStages,
  lensLabels,
  memoryLifecycle,
  scale,
  stateDimensions,
  statePrinciples,
  topology,
  type ArchComponent,
  type ComponentLens,
  type DomainId,
  type FlowStage,
} from '../content/architecture';
import { sections } from '../content/site';
import {
  claimLabel,
  deploymentLabel,
  implementationLabel,
  statusAsOf,
  validationLabel,
  type Status,
} from '../content/types';
import { ClaimTag, Reveal, ReviewDot, ReviewMark, SectionHead, StatusChips } from './Marks';

/* ------------------------------------------------------------------ */
/* Geometry                                                             */
/* ------------------------------------------------------------------ */

const CX = 500;
const CY = 350;
const RX = 330;
const RY = 222;
const ring: DomainId[] = ['state', 'memory', 'continuity', 'world', 'agency', 'adaptation'];

const COLORS = {
  instrument: '#9ccaff',
  instrumentLine: 'rgba(156,202,255,0.34)',
  signal: '#5ef0da',
  signalBright: '#b4fff3',
  amber: '#ffb24a',
  paper: '#f2ede2',
  gold: '#f2c46d',
  crimson: '#ff5d62',
  blueprint: '#8fdcff',
  abyss: '#041217',
};

function domainPos(id: DomainId) {
  if (id === 'identity') return { x: CX, y: CY, a: -Math.PI / 2 };
  const i = ring.indexOf(id);
  const a = -Math.PI / 2 + (i * Math.PI * 2) / ring.length;
  return { x: CX + RX * Math.cos(a), y: CY + RY * Math.sin(a), a };
}

const isRejected = (c: ArchComponent) => c.lens === 'finding' && /rejected/i.test(c.note ?? '');

function satellitePositions(): Record<string, { x: number; y: number }> {
  const out: Record<string, { x: number; y: number }> = {};
  for (const d of domains) {
    const members = components.filter((c) => c.domain === d.id);
    const p = domainPos(d.id);
    members.forEach((c, k) => {
      if (d.id === 'identity') {
        const a = (-5 * Math.PI) / 6 + (k * Math.PI * 2) / members.length;
        out[c.id] = { x: p.x + 86 * Math.cos(a), y: p.y + 86 * Math.sin(a) };
      } else {
        const a = p.a + (k - (members.length - 1) / 2) * 0.62;
        out[c.id] = { x: p.x + 72 * Math.cos(a), y: p.y + 72 * Math.sin(a) };
      }
    });
  }
  return out;
}

const satellites = satellitePositions();

function linkPath(from: DomainId, to: DomainId) {
  const a = domainPos(from);
  const b = domainPos(to);
  const reverse = domainLinks.some((l) => l.from === to && l.to === from);
  const pull = reverse && from > to ? 0.25 : 0.55;
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const qx = mx + (CX - mx) * pull;
  const qy = my + (CY - my) * pull;
  return `M${a.x.toFixed(1)} ${a.y.toFixed(1)} Q${qx.toFixed(1)} ${qy.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
}

/* ------------------------------------------------------------------ */
/* Component nodes                                                      */
/* ------------------------------------------------------------------ */

function NodeShape({ c, x, y }: { c: ArchComponent; x: number; y: number }) {
  switch (c.lens) {
    case 'existing':
      return (
        <g>
          <circle cx={x} cy={y} r={15} fill="rgba(156,202,255,0.14)" />
          <circle cx={x} cy={y} r={7} fill={COLORS.instrument} />
        </g>
      );
    case 'dormant':
      return (
        <g>
          <circle cx={x} cy={y} r={8} fill={COLORS.abyss} stroke={COLORS.amber} strokeWidth={1.8} />
          <circle cx={x} cy={y} r={2.2} fill={COLORS.amber} opacity={0.7} />
        </g>
      );
    case 'finding':
      return (
        <g>
          <rect
            x={x - 7.5}
            y={y - 7.5}
            width={15}
            height={15}
            fill={COLORS.paper}
            stroke={isRejected(c) ? COLORS.crimson : COLORS.gold}
            strokeWidth={1.6}
          />
          {isRejected(c) && (
            <path
              d={`M${x - 4} ${y - 4}L${x + 4} ${y + 4}M${x + 4} ${y - 4}L${x - 4} ${y + 4}`}
              stroke={COLORS.crimson}
              strokeWidth={1.8}
            />
          )}
        </g>
      );
    default:
      return (
        <path
          d={`M${x} ${y - 10}L${x + 10} ${y}L${x} ${y + 10}L${x - 10} ${y}Z`}
          fill="rgba(143,220,255,0.06)"
          stroke={COLORS.blueprint}
          strokeWidth={1.4}
          strokeDasharray="3 2.5"
        />
      );
  }
}

type Selection = { type: 'domain'; id: DomainId } | { type: 'component'; id: string };
type Lens = 'all' | ComponentLens;

function Constellation({
  selection,
  onSelect,
  lens,
  still,
}: {
  selection: Selection;
  onSelect: (s: Selection) => void;
  lens: Lens;
  still: boolean;
}) {
  const activeDomain =
    selection.type === 'domain'
      ? selection.id
      : (components.find((c) => c.id === selection.id)?.domain ?? 'identity');
  const selectedComponent = selection.type === 'component' ? components.find((c) => c.id === selection.id) : undefined;
  const core = domainPos('identity');

  return (
    <svg
      className="constellation-svg"
      viewBox="0 0 1000 700"
      role="img"
      aria-label="Map of Elyon Engine: an identity core surrounded by six domains, each with its components. Use the index below the map to explore it with a keyboard."
    >
      <defs>
        <radialGradient id="core-glow">
          <stop offset="0" stopColor="#b4fff3" stopOpacity="0.9" />
          <stop offset="0.35" stopColor="#5ef0da" stopOpacity="0.35" />
          <stop offset="1" stopColor="#5ef0da" stopOpacity="0" />
        </radialGradient>
        <marker id="link-head" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M0 0L8 4L0 8z" fill={COLORS.instrument} opacity="0.7" />
        </marker>
      </defs>

      {/* Decorative orbits */}
      <ellipse cx={CX} cy={CY} rx={RX} ry={RY} fill="none" stroke="rgba(156,202,255,0.14)" />
      <ellipse cx={CX} cy={CY} rx={RX + 95} ry={RY + 80} fill="none" stroke="rgba(156,202,255,0.06)" />
      <g className="orbit-spin" aria-hidden="true">
        <circle cx={CX} cy={CY} r={300} fill="none" stroke="rgba(94,240,218,0.12)" strokeDasharray="2 14" />
        <circle cx={CX} cy={CY} r={128} fill="none" stroke="rgba(94,240,218,0.18)" strokeDasharray="1 7" />
      </g>

      {/* Domain links */}
      {domainLinks.map((l) => {
        const on = l.from === activeDomain || l.to === activeDomain;
        const d = linkPath(l.from, l.to);
        return (
          <g key={`${l.from}-${l.to}`}>
            <path
              d={d}
              fill="none"
              stroke={on ? COLORS.signal : COLORS.instrumentLine}
              strokeOpacity={on ? 0.75 : 0.45}
              strokeWidth={on ? 1.4 : 1}
              markerEnd="url(#link-head)"
            />
            {on && !still && (
              <circle r={3} fill={COLORS.signalBright}>
                <animateMotion dur="3.2s" repeatCount="indefinite" path={d} />
              </circle>
            )}
          </g>
        );
      })}

      {/* Spokes from domains to their components */}
      {components.map((c) => {
        const p = domainPos(c.domain);
        const s = satellites[c.id];
        const dim = lens !== 'all' && c.lens !== lens;
        return (
          <line
            key={`spoke-${c.id}`}
            x1={p.x}
            y1={p.y}
            x2={s.x}
            y2={s.y}
            stroke="rgba(156,202,255,0.22)"
            strokeDasharray={c.lens === 'target' ? '3 3' : undefined}
            opacity={dim ? 0.25 : 1}
          />
        );
      })}

      {/* Identity core */}
      <g className="node" onClick={() => onSelect({ type: 'domain', id: 'identity' })}>
        <circle cx={core.x} cy={core.y} r={62} fill="url(#core-glow)" opacity={0.55} />
        <circle
          cx={core.x}
          cy={core.y}
          r={26}
          fill="rgba(4,18,23,0.9)"
          stroke={activeDomain === 'identity' ? COLORS.signal : COLORS.signalBright}
          strokeWidth={activeDomain === 'identity' ? 2 : 1.2}
        />
        <circle cx={core.x} cy={core.y} r={7} fill={COLORS.signalBright} />
        <circle cx={core.x} cy={core.y} r={40} fill="none" stroke="rgba(180,255,243,0.25)" strokeDasharray="2 4" />
        <text className="domain-label" x={core.x} y={core.y - 46} textAnchor="middle">
          Identity
        </text>
      </g>

      {/* Ring domains */}
      {ring.map((id) => {
        const p = domainPos(id);
        const d = domains.find((x) => x.id === id)!;
        const on = activeDomain === id;
        const lx = p.x - Math.cos(p.a) * 46;
        const ly = p.y - Math.sin(p.a) * 46 + 5;
        return (
          <g key={id} className="node" onClick={() => onSelect({ type: 'domain', id })}>
            <circle cx={p.x} cy={p.y} r={30} fill="transparent" />
            <circle
              cx={p.x}
              cy={p.y}
              r={20}
              fill="rgba(4,18,23,0.92)"
              stroke={on ? COLORS.signal : COLORS.instrumentLine}
              strokeWidth={on ? 2 : 1.2}
            />
            <circle cx={p.x} cy={p.y} r={4} fill={on ? COLORS.signalBright : COLORS.instrument} />
            <text className="domain-label" x={lx} y={ly} textAnchor="middle" opacity={on ? 1 : 0.8}>
              {d.name}
            </text>
          </g>
        );
      })}

      {/* Components */}
      {components.map((c) => {
        const s = satellites[c.id];
        const dim = lens !== 'all' && c.lens !== lens;
        const selected = selectedComponent?.id === c.id;
        return (
          <g
            key={c.id}
            className="node"
            opacity={dim ? 0.18 : 1}
            onClick={() => onSelect({ type: 'component', id: c.id })}
          >
            <circle cx={s.x} cy={s.y} r={18} fill="transparent" />
            {selected && (
              <circle cx={s.x} cy={s.y} r={17} fill="none" stroke={COLORS.signal} strokeWidth={1.6} />
            )}
            <NodeShape c={c} x={s.x} y={s.y} />
          </g>
        );
      })}

      {/* Label for the selected component */}
      {selectedComponent && (
        <SelectedLabel x={satellites[selectedComponent.id].x} y={satellites[selectedComponent.id].y} text={selectedComponent.name} />
      )}
    </svg>
  );
}

function SelectedLabel({ x, y, text }: { x: number; y: number; text: string }) {
  const short = text.length > 34 ? `${text.slice(0, 32)}…` : text;
  const w = short.length * 7.6 + 18;
  const left = Math.min(Math.max(x - w / 2, 8), 1000 - w - 8);
  const top = y < 90 ? y + 22 : y - 44;
  return (
    <g pointerEvents="none">
      <rect x={left} y={top} width={w} height={24} rx={2} fill="rgba(2,9,11,0.88)" stroke="rgba(94,240,218,0.5)" />
      <text
        x={left + w / 2}
        y={top + 16}
        textAnchor="middle"
        fontFamily="Inter, system-ui, sans-serif"
        fontSize="13"
        fill="#e3efee"
      >
        {short}
      </text>
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Detail card                                                          */
/* ------------------------------------------------------------------ */

function DetailCard({ selection }: { selection: Selection }) {
  if (selection.type === 'domain') {
    const d = domains.find((x) => x.id === selection.id)!;
    const members = components.filter((c) => c.domain === d.id);
    const links = domainLinks.filter((l) => l.from === d.id || l.to === d.id);
    const name = (id: DomainId) => domains.find((x) => x.id === id)!.name;
    return (
      <div className="detail-card hud" aria-live="polite">
        <p className="hud-label">Domain</p>
        <h3>{d.name}</h3>
        <p className="domain-q">{d.question}</p>
        <p>{d.summary}</p>
        {links.length > 0 && (
          <ul className="connections" aria-label="Connections">
            {links.map((l) => (
              <li key={`${l.from}-${l.to}`}>
                <b>
                  {name(l.from)} → {name(l.to)}
                </b>
                : {l.label}
              </li>
            ))}
          </ul>
        )}
        <div className="lens-count">
          {(Object.keys(lensLabels) as ComponentLens[]).map((k) => {
            const n = members.filter((c) => c.lens === k).length;
            if (!n) return null;
            return (
              <span key={k}>
                <i className="lens-dot" data-lens={k} aria-hidden="true" />
                {lensLabels[k].label} · {n}
              </span>
            );
          })}
        </div>
      </div>
    );
  }
  const c = components.find((x) => x.id === selection.id)!;
  const domain = domains.find((d) => d.id === c.domain)!;
  return (
    <div className="detail-card hud" aria-live="polite">
      <p className="hud-label">
        {domain.name} · {lensLabels[c.lens].label}
      </p>
      <h3>{c.name}</h3>
      <div>
        <ClaimTag kind={c.kind} /> <ReviewMark show={c.newDisclosure} />
      </div>
      <p>{c.responsibility}</p>
      <StatusChips status={c.status} />
      {c.note && <p className="note">{c.note}</p>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Topology (design target)                                             */
/* ------------------------------------------------------------------ */

const relPos: Record<string, { x: number; y: number }> = {
  a: { x: 120, y: 330 },
  b: { x: 300, y: 370 },
  c: { x: 480, y: 330 },
};

function Topology() {
  const [active, setActive] = useState('a');
  const [leak, setLeak] = useState(false);
  const rel = topology.relationships.find((r) => r.id === active)!;
  const coreX = 300;
  const coreY = 170;
  return (
    <div className="topology">
      <div className="drafting">
        <svg
          className="topology-svg"
          viewBox="0 0 600 440"
          role="img"
          aria-label="Design target: one identity core and one shared world above three separate interaction histories, each inside its own membrane."
        >
          {/* Shared world */}
          <rect x={210} y={24} width={180} height={44} fill="none" stroke={COLORS.blueprint} strokeDasharray="4 4" />
          <text className="core-label" x={300} y={51} textAnchor="middle">
            Shared world
          </text>
          <line x1={300} y1={68} x2={300} y2={coreY - 30} stroke={COLORS.blueprint} strokeDasharray="3 4" />
          {/* Identity core */}
          <circle cx={coreX} cy={coreY} r={30} fill="rgba(143,220,255,0.08)" stroke={COLORS.blueprint} />
          <circle cx={coreX} cy={coreY} r={6} fill={COLORS.blueprint} />
          <text className="core-label" x={coreX} y={coreY + 52} textAnchor="middle">
            One identity
          </text>
          {topology.relationships.map((r) => {
            const p = relPos[r.id];
            const on = r.id === active;
            return (
              <g
                key={r.id}
                className="rel"
                data-active={on ? 'true' : 'false'}
                onClick={() => {
                  setActive(r.id);
                  setLeak(false);
                }}
              >
                <line
                  x1={coreX}
                  y1={coreY + 30}
                  x2={p.x}
                  y2={p.y - 46}
                  stroke={COLORS.blueprint}
                  strokeOpacity={on ? 0.9 : 0.4}
                  strokeDasharray="3 4"
                />
                <circle className="rel-membrane" cx={p.x} cy={p.y} r={46} />
                <circle cx={p.x - 10} cy={p.y - 6} r={3} fill={COLORS.blueprint} opacity={0.8} />
                <circle cx={p.x + 12} cy={p.y + 4} r={3} fill={COLORS.blueprint} opacity={0.6} />
                <circle cx={p.x - 2} cy={p.y + 14} r={3} fill={COLORS.blueprint} opacity={0.5} />
                <text className="rel-label" x={p.x} y={p.y + 68} textAnchor="middle">
                  {r.label}
                </text>
              </g>
            );
          })}
          {leak && (
            <g>
              <path
                className="leak"
                d={`M${relPos.a.x + 12} ${relPos.a.y - 6} Q 210 ${relPos.a.y + 70} ${relPos.b.x - 46} ${relPos.b.y}`}
              />
              <path
                d={`M${relPos.b.x - 52} ${relPos.b.y - 6}L${relPos.b.x - 40} ${relPos.b.y + 6}M${relPos.b.x - 40} ${relPos.b.y - 6}L${relPos.b.x - 52} ${relPos.b.y + 6}`}
                stroke={COLORS.crimson}
                strokeWidth={2}
              />
            </g>
          )}
        </svg>
      </div>
      <div>
        <p className="kicker">Design target</p>
        <h3 className="section-title" style={{ fontSize: 'clamp(1.6rem, 3vw, 2.3rem)' }}>
          {topology.title}
        </h3>
        <p>
          <ClaimTag kind="proposal" /> <ReviewMark show={topology.newDisclosure} />
        </p>
        <p>{topology.intro}</p>
        <div className="topology-controls" role="group" aria-label="Choose an interaction history">
          {topology.relationships.map((r) => (
            <button
              key={r.id}
              type="button"
              className="btn btn-sm"
              aria-pressed={r.id === active}
              onClick={() => {
                setActive(r.id);
                setLeak(false);
              }}
            >
              {r.label}
            </button>
          ))}
          <button type="button" className="btn btn-sm" aria-pressed={leak} onClick={() => setLeak((v) => !v)}>
            Test the membrane
          </button>
        </div>
        <ul className="topology-legend">
          <li>
            <b>{rel.label}.</b> {rel.detail}
          </li>
        </ul>
        <p className="membrane-message" aria-live="polite">
          {leak ? topology.membrane : ''}
        </p>
        <p className="caveat">{topology.caveat}</p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Technical deep dive                                                  */
/* ------------------------------------------------------------------ */

const tabs = [
  { id: 'flow', label: 'System flow' },
  { id: 'components', label: 'Components' },
  { id: 'state', label: 'Inner state' },
  { id: 'lifecycle', label: 'Memory lifecycle' },
  { id: 'continuity', label: 'Continuity & identity' },
  { id: 'world', label: 'World & initiative' },
  { id: 'matrix', label: 'Status matrix' },
  { id: 'decisions', label: 'Decisions & challenges' },
] as const;
type TabId = (typeof tabs)[number]['id'];

const phases: { id: FlowStage['phase'][]; label: string; chain: boolean }[] = [
  { id: ['turn'], label: 'During one exchange', chain: true },
  { id: ['close', 'between'], label: 'When a session closes, and between sessions', chain: true },
  { id: ['dormant'], label: 'Built and off by default in the code', chain: false },
];

function FlowPanel() {
  const [sel, setSel] = useState<string>('recall');
  const stage = flowStages.find((s) => s.id === sel)!;
  return (
    <div className="tabpanel-inner">
      <p>
        Information flow through one exchange and across sessions, at architecture level. Select a stage. Amber,
        dashed stages are built and off by default.
      </p>
      <div className="flow">
        {phases.map((ph) => (
          <div key={ph.label} className="flow-phase">
            <h4>{ph.label}</h4>
            <ol className="flow-row" data-chain={ph.chain ? 'true' : 'false'}>
              {flowStages
                .filter((s) => ph.id.includes(s.phase))
                .map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      className="flow-node"
                      data-phase={s.phase}
                      aria-pressed={sel === s.id}
                      onClick={() => setSel(s.id)}
                    >
                      {s.label}
                      <ReviewDot show={s.newDisclosure} />
                    </button>
                  </li>
                ))}
            </ol>
          </div>
        ))}
      </div>
      <div className="flow-detail hud" aria-live="polite">
        <p className="hud-label">
          {stage.label} <ReviewMark show={stage.newDisclosure} />
        </p>
        <p>{stage.detail}</p>
      </div>
    </div>
  );
}

function ComponentsPanel() {
  return (
    <div className="tabpanel-inner">
      <p>Every component on the map, in text, with its claim kind and three separate statuses.</p>
      <div className="two-col">
        {components.map((c) => (
          <article key={c.id} className="mini-card">
            <h4>
              {c.name} <ReviewMark show={c.newDisclosure} />
            </h4>
            <div>
              <ClaimTag kind={c.kind} />
            </div>
            <p>{c.responsibility}</p>
            <StatusChips status={c.status} />
            {c.note && <p>{c.note}</p>}
          </article>
        ))}
      </div>
    </div>
  );
}

function StatePanel() {
  const persistLabel = { persistent: 'Persists across sessions', session: 'Single session', derived: 'Derived' };
  return (
    <div className="tabpanel-inner">
      <p>
        The eight dimensions of inner state, with their roles. Ranges, thresholds, couplings and update rules are
        deliberately not shown. The Inner Field above is an illustration, not this mechanism.
      </p>
      <div className="dims-grid">
        {stateDimensions.map((d) => (
          <div key={d.name} className="dim-card">
            <span className="persist-tag" data-p={d.persistence}>
              {persistLabel[d.persistence]}
            </span>
            <h4>{d.name}</h4>
            <p>{d.role}</p>
          </div>
        ))}
      </div>
      <div className="trust-ladder">
        <svg viewBox="0 0 46 64" aria-hidden="true">
          <path d="M8 2v60M38 2v60" stroke="currentColor" strokeWidth="1.5" fill="none" />
          {[12, 24, 36, 48].map((y) => (
            <path key={y} d={`M8 ${y}h30`} stroke="currentColor" strokeWidth="1.2" />
          ))}
        </svg>
        <p>
          <b>The trust ladder is separate.</b> Trust is earned slowly through conversations and sets floors under
          state (how guarded he stays), rather than acting as a ninth dimension.
        </p>
      </div>
      <ul className="principles-list">
        {statePrinciples.map((p) => (
          <li key={p.text}>
            {p.text} <ReviewMark show={p.newDisclosure} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function LifecyclePanel() {
  const label = { core: 'In the core code path', dormant: 'Built, off by default', proposed: 'Proposed' };
  return (
    <div className="tabpanel-inner">
      <p>
        From an accepted exchange to a memory that can be recalled, corrected or closed. Solid steps are in the core
        code path; amber steps are built and off by default; blue dashed steps are proposed.
      </p>
      <ol className="lifecycle">
        {memoryLifecycle.map((s) => (
          <li key={s.id} data-status={s.status}>
            <h4>{s.label}</h4>
            <span className="persist-tag">{label[s.status]}</span>
            <p>{s.detail}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

function DomainCards({ ids, intro }: { ids: DomainId[]; intro: string }) {
  return (
    <div className="tabpanel-inner">
      <p>{intro}</p>
      <div className="two-col">
        {components
          .filter((c) => ids.includes(c.domain))
          .map((c) => (
            <article key={c.id} className="mini-card">
              <h4>
                {c.name} <ReviewMark show={c.newDisclosure} />
              </h4>
              <div>
                <ClaimTag kind={c.kind} />
              </div>
              <p>{c.responsibility}</p>
              <StatusChips status={c.status} />
              {c.note && <p>{c.note}</p>}
            </article>
          ))}
      </div>
    </div>
  );
}

function tone(axis: keyof Status, s: Status) {
  if (axis === 'implementation') return s.implementation === 'built' ? 'on' : 'none';
  if (axis === 'deployment')
    return s.deployment === 'core' ? 'on' : s.deployment === 'default-off' || s.deployment === 'isolated' ? 'off' : 'none';
  return s.validation === 'none' || s.validation === 'pending' ? 'none' : 'on';
}

function MatrixPanel() {
  return (
    <div className="tabpanel-inner">
      <p>
        Implementation, activation and validation are separate questions. Built does not mean active; active does
        not mean validated. Activation describes the code and project records on {statusAsOf}; production use was
        not verified.
      </p>
      <div className="table-scroll" tabIndex={0} role="region" aria-label="Status matrix, scrollable">
        <table className="matrix">
          <caption className="visually-hidden">Status of each Elyon component</caption>
          <thead>
            <tr>
              <th scope="col">Component</th>
              <th scope="col">Claim kind</th>
              <th scope="col">Implementation</th>
              <th scope="col">Activation</th>
              <th scope="col">Validation</th>
            </tr>
          </thead>
          <tbody>
            {components.map((c) => (
              <tr key={c.id}>
                <th scope="row">{c.name}</th>
                <td>{claimLabel[c.kind]}</td>
                <td data-tone={tone('implementation', c.status)}>{implementationLabel[c.status.implementation]}</td>
                <td data-tone={tone('deployment', c.status)}>{deploymentLabel[c.status.deployment]}</td>
                <td data-tone={tone('validation', c.status)}>{validationLabel[c.status.validation]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function DecisionsPanel() {
  return (
    <div className="tabpanel-inner">
      <p>Architectural decisions that changed the system, and the problems that remain open.</p>
      <div className="decisions">
        {decisions.map((d) => (
          <article key={d.title} className="decision">
            <h4>
              {d.title} <ReviewMark show={d.newDisclosure} />
            </h4>
            <p>{d.context}</p>
            <p className="verdict">{d.decision}</p>
          </article>
        ))}
      </div>
      <h4 className="kicker" style={{ marginTop: '1.4rem' }}>
        Open technical challenges
      </h4>
      <ul className="principles-list">
        {challenges.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>
    </div>
  );
}

function DeepDive() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<TabId>('flow');
  const uid = useId();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = tabs.findIndex((t) => t.id === tab);
    let next = -1;
    if (e.key === 'ArrowRight') next = (i + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = tabs.length - 1;
    if (next < 0) return;
    e.preventDefault();
    setTab(tabs[next].id);
    tabRefs.current[next]?.focus();
  };

  return (
    <div className="deep-dive">
      <h3>
        <button
          type="button"
          className="deep-dive-toggle"
          aria-expanded={open}
          aria-controls={`${uid}-body`}
          onClick={() => setOpen((v) => !v)}
        >
          <svg className="dd-glyph" viewBox="0 0 46 46" aria-hidden="true">
            <circle cx="23" cy="23" r="21" fill="none" stroke="currentColor" strokeOpacity="0.4" />
            <circle cx="23" cy="23" r="12" fill="none" stroke="currentColor" strokeDasharray="2 3" />
            <circle cx="23" cy="23" r="3" fill="currentColor" />
            <path d="M23 2v8M23 36v8M2 23h8M36 23h8" stroke="currentColor" />
          </svg>
          <span>
            <span className="dd-title">Technical Deep Dive</span>
            <span className="dd-sub">
              System flow, the eight state dimensions, memory lifecycle, status matrix and architectural decisions.
              Architecture level only: no formulas, thresholds, prompts or code.
            </span>
          </span>
          <svg className="chev" viewBox="0 0 22 22" aria-hidden="true">
            <path d="M5 8l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        </button>
      </h3>
      <div className="deep-dive-body" id={`${uid}-body`} hidden={!open}>
        <div className="tabs" role="tablist" aria-label="Deep dive topics" onKeyDown={onKey}>
          {tabs.map((t, i) => (
            <button
              key={t.id}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              type="button"
              role="tab"
              className="tab"
              id={`${uid}-tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls={`${uid}-panel`}
              tabIndex={tab === t.id ? 0 : -1}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="tabpanel" role="tabpanel" id={`${uid}-panel`} aria-labelledby={`${uid}-tab-${tab}`}>
          {tab === 'flow' && <FlowPanel />}
          {tab === 'components' && <ComponentsPanel />}
          {tab === 'state' && <StatePanel />}
          {tab === 'lifecycle' && <LifecyclePanel />}
          {tab === 'continuity' && (
            <DomainCards
              ids={['identity', 'continuity']}
              intro="Continuity is not only memory. Identity stays fixed while state, memory and each interaction history change; a returning conversation should feel like the same presence, a little further on."
            />
          )}
          {tab === 'world' && (
            <DomainCards
              ids={['world', 'agency']}
              intro="A character with a world of his own needs that world kept apart from what conversation claims about it. Initiative is the other edge: acting from a reason of his own, including deciding not to act."
            />
          )}
          {tab === 'matrix' && <MatrixPanel />}
          {tab === 'decisions' && <DecisionsPanel />}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Section                                                              */
/* ------------------------------------------------------------------ */

const approx = (s: string) => s.replace(/^about /, '≈ ');

export function InsideElyon({ still }: { still: boolean }) {
  const [selection, setSelection] = useState<Selection>({ type: 'domain', id: 'identity' });
  const [lens, setLens] = useState<Lens>('all');
  const copy = sections.elyon;
  const lensKeys: Lens[] = ['all', 'existing', 'dormant', 'finding', 'target'];

  return (
    <section className="section" id="elyon" aria-labelledby="elyon-title">
      <div className="wrap">
        <SectionHead index="03 · Inside Elyon" kicker={copy.kicker} title={copy.title} lede={copy.lede} id="elyon-title" />

        <Reveal>
          <dl className="scale-band">
            <div>
              <dt>Pull requests</dt>
              <dd>{scale.pullRequests}</dd>
            </div>
            <div>
              <dt>Months of development</dt>
              <dd>{approx(scale.months.replace('nine', '9'))}</dd>
            </div>
            <div>
              <dt>Lines of TypeScript</dt>
              <dd>{approx(scale.linesOfTypeScript)}</dd>
            </div>
            <div>
              <dt>Test files</dt>
              <dd>{approx(scale.testFiles)}</dd>
            </div>
            <div className="scale-note">
              <dt className="visually-hidden">Note</dt>
              <dd>
                {scale.note} <ReviewMark show={scale.newDisclosure} />
              </dd>
            </div>
          </dl>
        </Reveal>

        <div className="lens-bar" role="group" aria-label="Filter the map">
          {lensKeys.map((k) => (
            <button
              key={k}
              type="button"
              className="btn btn-sm"
              aria-pressed={lens === k}
              title={k === 'all' ? 'Show every component' : lensLabels[k].description}
              onClick={() => setLens(k)}
            >
              {k !== 'all' && <i className="lens-dot" data-lens={k} aria-hidden="true" />}
              {k === 'all' ? 'All' : lensLabels[k].label}
            </button>
          ))}
        </div>

        <div className="elyon-grid">
          <div className="constellation">
            <Constellation selection={selection} onSelect={setSelection} lens={lens} still={still} />
            <p className="constellation-caption">Elyon Engine · architecture level · select a node</p>
          </div>
          <DetailCard selection={selection} />
        </div>

        <nav className="component-index" aria-label="Elyon components">
          {domains.map((d) => (
            <div key={d.id} className="domain-group">
              <h4>
                <button
                  type="button"
                  className="domain-btn"
                  aria-pressed={selection.type === 'domain' && selection.id === d.id}
                  onClick={() => setSelection({ type: 'domain', id: d.id })}
                >
                  {d.name}
                </button>
              </h4>
              <ul>
                {components
                  .filter((c) => c.domain === d.id)
                  .map((c) => (
                    <li key={c.id}>
                      <button
                        type="button"
                        className="component-btn"
                        aria-pressed={selection.type === 'component' && selection.id === c.id}
                        data-dim={lens !== 'all' && c.lens !== lens ? 'true' : 'false'}
                        onClick={() => setSelection({ type: 'component', id: c.id })}
                      >
                        <i className="lens-dot" data-lens={c.lens} aria-hidden="true" />
                        {c.name}
                        <span className="visually-hidden">, {lensLabels[c.lens].label}</span>
                        <ReviewDot show={c.newDisclosure} />
                      </button>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </nav>

        <Topology />
        <DeepDive />
      </div>
    </section>
  );
}
