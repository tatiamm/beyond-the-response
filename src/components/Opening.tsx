import { useEffect, useRef, useState } from 'react';
import { opening } from '../content/site';
import { useCanvas } from '../lib/canvas';
import { seeded } from '../lib/rng';

const DURATION_MS = 6400;

interface Props {
  /** Reduced motion: show everything at once and wait for the visitor. */
  still: boolean;
  onClose: () => void;
}

/**
 * Optional cinematic opening: scattered points of light gather into one continuous thread.
 * Skippable at once (button or Escape), never stored, and static when motion is reduced.
 */
export function Opening({ still, onClose }: Props) {
  const [leaving, setLeaving] = useState(false);
  const skipRef = useRef<HTMLButtonElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const closedRef = useRef(false);

  const close = () => {
    if (closedRef.current) return;
    closedRef.current = true;
    setLeaving(true);
    window.setTimeout(onClose, still ? 0 : 650);
  };

  useEffect(() => {
    skipRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      // Modal: the skip button is the only control, so Tab and Shift+Tab stay on it.
      if (e.key === 'Tab') {
        e.preventDefault();
        skipRef.current?.focus({ preventScroll: true });
      }
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const timer = still ? 0 : window.setTimeout(close, DURATION_MS);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  useCanvas(
    canvasRef,
    ({ ctx, width, height, time }) => {
      const rand = seeded(11);
      const n = width < 700 ? 140 : 260;
      const cy = height * 0.5;
      const t = still ? 1 : Math.min(1, Math.max(0, (time - 0.3) / 3.2));
      const ease = 1 - Math.pow(1 - t, 3);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < n; i++) {
        const sx = rand() * width;
        const sy = rand() * height;
        const tx = (i / n) * width;
        const ty = cy + Math.sin(i * 0.21 + time * 0.8) * 10 * (1 - ease * 0.7) + (rand() - 0.5) * 6;
        const x = sx + (tx - sx) * ease;
        const y = sy + (ty - sy) * ease;
        const a = 0.25 + 0.55 * rand();
        ctx.fillStyle = `rgba(150, 255, 236, ${a})`;
        ctx.beginPath();
        ctx.arc(x, y, 0.6 + rand() * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      if (ease > 0.6) {
        const k = (ease - 0.6) / 0.4;
        const g = ctx.createLinearGradient(0, 0, width, 0);
        g.addColorStop(0, 'rgba(94,240,218,0)');
        g.addColorStop(0.5, `rgba(180,255,243,${0.55 * k})`);
        g.addColorStop(1, 'rgba(94,240,218,0)');
        ctx.strokeStyle = g;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (let x = 0; x <= width; x += 6) {
          const y = cy + Math.sin(x * 0.012 + time * 0.9) * 3;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
    },
    { animate: !still },
  );

  return (
    <div
      className={`opening ${leaving ? 'is-leaving' : ''}`}
      data-static={still ? 'true' : 'false'}
      role="dialog"
      aria-modal="true"
      aria-label="Opening sequence"
    >
      <canvas ref={canvasRef} aria-hidden="true" />
      <div className="opening-text">
        {opening.lines.map((line) => (
          <p key={line} className="opening-line">
            {line}
          </p>
        ))}
        <p className="opening-question">{opening.question}</p>
      </div>
      <div className="opening-controls">
        <button ref={skipRef} type="button" className="btn" onClick={close}>
          {still ? 'Enter the site' : 'Skip opening'}
          <span className="visually-hidden"> (Escape)</span>
        </button>
      </div>
    </div>
  );
}
