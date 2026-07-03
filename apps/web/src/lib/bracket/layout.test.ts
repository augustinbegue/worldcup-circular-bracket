import { describe, expect, test } from 'bun:test';
import { advanceTarget, matchCenter, polar, teamAngle, teamPos } from './layout';

describe('polar', () => {
  test('0deg is straight up', () => {
    const { x, y } = polar(100, 0);
    expect(x).toBeCloseTo(0);
    expect(y).toBeCloseTo(-100);
  });
  test('90deg is right', () => {
    const { x, y } = polar(100, 90);
    expect(x).toBeCloseTo(100);
    expect(y).toBeCloseTo(0);
  });
});

describe('teamAngle', () => {
  test('R32 has 32 evenly spaced vertices', () => {
    const step = 360 / 32;
    expect(teamAngle('ROUND_OF_32', 0, 'HOME')).toBeCloseTo(0.5 * step);
    expect(teamAngle('ROUND_OF_32', 0, 'AWAY')).toBeCloseTo(1.5 * step);
    expect(teamAngle('ROUND_OF_32', 15, 'AWAY')).toBeCloseTo(31.5 * step);
  });
  test('advance target sits between the two feeding chords', () => {
    // winner of R32 match k lands on R16 vertex k
    for (let k = 0; k < 16; k++) {
      const target = advanceTarget('ROUND_OF_32', k)!;
      const expected = teamPos('ROUND_OF_16', Math.floor(k / 2), k % 2 === 0 ? 'HOME' : 'AWAY');
      expect(target.x).toBeCloseTo(expected.x);
      expect(target.y).toBeCloseTo(expected.y);
    }
  });
  test('final has no advance target', () => {
    expect(advanceTarget('FINAL', 0)).toBeNull();
  });
  test('match center sits on the ring at the mid angle, radially above its advance target', () => {
    const c = matchCenter('ROUND_OF_32', 3);
    expect(Math.hypot(c.x, c.y)).toBeCloseTo(430); // on the ring
    const target = advanceTarget('ROUND_OF_32', 3)!;
    // same angle => the advance line is radial (perpendicular to the chord)
    expect(Math.atan2(c.y, c.x)).toBeCloseTo(Math.atan2(target.y, target.x));
  });
});
