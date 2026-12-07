import { useEffect, useId, useRef, useState } from 'react';
import { nav, PREVIEW, site } from '../content/site';
// The licence texts ship as files in the build and are also embedded here, so the notices are
// readable in every form of the site, including a single-file preview with no other files.
import thirdPartyNotices from '../../public/THIRD-PARTY-NOTICES.txt?raw';
import plexMonoLicence from '../../public/licenses/IBM-Plex-Mono-OFL.txt?raw';
import interLicence from '../../public/licenses/Inter-OFL.txt?raw';
import newsreaderLicence from '../../public/licenses/Newsreader-OFL.txt?raw';
import { useCanvas } from '../lib/canvas';
import { seeded } from '../lib/rng';

export function BrandMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="10.5" fill="none" stroke="#9ccaff" strokeOpacity="0.5" />
      <path
        d="M1.5 12c3-4.5 6-4.5 9 0s6 4.5 12 0"
        fill="none"
        stroke="#5ef0da"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="12" cy="12" r="1.8" fill="#b4fff3" />
    </svg>
  );
}

/** Static star dust, drawn once per resize. */
export function Starfield() {
  const ref = useRef<HTMLCanvasElement>(null);
  useCanvas(
    ref,
    ({ ctx, width, height }) => {
      const rand = seeded(7);
      const count = Math.round((width * height) / 5200);
      for (let i = 0; i < count; i++) {
        const x = rand() * width;
        const y = rand() * height;
        const r = rand() < 0.94 ? rand() * 0.8 + 0.2 : rand() * 1.3 + 0.7;
        const a = rand() * 0.55 + 0.1;
        ctx.fillStyle = rand() < 0.85 ? `rgba(190, 240, 236, ${a})` : `rgba(242, 196, 109, ${a})`;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    { animate: false, maxDpr: 1.5 },
  );
  return (
    <div className="site-bg" aria-hidden="true">
      <canvas ref={ref} />
    </div>
  );
}

export function PreviewStrip({
  showReview,
  onToggleReview,
}: {
  showReview: boolean;
  onToggleReview: (v: boolean) => void;
}) {
  if (!PREVIEW) return null;
  return (
    <aside className="preview-strip" aria-label="Preview notice">
      <p>{site.previewNotice}</p>
      <label>
        <input type="checkbox" checked={showReview} onChange={(e) => onToggleReview(e.target.checked)} />
        Show new-disclosure markers
      </label>
    </aside>
  );
}

/** Sticky header. Highlights the section currently in view. */
export function SiteHeader() {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const navIds = new Set<string>(nav.map((n) => n.href.slice(1)));
    // Watch every top-level section, so the highlight clears over the hero and the Method section.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(navIds.has(entry.target.id) ? entry.target.id : null);
        }
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    document.querySelectorAll('main > section[id]').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <header className="site-header">
      <div className="wrap">
        <a className="brand" href="#top" aria-label={`${site.title}, back to top`}>
          <BrandMark />
          <span className="brand-name">{site.title}</span>
        </a>
        <nav className="nav" aria-label="Sections">
          <ul>
            {nav.map((item) => (
              <li key={item.href}>
                <a href={item.href} aria-current={active === item.href.slice(1) ? 'true' : undefined}>
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}

const fontLicences = [
  { name: 'Newsreader', file: 'licenses/Newsreader-OFL.txt', text: newsreaderLicence },
  { name: 'Inter', file: 'licenses/Inter-OFL.txt', text: interLicence },
  { name: 'IBM Plex Mono', file: 'licenses/IBM-Plex-Mono-OFL.txt', text: plexMonoLicence },
];

/** Full third-party licence notices in an accessible modal dialog. */
function NoticesDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
      dialog.querySelector<HTMLElement>('.notices-close')?.focus({ preventScroll: true });
    } else if (!open && dialog.open) {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    }
  }, [open]);
  return (
    <dialog
      ref={ref}
      className="notices-dialog"
      aria-labelledby={titleId}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        // A click on the backdrop (outside the panel) closes the dialog.
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          onClose();
        }
      }}
    >
      <div className="notices-panel">
        <div className="notices-head">
          <h2 id={titleId}>Third-party notices</h2>
          <button type="button" className="btn btn-sm notices-close" onClick={onClose}>
            Close<span className="visually-hidden"> third-party notices</span>
          </button>
        </div>
        <p className="notices-intro">
          The site&rsquo;s own text, design and code are © 2026 {site.author}, all rights reserved. These notices cover
          the third-party code and typefaces included in it.
        </p>
        <pre className="notices-text" tabIndex={0} aria-label="Third-party notices, full text">
          {thirdPartyNotices}
        </pre>
        {fontLicences.map((f) => (
          <details key={f.file} className="notices-licence">
            <summary>
              {f.name}: SIL Open Font License 1.1 <span className="notices-file">{f.file}</span>
            </summary>
            <pre className="notices-text" tabIndex={0} aria-label={`${f.name} licence, full text`}>
              {f.text}
            </pre>
          </details>
        ))}
      </div>
    </dialog>
  );
}

export function SiteFooter() {
  const [noticesOpen, setNoticesOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const close = () => {
    setNoticesOpen(false);
    triggerRef.current?.focus({ preventScroll: true });
  };
  return (
    <footer className="site-footer">
      <div className="wrap">
        <p>
          {site.umbrella} · {site.author} · {site.version}
        </p>
        <p>Static page. No tracking, no cookies, no third-party requests, no live model calls. It loads only its own files.</p>
        <p>
          © 2026 {site.author}. All rights reserved. Typefaces: Newsreader, Inter and IBM Plex Mono, under the SIL Open
          Font License.{' '}
          <button
            ref={triggerRef}
            type="button"
            className="footer-link"
            aria-haspopup="dialog"
            onClick={() => setNoticesOpen(true)}
          >
            Third-party notices
          </button>
        </p>
      </div>
      <NoticesDialog open={noticesOpen} onClose={close} />
    </footer>
  );
}
