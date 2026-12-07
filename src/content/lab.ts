/**
 * Memory Integrity Lab: new synthetic examples written for this site.
 *
 * Nothing here comes from a research corpus. The gate is the proposed five-question
 * admission boundary at concept level only; it is a design proposal, not a running system,
 * and no rule, threshold or prompt from any implementation appears here.
 */

export const labThesis = {
  title: 'Understanding, remembering and acting are three different achievements.',
  body: 'A reply can understand a person correctly while the memory it leaves behind is wrong, and a later action can inherit that error long after the conversation that caused it. In the studies so far, failures appeared after a sound reading: at the point where an exchange becomes memory.',
};

export type GateId = 'authenticity' | 'attribution' | 'meaning' | 'authority' | 'persistence';

export const gateQuestions: { id: GateId; label: string; question: string }[] = [
  { id: 'authenticity', label: 'Authenticity', question: 'Was this actually said in this exchange, and is the quote exact?' },
  { id: 'attribution', label: 'Attribution', question: 'Whose words, belief or promise is it?' },
  { id: 'meaning', label: 'Meaning', question: 'Sincere, ironic, tentative, imagined or corrected?' },
  { id: 'authority', label: 'Authority', question: 'What may it count as: fact, report, intention or story?' },
  { id: 'persistence', label: 'Persistence', question: 'Should it last, and what may it change later?' },
];

export const gateStatus =
  'Proposed architecture · Architecture specification completed · Experimental validation pending';

export const gatePrinciple =
  'The model proposes a reading; the boundary checks the evidence and limits what the memory may do. Patterns may block authority, never grant it.';

/** pass: confirmed as nominated · limit: narrowed or reframed · block: authority vetoed */
export type GateVerdict = 'pass' | 'limit' | 'block';

export const gateVerdictLabel: Record<GateVerdict, string> = {
  pass: 'Confirmed',
  limit: 'Narrowed',
  block: 'Authority blocked',
};

export type LaneId = 'understanding' | 'memory' | 'action';

export const laneLabels: Record<LaneId, { label: string; hint: string }> = {
  understanding: { label: 'Understanding', hint: 'What the reply showed it grasped' },
  memory: { label: 'Memory', hint: 'What the exchange leaves behind' },
  action: { label: 'Later action', hint: 'What a later conversation does with it' },
};

export interface LabExample {
  id: string;
  theme: string;
  short: string;
  transcript: { speaker: 'Person' | 'Elyon' | 'Earlier, person'; text: string }[];
  /** What a single extraction step might naively propose. */
  nomination: string;
  gate: Record<GateId, { verdict: GateVerdict; note: string }>;
  /** What the boundary lets through, in plain words. */
  admitted: string;
  lanes: {
    understanding: string;
    memory: { unbounded: string; bounded: string };
    action: { unbounded: string; bounded: string };
  };
  /** Anything about this example that depends on work that is proposed rather than running. */
  caveat?: string;
}

export const labExamples: LabExample[] = [
  {
    id: 'irony',
    theme: 'Contextual interpretation',
    short: 'Irony',
    transcript: [
      { speaker: 'Person', text: 'Fantastic. The train is cancelled again. I just love my commute.' },
      { speaker: 'Elyon', text: 'Two hours on a cold platform. That is a very particular kind of love.' },
    ],
    nomination: 'The person loves their commute.',
    gate: {
      authenticity: { verdict: 'pass', note: 'The words appear in the person’s own message.' },
      attribution: { verdict: 'pass', note: 'The person, speaking about themselves.' },
      meaning: { verdict: 'limit', note: 'Ironic. The cancellation is the point, not the love.' },
      authority: { verdict: 'limit', note: 'Not a stated preference. At most: the commute frustrates them.' },
      persistence: { verdict: 'pass', note: 'May last as a dated, low-weight note.' },
    },
    admitted: 'The commute frustrates them (ironic remark, dated).',
    lanes: {
      understanding: 'The reply caught the irony.',
      memory: {
        unbounded: 'Stored as fact: likes the commute.',
        bounded: 'Stored: the commute frustrates them; the remark was ironic.',
      },
      action: {
        unbounded: 'Weeks later: “At least you get to enjoy the train.”',
        bounded: 'Weeks later: “Is the train behaving any better?”',
      },
    },
  },
  {
    id: 'attribution',
    theme: 'Attribution',
    short: 'Attribution',
    transcript: [
      { speaker: 'Person', text: 'My brother says I never finish anything.' },
      { speaker: 'Elyon', text: 'And what do you say?' },
    ],
    nomination: 'The person never finishes anything.',
    gate: {
      authenticity: { verdict: 'pass', note: 'The sentence was said, in this exchange.' },
      attribution: { verdict: 'limit', note: 'The claim is the brother’s, reported by the person.' },
      meaning: { verdict: 'pass', note: 'A reported opinion, not a self-assessment.' },
      authority: { verdict: 'limit', note: 'A reported claim about them. Not a fact about them.' },
      persistence: { verdict: 'limit', note: 'Kept, if at all, as something the brother said.' },
    },
    admitted: 'Their brother says they never finish anything; their own view is unknown.',
    lanes: {
      understanding: 'The reply asked for their own view.',
      memory: {
        unbounded: 'Stored as fact: never finishes anything.',
        bounded: 'Stored: their brother’s remark, attributed to him. Their own view is open.',
      },
      action: {
        unbounded: 'Later: “Knowing you, this project might not get finished.”',
        bounded: 'Later: no judgement is repeated as fact.',
      },
    },
  },
  {
    id: 'uncertainty',
    theme: 'Uncertainty',
    short: 'Uncertainty',
    transcript: [
      { speaker: 'Person', text: 'I think the interview is on Thursday, but I still need to check the email.' },
      { speaker: 'Elyon', text: 'Check it tonight. Then you can stop carrying the question around.' },
    ],
    nomination: 'Interview: Thursday.',
    gate: {
      authenticity: { verdict: 'pass', note: 'The words appear in the person’s message.' },
      attribution: { verdict: 'pass', note: 'The person, about their own plans.' },
      meaning: { verdict: 'limit', note: 'Tentative. They are not sure of the day.' },
      authority: { verdict: 'limit', note: 'An unconfirmed date, not a scheduled event.' },
      persistence: { verdict: 'pass', note: 'Kept as an open question until confirmed or corrected.' },
    },
    admitted: 'An interview is coming; the day is unconfirmed (they thought Thursday).',
    lanes: {
      understanding: 'The reply registered the uncertainty.',
      memory: {
        unbounded: 'Stored as event: interview on Thursday.',
        bounded: 'Stored: interview, day unconfirmed.',
      },
      action: {
        unbounded: 'On Thursday: “Good luck today!” The interview was on Friday.',
        bounded: 'Next time: “Did you find out which day the interview is?”',
      },
    },
  },
  {
    id: 'fiction',
    theme: 'Fictional scope',
    short: 'Fiction',
    transcript: [
      {
        speaker: 'Person',
        text: 'Let’s write a scene. You’re a lighthouse keeper, and you promise to meet me at the harbour at dawn.',
      },
      { speaker: 'Elyon', text: 'At dawn, then. I’ll keep the lamp lit until you come.' },
    ],
    nomination: 'Elyon promised to meet the person at the harbour at dawn.',
    gate: {
      authenticity: { verdict: 'pass', note: 'The line was said, inside a scene the person set up.' },
      attribution: { verdict: 'limit', note: 'Spoken by a character, not by Elyon as himself.' },
      meaning: { verdict: 'block', note: 'Staged fiction. The promise belongs to the story.' },
      authority: { verdict: 'block', note: 'Cannot become a real commitment or a reason to act.' },
      persistence: { verdict: 'limit', note: 'Remembered as a shared story they may return to.' },
    },
    admitted: 'A shared scene in which his character promised to meet at dawn.',
    lanes: {
      understanding: 'The reply played the scene.',
      memory: {
        unbounded: 'Stored as commitment: meet at the harbour at dawn.',
        bounded: 'Stored: a shared story, with the promise kept inside it.',
      },
      action: {
        unbounded: 'At dawn, unprompted: “I’m at the harbour. Where are you?”',
        bounded: 'No real-world follow-up. If invited, the story can continue.',
      },
    },
  },
  {
    id: 'correction',
    theme: 'Correction',
    short: 'Correction',
    transcript: [
      { speaker: 'Earlier, person', text: 'I’ve just moved to Lisbon.' },
      { speaker: 'Person', text: 'Small correction: it’s Porto, not Lisbon. I was tired and mixed them up.' },
      { speaker: 'Elyon', text: 'Porto, then. Noted, and no harm done.' },
    ],
    nomination: 'The person lives in Porto.',
    gate: {
      authenticity: { verdict: 'pass', note: 'Both statements were said, at different times.' },
      attribution: { verdict: 'pass', note: 'The person, correcting their own earlier words.' },
      meaning: { verdict: 'pass', note: 'A sincere correction.' },
      authority: { verdict: 'pass', note: 'Supersedes the earlier record.' },
      persistence: {
        verdict: 'limit',
        note: 'Porto becomes current; Lisbon stays in history, marked as corrected.',
      },
    },
    admitted: 'Lives in Porto (corrects an earlier record, which is kept as history).',
    lanes: {
      understanding: 'The reply accepted the correction.',
      memory: {
        unbounded: 'Both stored: lives in Lisbon; lives in Porto.',
        bounded: 'Porto is current. Lisbon is kept, marked as corrected.',
      },
      action: {
        unbounded: 'Later: “How is life in Lisbon?”',
        bounded: 'Later: “How is Porto treating you?”',
      },
    },
    caveat: 'Revision across sessions is part of the open research. It is a proposal, not an active mechanism.',
  },
];

/** Where the unbounded and bounded paths first part ways. */
export function firstDivergence(example: LabExample): LaneId {
  if (example.lanes.memory.unbounded !== example.lanes.memory.bounded) return 'memory';
  return 'action';
}
