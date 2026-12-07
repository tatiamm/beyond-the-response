import { useEffect, useState } from 'react';
import { PreviewStrip, SiteFooter, SiteHeader, Starfield } from './components/Chrome';
import { ContinuityWeave } from './components/ContinuityWeave';
import { Hero } from './components/Hero';
import { Horizon, Method } from './components/Horizon';
import { InnerField } from './components/InnerField';
import { InsideElyon } from './components/InsideElyon';
import { MemoryLab } from './components/MemoryLab';
import { Opening } from './components/Opening';
import { Phylogeny } from './components/Phylogeny';
import { Presence } from './components/presence/Presence';
import { usePrefersReducedMotion } from './lib/motion';

export default function App({ opening = true }: { opening?: boolean }) {
  const reduced = usePrefersReducedMotion();
  const [showOpening, setShowOpening] = useState(
    () => opening && !reduced && typeof window !== 'undefined' && !window.location.hash,
  );
  const [showReview, setShowReview] = useState(true);

  // Deep links (for example #lab or #evidence): the page renders after load, so scroll to the
  // target once it exists. Scroll padding keeps it clear of the sticky header.
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id) return;
    let frame = window.requestAnimationFrame(() => {
      frame = window.requestAnimationFrame(() => {
        document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: 'instant' });
      });
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const closeOpening = () => {
    setShowOpening(false);
    window.requestAnimationFrame(() => document.getElementById('hero-title')?.focus({ preventScroll: true }));
  };

  return (
    <div className={showReview ? 'app' : 'app hide-review'}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Starfield />
      <PreviewStrip showReview={showReview} onToggleReview={setShowReview} />
      <SiteHeader />
      <main id="main" tabIndex={-1}>
        <Hero still={reduced} onReplay={() => setShowOpening(true)} />
        <ContinuityWeave still={reduced} />
        <Presence still={reduced} />
        <InsideElyon still={reduced} />
        <InnerField still={reduced} />
        <MemoryLab still={reduced} />
        <Phylogeny />
        <Horizon still={reduced} />
        <Method />
      </main>
      <SiteFooter />
      {showOpening && <Opening still={reduced} onClose={closeOpening} />}
    </div>
  );
}
