import { describe, expect, it } from 'vitest';
import { rateError, SECONDS_PER_DAY } from '../../src/core/rate';

describe('P09 / A07 rate experiment (Evidence Pack T03)', () => {
  it('+100 ppm for a day is +8.64 s', () => expect(rateError(100, SECONDS_PER_DAY)).toBeCloseTo(8.64, 12));
  it('−100 ppm for a day is −8.64 s', () => expect(rateError(-100, SECONDS_PER_DAY)).toBeCloseTo(-8.64, 12));
  it('no rate error gives no drift', () => expect(rateError(0, 30 * SECONDS_PER_DAY)).toBe(0));
  it('grows linearly with time', () => expect(rateError(50, 30 * SECONDS_PER_DAY)).toBeCloseTo(30 * rateError(50, SECONDS_PER_DAY), 9));
});
