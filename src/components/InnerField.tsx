import { useRef, useState } from 'react';
import {
  applyExperience,
  band,
  describeTendencies,
  experiences,
  fieldDims,
  fieldDisclaimer,
  initialField,
  readinessOf,
  type Experience,
  type FieldDim,
  type FieldState,
} from '../content/innerField';
import { sections } from '../content/site';
import { approach, useCanvas } from '../lib/canvas';
import { ClaimTag, SectionHead } from './Marks';

/** Where each illustrative dimension rises from the terrain (x across, z into the distance). */
const peaks: Record<FieldDim, { x: number; z: number }> = {
  trust: { x: -0.58, z: 0.5 },
  fatigue: { x: 0.6, z: 0.62 },
  pressure: { x: 0.12, z: 0.28 },
  pull: { x: -0.12, z: 0.8 },
  readiness: { x: 0.36, z: 0.04 },
};

const hueOf = Object.fromEntries(fieldDims.map((d) => [d.id, d.hue])) as Record<FieldDim, number>;
const labelOf = Object.fromEntries(fieldDims.map((d) => [d.id, d.label])) as Record<FieldDim, string>;
const dimIds = fieldDims.map((d) => d.id);

type Values = Record<FieldDim, number>;
const withReadiness = (s: FieldState): Values => ({ ...s, readiness: readinessOf(s) });

interface Ripple {
  id: number;
  x: number;
  z: number;
}

const COLS = 56;
const ROWS = 26;
const SIGMA2 = 2 * 0.2 * 0.2;

function dominantDim(e: Experience): FieldDim {
  let best: FieldDim = 'pull';
  let max = 0;
  for (const [k, v] of Object.entries(e.effect)) {
    if (Math.abs(v ?? 0) > max) {
      max = Math.abs(v ?? 0);
      best = k as FieldDim;
    }
  }
  return best;
}

function FieldCanvas({ values, ripples, still }: { values: Values; ripples: Ripple[]; still: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const shown = useRef<Values>({ ...values });
  const target = useRef<Values>(values);
  target.current = values;
  const ripplesRef = useRef(ripples);
  ripplesRef.current = ripples;
  /** Ripple start times on the canvas clock, stamped the first frame each ripple is seen. */
  const starts = useRef(new Map<number, number>());

  useCanvas(
    ref,
    ({ ctx, width, height, time, dt }) => {
      const t = target.current;
      for (const k of dimIds) {
        shown.current[k] = still || dt === 0 ? t[k] : approach(shown.current[k], t[k], dt, 2.4);
      }
      const v = shown.current;
      const horizon = height * 0.1;
      const base = height * 0.96;
      const spread = width < 600 ? 0.66 : 0.56;
      const project = (x: number, y: number, z: number) => {
        const p = 1 / (1 + z * 1.9);
        return [width / 2 + x * width * spread * p, horizon + (base - horizon) * p - y * height * 0.6 * p] as const;
      };

      const liveRipples: { x: number; z: number; age: number }[] = [];
      if (!still) {
        for (const r of ripplesRef.current) {
          if (!starts.current.has(r.id)) starts.current.set(r.id, time);
          const age = time - (starts.current.get(r.id) ?? time);
          if (age < 2.8) liveRipples.push({ x: r.x, z: r.z, age });
        }
      }

      // Height and dominant dimension at each vertex.
      const H: number[] = new Array(COLS * ROWS);
      const D: number[] = new Array(COLS * ROWS);
      for (let j = 0; j < ROWS; j++) {
        const z = j / (ROWS - 1);
        for (let i = 0; i < COLS; i++) {
          const x = (i / (COLS - 1)) * 2 - 1;
          let h = 0;
          let best = 0;
          let bestK = -1;
          dimIds.forEach((k, idx) => {
            const p = peaks[k];
            const dx = x - p.x;
            const dz = (z - p.z) * 1.3;
            const g = Math.exp(-(dx * dx + dz * dz) / SIGMA2) * (0.08 + v[k] * 0.62);
            h += g;
            if (g > best) {
              best = g;
              bestK = idx;
            }
          });
          if (!still) h += Math.sin(x * 5 + time * 0.7) * Math.cos(z * 6 - time * 0.5) * 0.012;
          for (const r of liveRipples) {
            const age = r.age;
            const d = Math.hypot(x - r.x, (z - r.z) * 1.3);
            const front = age * 0.75;
            h += Math.exp(-((d - front) ** 2) / 0.006) * 0.09 * (1 - age / 2.8);
          }
          H[j * COLS + i] = h;
          D[j * COLS + i] = best > 0.05 ? bestK : -1;
        }
      }

      // Batch segments by (dimension, brightness) for a handful of strokes per frame.
      const groups = new Map<string, number[]>();
      const push = (a: number, b: number) => {
        const k = D[a] === D[b] ? D[a] : -1;
        const hAvg = (H[a] + H[b]) / 2;
        const lvl = hAvg > 0.35 ? 2 : hAvg > 0.14 ? 1 : 0;
        const key = `${k}:${lvl}`;
        let arr = groups.get(key);
        if (!arr) groups.set(key, (arr = []));
        arr.push(a, b);
      };
      for (let j = 0; j < ROWS; j++) {
        for (let i = 0; i < COLS; i++) {
          const a = j * COLS + i;
          if (i < COLS - 1) push(a, a + 1);
          if (j < ROWS - 1) push(a, a + COLS);
        }
      }
      const P: (readonly [number, number])[] = new Array(COLS * ROWS);
      for (let j = 0; j < ROWS; j++) {
        const z = j / (ROWS - 1);
        for (let i = 0; i < COLS; i++) {
          const x = (i / (COLS - 1)) * 2 - 1;
          P[j * COLS + i] = project(x, H[j * COLS + i], z);
        }
      }
      ctx.lineWidth = 1;
      ctx.globalCompositeOperation = 'lighter';
      for (const [key, segs] of groups) {
        const [kStr, lStr] = key.split(':');
        const k = Number(kStr);
        const lvl = Number(lStr);
        const alpha = [0.16, 0.34, 0.62][lvl];
        ctx.strokeStyle =
          k < 0 ? `rgba(120, 200, 200, ${alpha * 0.8})` : `hsla(${hueOf[dimIds[k]]}, 85%, 66%, ${alpha})`;
        ctx.beginPath();
        for (let s = 0; s < segs.length; s += 2) {
          const a = P[segs[s]];
          const b = P[segs[s + 1]];
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
        }
        ctx.stroke();
      }

      // Glowing summit marks and labels.
      ctx.font = `500 ${width < 600 ? 10 : 11}px "IBM Plex Mono", ui-monospace, monospace`;
      ctx.textAlign = 'center';
      for (const k of dimIds) {
        const p = peaks[k];
        const h = 0.08 + v[k] * 0.62;
        const [sx, sy] = project(p.x, h, p.z);
        const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, 16);
        g.addColorStop(0, `hsla(${hueOf[k]}, 95%, 80%, 0.95)`);
        g.addColorStop(1, `hsla(${hueOf[k]}, 95%, 60%, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(sx, sy, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `hsla(${hueOf[k]}, 90%, 78%, 0.95)`;
        ctx.fillText(labelOf[k].toUpperCase(), sx, sy - 14);
      }
      ctx.globalCompositeOperation = 'source-over';
    },
    { animate: !still, redrawKey: JSON.stringify(values) + ripples.length },
  );

  return <canvas ref={ref} className="field-canvas" aria-hidden="true" />;
}

const bandWord = { low: 'Low', mid: 'Moderate', high: 'High' };

export function InnerField({ still }: { still: boolean }) {
  const [state, setState] = useState<FieldState>(initialField);
  const [log, setLog] = useState<string[]>([]);
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const nextId = useRef(1);
  const copy = sections.field;

  const values = withReadiness(state);
  const tendencies = describeTendencies(state);

  const introduce = (e: Experience) => {
    setState((s) => applyExperience(s, e));
    setLog((l) => [e.label, ...l].slice(0, 6));
    const k = e.passesTime ? 'readiness' : dominantDim(e);
    const p = e.passesTime ? { x: 0, z: 0.5 } : peaks[k];
    const id = nextId.current++;
    setRipples((r) => [...r.slice(-4), { id, x: p.x, z: p.z }]);
  };

  const reset = () => {
    setState(initialField);
    setLog([]);
    setRipples([]);
  };

  return (
    <section className="section" id="field" aria-labelledby="field-title">
      <div className="wrap">
        <SectionHead index="04 · Inner Field" kicker={copy.kicker} title={copy.title} lede={copy.lede} id="field-title" />
        <div className="field-grid">
          <div>
            <div className="field-stage">
              <FieldCanvas values={values} ripples={ripples} still={still} />
              <div className="field-badge">
                <ClaimTag kind="synthetic" />
              </div>
            </div>
            <div className="experiences" role="group" aria-label="Introduce an experience">
              {experiences.map((e) => (
                <button
                  key={e.id}
                  type="button"
                  className="exp-btn"
                  data-time={e.passesTime ? 'true' : 'false'}
                  onClick={() => introduce(e)}
                >
                  <span className="exp-label">{e.label}</span>
                  <span className="exp-desc">{e.description}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="field-readout hud">
            <p className="hud-label">Illustrative tendencies</p>
            <ul className="bars" aria-label="Illustrative field values">
              {fieldDims.map((d) => {
                const v = values[d.id];
                return (
                  <li key={d.id} className="bar" title={d.description}>
                    <span>{d.label}</span>
                    <span className="bar-track" aria-hidden="true">
                      <span
                        className="bar-fill"
                        style={{ width: `${Math.round(v * 100)}%`, ['--h' as string]: d.hue, display: 'block' }}
                      />
                    </span>
                    <span className="bar-band">{bandWord[band(v)]}</span>
                  </li>
                );
              })}
            </ul>
            <div aria-live="polite">
              <p className="hud-label">What would tend to change</p>
              <ul className="tendencies">
                {tendencies.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
            {log.length > 0 && (
              <div>
                <p className="hud-label">Introduced, most recent first</p>
                <ol className="exp-log">
                  {log.map((l, i) => (
                    <li key={`${l}-${i}`}>{l}</li>
                  ))}
                </ol>
              </div>
            )}
            <div>
              <button type="button" className="btn btn-sm" onClick={reset}>
                Reset the field
              </button>
            </div>
            <p className="caveat">{fieldDisclaimer}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
