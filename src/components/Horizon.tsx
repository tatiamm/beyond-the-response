import { useRef } from 'react';
import { hypotheses, hypothesesIntro, openQuestions } from '../content/horizon';
import {
  authorship,
  methodPrinciples,
  notClaimed,
  sections,
  verificationNote,
} from '../content/site';
import { deploymentLabel, implementationLabel, validationLabel } from '../content/types';
import { useCanvas } from '../lib/canvas';
import { seeded } from '../lib/rng';
import { ClaimTag, Reveal, SectionHead } from './Marks';

/** Dusk sky: sparse stars above, a slow drift of embers near the horizon line. */
function Sky({ still }: { still: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useCanvas(
    ref,
    ({ ctx, width, height, time }) => {
      const rand = seeded(23);
      const stars = Math.round((width * height) / 9000);
      for (let i = 0; i < stars; i++) {
        const x = rand() * width;
        const y = rand() * height * 0.7;
        const tw = still ? 1 : 0.65 + 0.35 * Math.sin(time * (0.6 + rand()) + i);
        const a = (0.15 + rand() * 0.6) * tw * (1 - y / (height * 0.8));
        ctx.fillStyle = `rgba(255, 240, 230, ${Math.max(0, a)})`;
        ctx.beginPath();
        ctx.arc(x, y, rand() * 1.1 + 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
      const embers = width < 700 ? 24 : 48;
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < embers; i++) {
        const bx = rand() * width;
        const speed = 6 + rand() * 10;
        const life = height * 0.45;
        const y = height - ((rand() * life + (still ? 0 : time * speed)) % life);
        const x = bx + Math.sin(time * 0.3 + i) * 12;
        const a = 0.5 * (1 - (height - y) / life);
        const g = ctx.createRadialGradient(x, y, 0, x, y, 6);
        g.addColorStop(0, `rgba(255, 214, 170, ${a})`);
        g.addColorStop(1, 'rgba(255, 179, 110, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    },
    { animate: !still, maxDpr: 1.5 },
  );
  return <canvas ref={ref} className="horizon-sky" aria-hidden="true" />;
}

export function Horizon({ still }: { still: boolean }) {
  const copy = sections.horizon;
  return (
    <section className="section horizon" id="horizon" aria-labelledby="horizon-title">
      <Sky still={still} />
      <div className="wrap">
        <SectionHead index="07 · Horizon" kicker={copy.kicker} title={copy.title} lede={copy.lede} id="horizon-title" />
        <p className="hypo-intro">
          <ClaimTag kind="speculative" /> {hypothesesIntro}
        </p>
        <ol className="hypotheses">
          {hypotheses.map((h, i) => (
            <li key={h.id} className="hypo">
              <span className="orb" aria-hidden="true" />
              <span className="n">Hypothesis 0{i + 1}</span>
              <h3>{h.title}</h3>
              <p>{h.statement}</p>
              <p className="q">{h.question}</p>
            </li>
          ))}
        </ol>
        <Reveal>
          <ul className="questions" aria-label="Open questions">
            {openQuestions.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ul>
        </Reveal>
        <p className="horizon-close">Every conversation ends. The question of what remains does not.</p>
      </div>
    </section>
  );
}

export function Method() {
  const vocab = [
    { title: 'Implementation', labels: implementationLabel },
    { title: 'Activation (as the code shows it)', labels: deploymentLabel },
    { title: 'Validation', labels: validationLabel },
  ];
  return (
    <section className="section method" id="method" aria-labelledby="method-title">
      <div className="wrap">
        <SectionHead
          index="08 · Method"
          kicker="Method"
          title="How this research is done"
          lede="The materials on this page are a promise: a recorded figure stays recorded, an illustration stays an illustration, and what is not built is never shown as running."
          id="method-title"
        />
        <div className="method-grid">
          <div>
            <h3>Authorship</h3>
            <blockquote className="authorship">{authorship}</blockquote>
            <h3>Principles</h3>
            <ol className="principles">
              {methodPrinciples.map((p) => (
                <li key={p.title}>
                  <span>
                    <b>{p.title}</b>
                    <span>{p.text}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <div>
            <h3>Not claimed</h3>
            <ul className="not-claimed">
              {notClaimed.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
            <p className="verification">{verificationNote}</p>
          </div>
        </div>
        <div className="vocab">
          {vocab.map((v) => (
            <div key={v.title}>
              <h3>{v.title}</h3>
              <ul className="vocab-list">
                {Object.values(v.labels).map((label) => (
                  <li key={label}>{label}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
