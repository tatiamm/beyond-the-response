import { useRef, type ReactNode } from 'react';
import { PREVIEW } from '../content/site';
import {
  claimLabel,
  deploymentLabel,
  implementationLabel,
  validationLabel,
  type ClaimKind,
  type Status,
} from '../content/types';
import { useInView } from '../lib/motion';

const glyphs: Record<ClaimKind, ReactNode> = {
  architecture: (
    <svg viewBox="0 0 12 12" aria-hidden="true">
      <rect x="1.5" y="1.5" width="9" height="9" fill="none" stroke="currentColor" />
      <path d="M6 1.5v9M1.5 6h9" stroke="currentColor" strokeWidth="0.8" />
    </svg>
  ),
  recorded: (
    <svg viewBox="0 0 12 12" aria-hidden="true">
      <path d="M2 1.5h8v9H2z" fill="none" stroke="currentColor" />
      <path d="M3.5 4h5M3.5 6h5M3.5 8h3" stroke="currentColor" strokeWidth="0.8" />
    </svg>
  ),
  synthetic: (
    <svg viewBox="0 0 12 12" aria-hidden="true">
      <path d="M0.5 6c1.4-3 2.8-3 4.2 0s2.8 3 4.2 0 1.6-2 2.6-1.4" fill="none" stroke="currentColor" />
    </svg>
  ),
  proposal: (
    <svg viewBox="0 0 12 12" aria-hidden="true">
      <path d="M6 1 11 6 6 11 1 6z" fill="none" stroke="currentColor" strokeDasharray="1.6 1.2" />
    </svg>
  ),
  speculative: (
    <svg viewBox="0 0 12 12" aria-hidden="true">
      <path d="M1 9h10" stroke="currentColor" />
      <path d="M2.5 9a3.5 3.5 0 0 1 7 0" fill="none" stroke="currentColor" />
    </svg>
  ),
};

/** Names the epistemic material of a statement: architecture, evidence, illustration, proposal or question. */
export function ClaimTag({ kind, label }: { kind: ClaimKind; label?: string }) {
  return (
    <span className="claim" data-kind={kind}>
      {glyphs[kind]}
      {label ?? claimLabel[kind]}
    </span>
  );
}

function tone(axis: 'implementation' | 'deployment' | 'validation', status: Status): 'on' | 'off' | 'none' {
  if (axis === 'deployment') {
    if (status.deployment === 'core') return 'on';
    if (status.deployment === 'default-off' || status.deployment === 'isolated') return 'off';
    return 'none';
  }
  if (axis === 'implementation') {
    if (status.implementation === 'built') return 'on';
    return 'none';
  }
  return status.validation === 'none' || status.validation === 'pending' ? 'none' : 'on';
}

/** Implementation, activation (as the code shows it) and validation, always shown separately. */
export function StatusChips({ status }: { status: Status }) {
  const rows: { axis: 'implementation' | 'deployment' | 'validation'; label: string; value: string }[] = [
    { axis: 'implementation', label: 'Implementation', value: implementationLabel[status.implementation] },
    { axis: 'deployment', label: 'Activation', value: deploymentLabel[status.deployment] },
    { axis: 'validation', label: 'Validation', value: validationLabel[status.validation] },
  ];
  return (
    <ul className="status-chips" aria-label="Status">
      {rows.map((r) => (
        <li key={r.axis} className="status-chip" data-tone={tone(r.axis, status)}>
          <span className="axis">{r.label}</span>
          <span className="value">{r.value}</span>
        </li>
      ))}
    </ul>
  );
}

const disclosureTitle =
  'New disclosure: detail that was not public before. Each one has an owner decision. Shown only in the owner-review build.';

/** Owner-review build only: marks detail that was not public before, so reviewers can find each item. */
export function ReviewMark({ show }: { show?: boolean }) {
  if (!PREVIEW || !show) return null;
  return (
    <span className="review-mark" title={disclosureTitle}>
      ◆ New disclosure
    </span>
  );
}

/** Owner-review build only: a compact marker for lists and buttons. */
export function ReviewDot({ show }: { show?: boolean }) {
  if (!PREVIEW || !show) return null;
  return (
    <span className="review-dot" title={disclosureTitle}>
      ◆<span className="visually-hidden"> new disclosure</span>
    </span>
  );
}

export function SectionHead({
  index,
  kicker,
  title,
  lede,
  id,
  children,
}: {
  index: string;
  kicker: string;
  title: string;
  lede: string;
  id: string;
  children?: ReactNode;
}) {
  return (
    <header className="section-head">
      <p className="section-index">{index}</p>
      <p className="kicker">{kicker}</p>
      <h2 className="section-title" id={id}>
        {title}
      </h2>
      <p className="lede">{lede}</p>
      {children}
    </header>
  );
}

/** Fades content in once it scrolls into view (instant when motion is reduced). */
export function Reveal({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { threshold: 0.08, once: true });
  return (
    <div ref={ref} className={`reveal ${inView ? 'is-in' : ''} ${className}`}>
      {children}
    </div>
  );
}
