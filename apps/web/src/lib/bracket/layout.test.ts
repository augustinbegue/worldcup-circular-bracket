import { describe, expect, test } from 'bun:test';
import { connectorPath, nodePos, polar, slotAngle } from './layout';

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

describe('slotAngle', () => {
  test('R32 slots are evenly spaced', () => {
    const step = 360 / 16;
    for (let k = 0; k < 16; k++) {
      expect(slotAngle('ROUND_OF_32', k)).toBeCloseTo((k + 0.5) * step);
    }
  });
  test('parent sits at midpoint of children', () => {
    for (let k = 0; k < 8; k++) {
      const c0 = slotAngle('ROUND_OF_32', 2 * k);
      const c1 = slotAngle('ROUND_OF_32', 2 * k + 1);
      expect(slotAngle('ROUND_OF_16', k)).toBeCloseTo((c0 + c1) / 2);
    }
    expect(slotAngle('FINAL', 0)).toBeCloseTo(180);
  });
});

describe('nodePos / connectorPath', () => {
  test('final is centered', () => {
    const p = nodePos('FINAL', 0);
    expect(p.x).toBeCloseTo(0);
    expect(p.y).toBeCloseTo(0);
  });
  test('every non-final knockout node has a connector', () => {
    for (const [stage, n] of [
      ['ROUND_OF_32', 16],
      ['ROUND_OF_16', 8],
      ['QUARTER_FINAL', 4],
      ['SEMI_FINAL', 2],
    ] as const) {
      for (let k = 0; k < n; k++) {
        expect(connectorPath(stage, k)).toBeTruthy();
      }
    }
    expect(connectorPath('FINAL', 0)).toBeNull();
  });
});
