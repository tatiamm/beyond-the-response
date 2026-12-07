import { useRef } from 'react';
import { hero, journeys, materials } from '../content/site';
import { useCanvas } from '../lib/canvas';
import { seeded, wave } from '../lib/rng';
import { ClaimTag } from './Marks';

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Many separate strands gather into one continuous thread: the site's question, drawn. */
function HeroField({ still }: { still: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useCanvas(
    ref,
    ({ ctx, width, height, time }) => {
      const rand = seeded(3);
      const narrow = width < 900;
      const x0 = narrow ? -10 : width * 0.3;
      const xk = narrow ? width * 0.72 : width * 0.78;
      const cy = narrow ? 46 : Math.min(height * 0.36, 400);
      const spreadMax = narrow ? 80 : Math.min(height, 860) * 0.9;
      const count = narrow ? 22 : 56;
      const step = narrow ? 8 : 6;
      const strands = Array.from({ length: count }, () => ({
        spread: (rand() - 0.5) * spreadMax,
        seed: rand() * 10,
        warm: rand() < 0.09,
        alpha: 0.08 + rand() * 0.2,
        width: 0.6 + rand() * 0.9,
      }));
      const yAt = (i: number, x: number) => {
        const st = strands[i];
        const f = Math.min(1, Math.max(0, (x - x0) / (xk - x0)));
        const s = smooth(0, 1, f);
        const free = 1 - s;
        return (
          cy +
          st.spread * (1 - s) +
          wave(f * 4 + i * 0.13, time * 0.3, st.seed) * 28 * free +
          Math.sin(x * 0.03 + i + time * 1.2) * 1.2 * s
        );
      };
      ctx.globalCompositeOperation = 'lighter';
      strands.forEach((st, i) => {
        const rgb = st.warm ? '242,196,109' : '94,240,218';
        const g = ctx.createLinearGradient(x0, 0, width, 0);
        g.addColorStop(0, `rgba(${rgb},0)`);
        g.addColorStop(0.2, `rgba(${rgb},${st.alpha})`);
        g.addColorStop(1, `rgba(${rgb},${st.alpha * 0.6})`);
        ctx.strokeStyle = g;
        ctx.lineWidth = st.width;
        ctx.beginPath();
        for (let x = x0; x <= width + step; x += step) {
          const y = yAt(i, x);
          if (x === x0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });
      // The continuous line itself.
      const tx = xk - (xk - x0) * 0.12;
      const g = ctx.createLinearGradient(tx, 0, width, 0);
      g.addColorStop(0, 'rgba(180,255,243,0)');
      g.addColorStop(0.25, 'rgba(180,255,243,0.65)');
      g.addColorStop(1, 'rgba(180,255,243,0.25)');
      ctx.strokeStyle = g;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let x = tx; x <= width; x += 4) {
        const y = cy + Math.sin(x * 0.03 + time * 1.2) * 1.2;
        if (x === tx) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      // Points of light travel along the strands and gather into the thread.
      const lights = still ? 10 : narrow ? 10 : 22;
      for (let p = 0; p < lights; p++) {
        const i = (p * 7) % count;
        const progress = still ? (p + 0.5) / lights : (time * 0.045 + p / lights) % 1;
        const x = x0 + progress * (width - x0);
        const y = yAt(i, x);
        const fade = smooth(0, 0.15, progress) * (1 - smooth(0.92, 1, progress));
        const r = ctx.createRadialGradient(x, y, 0, x, y, 9);
        r.addColorStop(0, `rgba(220,255,250,${0.9 * fade})`);
        r.addColorStop(1, 'rgba(94,240,218,0)');
        ctx.fillStyle = r;
        ctx.beginPath();
        ctx.arc(x, y, 9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    },
    { animate: !still },
  );
  return <canvas ref={ref} className="hero-canvas" aria-hidden="true" />;
}

export function Hero({ still, onReplay }: { still: boolean; onReplay: () => void }) {
  return (
    <section className="hero" aria-labelledby="hero-title" id="top">
      <HeroField still={still} />
      <div className="hero-inner wrap">
        <p className="hero-eyebrow">{hero.eyebrow}</p>
        <h1 className="hero-title" id="hero-title" tabIndex={-1}>
          What makes intelligence <em>continuous?</em>
        </h1>
        <p className="hero-subtitle">{hero.subtitle}</p>
        <p className="hero-engine">
          <strong>Elyon Engine</strong> is my experimental cognitive architecture and research environment.
        </p>
        <div className="hero-actions">
          <a className="btn btn-primary" href="#continuity">
            Enter the Continuity Weave
          </a>
        </div>
        <div className="hero-journeys">
          <ul aria-label="Other ways in">
            {journeys.map((j) => (
              <li key={j.href}>
                <a href={j.href}>
                  <span className="journey-label">{j.label}</span>
                  <span className="journey-hint">{j.hint}</span>
                </a>
              </li>
            ))}
          </ul>
          <button type="button" className="hero-replay" onClick={onReplay}>
            Replay opening
          </button>
        </div>
        {/* The philosophy follows the actions, so the primary action stays above the fold on laptop screens. */}
        <p className="hero-philosophy">{hero.philosophy}</p>
        <ul className="interests" aria-label="Research interests">
          {hero.interests.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>

        <div className="legend" role="group" aria-labelledby="legend-title">
          <p className="legend-title" id="legend-title">
            How to read this page · five materials, one rule: the lighter the surface, the more it is on record
          </p>
          {materials.map((m) => (
            <div key={m.kind} className="legend-item">
              <div className="swatch" data-kind={m.kind} aria-hidden="true" />
              <span className="legend-name">{m.name}</span>
              <ClaimTag kind={m.kind} />
              <p>{m.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
