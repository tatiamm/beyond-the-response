/**
 * Typed content layer.
 *
 * Every statement the site makes about Elyon carries an explicit claim kind, and every
 * component or research stage carries separate implementation, deployment and validation
 * status. The UI renders each kind in its own visual material, so a visitor can tell a
 * recorded finding from an illustration before reading a word.
 */

/** What kind of statement this is. Drives the visual material. */
export type ClaimKind =
  /** Recorded research evidence: measured, frozen, attributable. Rendered as Ledger. */
  | 'recorded'
  /** Synthetic demonstration with illustrative values. Rendered as Signal. */
  | 'synthetic'
  /** A proposed or specified design that is not implemented. Rendered as Blueprint. */
  | 'proposal'
  /** An open question or hypothesis. Rendered as Horizon. */
  | 'speculative'
  /** A description of architecture that exists in the codebase. Rendered as Instrument. */
  | 'architecture';

export type Material = 'ledger' | 'signal' | 'blueprint' | 'horizon' | 'instrument';

export const materialOf: Record<ClaimKind, Material> = {
  recorded: 'ledger',
  synthetic: 'signal',
  proposal: 'blueprint',
  speculative: 'horizon',
  architecture: 'instrument',
};

export const claimLabel: Record<ClaimKind, string> = {
  recorded: 'Recorded evidence',
  synthetic: 'Synthetic illustration',
  proposal: 'Design proposal',
  speculative: 'Open question',
  architecture: 'Existing architecture',
};

/** How far a mechanism has been built. Never implies deployment or validation. */
export type Implementation =
  | 'designed' // documented design only
  | 'specified' // a full specification exists; nothing built
  | 'prototype' // detached research code, never merged
  | 'built' // merged into the codebase
  | 'removed' // built once, deliberately removed
  | 'planned'; // future work

/**
 * Activation as far as the codebase and project records show. Production activation is never
 * inferred from code or default configuration, and was not verified for this site.
 */
export type Deployment =
  | 'not-applicable'
  | 'not-deployed'
  | 'default-off' // merged behind a switch that is off by default in the code
  | 'isolated' // reported as deployed to an isolated environment (dated account)
  | 'core'; // in the core code path, not behind an off switch; live use not verified

/** What evidence exists about whether it works. */
export type Validation =
  | 'none' // no evaluation yet
  | 'offline-fixtures' // deterministic replay on synthetic fixtures
  | 'exploratory' // small exploratory model run, descriptive only
  | 'calibration' // small calibration with recorded outcomes
  | 'independent-challenge' // challenged by an independently authored set
  | 'pending'; // evaluation designed, not run

export interface Status {
  implementation: Implementation;
  deployment: Deployment;
  validation: Validation;
}

export const implementationLabel: Record<Implementation, string> = {
  designed: 'Designed',
  specified: 'Specification completed',
  prototype: 'Research prototype',
  built: 'Built (merged)',
  removed: 'Removed',
  planned: 'Planned',
};

export const deploymentLabel: Record<Deployment, string> = {
  'not-applicable': 'Not applicable',
  'not-deployed': 'Not deployed',
  'default-off': 'Off by default in the code',
  isolated: 'Isolated environment (Sep 2026 account)',
  core: 'In the core code path',
};

export const validationLabel: Record<Validation, string> = {
  none: 'Not formally evaluated',
  'offline-fixtures': 'Offline fixture replay',
  exploratory: 'Small exploratory run',
  calibration: 'Small calibration',
  'independent-challenge': 'Independent challenge',
  pending: 'Experimental validation pending',
};

/** Items that disclose detail beyond the earlier public account. Shown with a mark in the review build. */
export interface Disclosure {
  /** True when this item discloses detail that was not public before; each one has an owner decision. */
  newDisclosure?: boolean;
}

/** When the architecture statuses were inspected. Production activation was not checked. */
export const statusAsOf = '6 December 2026';
