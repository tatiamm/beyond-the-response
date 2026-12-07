import { useEffect, useRef, type RefObject } from 'react';

export interface FrameInfo {
  ctx: CanvasRenderingContext2D;
  /** CSS pixel size of the canvas. */
  width: number;
  height: number;
  /** Seconds since the loop started (frozen at a fixed value when motion is reduced). */
  time: number;
  /** Seconds since the previous frame (0 for static frames). */
  dt: number;
}

interface Options {
  /** Animate continuously. When false, a single frame is drawn on resize and on `redrawKey` changes. */
  animate: boolean;
  /** Change this value to force a redraw of a static frame. */
  redrawKey?: unknown;
  /** Upper bound on device pixel ratio, to keep older machines fast. */
  maxDpr?: number;
}

/**
 * Drives a 2D canvas: sizes it for the device pixel ratio, pauses when it is off screen or the
 * tab is hidden, and draws one static frame instead of animating when motion is reduced.
 * Silently does nothing where canvas is unavailable (tests, very old browsers).
 */
export function useCanvas(
  ref: RefObject<HTMLCanvasElement | null>,
  draw: (frame: FrameInfo) => void,
  { animate, redrawKey, maxDpr = 2 }: Options,
): void {
  const drawRef = useRef(draw);
  drawRef.current = draw;
  const animateRef = useRef(animate);
  animateRef.current = animate;
  const redrawRef = useRef<() => void>(() => {});

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      ctx = null;
    }
    if (!ctx) return;
    const context = ctx;

    let width = 0;
    let height = 0;
    let raf = 0;
    let visible = true;
    let last = 0;
    let elapsed = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const frame = (dt: number) => {
      context.clearRect(0, 0, width, height);
      drawRef.current({ ctx: context, width, height, time: elapsed, dt });
    };

    const loop = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      elapsed += dt;
      frame(dt);
      raf = requestAnimationFrame(loop);
    };

    const start = () => {
      if (raf || !animateRef.current || !visible || document.hidden) return;
      last = 0;
      raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };

    redrawRef.current = () => {
      if (!animateRef.current) frame(0);
      else start();
    };

    resize();
    frame(0);
    start();

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            resize();
            frame(0);
          })
        : null;
    ro?.observe(canvas);

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver((entries) => {
            // Use the latest entry: several can arrive together when the page is busy.
            visible = entries[entries.length - 1].isIntersecting;
            if (visible) start();
            else stop();
          })
        : null;
    io?.observe(canvas);

    const onVisibility = () => (document.hidden ? stop() : start());
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      stop();
      ro?.disconnect();
      io?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [ref, maxDpr]);

  // Switch between animated and static without rebuilding the canvas.
  useEffect(() => {
    redrawRef.current();
  }, [animate, redrawKey]);
}

/** Smoothly approach a target; frame-rate independent. */
export function approach(current: number, target: number, dt: number, rate = 6): number {
  return current + (target - current) * (1 - Math.exp(-rate * dt));
}
