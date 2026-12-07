import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { PREVIEW } from '../../content/site';
import { landmarkPositions } from '../../content/presence';
import { createImageDecoder, FrameStore, warmFrames, type FrameStoreStatus } from '../../lib/frameStore';
import { FRAME_COUNT, frameIndex, framePosition, LAST_FRAME } from '../../lib/presence';

/** The 132 frames, in order. Vite emits each as a hashed file (inlined only in the standalone preview). */
export const frameUrls: readonly string[] = Object.entries(
  import.meta.glob<string>('../../assets/presence/frames/*.webp', { eager: true, query: '?url', import: 'default' }),
)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([, url]) => url);

/** Landmarks plus a coarse grid stay decoded, so a fast scrub always has a close neighbour. */
const GRID = 16;
const pinnedFrames = [
  ...landmarkPositions.map((p) => Math.round(framePosition(p))),
  ...Array.from({ length: Math.floor(LAST_FRAME / GRID) + 1 }, (_v, i) => i * GRID),
];
/** Download order for warming the browser cache: landmarks first, then the sequence. */
const warmOrder = [...pinnedFrames, ...Array.from({ length: FRAME_COUNT }, (_v, i) => i)];

const FULL = { width: 720, height: 960 };
const SMALL = { width: 540, height: 720 };

export interface PresenceFrames {
  /** Canvas pixel size: the frames' own size, or a lighter decode on narrow screens. */
  width: number;
  height: number;
  /** 'idle' until the section comes near the viewport. */
  status: FrameStoreStatus | 'idle';
  /** The frame actually on the canvas (0-based), or null before the first one is drawn. */
  rendered: number | null;
}

/**
 * Draws the frame sequence for a continuous position onto a canvas. Frames load only once
 * `active` is true (the section is near the viewport). The canvas is redrawn when the position
 * changes or when a frame it is waiting for arrives; nothing runs while idle.
 */
export function usePresenceFrames(canvasRef: RefObject<HTMLCanvasElement | null>, pos: number, active: boolean): PresenceFrames {
  const [small] = useState(
    () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 700px)').matches,
  );
  const size = small ? SMALL : FULL;
  const storeRef = useRef<FrameStore | null>(null);
  const posRef = useRef(pos);
  posRef.current = pos;
  const renderedRef = useRef<number | null>(null);
  const [rendered, setRendered] = useState<number | null>(null);
  const [status, setStatus] = useState<FrameStoreStatus | 'idle'>('idle');

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const store = storeRef.current;
    if (!canvas || !store) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const f = framePosition(posRef.current);
    const i0 = Math.floor(f);
    const i1 = Math.min(i0 + 1, LAST_FRAME);
    const t = f - i0;
    const a = store.get(i0);
    const b = i1 !== i0 ? store.get(i1) : undefined;
    let shown: number | null = null;
    ctx.globalAlpha = 1;
    if (a && b && t > 0.02) {
      // Both neighbours ready: blend them for sub-frame smoothness.
      ctx.drawImage(a, 0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = t;
      ctx.drawImage(b, 0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = 1;
      shown = t >= 0.5 ? i1 : i0;
    } else {
      // Otherwise the closest ready frame stands in until the exact one arrives.
      const near = store.nearest(t >= 0.5 && b ? i1 : frameIndex(posRef.current));
      if (near) {
        ctx.drawImage(near.image, 0, 0, canvas.width, canvas.height);
        shown = near.index;
      }
    }
    if (shown !== null && shown !== renderedRef.current) {
      renderedRef.current = shown;
      setRendered(shown);
    }
    if (PREVIEW) {
      // Owner-review and test builds only: expose the frame bookkeeping for the browser tests.
      const s = store.stats();
      canvas.dataset.requestedFrame = String(frameIndex(posRef.current));
      canvas.dataset.renderedFrame = String(shown ?? '');
      canvas.dataset.cached = String(s.cached + s.pinned);
      canvas.dataset.decoded = String(s.decoded);
    }
  }, [canvasRef]);

  // Start loading when the section approaches; release everything on unmount.
  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas?.getContext('2d') ?? null;
    } catch {
      ctx = null;
    }
    if (!canvas || !ctx || !frameUrls.length) return;
    const store = new FrameStore({
      urls: frameUrls,
      decode: createImageDecoder(small ? SMALL : undefined),
      cacheSize: small ? 14 : 18,
      pinned: pinnedFrames,
      concurrency: small ? 2 : 3,
      radius: small ? 8 : 10,
    });
    storeRef.current = store;
    const unsubscribe = store.subscribe((index) => {
      setStatus(store.status());
      const f = framePosition(posRef.current);
      const i0 = Math.floor(f);
      // Redraw if the arriving frame is one we want, or if a stand-in is on screen.
      if (index === i0 || index === i0 + 1 || renderedRef.current !== frameIndex(posRef.current)) draw();
    });
    store.setPosition(framePosition(posRef.current));
    const stopWarming = warmFrames(frameUrls, warmOrder);
    setStatus(store.status());
    return () => {
      unsubscribe();
      stopWarming();
      store.dispose();
      storeRef.current = null;
    };
  }, [active, canvasRef, draw, small]);

  useEffect(() => {
    storeRef.current?.setPosition(framePosition(pos));
    draw();
  }, [pos, draw]);

  return { width: size.width, height: size.height, status, rendered };
}
