/**
 * Pure helpers for The Anatomy of Presence: one continuous position drives the frame, the
 * landmarks and the gradual reveal of the architecture layer. No DOM access here.
 *
 * Position `pos` runs from 0 to MAX_POS:
 * - 0 to LAST_FRAME: the frame sequence (fractional values sit between two frames);
 * - LAST_FRAME to MAX_POS: the "Beneath" zone. No new frames: the last frame stays, the portrait
 *   recedes and the architecture layer comes forward.
 */

export const FRAME_COUNT = 132;
export const LAST_FRAME = FRAME_COUNT - 1;
/** Length of the Beneath zone, in the same units as frames. */
export const BENEATH_SPAN = 40;
export const MAX_POS = LAST_FRAME + BENEATH_SPAN;

export const clamp = (value: number, min = 0, max = 1): number => Math.min(max, Math.max(min, value));

/** Smoothstep on [0, 1]; values outside are clamped first. */
export const smooth = (value: number): number => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};

/** Cubic ease in and out, for travel between landmarks. */
export const easeInOutCubic = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Fractional frame position for a position (the Beneath zone holds the last frame). */
export const framePosition = (pos: number): number => clamp(pos, 0, LAST_FRAME);

/** The frame a visitor is looking at: the nearest whole frame, 0-based. */
export const frameIndex = (pos: number): number => Math.round(framePosition(pos));

/** How far into the Beneath zone the position is, from 0 to 1. */
export const beneathAmount = (pos: number): number => clamp((pos - LAST_FRAME) / BENEATH_SPAN);

/** Index of the landmark nearest to `pos` (ties go to the earlier landmark). */
export function nearestLandmark(stops: readonly number[], pos: number): number {
  let best = 0;
  let bestDistance = Infinity;
  stops.forEach((stop, i) => {
    const d = Math.abs(stop - pos);
    if (d < bestDistance) {
      bestDistance = d;
      best = i;
    }
  });
  return best;
}

/** Margin so that a position resting on a landmark does not count as before or after it. */
const LANDMARK_MARGIN = 0.5;

/** The next landmark position after `pos`, or null at the end. */
export function nextLandmark(stops: readonly number[], pos: number): number | null {
  return stops.find((s) => s > pos + LANDMARK_MARGIN) ?? null;
}

/** The previous landmark position before `pos`, or null at the start. */
export function previousLandmark(stops: readonly number[], pos: number): number | null {
  return [...stops].reverse().find((s) => s < pos - LANDMARK_MARGIN) ?? null;
}

/** Travel time to a landmark: quick for short hops, never longer than 1.8 s. */
export const travelMs = (distance: number): number => Math.min(1800, 350 + Math.abs(distance) * 9);

/** Keyboard handling for the slider. Returns the new position, or null for keys it does not use. */
export function positionForKey(
  stops: readonly number[],
  pos: number,
  key: string,
  shift: boolean,
): number | null {
  const step = shift ? 10 : 3;
  switch (key) {
    case 'ArrowRight':
    case 'ArrowUp':
      return clamp(pos + step, 0, MAX_POS);
    case 'ArrowLeft':
    case 'ArrowDown':
      return clamp(pos - step, 0, MAX_POS);
    case 'PageDown':
      return nextLandmark(stops, pos) ?? MAX_POS;
    case 'PageUp':
      return previousLandmark(stops, pos) ?? 0;
    case 'Home':
      return 0;
    case 'End':
      return MAX_POS;
    default:
      return null;
  }
}

/** Text for assistive technology: the frame and the nearest named view, or the Beneath depth. */
export function valueText(pos: number, nearestLabel: string): string {
  if (pos <= LAST_FRAME) return `Frame ${frameIndex(pos) + 1} of ${FRAME_COUNT}, nearest view: ${nearestLabel}`;
  return `Frame ${FRAME_COUNT} of ${FRAME_COUNT}, Beneath ${Math.round(beneathAmount(pos) * 100)} percent`;
}

/**
 * The reveal of the architecture layer, as opacities and filter values for a Beneath amount
 * `b` (0 to 1). Every value is a pure function of `b`, so scrubbing back reverses it exactly.
 */
export const reveal = {
  /** Portrait brightness and saturation: the figure recedes. */
  brightness: (b: number) => 0.94 * (1 - 0.62 * b),
  saturation: (b: number) => 0.96 * (1 - 0.45 * b),
  /** The appearance / mechanism threshold: drawn across from the left, then held. */
  threshold: (b: number) => smooth(b / 0.35),
  /** Numbered leader `i` (0-based) rises in turn. */
  leader: (b: number, i: number) => smooth((b - 0.12 - 0.06 * i) / 0.4),
  /** Numbers on the nodes arrive last. */
  numbers: (b: number) => smooth((b - 0.6) / 0.35),
  /** The legend in the panel. */
  legend: (b: number) => smooth((b - 0.2) / 0.7),
  /** The legend link becomes reachable once the legend is mostly visible. */
  legendInteractive: (b: number) => b > 0.5,
};

/** A soft light on the face near the last frame (input-driven; it never animates by itself). */
export const nearContactLight = (pos: number): number => Math.exp(-(((pos - LAST_FRAME) / 9) ** 2));
