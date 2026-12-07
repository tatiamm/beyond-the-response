/**
 * The Anatomy of Presence: copy and landmarks.
 *
 * The portrait is a prepared, AI-assisted motion study: 132 frames generated in advance, in which
 * the figure turns. The visitor's input only chooses which frame is shown. Nothing on this page
 * sees the visitor, responds to them or runs a model, and the copy must not suggest otherwise: no
 * claim that only the viewpoint moved, and no reading of the figure as evidence of inner states.
 */

import { LAST_FRAME, MAX_POS } from '../lib/presence';

export const presenceCopy = {
  index: '02 · Presence',
  kicker: 'Threshold · from appearance to architecture',
  title: 'The Anatomy of Presence',
  question: 'Where does simulation end, and something else begin?',
  supporting: 'A convincing presence is not yet an explanation.',
};

/** Research origins, in the author's voice. No private conversation or essay is quoted. */
export const origins = {
  title: 'Where the question came from',
  paragraphs: [
    'This research began with a question I could not put down. I have long been drawn to artificial characters that seem present: figures in games and stories that appear to carry an inner life. Extended conversations with language models made that impression both harder to dismiss and harder to trust.',
    'I turned to research on human cognition and to theories of consciousness for a vocabulary. Over time, the question narrowed into working hypotheses about memory, internal state, continuity and self-recognition. Elyon Engine is where those hypotheses moved from philosophical inquiry into something that can be built, tested and corrected.',
    'The work has been collaborative from the start. I set the questions and make the decisions; AI systems have been partners in conversation, implementation and evaluation.',
  ],
};

export interface PresenceLandmark {
  id: 'away' | 'profile' | 'quarter' | 'near' | 'beneath';
  /** Full name: step line and assistive text. */
  label: string;
  /** Tick label on the slider (the full name stays in its accessible name). */
  tickLabel: string;
  /** Tick label on narrow panels. */
  shortLabel: string;
  /** Position on the continuous scale (see src/lib/presence.ts). */
  pos: number;
  title: string;
  caption: string;
  /** Text alternative for the portrait while this landmark is the nearest. */
  alt: string;
}

export const landmarks: readonly PresenceLandmark[] = [
  {
    id: 'away',
    label: 'Turned away',
    tickLabel: 'Turned away',
    shortLabel: 'Away',
    pos: 0,
    title: 'Seen from behind',
    caption:
      'Seen from behind, he is only a figure. What you see is a prepared illustration: a sequence of frames generated in advance, not a live render.',
    alt: 'Illustration of the character Elyon seen from behind: hair, ear and the high collar of a dark jacket, his face turned away into shadow.',
  },
  {
    id: 'profile',
    label: 'Profile',
    tickLabel: 'Profile',
    shortLabel: 'Profile',
    pos: 42,
    title: 'A turn of the head',
    caption:
      'A turn of the head reads as attention. Here the turn was generated in advance: your movement only chooses which prepared frame you see.',
    alt: 'Illustration of the character Elyon in right profile, looking past the frame.',
  },
  {
    id: 'quarter',
    label: 'Three-quarter',
    tickLabel: 'Three-quarter',
    shortLabel: 'Quarter',
    pos: 88,
    title: 'A further turn',
    caption:
      'As he turns further, more of his face comes into view. Nothing here responds to you: the motion was made before you arrived, and it plays only as far as you take it.',
    alt: 'Illustration of the character Elyon in three-quarter view, looking past the viewer.',
  },
  {
    id: 'near',
    label: 'Near eye contact',
    tickLabel: 'Near contact',
    shortLabel: 'Contact',
    pos: LAST_FRAME,
    title: 'Near eye contact',
    caption:
      'For a moment his gaze seems to meet yours. It does not see you: you chose this frame. A convincing expression is not a report of what is inside.',
    alt: 'Illustration of the character Elyon in a near-frontal view, his gaze passing just beside the viewer.',
  },
  {
    id: 'beneath',
    label: 'Beneath',
    tickLabel: 'Beneath',
    shortLabel: 'Beneath',
    pos: MAX_POS,
    title: 'Beneath the presence',
    caption:
      'What lies beneath the appearance of presence is an architecture we can examine. Whether such mechanisms could ever support consciousness remains an open question.',
    alt: 'The illustration recedes; a numbered plate of seven architecture domains appears beneath it.',
  },
];

export const landmarkPositions: readonly number[] = landmarks.map((l) => l.pos);

/** Labels on and under the portrait. */
export const portraitLabels = {
  study: 'Motion study · generated frames',
  claim: 'Character illustration',
  hint: 'Drag sideways on the image, or use the slider. He stays where you stop.',
  slider: 'Viewing angle',
  observation: 'Observation',
  investigation: 'Investigation',
  failed: 'The illustration could not be displayed. The captions, the slider and the architecture plate still work.',
};

/** Under the plate legend: what the numbered plate is, and what it is not. */
export const plateNote =
  'The plate maps the seven architecture domains described in Inside Elyon, with their statuses. It is a map of the design, not a reading of any inner state.';

export const provenance =
  'The portrait is an AI-assisted character illustration, created under the author’s artistic direction: 132 frames from three short AI-generated video segments, prepared in advance. Your movement selects among them. Nothing here sees you, responds to you or runs a model, and the motion is not a live cognitive process or evidence of consciousness.';

/** The optional soundtrack: what it is, and when it plays. */
export const soundProvenance =
  'Sound is off unless you turn it on. The optional ambient music, “Threshold”, is an AI-assisted procedural composition made for this section; it plays only while this section is on screen, and loads from this site only when you turn it on.';
