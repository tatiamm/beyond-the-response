import { describe, expect, it } from 'vitest';
import { FrameStore, type FrameImage } from '../src/lib/frameStore';

/** A stand-in image that records whether it was closed. */
class FakeBitmap {
  closed = false;
  constructor(readonly index: number) {}
  close() {
    this.closed = true;
  }
}

/** A decoder whose decodes finish only when the test says so. */
function controlledDecoder() {
  const pending = new Map<number, { resolve: () => void; reject: () => void }>();
  const started: number[] = [];
  const images: FakeBitmap[] = [];
  const decode = (_url: string, index: number) =>
    new Promise<FrameImage>((resolve, reject) => {
      started.push(index);
      pending.set(index, {
        resolve: () => {
          const img = new FakeBitmap(index);
          images.push(img);
          resolve(img as unknown as FrameImage);
        },
        reject: () => reject(new Error('decode failed')),
      });
    });
  const settle = async () => {
    for (let i = 0; i < 5; i++) await Promise.resolve();
  };
  return {
    decode,
    started,
    images,
    pending,
    async finish(index: number) {
      pending.get(index)!.resolve();
      pending.delete(index);
      await settle();
    },
    async failOne(index: number) {
      pending.get(index)!.reject();
      pending.delete(index);
      await settle();
    },
    /** Finish everything in flight, repeatedly, until the store stops asking. */
    async drain(limit = 500) {
      for (let n = 0; n < limit && pending.size; n++) {
        const [index] = pending.keys();
        await this.finish(index);
      }
    },
  };
}

const urls = Array.from({ length: 132 }, (_v, i) => `f${i}.webp`);

describe('FrameStore', () => {
  it('decodes the frames around the position first, with a bounded number in flight', () => {
    const d = controlledDecoder();
    const store = new FrameStore({ urls, decode: d.decode, cacheSize: 18, concurrency: 3, radius: 10 });
    store.setPosition(60.4);
    expect(d.started).toEqual([60, 61, 62]);
    expect(store.stats().inFlight).toBe(3);
  });

  it('leans in the direction of travel', async () => {
    const d = controlledDecoder();
    const store = new FrameStore({ urls, decode: d.decode, cacheSize: 18, concurrency: 1, radius: 4 });
    store.setPosition(50);
    await d.drain();
    d.started.length = 0;
    store.setPosition(40); // moving backwards
    await d.drain();
    expect(d.started.slice(0, 4)).toEqual([40, 41, 39, 42]);
    expect(d.started.indexOf(36)).toBeLessThan(d.started.indexOf(45));
  });

  it('keeps memory bounded: least recently used frames are evicted and closed, pinned frames stay', async () => {
    const d = controlledDecoder();
    const pinned = [0, 42, 88, 131];
    const store = new FrameStore({ urls, decode: d.decode, cacheSize: 6, pinned, concurrency: 2, radius: 4 });
    for (const p of [0, 20, 42, 70, 100, 131, 60, 10]) {
      store.setPosition(p);
      await d.drain();
      const s = store.stats();
      expect(s.cached).toBeLessThanOrEqual(6);
      expect(s.pinned).toBeLessThanOrEqual(pinned.length);
    }
    const live = d.images.filter((img) => !img.closed);
    expect(live.length).toBeLessThanOrEqual(6 + pinned.length);
    expect(d.images.some((img) => img.closed)).toBe(true);
    for (const p of pinned) expect(store.get(p)).toBeDefined();
  });

  it('drops queued work that is no longer wanted and discards decodes that finish far away', async () => {
    const d = controlledDecoder();
    const store = new FrameStore({ urls, decode: d.decode, cacheSize: 18, concurrency: 2, radius: 4 });
    store.setPosition(10);
    expect(d.started).toEqual([10, 11]);
    store.setPosition(120); // a fast scrub: frames near 10 are no longer wanted
    await d.finish(10);
    await d.finish(11);
    expect(store.get(10)).toBeUndefined();
    expect(store.stats().discarded).toBe(2);
    expect(d.images.filter((img) => img.index <= 11).every((img) => img.closed)).toBe(true);
    // The queue moved on with the visitor.
    expect(d.started.slice(2, 4)).toEqual([120, 121]);
  });

  it('shows the nearest ready frame until the exact one arrives', async () => {
    const d = controlledDecoder();
    const store = new FrameStore({ urls, decode: d.decode, cacheSize: 18, pinned: [0, 42], concurrency: 4, radius: 2 });
    store.setPosition(0);
    await d.drain();
    store.setPosition(40);
    expect(store.nearest(40)?.index).not.toBe(40);
    await d.drain();
    expect(store.nearest(40)?.index).toBe(40);
  });

  it('retries a failed frame once, then skips it and lets its neighbours stand in', async () => {
    const d = controlledDecoder();
    const store = new FrameStore({ urls, decode: d.decode, cacheSize: 18, concurrency: 1, radius: 1, maxAttempts: 2 });
    const failed: number[] = [];
    store.subscribe((i) => store.isFailed(i) && failed.push(i));
    store.setPosition(30);
    await d.failOne(30);
    expect(d.started.filter((i) => i === 30)).toHaveLength(2); // retried
    await d.failOne(30);
    expect(store.isFailed(30)).toBe(true);
    expect(failed).toEqual([30]);
    await d.drain();
    expect(store.nearest(30)?.index).toBe(29);
    expect(store.status()).toBe('ready');
  });

  it('reports an error when nothing can be decoded', async () => {
    const d = controlledDecoder();
    const store = new FrameStore({ urls: urls.slice(0, 3), decode: d.decode, cacheSize: 4, concurrency: 3, radius: 1, maxAttempts: 1 });
    store.setPosition(0);
    expect(store.status()).toBe('loading');
    for (const i of [0, 1]) await d.failOne(i);
    expect(store.status()).toBe('error');
  });

  it('releases everything on dispose, including decodes that arrive afterwards', async () => {
    const d = controlledDecoder();
    const store = new FrameStore({ urls, decode: d.decode, cacheSize: 18, pinned: [0], concurrency: 2, radius: 2 });
    store.setPosition(0);
    await d.finish(0);
    store.dispose();
    await d.finish(1);
    expect(d.images.every((img) => img.closed)).toBe(true);
    expect(store.get(0)).toBeUndefined();
    store.setPosition(50);
    expect(d.started.includes(50)).toBe(false);
  });
});
