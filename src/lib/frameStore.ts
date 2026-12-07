/**
 * Decoded-frame store for an image sequence drawn to a canvas.
 *
 * - Frames are decoded on demand around the visitor's position, nearest first and leaning in the
 *   direction of travel, with a fixed number of decodes in flight.
 * - Decoded frames live in a bounded least-recently-used cache. A few keyframes stay pinned so a
 *   fast scrub always has a close neighbour to show. Evicted bitmaps are closed at once.
 * - When the position moves on, queued work that is no longer wanted is dropped, and a decode that
 *   finishes far from the current position is discarded instead of displacing useful frames.
 * - A frame that fails to decode is retried once, then skipped: its neighbours stand in for it.
 * - `dispose()` releases everything; late decodes are closed as they arrive.
 *
 * The store knows nothing about React or the DOM; decoding is injected, so it can be tested.
 */

/** Anything `drawImage` accepts that the store can hold. ImageBitmaps expose `close()`. */
export type FrameImage = CanvasImageSource & { close?: () => void };

export type FrameDecoder = (url: string, index: number) => Promise<FrameImage>;

export interface FrameStoreOptions {
  urls: readonly string[];
  decode: FrameDecoder;
  /** Least-recently-used capacity, not counting pinned frames. */
  cacheSize: number;
  /** Frames kept decoded once loaded (for example the landmarks and a coarse grid). */
  pinned?: readonly number[];
  /** Decodes in flight at once. */
  concurrency?: number;
  /** Frames to prepare on each side of the position. */
  radius?: number;
  /** Failed attempts before a frame is skipped for good. */
  maxAttempts?: number;
}

export type FrameStoreStatus = 'loading' | 'ready' | 'error';

export interface FrameStoreStats {
  cached: number;
  pinned: number;
  inFlight: number;
  queued: number;
  failed: number;
  decoded: number;
  discarded: number;
}

export class FrameStore {
  private readonly urls: readonly string[];
  private readonly decode: FrameDecoder;
  private readonly cacheSize: number;
  private readonly pinnedSet: Set<number>;
  private readonly pinnedOrder: number[];
  private readonly concurrency: number;
  private readonly radius: number;
  private readonly maxAttempts: number;

  /** Non-pinned frames, in least- to most-recently-used order. */
  private readonly lru = new Map<number, FrameImage>();
  private readonly pinnedCache = new Map<number, FrameImage>();
  private readonly inFlight = new Set<number>();
  private readonly attempts = new Map<number, number>();
  private queue: number[] = [];
  private position = 0;
  private direction = 0;
  private disposed = false;
  private decodedCount = 0;
  private discardedCount = 0;
  private readonly listeners = new Set<(index: number) => void>();

  constructor(options: FrameStoreOptions) {
    this.urls = options.urls;
    this.decode = options.decode;
    this.cacheSize = Math.max(2, options.cacheSize);
    this.pinnedOrder = [...new Set(options.pinned ?? [])].filter((i) => i >= 0 && i < this.urls.length);
    this.pinnedSet = new Set(this.pinnedOrder);
    this.concurrency = Math.max(1, options.concurrency ?? 3);
    this.radius = Math.max(1, options.radius ?? 10);
    this.maxAttempts = Math.max(1, options.maxAttempts ?? 2);
  }

  get size(): number {
    return this.urls.length;
  }

  /** Called with the frame index whenever a frame becomes available or fails for good. */
  subscribe(listener: (index: number) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Move the position of interest (a fractional frame index) and reschedule decoding. */
  setPosition(position: number): void {
    if (this.disposed) return;
    const p = Math.min(this.urls.length - 1, Math.max(0, position));
    if (p !== this.position) this.direction = Math.sign(p - this.position);
    this.position = p;
    this.queue = this.plan();
    this.pump();
  }

  /** The decoded frame at `index`, if it is ready. Marks it as recently used. */
  get(index: number): FrameImage | undefined {
    const pinned = this.pinnedCache.get(index);
    if (pinned) return pinned;
    const image = this.lru.get(index);
    if (image) {
      this.lru.delete(index);
      this.lru.set(index, image);
    }
    return image;
  }

  /** The exact frame if ready, otherwise the closest ready frame (earlier frame on ties). */
  nearest(index: number): { index: number; image: FrameImage } | null {
    const exact = this.get(index);
    if (exact) return { index, image: exact };
    let best = -1;
    let bestDistance = Infinity;
    const consider = (i: number) => {
      const d = Math.abs(i - index);
      if (d < bestDistance || (d === bestDistance && i < best)) {
        best = i;
        bestDistance = d;
      }
    };
    this.pinnedCache.forEach((_v, i) => consider(i));
    this.lru.forEach((_v, i) => consider(i));
    if (best < 0) return null;
    return { index: best, image: this.get(best)! };
  }

  /** Whether a frame has failed for good. */
  isFailed(index: number): boolean {
    return (this.attempts.get(index) ?? 0) >= this.maxAttempts;
  }

  status(): FrameStoreStatus {
    if (this.pinnedCache.size + this.lru.size > 0) return 'ready';
    // Nothing decoded: report an error once the frames we asked for first have all failed.
    const wanted = [Math.round(this.position), ...this.pinnedOrder];
    const tried = wanted.filter((i) => i >= 0 && i < this.urls.length);
    if (tried.length && tried.every((i) => this.isFailed(i))) return 'error';
    return 'loading';
  }

  stats(): FrameStoreStats {
    let failed = 0;
    this.attempts.forEach((n) => {
      if (n >= this.maxAttempts) failed++;
    });
    return {
      cached: this.lru.size,
      pinned: this.pinnedCache.size,
      inFlight: this.inFlight.size,
      queued: this.queue.length,
      failed,
      decoded: this.decodedCount,
      discarded: this.discardedCount,
    };
  }

  /** Release every decoded frame and stop all further work. */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.queue = [];
    this.lru.forEach((image) => image.close?.());
    this.pinnedCache.forEach((image) => image.close?.());
    this.lru.clear();
    this.pinnedCache.clear();
    this.listeners.clear();
  }

  /* --------------------------------------------------------------------------------------- */

  private isReady(index: number): boolean {
    return this.pinnedCache.has(index) || this.lru.has(index);
  }

  private wantedNow(index: number): boolean {
    return index >= 0 && index < this.urls.length && !this.isReady(index) && !this.inFlight.has(index) && !this.isFailed(index);
  }

  /** Decoding order: the two frames around the position, then outward (direction of travel first), then pinned frames. */
  private plan(): number[] {
    const lo = Math.floor(this.position);
    const hi = Math.min(this.urls.length - 1, lo + 1);
    const order: number[] = [lo, hi];
    const forward = this.direction >= 0 ? 1 : -1;
    for (let d = 1; d <= this.radius; d++) {
      order.push(forward > 0 ? hi + d : lo - d);
      order.push(forward > 0 ? lo - d : hi + d);
      // Pinned frames start loading early, between the nearest neighbours and the far window.
      if (d === 2) order.push(...this.pinnedOrder);
    }
    const seen = new Set<number>();
    return order.filter((i) => {
      if (seen.has(i) || !this.wantedNow(i)) return false;
      seen.add(i);
      return true;
    });
  }

  private pump(): void {
    while (!this.disposed && this.inFlight.size < this.concurrency && this.queue.length) {
      const index = this.queue.shift()!;
      if (!this.wantedNow(index)) continue;
      this.start(index);
    }
  }

  private start(index: number): void {
    this.inFlight.add(index);
    let promise: Promise<FrameImage>;
    try {
      promise = this.decode(this.urls[index], index);
    } catch (error) {
      promise = Promise.reject(error);
    }
    promise.then(
      (image) => this.finish(index, image),
      () => this.fail(index),
    );
  }

  private finish(index: number, image: FrameImage): void {
    this.inFlight.delete(index);
    if (this.disposed) {
      image.close?.();
      return;
    }
    this.decodedCount++;
    if (this.pinnedSet.has(index)) {
      this.pinnedCache.set(index, image);
    } else if (Math.abs(index - this.position) > this.radius + 1) {
      // Stale: the visitor has moved on. Keep the cache for frames near where they are now.
      image.close?.();
      this.discardedCount++;
      this.pump();
      return;
    } else {
      this.lru.set(index, image);
      this.evict();
    }
    this.emit(index);
    this.pump();
  }

  private fail(index: number): void {
    this.inFlight.delete(index);
    if (this.disposed) return;
    this.attempts.set(index, (this.attempts.get(index) ?? 0) + 1);
    // One retry: re-plan so the frame goes back into the queue if it is still wanted.
    this.queue = this.plan();
    if (this.isFailed(index)) this.emit(index);
    this.pump();
  }

  /** Drop least-recently-used frames above capacity, never the two frames being shown. */
  private evict(): void {
    const lo = Math.floor(this.position);
    const keep = new Set([lo, lo + 1]);
    for (const [index, image] of this.lru) {
      if (this.lru.size <= this.cacheSize) break;
      if (keep.has(index)) continue;
      this.lru.delete(index);
      image.close?.();
    }
  }

  private emit(index: number): void {
    this.listeners.forEach((listener) => listener(index));
  }
}

/**
 * Browser decoder: loads the frame with an image element, waits for it to decode off the main
 * thread where supported, and converts it to an ImageBitmap (optionally downscaled for small
 * screens). Falls back to the decoded image element where ImageBitmap is unavailable or fails.
 */
export function createImageDecoder(target?: { width: number; height: number }): FrameDecoder {
  return async (url) => {
    const img = new Image();
    img.decoding = 'async';
    const loaded = new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('frame failed to load'));
    });
    loaded.catch(() => {}); // only awaited on the fallback path below
    img.src = url;
    try {
      await img.decode();
    } catch {
      // Some engines reject decode() for images they can still draw; fall back to the load event.
      await loaded;
      if (!img.naturalWidth) throw new Error('frame failed to decode');
    }
    if (typeof createImageBitmap !== 'function') return img;
    if (target) {
      try {
        return await createImageBitmap(img, {
          resizeWidth: target.width,
          resizeHeight: target.height,
          resizeQuality: 'high',
        });
      } catch {
        /* resize options unsupported: decode at full size below */
      }
    }
    try {
      return await createImageBitmap(img);
    } catch {
      return img;
    }
  };
}

/**
 * Downloads frame files into the browser cache ahead of need, a few at a time, without decoding
 * them, so that scrubbing later decodes from cache. Skipped for embedded (data:) frames and when
 * the visitor has asked to save data. Returns a function that stops it.
 */
export function warmFrames(urls: readonly string[], order: readonly number[], concurrency = 4): () => void {
  const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { connection?: { saveData?: boolean } }) : undefined;
  if (nav?.connection?.saveData) return () => {};
  const queue = [...new Set(order)].filter((i) => i >= 0 && i < urls.length && !urls[i].startsWith('data:'));
  let stopped = false;
  const next = () => {
    if (stopped) return;
    const index = queue.shift();
    if (index === undefined) return;
    const img = new Image();
    img.onload = img.onerror = () => {
      img.onload = img.onerror = null;
      next();
    };
    img.src = urls[index];
  };
  for (let i = 0; i < concurrency; i++) next();
  return () => {
    stopped = true;
    queue.length = 0;
  };
}
