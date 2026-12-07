import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { landmarkPositions } from '../../content/presence';
import {
  clamp,
  easeInOutCubic,
  LAST_FRAME,
  MAX_POS,
  nextLandmark,
  positionForKey,
  previousLandmark,
  travelMs,
} from '../../lib/presence';

/** Pointer travel before a press on the portrait counts as a horizontal drag. */
const DRAG_INTENT_PX = 8;

interface DragState {
  x0: number;
  y0: number;
  p0: number;
  id: number;
  active: boolean;
}

/**
 * The visitor's control over the portrait: one continuous position, changed directly by the
 * slider, by dragging the portrait and by the keyboard, or by a short tween to a landmark.
 * Releasing leaves the position exactly where it is: no snapping and no inertia.
 */
export function usePresenceScrubber(reduced: boolean) {
  const [pos, setPosState] = useState(0);
  const posRef = useRef(0);
  const frame = useRef(0);
  const drag = useRef<DragState | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);

  const set = useCallback((value: number) => {
    const p = clamp(value, 0, MAX_POS);
    posRef.current = p;
    setPosState(p);
  }, []);

  const stop = useCallback(() => {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
  }, []);
  useEffect(() => stop, [stop]);

  /** Travel to a landmark: eased, unless motion is reduced. Any manual input cancels it. */
  const goTo = useCallback(
    (target: number) => {
      stop();
      const to = clamp(target, 0, MAX_POS);
      const from = posRef.current;
      if (reduced || Math.abs(to - from) < 0.01) {
        set(to);
        return;
      }
      const ms = travelMs(to - from);
      const t0 = performance.now();
      const step = (now: number) => {
        const k = clamp((now - t0) / ms);
        set(from + (to - from) * easeInOutCubic(k));
        frame.current = k < 1 ? requestAnimationFrame(step) : 0;
      };
      frame.current = requestAnimationFrame(step);
    },
    [reduced, set, stop],
  );

  const next = useCallback(() => {
    const t = nextLandmark(landmarkPositions, posRef.current);
    if (t !== null) goTo(t);
  }, [goTo]);
  const previous = useCallback(() => {
    const t = previousLandmark(landmarkPositions, posRef.current);
    if (t !== null) goTo(t);
  }, [goTo]);

  const onSliderInput = useCallback(
    (value: number) => {
      stop();
      set(value);
    },
    [set, stop],
  );

  const onSliderKeyDown = useCallback(
    (e: KeyboardEvent<HTMLInputElement>) => {
      const p = positionForKey(landmarkPositions, posRef.current, e.key, e.shiftKey);
      if (p === null) return;
      e.preventDefault();
      stop();
      set(p);
    },
    [set, stop],
  );

  const onPointerDown = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      stop();
      drag.current = { x0: e.clientX, y0: e.clientY, p0: posRef.current, id: e.pointerId, active: false };
    },
    [stop],
  );

  const onPointerMove = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      const d = drag.current;
      if (!d) return;
      const dx = e.clientX - d.x0;
      const dy = e.clientY - d.y0;
      if (!d.active) {
        if (Math.abs(dx) > DRAG_INTENT_PX && Math.abs(dx) > Math.abs(dy)) {
          // Horizontal intent: take the pointer, and start from here so the portrait does not jump.
          d.active = true;
          d.x0 = e.clientX;
          d.p0 = posRef.current;
          setDragging(true);
          try {
            stageRef.current?.setPointerCapture(d.id);
          } catch {
            /* the pointer may already be gone */
          }
        } else if (Math.abs(dy) > DRAG_INTENT_PX) {
          // Vertical intent: leave the gesture to the page so it scrolls.
          drag.current = null;
        }
        return;
      }
      // One full image width turns the figure through the whole sequence. Dragging left turns
      // him towards the viewer, following the way his head moves across the frame.
      const width = stageRef.current?.clientWidth || 560;
      set(d.p0 - (dx / width) * LAST_FRAME);
    },
    [set],
  );

  const onPointerEnd = useCallback(() => {
    drag.current = null;
    setDragging(false);
  }, []);

  return {
    pos,
    stageRef,
    dragging,
    goTo,
    next,
    previous,
    onSliderInput,
    onSliderKeyDown,
    stageHandlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: onPointerEnd,
      onPointerCancel: onPointerEnd,
      onLostPointerCapture: onPointerEnd,
    },
  };
}
