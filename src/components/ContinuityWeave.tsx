import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { sections } from '../content/site';
import {
  gaps,
  mechanismStatusLabel,
  sessions,
  threads,
  weaveDisclaimer,
  weaveSteps,
} from '../content/weave';
import { approach, useCanvas } from '../lib/canvas';
import { wave } from '../lib/rng';
import { ClaimTag, SectionHead } from './Marks';

type LayerId = 'identity' | 'persistent' | 'session' | 'memory' | 'trust';

const layerMeta: { id: LayerId; label: string; color: string }[] = [
  { id: 'identity', label: 'Identity', color: '#e8fffb' },
  { id: 'persistent', label: 'Persistent state', color: '#7cc7ff' },
  { id: 'session', label: 'Session state', color: '#5ef0da' },
  { id: 'memory', label: 'Memories', color: '#f2c46d' },
  { id: 'trust', label: 'Trust', color: '#ffb24a' },
];

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** 1 inside a session, 0 in a gap, with soft edges. */
function sessionness(f: number): number {
  let v = 0;
  for (const s of sessions) v = Math.max(v, smoothstep(s.start - 0.01, s.start + 0.015, f) * (1 - smoothstep(s.end - 0.015, s.end + 0.01, f)));
  return v;
}

/** Synthetic fatigue: builds within sessions, recovers in gaps. */
function fatigueAt(f: number): number {
  let level = 0;
  let last = 0;
  for (const s of sessions) {
    if (f < s.start) break;
    level *= Math.exp(-(s.start - last) * 28);
    const inside = Math.min(f, s.end) - s.start;
    level = Math.min(1, level + inside * 5);
    last = Math.min(f, s.end);
  }
  return level * Math.exp(-(f - last) * 28);
}

/** Synthetic trust: earned slowly across conversations, flat between them. */
function trustAt(f: number): number {
  let v = 0.08;
  for (const s of sessions) {
    if (f <= s.start) break;
    v += (Math.min(f, s.end) - s.start) * 1.15;
  }
  return Math.min(1, v);
}

function nearestStep(f: number): number {
  let best = 0;
  let d = Infinity;
  weaveSteps.forEach((s, i) => {
    const dd = Math.abs(s.at - f);
    if (dd < d) {
      d = dd;
      best = i;
    }
  });
  return best;
}

export function ContinuityWeave({ still }: { still: boolean }) {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [layers, setLayers] = useState<Record<LayerId, boolean>>({
    identity: true,
    persistent: true,
    session: true,
    memory: true,
    trust: true,
  });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const headRef = useRef(weaveSteps[0].at);
  const current = weaveSteps[step];

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setStep((s) => {
        if (s >= weaveSteps.length - 1) {
          setPlaying(false);
          return s;
        }
        return s + 1;
      });
    }, 3400);
    return () => window.clearInterval(id);
  }, [playing]);

  const go = (i: number) => {
    setPlaying(false);
    setStep(Math.max(0, Math.min(weaveSteps.length - 1, i)));
  };

  useCanvas(
    canvasRef,
    ({ ctx, width, height, time, dt }) => {
      const target = weaveSteps[step].at;
      if (still) headRef.current = target;
      else if (dt > 0) headRef.current = approach(headRef.current, target, dt, 4);
      const head = headRef.current;
      const narrow = width < 640;
      const L = narrow ? 12 : 128;
      const R = 18;
      const X = (f: number) => L + f * (width - L - R);
      const top = 34;
      const yIdentity = height * 0.19;
      const yPersist = height * 0.35;
      const ySession = height * 0.52;
      const yMemory = [height * 0.66, height * 0.72, height * 0.78];
      const yTrust = height * 0.9;
      const T = still ? 0 : time;

      // Sessions and gaps.
      for (const s of sessions) {
        const x0 = X(s.start);
        const x1 = X(s.end);
        const g = ctx.createLinearGradient(0, top, 0, height);
        g.addColorStop(0, 'rgba(94,240,218,0.075)');
        g.addColorStop(1, 'rgba(94,240,218,0.015)');
        ctx.fillStyle = g;
        ctx.fillRect(x0, top, x1 - x0, height - top - 18);
        ctx.fillStyle = 'rgba(160,220,225,0.55)';
        ctx.font = '500 10px "IBM Plex Mono", monospace';
        ctx.fillText(s.label.toUpperCase(), x0 + 6, top + 14);
      }
      ctx.setLineDash([2, 4]);
      for (const g of gaps) {
        const xm = X((g.start + g.end) / 2);
        ctx.strokeStyle = 'rgba(160,220,225,0.18)';
        ctx.beginPath();
        ctx.moveTo(xm, top + 22);
        ctx.lineTo(xm, height - 26);
        ctx.stroke();
        if (!narrow) {
          ctx.fillStyle = 'rgba(200,225,230,0.62)';
          ctx.font = 'italic 300 13px Newsreader, Georgia, serif';
          const words = g.label.split(' ');
          const half = Math.ceil(words.length / 2);
          ctx.textAlign = 'center';
          ctx.fillText(words.slice(0, half).join(' '), xm, ySession - 4);
          ctx.fillText(words.slice(half).join(' '), xm, ySession + 12);
          ctx.textAlign = 'left';
        }
      }
      ctx.setLineDash([]);

      // Layer labels.
      if (!narrow) {
        ctx.font = '500 9.5px "IBM Plex Mono", monospace';
        const labels: [LayerId, string, number][] = [
          ['identity', 'IDENTITY', yIdentity],
          ['persistent', 'PERSISTENT STATE', yPersist],
          ['session', 'SESSION STATE', ySession],
          ['memory', 'MEMORY', yMemory[1]],
          ['trust', 'TRUST', yTrust],
        ];
        for (const [id, text, y] of labels) {
          ctx.fillStyle = layers[id] ? 'rgba(170,200,200,0.75)' : 'rgba(170,200,200,0.25)';
          ctx.fillText(text, 12, y + 3);
        }
      }

      const strand = (
        y: (f: number) => number,
        from: number,
        to: number,
        color: string,
        width_: number,
        alpha: number,
        dash?: number[],
      ) => {
        const segs: [number, number, number][] = [
          [from, Math.min(to, head), alpha],
          [Math.max(from, head), to, alpha * 0.16],
        ];
        ctx.lineWidth = width_;
        if (dash) ctx.setLineDash(dash);
        for (const [a, b, al] of segs) {
          if (b <= a) continue;
          ctx.strokeStyle = color.replace('ALPHA', al.toFixed(3));
          ctx.beginPath();
          const stepF = 3 / (width - L - R);
          for (let f = a; f <= b + 1e-9; f += stepF) {
            const ff = Math.min(f, b);
            if (f === a) ctx.moveTo(X(ff), y(ff));
            else ctx.lineTo(X(ff), y(ff));
          }
          ctx.stroke();
        }
        if (dash) ctx.setLineDash([]);
      };

      ctx.globalCompositeOperation = 'lighter';

      // Identity: the line that does not break.
      if (layers.identity) {
        const yI = (f: number) => yIdentity + Math.sin(f * 30 + T * 0.6) * 1.1;
        strand(yI, 0, 1, 'rgba(160,255,240,ALPHA)', 5, 0.07);
        strand(yI, 0, 1, 'rgba(232,255,251,ALPHA)', 1.4, 0.95);
      }

      // Persistent state: continues through gaps, calmer between sessions.
      const persistY = (k: number) => (f: number) => {
        const amp = 2.5 + sessionness(f) * 6;
        const drift = k === 0 ? -trustAt(f) * 14 : k === 2 ? -fatigueAt(f) * 22 : 0;
        return yPersist + (k - 1) * 13 + drift + wave(f * 7 + k, T * 0.5, k + 1) * amp;
      };
      if (layers.persistent) {
        for (let k = 0; k < 3; k++) {
          strand(persistY(k), 0, 1, 'rgba(124,199,255,ALPHA)', 1.3, 0.75);
        }
      }

      // Session state: seeded from persistent state at open, written back at close.
      if (layers.session) {
        for (const s of sessions) {
          for (let k = 0; k < 4; k++) {
            const y = (f: number) => {
              const env = smoothstep(s.start, s.start + 0.03, f) * (1 - smoothstep(s.end - 0.03, s.end, f));
              const base = persistY(k % 3)(f);
              const own = ySession + (k - 1.5) * 11 + wave(f * 14 + k * 2, T * 1.1, k + 4) * 9;
              return base + (own - base) * env;
            };
            strand(y, s.start, s.end, 'rgba(94,240,218,ALPHA)', 1.1, 0.85);
          }
        }
      }

      // Memory threads.
      if (layers.memory) {
        for (const th of threads) {
          const yL = yMemory[th.lane];
          const end = th.ends ?? 1;
          const lit = head >= th.born;
          // Formation link from the session band down to the memory lane.
          ctx.strokeStyle = `rgba(242,196,109,${lit ? 0.35 : 0.06})`;
          ctx.lineWidth = 1;
          ctx.setLineDash([2, 3]);
          ctx.beginPath();
          ctx.moveTo(X(th.born), ySession + 20);
          ctx.lineTo(X(th.born), yL);
          ctx.stroke();
          ctx.setLineDash([]);
          const y = (f: number) => yL + Math.sin(f * 50 + th.lane) * 0.8;
          strand(y, th.born, end, 'rgba(242,196,109,ALPHA)', 1.6, 0.95);
          if (th.endKind === 'superseded') {
            const yh = (f: number) => yL - 7 + Math.sin(f * 50) * 0.5;
            strand(yh, end, 1, 'rgba(242,196,109,ALPHA)', 1, 0.35, [3, 4]);
          }
          // Knot at birth.
          const kx = X(th.born);
          const glow = ctx.createRadialGradient(kx, yL, 0, kx, yL, 12);
          glow.addColorStop(0, `rgba(255,230,170,${lit ? 0.9 : 0.15})`);
          glow.addColorStop(1, 'rgba(242,196,109,0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(kx, yL, 12, 0, Math.PI * 2);
          ctx.fill();
          if (th.endKind === 'closed' && head >= end) {
            ctx.strokeStyle = 'rgba(242,196,109,0.8)';
            ctx.beginPath();
            ctx.arc(X(end), yL, 4, 0, Math.PI * 2);
            ctx.stroke();
          }
          if (lit && !narrow) {
            ctx.globalCompositeOperation = 'source-over';
            ctx.fillStyle = 'rgba(242,214,160,0.88)';
            ctx.font = '400 11px Inter, system-ui, sans-serif';
            ctx.fillText(th.label, kx + 8, yL - 6);
            ctx.globalCompositeOperation = 'lighter';
          }
        }
      }

      // Trust: rises only through conversations.
      if (layers.trust) {
        const y = (f: number) => yTrust - trustAt(f) * 26;
        strand(y, 0, 1, 'rgba(255,178,74,ALPHA)', 1.5, 0.85);
      }

      // Travelling light along identity and persistent strands, up to the playhead.
      if (!still) {
        for (let p = 0; p < 26; p++) {
          const f = ((T * 0.05 + p / 26) % 1) * head;
          const onIdentity = p % 3 === 0;
          if (onIdentity && !layers.identity) continue;
          if (!onIdentity && !layers.persistent) continue;
          const y = onIdentity ? yIdentity + Math.sin(f * 30 + T * 0.6) * 1.1 : persistY(p % 3)(f);
          const x = X(f);
          const r = ctx.createRadialGradient(x, y, 0, x, y, 6);
          r.addColorStop(0, 'rgba(230,255,250,0.85)');
          r.addColorStop(1, 'rgba(94,240,218,0)');
          ctx.fillStyle = r;
          ctx.beginPath();
          ctx.arc(x, y, 6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalCompositeOperation = 'source-over';

      // Playhead.
      const hx = X(head);
      const pg = ctx.createLinearGradient(0, top, 0, height);
      pg.addColorStop(0, 'rgba(180,255,243,0)');
      pg.addColorStop(0.2, 'rgba(180,255,243,0.65)');
      pg.addColorStop(1, 'rgba(180,255,243,0.1)');
      ctx.strokeStyle = pg;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(hx, top + 18);
      ctx.lineTo(hx, height - 14);
      ctx.stroke();

      // Step markers.
      const yMarks = height - 10;
      weaveSteps.forEach((s, i) => {
        const x = X(s.at);
        const on = i === step;
        ctx.fillStyle = on ? '#b4fff3' : s.at <= head ? 'rgba(160,220,225,0.6)' : 'rgba(160,220,225,0.22)';
        ctx.beginPath();
        ctx.moveTo(x, yMarks - (on ? 5 : 3.5));
        ctx.lineTo(x + (on ? 5 : 3.5), yMarks);
        ctx.lineTo(x, yMarks + (on ? 5 : 3.5));
        ctx.lineTo(x - (on ? 5 : 3.5), yMarks);
        ctx.closePath();
        ctx.fill();
      });
    },
    { animate: !still, redrawKey: `${step}-${JSON.stringify(layers)}` },
  );

  const onCanvasClick = (e: MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const narrow = rect.width < 640;
    const L = narrow ? 12 : 128;
    const f = (e.clientX - rect.left - L) / (rect.width - L - 18);
    go(nearestStep(f));
  };

  return (
    <section className="section" id="continuity" aria-labelledby="continuity-title">
      <div className="wrap">
        <SectionHead
          id="continuity-title"
          index="01 · Continuity"
          kicker={sections.continuity.kicker}
          title={sections.continuity.title}
          lede={sections.continuity.lede}
        />
        <div className="weave">
          <div className="weave-stage">
            <canvas
              ref={canvasRef}
              className="weave-canvas"
              role="img"
              aria-label="Synthetic timeline of four sessions separated by gaps. An identity line runs unbroken; persistent state continues through the gaps; session state appears only during conversations; memories form as threads that carry forward, one is corrected and one closes; trust rises slowly across conversations."
              onClick={onCanvasClick}
            />
            <div className="weave-hud" aria-hidden="true">
              <span>
                Reconstruction · step <strong>{String(step + 1).padStart(2, '0')}</strong> of{' '}
                {String(weaveSteps.length).padStart(2, '0')}
              </span>
              <span className="hud-right">Synthetic sessions · illustrative curves</span>
            </div>
          </div>

          <div className="weave-bottom">
            <div className="hud weave-readout" aria-live="polite">
              <p className="hud-label">
                Step {step + 1} of {weaveSteps.length}
              </p>
              <h3>{current.title}</h3>
              <p>{current.body}</p>
              <div className="mechanism-row">
                <span>Mechanism: {current.mechanism}</span>
                <span className="mech-status" data-status={current.status}>
                  {mechanismStatusLabel[current.status]}
                </span>
              </div>
            </div>

            <div className="weave-side">
              <div className="weave-controls">
                <button
                  type="button"
                  className="btn btn-icon"
                  onClick={() => go(step - 1)}
                  disabled={step === 0}
                  aria-label="Previous step"
                >
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.5" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="btn btn-icon"
                  onClick={() => {
                    if (step >= weaveSteps.length - 1) setStep(0);
                    setPlaying((p) => !p);
                  }}
                  aria-label={playing ? 'Pause' : 'Play through the steps'}
                  aria-pressed={playing}
                >
                  {playing ? (
                    <svg viewBox="0 0 16 16" aria-hidden="true">
                      <path d="M5 3v10M11 3v10" stroke="currentColor" strokeWidth="1.8" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 16 16" aria-hidden="true">
                      <path d="M5 3l8 5-8 5z" fill="currentColor" />
                    </svg>
                  )}
                </button>
                <button
                  type="button"
                  className="btn btn-icon"
                  onClick={() => go(step + 1)}
                  disabled={step === weaveSteps.length - 1}
                  aria-label="Next step"
                >
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.5" />
                  </svg>
                </button>
                <input
                  className="weave-range"
                  type="range"
                  min={0}
                  max={weaveSteps.length - 1}
                  step={1}
                  value={step}
                  onChange={(e) => go(Number(e.target.value))}
                  aria-label="Move through the timeline"
                  aria-valuetext={`Step ${step + 1}: ${current.title}`}
                />
                <span className="weave-count" aria-hidden="true">
                  {step + 1}/{weaveSteps.length}
                </span>
              </div>

              <ol className="step-list" aria-label="Steps">
                {weaveSteps.map((s, i) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => go(i)}
                      aria-current={i === step ? 'step' : undefined}
                      aria-label={`Step ${i + 1}: ${s.title}`}
                    >
                      {i + 1}
                    </button>
                  </li>
                ))}
              </ol>

              <fieldset className="weave-layers">
                <legend className="hud-label">Layers</legend>
                {layerMeta.map((l) => (
                  <label key={l.id} className="layer-toggle" style={{ ['--layer' as string]: l.color }}>
                    <input
                      type="checkbox"
                      checked={layers[l.id]}
                      onChange={(e) => setLayers((v) => ({ ...v, [l.id]: e.target.checked }))}
                    />
                    {l.label}
                  </label>
                ))}
              </fieldset>
              <div className="row">
                <ClaimTag kind="synthetic" />
                <ClaimTag kind="architecture" label="Real mechanism names" />
              </div>
            </div>
          </div>
          <p className="fineprint">{weaveDisclaimer}</p>
        </div>
      </div>
    </section>
  );
}
