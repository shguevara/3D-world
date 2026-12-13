/**
 * Optional experiment, deliberately separate from the mechanism: how a small, constant
 * rate error adds up. [EP C12 / T03] Nothing here reads or writes mechanical state.
 */
export const SECONDS_PER_DAY = 86_400;

/** Accumulated display error in seconds for a constant fractional rate deviation. */
export const rateError = (ppm: number, elapsedSeconds: number): number => (ppm * elapsedSeconds) / 1e6;
