import { describe, expect, it } from 'vitest';
import { landmarkPositions, landmarks, portraitLabels, plateNote, provenance, soundProvenance } from '../src/content/presence';
import {
  BENEATH_SPAN,
  beneathAmount,
  FRAME_COUNT,
  frameIndex,
  framePosition,
  LAST_FRAME,
  MAX_POS,
  nearestLandmark,
  nextLandmark,
  positionForKey,
  previousLandmark,
  reveal,
  travelMs,
  valueText,
} from '../src/lib/presence';

describe('presence scale', () => {
  it('covers 132 frames and a Beneath zone after the last one', () => {
    expect(FRAME_COUNT).toBe(132);
    expect(LAST_FRAME).toBe(131);
    expect(MAX_POS).toBe(LAST_FRAME + BENEATH_SPAN);
    expect(landmarkPositions).toEqual([0, 42, 88, 131, 171]);
    expect(landmarks.map((l) => l.label)).toEqual(['Turned away', 'Profile', 'Three-quarter', 'Near eye contact', 'Beneath']);
  });

  it('maps positions to frames and holds the last frame in the Beneath zone', () => {
    expect(frameIndex(0)).toBe(0);
    expect(frameIndex(60.4)).toBe(60);
    expect(frameIndex(60.6)).toBe(61);
    expect(frameIndex(131)).toBe(131);
    expect(frameIndex(171)).toBe(131);
    expect(framePosition(-5)).toBe(0);
    expect(beneathAmount(131)).toBe(0);
    expect(beneathAmount(151)).toBe(0.5);
    expect(beneathAmount(171)).toBe(1);
  });

  it('finds the nearest, next and previous landmark from any position', () => {
    expect(nearestLandmark(landmarkPositions, 20)).toBe(0);
    expect(nearestLandmark(landmarkPositions, 22)).toBe(1);
    expect(nearestLandmark(landmarkPositions, 150)).toBe(3);
    expect(nearestLandmark(landmarkPositions, 152)).toBe(4);
    expect(nextLandmark(landmarkPositions, 60.37)).toBe(88);
    expect(previousLandmark(landmarkPositions, 60.37)).toBe(42);
    // Resting on a landmark moves to the neighbouring one, not to itself.
    expect(nextLandmark(landmarkPositions, 42)).toBe(88);
    expect(previousLandmark(landmarkPositions, 42)).toBe(0);
    expect(nextLandmark(landmarkPositions, MAX_POS)).toBeNull();
    expect(previousLandmark(landmarkPositions, 0)).toBeNull();
  });

  it('handles the slider keys: 3 frames, 10 with Shift, landmarks on Page keys, ends on Home and End', () => {
    expect(positionForKey(landmarkPositions, 50, 'ArrowRight', false)).toBe(53);
    expect(positionForKey(landmarkPositions, 50, 'ArrowLeft', true)).toBe(40);
    expect(positionForKey(landmarkPositions, 1, 'ArrowDown', false)).toBe(0);
    expect(positionForKey(landmarkPositions, 170, 'ArrowUp', true)).toBe(MAX_POS);
    expect(positionForKey(landmarkPositions, 60, 'PageDown', false)).toBe(88);
    expect(positionForKey(landmarkPositions, 60, 'PageUp', false)).toBe(42);
    expect(positionForKey(landmarkPositions, MAX_POS, 'PageDown', false)).toBe(MAX_POS);
    expect(positionForKey(landmarkPositions, 0, 'PageUp', false)).toBe(0);
    expect(positionForKey(landmarkPositions, 90, 'Home', false)).toBe(0);
    expect(positionForKey(landmarkPositions, 90, 'End', false)).toBe(MAX_POS);
    expect(positionForKey(landmarkPositions, 90, 'Enter', false)).toBeNull();
  });

  it('describes the position for assistive technology', () => {
    expect(valueText(53.2, 'Profile')).toBe('Frame 54 of 132, nearest view: Profile');
    expect(valueText(160.2, 'Beneath')).toBe('Frame 132 of 132, Beneath 73 percent');
  });

  it('keeps landmark travel short and bounded', () => {
    expect(travelMs(0)).toBe(350);
    expect(travelMs(-46)).toBe(350 + 46 * 9);
    expect(travelMs(171)).toBe(1800);
  });
});

describe('the architecture reveal', () => {
  const samples = Array.from({ length: 41 }, (_v, i) => i / 40);
  const monotonic = (f: (b: number) => number, rising: boolean) =>
    samples.every((b, i) => i === 0 || (rising ? f(b) >= f(samples[i - 1]) - 1e-12 : f(b) <= f(samples[i - 1]) + 1e-12));

  it('is invisible before the Beneath zone and complete at its end', () => {
    expect(reveal.threshold(0)).toBe(0);
    expect(reveal.legend(0)).toBe(0);
    for (let i = 0; i < 7; i++) expect(reveal.leader(0, i)).toBe(0);
    expect(reveal.numbers(0)).toBe(0);
    expect(reveal.threshold(1)).toBe(1);
    expect(reveal.legend(1)).toBeCloseTo(1, 6);
    for (let i = 0; i < 7; i++) expect(reveal.leader(1, i)).toBe(1);
    expect(reveal.numbers(1)).toBe(1);
  });

  it('changes gradually and in one direction, so scrubbing back reverses it exactly', () => {
    expect(monotonic(reveal.threshold, true)).toBe(true);
    expect(monotonic(reveal.legend, true)).toBe(true);
    expect(monotonic(reveal.numbers, true)).toBe(true);
    expect(monotonic((b) => reveal.leader(b, 3), true)).toBe(true);
    expect(monotonic(reveal.brightness, false)).toBe(true);
    expect(monotonic(reveal.saturation, false)).toBe(true);
    // Leaders rise in order.
    expect(reveal.leader(0.4, 0)).toBeGreaterThan(reveal.leader(0.4, 6));
    expect(reveal.legendInteractive(0.5)).toBe(false);
    expect(reveal.legendInteractive(0.51)).toBe(true);
  });
});

describe('presence copy', () => {
  const all = [
    ...landmarks.flatMap((l) => [l.title, l.caption, l.alt]),
    ...Object.values(portraitLabels),
    plateNote,
    provenance,
    soundProvenance,
  ].join(' ');

  it('describes generated motion honestly: no claim that only the viewpoint or camera moved', () => {
    expect(all).not.toMatch(/only (your|the) (viewpoint|angle|camera)|viewpoint (moved|is changing)|camera angle changed/i);
    expect(provenance).toMatch(/AI-assisted/);
    expect(provenance).toMatch(/132 frames/);
    expect(provenance).toMatch(/not a live cognitive process or evidence of consciousness/);
    expect(plateNote).toMatch(/not a reading of any inner state/);
  });

  it('never presents the figure as observing, responding to or befriending the visitor', () => {
    expect(all).not.toMatch(/\b(he|elyon) (sees|watches|notices|responds|feels|wants|loves)\b/i);
    expect(all).not.toMatch(/companion|boyfriend|girlfriend|romance/i);
    expect(landmarks[3].caption).toMatch(/It does not see you/);
  });

  it('describes the optional music honestly: off by default, AI-assisted, loaded only when turned on', () => {
    expect(soundProvenance).toMatch(/^Sound is off unless you turn it on\./);
    expect(soundProvenance).toMatch(/AI-assisted procedural composition/);
    expect(soundProvenance).toMatch(/only when you turn it on/);
    // A provenance claim is not licensing evidence: the page makes no licence or "royalty-free" claim.
    expect(soundProvenance).not.toMatch(/royalty|licen[cs]e|copyright-free|no samples/i);
  });

  it('keeps the owner’s wording for the final caption', () => {
    expect(landmarks[4].caption).toBe(
      'What lies beneath the appearance of presence is an architecture we can examine. Whether such mechanisms could ever support consciousness remains an open question.',
    );
  });
});
