# Beyond the Response

**An interactive research exploration of AI identity, memory, continuity and cognitive architecture.**

**Live demonstration: [beyond-the-response.netlify.app](https://beyond-the-response.netlify.app/)**

> Beyond the Response is a public research demonstrator derived from Elyon Engine, an ongoing independent research project exploring AI identity, memory, continuity, adaptive state, and agency.
>
> The demonstrator is not the underlying cognitive architecture itself. It presents selected architectural concepts, documented experiments, independently reviewed findings, negative results, and open research questions developed through months of iterative, AI-assisted engineering and investigation.
>
> The underlying engine remains private. This repository provides the technical implementation of the public research experience.

## Contents

- [The demonstrator and the research behind it](#the-demonstrator-and-the-research-behind-it)
- [Purpose and origins](#purpose-and-origins)
- [How to read the evidence](#how-to-read-the-evidence)
- [Negative results and evidence-based decisions](#negative-results-and-evidence-based-decisions)
- [Roles and the use of AI](#roles-and-the-use-of-ai)
- [What is not claimed](#what-is-not-claimed)
- [The demonstrator, section by section](#the-demonstrator-section-by-section)
- [Engineering](#engineering)
- [Build and run](#build-and-run)
- [Quality assurance](#quality-assurance)
- [Known limitations](#known-limitations)
- [Rights](#rights)

## The demonstrator and the research behind it

Two different things are involved here, and they should not be confused.

| | **Elyon Engine** (private) | **Beyond the Response** (this repository) |
|---|---|---|
| What it is | The underlying cognitive architecture and research environment: identity, inner state, memory, continuity, world grounding, agency and adaptation | A public, static website that presents selected parts of that research to visitors |
| Scope of work | An ongoing independent research project. The site's Research Phylogeny traces its research lines from March 2026. | A separate front-end application, built to communicate the research. Its own development is a small part of the overall work. |
| What it contains | Architecture, experiments, evaluations and records | Typed, dated public summaries, interactive illustrations and the code that renders them |
| Availability | Private. No engine code, prompts, data, conversations or raw research archives are in this repository. | Public source; live at the address above |

**What the demonstrator presents** about the engine, it presents as documented. Architecture statuses describe the engine's codebase and project records as inspected on 6 December 2026. Production activation was not verified, and the site does not claim it.

## Purpose and origins

In the author's words, from the demonstrator's section *The Anatomy of Presence*:

> This research began with a question I could not put down. I have long been drawn to artificial characters that seem present: figures in games and stories that appear to carry an inner life. Extended conversations with language models made that impression both harder to dismiss and harder to trust.
>
> I turned to research on human cognition and to theories of consciousness for a vocabulary. Over time, the question narrowed into working hypotheses about memory, internal state, continuity and self-recognition. Elyon Engine is where those hypotheses moved from philosophical inquiry into something that can be built, tested and corrected.
>
> The work has been collaborative from the start. I set the questions and make the decisions; AI systems have been partners in conversation, implementation and evaluation.

The demonstrator asks one question throughout: *What makes intelligence continuous?* In other words, what would let an artificial system keep a persistent identity, accumulate experience, and carry a history that shapes what it does next?

## How to read the evidence

Every item of content carries a **claim kind**, and the site renders each kind in its own visual material, so that a visitor, or a reviewer, can always tell what kind of statement they are looking at.

| Claim kind | What it means | Material on the site |
|---|---|---|
| **Implemented mechanism** | Architecture that exists in Elyon Engine's code | Instrument (blue glass) |
| **Recorded evidence** | Frozen, measured and attributable results of research studies | Ledger (paper and ink) |
| **Illustrative simulation** | A synthetic illustration with invented values. It shows an idea, not a measurement or the implementation. | Signal (teal light) |
| **Proposed architecture** | Designed or specified, not built | Blueprint (dashed drafting lines) |
| **Speculative hypothesis** | An open question or working hypothesis | Horizon (dusk, violet into ember) |

Architecture components additionally carry **three separate statuses**, because "built", "switched on" and "shown to work" are different claims:

- **Implementation:** designed, specified, research prototype, built (merged), removed or planned.
- **Activation:** as the codebase and project records show it on the stated date, for example "in the core code path" or "off by default in the code". Production activation is never inferred from code or configuration.
- **Validation:** from "not formally evaluated" to offline fixtures, small exploratory runs, calibrations and independent challenge.

## Negative results and evidence-based decisions

Rejected approaches stay visible: they are part of the evidence. The research follows five principles, stated on the site:

- **Freeze before evaluating.** Cases, expectations and hashes are fixed before any result is seen.
- **Exposed is not held out.** Once a test set has been seen, it serves regression only. New evidence needs new, independently authored cases.
- **Offline first, at zero cost.** Deterministic replay comes before any model call. Model runs need a separate decision.
- **Failures stay visible.** Rejected prototypes and failed calibrations are reported with their numbers.
- **Merged is not landed.** Built, off by default, active and validated are different states, and are reported separately.

Examples the site reports:

| What was tried | What happened | Decision |
|---|---|---|
| Semantic memory boundary prototype (S-04): narrow deterministic rules for naming, fiction cues and conditions | Passed its 103 targeted tests, then failed an independent challenge (5 cases improved, 12 regressed) | Rejected and never merged. The challenge is shown in the Memory Integrity Lab. |
| Returning-context bridge: two instruction variants meant to reconnect a returning conversation with what it was about | A small six-run calibration gave 2 clear, 1 ambiguous and 3 failed results (as reported in the author's portfolio) | Replaced by the returning-context anchor |
| "Trust the model's interpretation": accept a structured model reading once its quote checks out | A citation can be authentic while its interpretation is wrong | Rejected |

The Research Phylogeny section shows how each research line branched, failed, narrowed and continued, with rejected branches marked.

## Roles and the use of AI

**Tatiana Makarova** is the independent researcher, project creator and research lead. She directs the research, formulates the questions, defines objectives, reviews results and makes the architectural decisions.

**AI-assisted engineering.** Implementation is AI-assisted, both in Elyon Engine and in this demonstrator.

**AI-assisted evaluation.** Evaluation is also AI-assisted:
- "Independent" means the cases come from independently authored challenge sets, with automated checks and AI evaluators, kept separate from the material a mechanism was developed against.
- It does **not** mean human peer review: the work has not been human peer-reviewed.

**Creative assets.** The character illustrations, a motion study of the character Elyon, and the optional ambient music are AI-assisted works created under the author's direction. Their provenance is described in `NOTICE.md` and recorded with each file in `approved-assets.json`.

## What is not claimed

- No claim of consciousness, sentience, AGI or a path to superintelligence.
- No claim of autonomy in the human sense, or of validated cognitive properties.
- Not human peer-reviewed. Evaluations so far use automated checks and AI evaluators.
- Synthetic illustrations show ideas, not measurements.
- Merged code is not production activation, and the site does not verify what is active in production.
- Elyon is a research environment, not a companion product.

## The demonstrator, section by section

| # | Section | What it does |
|---|---|---|
| — | Opening and hero | The research question, with an optional short opening that can be skipped |
| 01 | Continuity Weave | Four synthetic sessions and the gaps between them: what persists, what is remembered, what is revised |
| 02 | The Anatomy of Presence | The research origins; a prepared motion study of the character Elyon that the visitor scrubs by hand; then a gradual turn from appearance to the architecture beneath it. Optional ambient music, off by default. Nothing in it observes or responds to the visitor. |
| 03 | Inside Elyon | The architecture as a constellation of domains around one identity, filterable by lens, with a technical deep dive and per-component statuses |
| 04 | Inner Field | A synthetic terrain of illustrative tendencies, showing how state can carry consequences forward. It is not the implementation. |
| 05 | Memory Integrity Lab | Which parts of an exchange deserve to become memory, and with what authority: a synthetic memory gate, recorded research fixtures with predict-then-reveal, and the independent challenge of a rejected prototype |
| 06 | Research Phylogeny | The research history as branching lanes, including rejected approaches |
| 07 | Research Horizon | Working hypotheses and open questions |
| 08 | Method | Authorship, principles, what is not claimed, and the status vocabulary |

## Engineering

**Stack**
- React 19 and TypeScript, built with Vite; Vitest with jsdom for tests.
- A fully static build with relative paths, so it can be served from a domain root or a subdirectory.
- No backend, no environment variables, no tracking, no cookies, no third-party requests, no live model calls.

**Design choices worth knowing**
- **Content as typed data.** All copy and research summaries live in `src/content/` as typed, dated objects. Each carries its claim kind and statuses, and the components render from them.
- **Frame sequence.** *The Anatomy of Presence* draws 132 prepared WebP frames to a canvas. Frames load lazily, with a bounded cache of decoded frames, limited decode concurrency, stale-work cancellation and nearest-frame fallback.
- **Sound.** The optional music is a seamless Web Audio loop. It loads only after the visitor turns it on, from a separate script chunk; the site contains no network-request code. It plays only while its section is on screen and the page is visible. The Sound control reads "On" only once playback is confirmed.
- **Accessibility.** Every visual has a keyboard-accessible equivalent (button lists, tabs, tables or text). Reduced motion is respected, and canvases pause off screen.
- **Hosting.** `public/_headers` sets a strict content security policy (only the site's own scripts, styles, images and fonts; no network connections; no framing), protective headers, and long-lived caching for content-hashed assets. `netlify.toml` holds the build settings.

**Repository structure**

```
src/
  content/              copy and research data: typed, dated, each item with its claim kind
  components/           one component per section, plus header, footer and status marks
  components/presence/  The Anatomy of Presence: section, plate, legend, sound control and hooks
  lib/                  canvas loop, motion preferences, frame store, ambient audio loop, Presence maths
  assets/fonts/         Inter, Newsreader and IBM Plex Mono (SIL Open Font License)
  assets/presence/      the 132 approved motion frames
  assets/audio/         the approved ambient soundtrack
public/                 favicon, third-party notices, font licences, hosting headers
scripts/                publication gate, scanning helpers, asset approval, standalone preview
tests/                  unit and behaviour tests
approved-assets.json    the author's hash-based approval record for every image and sound
```

## Build and run

Requires Node `^22.22.2 || ^24.15.0 || >=26.0.0`. It is tested on 22.23.5, which is pinned in `.nvmrc` and `.node-version`. `.npmrc` enforces the engine range, and every dependency version is exact.

```bash
npm ci
```

```bash
npm test
```

```bash
npm run build
```

```bash
npm run preview
```

| Command | What it does |
|---|---|
| `npm run dev` | Development server (owner-review mode, with review markers) |
| `npm test` | The full test suite |
| `npm run typecheck` | TypeScript check |
| `npm run build` | The publication build in `dist/` |
| `npm run preview` | Serves `dist/` locally; `npm run preview -- --host` also opens it to a phone on the same network |
| `npm run build:review` | The owner-review build in `dist-review/` |
| `npm run build:standalone` | A single-file preview with every asset embedded, for offline review |
| `npm run verify:publication` | Builds `dist/`, then runs the publication gate (see below) |
| `npm run approve:asset` | Records the author's approval of an image or audio file by hash |

**Reproducibility.** During release preparation, a clean export of the source, installed with `npm ci`, produced a production build that was byte-identical to the release package deployed to Netlify.

## Quality assurance

**Unit and behaviour tests.** 139 Vitest tests in 8 files, run with `npm test`:

| Area | What the tests check |
|---|---|
| Content guards | Wording and claim rules (for example, no claim of consciousness), figures and their arithmetic, and the structure of the research history |
| Page behaviour | Every interactive section, keyboard operation, the opening, and the notices dialog |
| The Anatomy of Presence | Position, landmark and key mapping; the reversible reveal; frame-store cache bounds, decode order and concurrency, stale work, failures and cleanup |
| Sound | Off by default, a single load, fades, suspension, tab visibility, failure and retry, Safari behaviours with fakes, and a truthful On/Off state |
| Privacy and publication | Generic privacy checks over the repository and build, and regression tests for the publication gate and asset approval |

**Publication gate.** `scripts/verify-publication.mjs` is mandatory before every release. It fails on:
- secrets, personal data, absolute paths, commit hashes, network or analytics code, or session identifiers;
- private research terms, held in a list outside this repository;
- binaries that are neither pinned fonts nor approved assets;
- data embedded in data URIs, which is decoded and scanned;
- forbidden kinds of file;
- missing licence notices.

The private-terms list is not part of this repository, so the full gate can only be run by the author. The generic checks run in `npm test`.

**Asset approval.** No image or sound ships without the author's explicit approval, recorded by path, SHA-256, size, type and properties (image dimensions, or audio sample rate, channels and duration). Files carrying metadata are refused. Any later change to an approved file fails the gate.

**Browser and device checks during development.**
- Builds were exercised in headless Chromium: interaction, accessibility with axe, keyboard order, layout at many widths, and the security headers. Those test harnesses are not included in this repository.
- The author confirmed the v0.4.2 audio playback and the mobile slider on an iPhone in Safari.

## Known limitations

- **Evidence.** The research has not been human peer-reviewed. Studies are small and reported descriptively; no figure on the site is a production rate or a model ranking. Architecture statuses are as inspected on 6 December 2026; production activation was not verified.
- **Illustrations.** Synthetic illustrations show ideas, not measurements. The Presence portrait is a prepared, AI-assisted image sequence, not a live render or a cognitive process.
- **Browser coverage.** Automated checks ran in Chromium, and iPhone Safari was confirmed by hand. Other browsers, including Firefox, desktop Safari and Android browsers, were not systematically tested.
- **Data use on phones.** The Presence frames (about 5 MB) download when the section comes near.
- **Older iPhones.** Where Safari lacks the Audio Session API, Silent Mode mutes the optional music, and a web page cannot detect that.
- **Keyboard order on small screens.** The Sound button comes before the viewing-angle slider in the Tab order, although it is displayed below it.
- **The full publication gate** needs the author's private-terms list, which is not public.

## Rights

Copyright © 2026 Tatiana Makarova. **All rights reserved.**

The text, research content, design, character illustrations, music and project-specific code are not licensed for reuse. No open-source licence is granted. Please ask before reusing any part of them.

Third-party components keep their own licences: React, React DOM and Scheduler (MIT), and the Newsreader, Inter and IBM Plex Mono typefaces (SIL Open Font License 1.1). See `NOTICE.md`, `public/THIRD-PARTY-NOTICES.txt` and `public/licenses/`.
