import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { PREVIEW } from '../../content/site';
import { AmbientLoop, dataUriToArrayBuffer, type AmbientSnapshot } from '../../lib/ambientLoop';

/**
 * The soundtrack ("Threshold", option A): 74 s file holding one 72 s cycle with 1 s of padding on
 * each side, so the loop runs from 1 s to 73 s.
 *
 * It is imported as an embedded data URI from a separate chunk that the browser requests, like any
 * other script, only when the visitor first turns sound on; the page holds no network-request
 * code. In the standalone preview the chunk is part of the single file, so it works offline.
 */
const loadSoundtrack = async (): Promise<ArrayBuffer> => {
  const { default: uri } = await import('../../assets/audio/presence-threshold-a.mp3?inline');
  return dataUriToArrayBuffer(uri);
};

export const SOUND = {
  loopStart: 1,
  loopEnd: 73,
  volume: 0.8, // the track is mastered quietly (about -23 dBFS RMS)
  fadeIn: 2.5,
  fadeOut: 2.5,
  fadeOutHidden: 1.2,
};

/**
 * Optional ambient music for one section. Off by default; turned on only by the visitor. It plays
 * while the section crosses the middle of the viewport and the page is visible, fades out when the
 * visitor leaves or switches away, and comes back on return only if they had turned it on. The
 * choice lasts for this visit only: nothing is stored.
 */
export function usePresenceSound(sectionRef: RefObject<HTMLElement | null>) {
  const loop = useRef<AmbientLoop | null>(null);
  const [snapshot, setSnapshot] = useState<AmbientSnapshot>({ status: 'off', enabled: false, audible: false, failures: 0 });

  useEffect(() => {
    const ambient = new AmbientLoop({ load: loadSoundtrack, ...SOUND, onChange: setSnapshot });
    loop.current = ambient;
    setSnapshot(ambient.snapshot());

    // In view: the section crosses the middle fifth of the viewport.
    const section = sectionRef.current;
    let observer: IntersectionObserver | null = null;
    if (section && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => ambient.setInView(entries[entries.length - 1].isIntersecting),
        { rootMargin: '-40% 0px -40% 0px', threshold: 0 },
      );
      observer.observe(section);
    } else {
      ambient.setInView(true);
    }
    const onVisibility = () => ambient.setPageVisible(document.visibilityState !== 'hidden');
    const onPageHide = () => ambient.setPageVisible(false);
    const onPageShow = () => ambient.setPageVisible(document.visibilityState !== 'hidden');
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('pageshow', onPageShow);
    onVisibility();

    if (PREVIEW) (window as unknown as { __presenceSoundProbe?: () => unknown }).__presenceSoundProbe = () => ambient.inspect();

    return () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('pageshow', onPageShow);
      ambient.dispose();
      if (loop.current === ambient) loop.current = null;
    };
  }, [sectionRef]);

  const toggle = useCallback(() => loop.current?.toggle(), []);
  return { ...snapshot, toggle };
}
