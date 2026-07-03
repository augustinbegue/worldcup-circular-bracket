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
  test('match center is chord midpoint', () => {
    const c = matchCenter('SEMI_FINAL', 1);
    const h = teamPos('SEMI_FINAL', 1, 'HOME');
    const a = teamPos('SEMI_FINAL', 1, 'AWAY');
    expect(c.x).toBeCloseTo((h.x + a.x) / 2);
    expect(c.y).toBeCloseTo((h.y + a.y) / 2);
  });
});
