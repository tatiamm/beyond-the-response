# Beyond the Response

**An interactive research exploration of AI identity, memory, continuity and cognitive architecture.**

**Live site: [beyond-the-response.netlify.app](https://beyond-the-response.netlify.app/)**

Beyond the Response is a single-page research website by Tatiana Makarova. It presents **Elyon Engine**, her experimental cognitive architecture and research environment, and the questions behind it: what would let an artificial system keep a persistent identity, accumulate experience, and carry a history that shapes what it does next?

The site is built so that a visitor can always tell what kind of statement they are looking at: recorded evidence, existing architecture, a synthetic illustration, a design proposal, or an open question.

> Version 0.4.2. Static site: no backend, no tracking, no cookies, no third-party requests, no live model calls.

## What the site contains

| # | Section | What it does |
|---|---|---|
| — | Opening and hero | The research question, *What makes intelligence continuous?*, with an optional short opening that can be skipped |
| 01 | Continuity Weave | Four synthetic sessions and the gaps between them: what persists, what is remembered, what is revised |
| 02 | The Anatomy of Presence | A prepared, AI-assisted motion study of the character Elyon that the visitor scrubs by hand, followed by a gradual turn from appearance to the architecture beneath it. Optional ambient music, off by default. Nothing in it observes or responds to the visitor. |
| 03 | Inside Elyon | The architecture as a constellation of domains around one identity, filterable by lens, with a technical deep dive |
| 04 | Inner Field | A synthetic terrain of illustrative tendencies, showing how state can carry consequences forward. It is not the implementation. |
| 05 | Memory Integrity Lab | Which parts of an exchange deserve to become memory, and with what authority: a synthetic memory gate, recorded research fixtures with predict-then-reveal, and the independent challenge of a rejected prototype |
| 06 | Research Phylogeny | How the research branched, failed, narrowed and continued over time. Rejected approaches stay visible. |
| 07 | Research Horizon | Working hypotheses and open questions |
| 08 | Method | Authorship, principles, what is not claimed, and the status vocabulary |

## Research scope

The project studies how **memory, internal state, continuity and self-recognition** could make an artificial system's behaviour more coherent and individual over time. It covers:
- persistent identity;
- how experience becomes memory, and with what authority;
- continuity across sessions;
- how an inner state can shape behaviour without scripting it.

### What is not claimed

- No claim of consciousness, sentience, AGI or a path to superintelligence.
- No claim of autonomy in the human sense, or of validated cognitive properties.
- Not human peer-reviewed. Evaluations so far use automated checks and AI evaluators.
- Synthetic illustrations show ideas, not measurements.
- Merged code is not production activation, and the site does not verify what is active in production.
- Elyon is a research environment, not a companion product.

## Methodology

### Every statement says what it is

Each item in the site's content carries a **claim kind**. Five visual materials keep them apart:

| Material | Claim kind | Look |
|---|---|---|
| Instrument | Existing architecture | blue glass |
| Ledger | Recorded evidence: frozen, measured, attributable | paper and ink |
| Signal | Synthetic illustration with invented values | teal light |
| Blueprint | Designed or specified, not built | dashed drafting lines |
| Horizon | Open questions and hypotheses | dusk, violet into ember |

### Three separate statuses for every architecture component

- **Implementation:** designed, specified, research prototype, built (merged), removed or planned.
- **Activation:** as the codebase and project records show it on the stated date, for example "in the core code path" or "off by default in the code". Production activation is never inferred from code or configuration.
- **Validation:** from "not formally evaluated" to offline fixtures, small exploratory runs, calibrations and independent challenge.

### Research principles

- **Freeze before evaluating.** Cases, expectations and hashes are fixed before any result is seen.
- **Exposed is not held out.** Once a test set has been seen, it serves regression only. New evidence needs new, independently authored cases.
- **Offline first, at zero cost.** Deterministic replay comes before any model call. Model runs need a separate decision.
- **Failures stay visible.** Rejected prototypes and failed calibrations are reported with their numbers.
- **Merged is not landed.** Built, off by default, active and validated are different states, and are reported separately.

### Authorship

Tatiana Makarova directs the research, formulates the questions, defines objectives, reviews results and makes architectural decisions. Implementation and evaluation are AI-assisted.

### Publication safety

Before each release:
- **An automated gate** (`scripts/verify-publication.mjs`) scans the repository and the build for secrets, personal data, private research terms, network or analytics code, and unapproved binaries.
- **Asset approval:** every image and sound must be explicitly approved by the author and recorded by hash in `approved-assets.json`.
- **A manual review** of the public text complements the automated checks.

## Run it locally

Requires Node `^22.22.2 || ^24.15.0 || >=26.0.0`. It is tested on 22.23.5, which is pinned in `.nvmrc` and `.node-version`.

```bash
npm ci
```

```bash
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Development server (owner-review mode, with review markers) |
| `npm test` | Content guards, page behaviour, sound and frame-loading logic, privacy and gate regression tests |
| `npm run build` | The publication build in `dist/` |
| `npm run preview` | Serves `dist/` locally; `npm run preview -- --host` also opens it to a phone on the same network |
| `npm run build:review` | The owner-review build in `dist-review/` |
| `npm run build:standalone` | A private single-file preview with every asset embedded |
| `npm run verify:publication` | Builds `dist/`, then runs the publication gate. The gate needs the author's private-terms list, which is not part of this repository. |
| `npm run approve:asset` | Records the author's approval of an image or audio file by hash |

## Technology

- **Stack:** React and TypeScript, built with Vite; Vitest for tests. A fully static build with relative paths, so it can be served from any static host.
- **Frame sequence:** the Anatomy of Presence draws 132 prepared WebP frames to a canvas. They load lazily, with a bounded decoded-frame cache, limited decode concurrency and graceful fallback.
- **Sound:** optional ambient music, a seamless Web Audio loop with gentle fades. It loads only when a visitor turns it on, and plays only while its section is on screen and the page is visible.
- **Accessibility:** every visual has a keyboard-accessible equivalent, and reduced motion is respected. The site was checked with axe and keyboard testing.
- **Hosting:** `public/_headers` sets a strict content security policy, protective headers, and long-lived caching for content-hashed assets. `netlify.toml` holds the Netlify build settings.

## Project structure

```
src/
  content/              all copy and data, typed and dated
  components/           one component per section, plus header, footer and status marks
  components/presence/  The Anatomy of Presence: section, plate, legend, sound control and hooks
  lib/                  canvas loop, motion preferences, frame store, ambient loop, Presence maths
  assets/fonts/         Inter, Newsreader and IBM Plex Mono (SIL Open Font License)
  assets/presence/      the 132 approved motion frames
  assets/audio/         the approved ambient soundtrack
public/                 favicon, third-party notices, font licences, hosting headers
scripts/                publication gate, scanning helpers, asset approval, standalone preview
tests/                  unit and behaviour tests
approved-assets.json    the author's hash-based approval record for every image and sound
```

## Rights

Copyright © 2026 Tatiana Makarova. **All rights reserved.**

The text, research content, design, character illustrations, music and project-specific code are not licensed for reuse, and no open-source licence is granted. Please ask before reusing any part of them.

Third-party components keep their own licences: React, React DOM and Scheduler (MIT), and the Newsreader, Inter and IBM Plex Mono typefaces (SIL Open Font License 1.1). See `NOTICE.md`, `public/THIRD-PARTY-NOTICES.txt` and `public/licenses/`.

The character illustrations and the ambient music are AI-assisted works created under the author's direction. Their provenance is described in `NOTICE.md` and recorded with each file in `approved-assets.json`.
