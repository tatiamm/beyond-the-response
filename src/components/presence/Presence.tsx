import { useRef, useState } from 'react';
import {
  landmarks,
  origins,
  plateNote,
  portraitLabels,
  presenceCopy,
  provenance,
  soundProvenance,
} from '../../content/presence';
import { PREVIEW } from '../../content/site';
import { useInView } from '../../lib/motion';
import {
  beneathAmount,
  FRAME_COUNT,
  frameIndex,
  LAST_FRAME,
  MAX_POS,
  nearContactLight,
  nearestLandmark,
  reveal,
  valueText,
} from '../../lib/presence';
import { ClaimTag, SectionHead } from '../Marks';
import { PresenceLegend, legendRows } from './PresenceLegend';
import { PresencePlate } from './PresencePlate';
import { PresenceSound } from './PresenceSound';
import { usePresenceFrames } from './usePresenceFrames';
import { usePresenceScrubber } from './usePresenceScrubber';
import { usePresenceSound } from './usePresenceSound';
import '../../presence.css';

const stops = landmarks.map((l) => l.pos);
const zoneSplit = LAST_FRAME / MAX_POS;

/**
 * The Anatomy of Presence. A prepared, AI-assisted motion study of the character Elyon, scrubbed
 * by the visitor, then a gradual turn from appearance to the architecture beneath it. The figure
 * never moves by itself, and nothing here observes or responds to the visitor.
 */
export function Presence({ still }: { still: boolean }) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Frames load only when the section comes within about two screens of the viewport.
  const near = useInView(sectionRef, { once: true, rootMargin: '1200px 0px' });
  const { pos, stageRef, dragging, goTo, next, previous, onSliderInput, onSliderKeyDown, stageHandlers } =
    usePresenceScrubber(still);
  const frames = usePresenceFrames(canvasRef, pos, near);
  const sound = usePresenceSound(sectionRef);

  const b = beneathAmount(pos);
  const active = nearestLandmark(stops, pos);
  const landmark = landmarks[active];
  const light = nearContactLight(pos);
  const legendOpacity = reveal.legend(b);
  const legendVisible = b > 0.02;
  const legendInteractive = reveal.legendInteractive(b);
  // On narrow screens the legend takes no space until it is first revealed (below the controls,
  // so nothing above it moves); after that its space is kept, and only its opacity changes.
  const [legendOpened, setLegendOpened] = useState(false);
  if (legendVisible && !legendOpened) setLegendOpened(true);

  const requested = frameIndex(pos);
  const shownFrame = frames.rendered ?? requested;
  const readout = pos <= LAST_FRAME ? `Frame ${shownFrame + 1} / ${FRAME_COUNT}` : `Beneath ${Math.round(b * 100)}%`;
  const investigating = pos > LAST_FRAME;

  return (
    <section ref={sectionRef} className="section presence" id="presence" aria-labelledby="presence-title">
      <div className="wrap">
        <SectionHead
          index={presenceCopy.index}
          kicker={presenceCopy.kicker}
          title={presenceCopy.title}
          lede={presenceCopy.question}
          id="presence-title"
        >
          <p className="presence-supporting">{presenceCopy.supporting}</p>
        </SectionHead>

        <div className="presence-origins">
          <p className="kicker">{origins.title}</p>
          {origins.paragraphs.map((t) => (
            <p key={t.slice(0, 24)}>{t}</p>
          ))}
        </div>

        <div className="presence-grid">
          <div className="presence-figure">
            <div
              ref={stageRef}
              className="presence-stage"
              data-dragging={dragging ? 'true' : 'false'}
              data-zone={investigating ? 'beneath' : 'frames'}
              {...stageHandlers}
            >
              <canvas
                ref={canvasRef}
                className="presence-canvas"
                width={frames.width}
                height={frames.height}
                role="img"
                aria-label={landmark.alt}
                style={{
                  filter: `brightness(${(reveal.brightness(b) + 0.06 * light).toFixed(3)}) contrast(${(1.03 + 0.04 * light).toFixed(3)}) saturate(${reveal.saturation(b).toFixed(3)})`,
                }}
                {...(PREVIEW ? { 'data-pos': pos.toFixed(2), 'data-beneath': b.toFixed(3), 'data-status': frames.status } : {})}
              />
              <div className="presence-vignette" aria-hidden="true" />
              <div className="presence-rim" aria-hidden="true" style={{ opacity: 0.55 * light }} />
              <PresencePlate b={b} count={legendRows.length} />
              <span className="presence-study" aria-hidden="true" style={{ opacity: 1 - legendOpacity }}>
                {portraitLabels.study}
              </span>
              {frames.status === 'loading' && frames.rendered === null && (
                <span className="presence-loading" aria-hidden="true">
                  Loading frames…
                </span>
              )}
              {frames.status === 'error' && (
                <p className="presence-failed" role="status">
                  {portraitLabels.failed}
                </p>
              )}
            </div>
            <div className="presence-hint">
              <ClaimTag kind="synthetic" label={portraitLabels.claim} />
              <span>{portraitLabels.hint}</span>
              <PresenceSound status={sound.status} failures={sound.failures} onToggle={sound.toggle} />
            </div>
          </div>

          <div className="presence-panel">
            <p className="presence-step">
              <span className="presence-mode" data-mode={investigating ? 'investigation' : 'observation'}>
                {investigating ? portraitLabels.investigation : portraitLabels.observation}
              </span>
              <span aria-hidden="true"> · </span>
              View {active + 1} of {landmarks.length} · {landmark.label}
            </p>
            <div className="presence-stack presence-titles">
              {landmarks.map((l, i) => (
                <h3 key={l.id} className={i === active ? 'presence-title is-active' : 'presence-title'} aria-hidden={i === active ? undefined : 'true'}>
                  {l.title}
                </h3>
              ))}
            </div>
            <div className="presence-stack presence-captions" aria-hidden="true">
              {landmarks.map((l, i) => (
                <p key={l.id} className={i === active ? 'presence-caption is-active' : 'presence-caption'}>
                  {l.caption}
                </p>
              ))}
            </div>
            {/* One announcement per change of view, without reading the hidden alternatives. */}
            <p className="visually-hidden" aria-live="polite" aria-atomic="true">
              {landmark.caption}
            </p>

            <div className="presence-controls">
              <div className="presence-slider-row">
                <label className="presence-slider-label" htmlFor="presence-angle">
                  {portraitLabels.slider}
                </label>
                <span className="presence-readout" aria-hidden="true">
                  {readout}
                </span>
              </div>
              <input
                id="presence-angle"
                className="presence-slider"
                type="range"
                min={0}
                max={MAX_POS}
                step="any"
                value={pos}
                aria-valuetext={valueText(pos, landmark.label)}
                onChange={(e) => onSliderInput(Number(e.target.value))}
                onKeyDown={onSliderKeyDown}
              />
              <ol className="presence-ticks" aria-label="Views">
                {landmarks.map((l, i) => {
                  const f = l.pos / MAX_POS;
                  return (
                    <li
                      key={l.id}
                      data-active={i === active}
                      style={{ left: `calc(9px + (100% - 18px) * ${f.toFixed(4)})`, transform: `translateX(${(-100 * f).toFixed(1)}%)` }}
                    >
                      <button
                        type="button"
                        className="presence-tick"
                        onClick={() => goTo(l.pos)}
                        aria-label={`Go to ${l.tickLabel}`}
                        aria-current={i === active ? 'step' : undefined}
                      >
                        <span className="tl-full">{l.tickLabel}</span>
                        <span className="tl-short" aria-hidden="true">
                          {l.shortLabel}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
              <div className="presence-zones" aria-hidden="true" style={{ gridTemplateColumns: `${zoneSplit}fr ${1 - zoneSplit}fr` }}>
                <span data-active={!investigating}>{portraitLabels.observation}</span>
                <span data-active={investigating}>{portraitLabels.investigation}</span>
              </div>
              <div className="presence-buttons">
                <button type="button" className="btn btn-sm" onClick={previous} disabled={pos <= 0.5}>
                  ← Previous view
                </button>
                <button type="button" className="btn btn-sm" onClick={next} disabled={pos >= MAX_POS - 0.5}>
                  Next view →
                </button>
              </div>
            </div>

            <div
              className="presence-legend"
              data-opened={legendOpened ? 'true' : 'false'}
              aria-hidden={legendVisible ? undefined : 'true'}
              style={{ opacity: legendOpacity, visibility: legendVisible ? 'visible' : 'hidden', pointerEvents: legendInteractive ? 'auto' : 'none' }}
            >
              <PresenceLegend rows={legendRows} />
              <p className="presence-plate-note">{plateNote}</p>
              <a className="presence-link" href="#elyon" tabIndex={legendInteractive ? 0 : -1}>
                Open the architecture: Inside Elyon →
              </a>
            </div>
          </div>
        </div>

        <p className="caveat presence-provenance">{provenance}</p>
        <p className="caveat presence-provenance-sound">{soundProvenance}</p>
      </div>
    </section>
  );
}
