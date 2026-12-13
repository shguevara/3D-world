import type { ArborId } from '../core/constants';
import type { PhaseId } from '../core/constants';
import type { ChapterId } from '../scene/presets';
import type { ComponentId } from './components';

export interface ChapterText {
  id: ChapterId;
  title: string;
  /** Title split for the two-line navigation label. */
  nav: [string, string];
  question: string;
  heading: string;
  lead: string;
}

export const CHAPTERS: readonly ChapterText[] = [
  {
    id: 1,
    title: 'The Mystery of Time',
    nav: ['The Mystery', 'of Time'],
    question: 'How does a spring keep time?',
    heading: 'A mechanical timekeeper',
    lead: 'A mechanical watch stores energy in a spring, passes it through a train of wheels, releases it one small step at a time, and uses a swinging balance to keep those steps even.',
  },
  {
    id: 2,
    title: 'Beneath the Dial',
    nav: ['Beneath', 'the Dial'],
    question: 'What is inside?',
    heading: 'Four systems, one purpose',
    lead: 'You are looking at the back of the movement, so the crown is now on the left. Pick a system to see which parts belong to it.',
  },
  {
    id: 3,
    title: 'Capturing Energy',
    nav: ['Capturing', 'Energy'],
    question: 'Where does the energy live?',
    heading: 'Winding fills the spring',
    lead: 'Turning the crown turns the ratchet wheel and the arbor at the centre of the barrel. The spring wraps tighter around it. The click stops it from slipping back.',
  },
  {
    id: 4,
    title: 'The Transmission',
    nav: ['The', 'Transmission'],
    question: 'How does the push travel?',
    heading: 'Each wheel turns faster than the last',
    lead: 'A large wheel drives a small pinion, so every step is quicker and lighter than the one before. Wheels that touch always turn in opposite directions.',
  },
  {
    id: 5,
    title: 'Inside a Tick',
    nav: ['Inside', 'a Tick'],
    question: 'What stops the spring from simply unwinding?',
    heading: 'One tick, five steps',
    lead: 'The train is held under load. The returning balance releases the lock. Energy from the train pushes the balance on. The opposite pallet catches the wheel. Then it repeats on the other side.',
  },
  {
    id: 6,
    title: 'Energy Becomes Time',
    nav: ['Energy', 'Becomes Time'],
    question: 'How do beats become hours?',
    heading: 'Counted beats, shown as time',
    lead: 'Five releases make one second. The same small steps, carried through the gears, move all three hands.',
  },
];

export interface PhaseText {
  id: PhaseId;
  name: string;
  short: string;
  text: (active: string, opposite: string) => string;
}

export const PHASE_TEXT: readonly PhaseText[] = [
  {
    id: 'unlock',
    name: 'Unlock',
    short: 'Balance frees the lock',
    text: (a) => `The returning balance brings its jewel into the fork and swings the lever. The ${a} pallet slides off the tooth it was holding. The wheel has not moved yet.`,
  },
  {
    id: 'impulse',
    name: 'Impulse',
    short: 'Wheel pushes the balance',
    text: (a) => `Now the wheel turns. Its tooth slides along the end of the ${a} pallet, pushes the fork, and the fork pushes the balance on its way. This replaces the energy the balance loses.`,
  },
  {
    id: 'drop',
    name: 'Drop',
    short: 'Tooth leaves the pallet',
    text: (a, o) => `The tooth leaves the ${a} pallet. For an instant nothing holds the wheel, and it turns freely towards the ${o} pallet.`,
  },
  {
    id: 'bank',
    name: 'Opposite lock',
    short: 'Other pallet catches',
    text: (_a, o) => `The ${o} pallet catches a tooth and the whole train stops. The fork settles against its stop. One release is counted.`,
  },
  {
    id: 'free',
    name: 'Free swing',
    short: 'Balance swings alone',
    text: (_a, o) => `The balance swings out, the hairspring slows it, turns it round and brings it back. The wheel stays locked on the ${o} pallet the whole time.`,
  },
];

/** Story order for "Follow the train". */
export const TRAIN_STEPS: readonly { id: ComponentId; arbor: ArborId; title: string; text: string; mesh: string | null }[] = [
  { id: 'barrel', arbor: 'barrel', title: 'Barrel', text: 'The spring turns the drum slowly and with the most force.', mesh: null },
  { id: 'centreWheel', arbor: 'centre', title: 'Centre wheel', text: 'It turns once an hour and carries the minute hand.', mesh: '80 barrel teeth drive a 10-leaf pinion: 8 times faster, opposite direction.' },
  { id: 'thirdWheel', arbor: 'third', title: 'Third wheel', text: 'It carries no hand. It exists to gain speed.', mesh: '80 teeth drive a 10-leaf pinion: 8 times faster, opposite direction.' },
  { id: 'fourthWheel', arbor: 'fourth', title: 'Fourth wheel', text: 'It turns once a minute and carries the small seconds hand.', mesh: '75 teeth drive a 10-leaf pinion: 7.5 times faster, opposite direction.' },
  { id: 'escapeWheel', arbor: 'escape', title: 'Escape wheel', text: 'It would spin freely if nothing held it. The pallets let it move half a tooth space per beat.', mesh: '80 teeth drive an 8-leaf pinion: 10 times faster, opposite direction.' },
];

export const PREDICTION = {
  question: 'If the balance stopped, what would happen to the gear train?',
  options: [
    { id: 'spin', label: 'It would spin until the spring ran down' },
    { id: 'hold', label: 'It would stay locked' },
    { id: 'slow', label: 'It would keep turning, but slower' },
  ],
  answer: 'hold',
  reveal:
    'The train stays locked. A pallet is holding a tooth, and only the returning balance can move it away. The spring is still pushing, but nothing lets it through. That is why the spring cannot simply unwind.',
} as const;

export interface QuizItem {
  id: string;
  question: string;
  options: string[];
  answer: number;
  why: string;
}

export const QUIZ: readonly QuizItem[] = [
  {
    id: 'storage',
    question: 'Where is the watch’s energy stored?',
    options: ['In the balance wheel', 'In the mainspring', 'In the gear train'],
    answer: 1,
    why: 'Winding tightens the mainspring in the barrel. The train only passes that energy on.',
  },
  {
    id: 'release',
    question: 'Why doesn’t the mainspring unwind all at once?',
    options: ['The gears have too much friction', 'The click holds the train', 'The escapement locks the train between beats'],
    answer: 2,
    why: 'The pallets hold the escape wheel except for a brief release on each beat. The click only stops the spring from unwinding through the crown.',
  },
  {
    id: 'regulation',
    question: 'What sets the timing of each release?',
    options: ['The balance and hairspring', 'The size of the barrel', 'How far you wind the crown'],
    answer: 0,
    why: 'The balance swings at its own steady rate. Each return unlocks the wheel once, and the wheel gives it a small push back.',
  },
  {
    id: 'display',
    question: 'Which beats move the hour hand?',
    options: ['Only the beat on each full hour', 'Every beat, by a very small angle', 'None; it has its own drive'],
    answer: 1,
    why: 'All three hands are geared to the same train, so every release moves each of them: 1.2°, 0.02° and 1/600°.',
  },
];

export const CHAIN = [
  { id: 'store', verb: 'Store', noun: 'energy', part: 'Mainspring', tone: 'energy' },
  { id: 'transmit', verb: 'Transmit', noun: 'motion', part: 'Gear train', tone: 'energy' },
  { id: 'control', verb: 'Control', noun: 'release', part: 'Escapement', tone: 'plain' },
  { id: 'keep', verb: 'Keep', noun: 'time', part: 'Balance', tone: 'timing' },
] as const;
