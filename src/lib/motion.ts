import { useEffect, useState, useSyncExternalStore, type RefObject } from 'react';

const REDUCED_QUERY = '(prefers-reduced-motion: reduce)';

function reducedMql(): MediaQueryList | null {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia(REDUCED_QUERY)
    : null;
}

/** Current reduced-motion preference, read once (for one-off scroll behaviour). */
export function prefersReducedMotion(): boolean {
  return reducedMql()?.matches ?? false;
}

/** Live reduced-motion preference: re-renders if the visitor changes the setting. */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mql = reducedMql();
      mql?.addEventListener?.('change', onChange);
      return () => mql?.removeEventListener?.('change', onChange);
    },
    () => prefersReducedMotion(),
    () => false,
  );
}

/**
 * Whether an element is on screen. Used to pause decorative motion off screen and to start
 * entrance animations. Without IntersectionObserver the element counts as visible.
 */
export function useInView<T extends Element>(
  ref: RefObject<T | null>,
  options: { threshold?: number; once?: boolean; rootMargin?: string } = {},
): boolean {
  const { threshold = 0, once = false, rootMargin } = options;
  const [inView, setInView] = useState(() => typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        // A busy page can deliver several queued entries at once (for example a stale
        // "not visible" from before a deep-link scroll, then "visible"): the last one is current.
        const entry = entries[entries.length - 1];
        setInView(entry.isIntersecting);
        if (entry.isIntersecting && once) observer.disconnect();
      },
      { threshold, rootMargin },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, threshold, once, rootMargin]);
  return inView;
}

/**
 * Bring an element into view without letting the sticky header cover it.
 * Browsers differ in where focus() scrolls (some align to the top edge, under the header),
 * so callers focus with preventScroll and use this instead.
 */
export function scrollIntoViewBelowHeader(
  el: Element,
  options: { onlyIfNeeded?: boolean } = {},
): void {
  const header = document.querySelector('.site-header');
  const headerHeight = header ? header.getBoundingClientRect().height : 0;
  const gap = 16;
  const rect = el.getBoundingClientRect();
  if (options.onlyIfNeeded) {
    const covered = rect.top < headerHeight + 4;
    const tooLow = rect.top > window.innerHeight * 0.6;
    if (!covered && !tooLow) return;
  }
  const top = Math.max(0, window.scrollY + rect.top - headerHeight - gap);
  window.scrollTo({ top, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
}
