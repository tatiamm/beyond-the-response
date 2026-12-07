/** Small deterministic random generator, so generative visuals look the same on every visit. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smooth, cheap pseudo-noise from layered sines (no allocation, deterministic). */
export function wave(x: number, t: number, seed: number): number {
  return (
    Math.sin(x * 1.7 + seed * 3.1 + t * 0.6) * 0.5 +
    Math.sin(x * 3.3 + seed * 1.3 - t * 0.9) * 0.3 +
    Math.sin(x * 7.1 + seed * 5.7 + t * 1.3) * 0.2
  );
}
