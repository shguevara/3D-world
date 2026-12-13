/**
 * Model parameters for the mechanical core.
 *
 * Provenance tags used throughout:
 *   [S01]  Reported by the manufacturer document cited in the Evidence Pack.
 *   [T..]  Derived arithmetic in the Evidence Pack.
 *   [MC..] Synthetic parameter frozen by the Mechanical Model Contract. NOT an ETA fact.
 */

/** [S01 p.1 / C02, T01] 18,000 beats per hour. */
export const BEATS_PER_HOUR = 18_000;
export const BEATS_PER_SECOND = BEATS_PER_HOUR / 3600; // 5
/** [T01] Nominal beat period, seconds. */
export const BEAT_PERIOD = 1 / BEATS_PER_SECOND; // 0.2

/** [MC §6] Synthetic release budget: 52 h (typical nominal duration) x 18,000. */
export const RESERVE_MAX = 52 * BEATS_PER_HOUR; // 936,000
export const RESERVE_INITIAL = RESERVE_MAX / 2;
export const WIND_STEP = RESERVE_MAX / 10;
export const NEAR_DEPLETION_UNITS = 5;

/** [MC §5] Synthetic phase schedule, exaggerated for readability. Not measured. */
export const U_UNLOCK = 0;
export const U_IMPULSE = 0.04;
export const U_DROP = 0.12;
export const U_COMMIT = 0.15;
export const U_SAFE = 0.18;
/** Position at which the drawn fork reaches its banking, inside the banking phase. */
export const U_BANK_END = 0.16;

export type PhaseId = 'unlock' | 'impulse' | 'drop' | 'bank' | 'free';

export interface PhaseDef {
  id: PhaseId;
  start: number;
  end: number;
}

export const PHASES: readonly PhaseDef[] = [
  { id: 'unlock', start: U_UNLOCK, end: U_IMPULSE },
  { id: 'impulse', start: U_IMPULSE, end: U_DROP },
  { id: 'drop', start: U_DROP, end: U_COMMIT },
  { id: 'bank', start: U_COMMIT, end: U_SAFE },
  { id: 'free', start: U_SAFE, end: 1 },
];

/** [MC §5] Share of one increment reached when the impulse ends. */
export const IMPULSE_SHARE = 0.8;

/** Balance neutral crossing within the beat. [MC §5] */
export const U_NEUTRAL = 0.08;

/**
 * [MC §4] Synthetic tooth schedule. Candidate reconstruction only; these are not
 * verified ETA 6497-1 tooth counts (Evidence Pack gap G01).
 */
export const TEETH = {
  barrel: 80,
  centrePinion: 10,
  centre: 80,
  thirdPinion: 10,
  third: 75,
  fourthPinion: 10,
  fourth: 80,
  escapePinion: 8,
  escape: 15,
  cannon: 12,
  minuteWheel: 36,
  minutePinion: 10,
  hourWheel: 40,
} as const;

export type ArborId = 'barrel' | 'centre' | 'third' | 'fourth' | 'escape' | 'minuteWheel' | 'hourWheel';

/** Escape wheel advances half a tooth pitch per release. Sign: opposite to centre. */
const ESCAPE_DEG = -360 / (2 * TEETH.escape); // -12

/**
 * Signed displacement in degrees per release. Positive is the centre-arbor direction,
 * i.e. clockwise when seen from the dial. Everything is derived by walking the meshes
 * from the escape wheel, so the ratios cannot drift apart from the tooth schedule.
 */
const fourthDeg = (-ESCAPE_DEG * TEETH.escapePinion) / TEETH.fourth;
const thirdDeg = (-fourthDeg * TEETH.fourthPinion) / TEETH.third;
const centreDeg = (-thirdDeg * TEETH.thirdPinion) / TEETH.centre;
const barrelDeg = (-centreDeg * TEETH.centrePinion) / TEETH.barrel;
const minuteWheelDeg = (-centreDeg * TEETH.cannon) / TEETH.minuteWheel;
const hourDeg = (-minuteWheelDeg * TEETH.minutePinion) / TEETH.hourWheel;

export const DEG_PER_RELEASE: Readonly<Record<ArborId, number>> = {
  barrel: barrelDeg,
  centre: centreDeg,
  third: thirdDeg,
  fourth: fourthDeg,
  escape: ESCAPE_DEG,
  minuteWheel: minuteWheelDeg,
  hourWheel: hourDeg,
};

/** Every external mesh in the running train and motion works. */
export interface MeshDef {
  id: string;
  driver: ArborId;
  driverTeeth: number;
  driven: ArborId;
  drivenTeeth: number;
}

export const MESHES: readonly MeshDef[] = [
  { id: 'barrel-centre', driver: 'barrel', driverTeeth: TEETH.barrel, driven: 'centre', drivenTeeth: TEETH.centrePinion },
  { id: 'centre-third', driver: 'centre', driverTeeth: TEETH.centre, driven: 'third', drivenTeeth: TEETH.thirdPinion },
  { id: 'third-fourth', driver: 'third', driverTeeth: TEETH.third, driven: 'fourth', drivenTeeth: TEETH.fourthPinion },
  { id: 'fourth-escape', driver: 'fourth', driverTeeth: TEETH.fourth, driven: 'escape', drivenTeeth: TEETH.escapePinion },
  { id: 'cannon-minute', driver: 'centre', driverTeeth: TEETH.cannon, driven: 'minuteWheel', drivenTeeth: TEETH.minuteWheel },
  { id: 'minute-hour', driver: 'minuteWheel', driverTeeth: TEETH.minutePinion, driven: 'hourWheel', drivenTeeth: TEETH.hourWheel },
];

/** [MC §4] Opening indicated time 10:08:00. */
export const INITIAL_INDICATED_SECONDS = 10 * 3600 + 8 * 60;
export const INITIAL_HAND_DEG = {
  hour: (INITIAL_INDICATED_SECONDS / 43_200) * 360, // 304
  minute: ((INITIAL_INDICATED_SECONDS % 3600) / 3600) * 360, // 48
  second: ((INITIAL_INDICATED_SECONDS % 60) / 60) * 360, // 0
} as const;

/**
 * Full synthetic reserve spans 52 h at 1/8 barrel revolution per hour = 6.5 turns.
 * Using the same figure for the winding arbor keeps barrel, arbor and spring
 * consistent with each other inside the model. It is not a claim about ETA crown turns.
 */
export const BARREL_TURNS_FULL_RESERVE = (RESERVE_MAX * Math.abs(barrelDeg)) / 360;

export const SPEEDS = [0.1, 0.25, 1] as const;
export type Speed = (typeof SPEEDS)[number];
