import type { Match, Stage } from '@wc2026/shared/types';

export interface NodePos {
  x: number;
  y: number;
  angle: number; // degrees, 0 = top, clockwise
  radius: number;
}

export const RING_RADIUS: Record<string, number> = {
  ROUND_OF_32: 430,
  ROUND_OF_16: 330,
  QUARTER_FINAL: 240,
  SEMI_FINAL: 155,
  FINAL: 0,
};

export const KNOCKOUT_ORDER: Stage[] = [
  'ROUND_OF_32',
  'ROUND_OF_16',
  'QUARTER_FINAL',
  'SEMI_FINAL',
  'FINAL',
];

const SLOTS: Record<string, number> = {
  ROUND_OF_32: 16,
  ROUND_OF_16: 8,
  QUARTER_FINAL: 4,
  SEMI_FINAL: 2,
  FINAL: 1,
};

/** Polar -> cartesian; angle in degrees, 0 at 12 o'clock, clockwise. */
export function polar(radius: number, angleDeg: number): { x: number; y: number } {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: radius * Math.cos(rad), y: radius * Math.sin(rad) };
}

/**
 * Angle of a match node. R32 slots are spread evenly around the circle;
 * each parent sits at the midpoint of its two children's angles.
 * A small seam gap at the top keeps the two bracket halves readable.
 */
export function slotAngle(stage: Stage, slot: number): number {
  const leaves = SLOTS.ROUND_OF_32;
  const step = 360 / leaves;
  // Which leaf-range does this node span?
  const span = leaves / (SLOTS[stage] ?? 1);
  const firstLeaf = slot * span;
  const centerLeaf = firstLeaf + (span - 1) / 2;
  return (centerLeaf + 0.5) * step;
}

export function nodePos(stage: Stage, slot: number): NodePos {
  const radius = RING_RADIUS[stage] ?? 0;
  const angle = stage === 'FINAL' ? 0 : slotAngle(stage, slot);
  return { ...polar(radius, angle), angle, radius };
}

/**
 * SVG path from a child node to its parent: radial segment inward to the
 * parent ring, then an arc along the parent ring to the parent's angle.
 */
export function connectorPath(childStage: Stage, childSlot: number): string | null {
  const idx = KNOCKOUT_ORDER.indexOf(childStage);
  if (idx < 0 || idx >= KNOCKOUT_ORDER.length - 1) return null;
  const parentStage = KNOCKOUT_ORDER[idx + 1];
  const child = nodePos(childStage, childSlot);
  const parent = nodePos(parentStage, Math.floor(childSlot / 2));
  const touchdown = polar(parent.radius, child.angle);
  if (parent.radius === 0) {
    return `M ${child.x} ${child.y} L 0 0`;
  }
  const sweep = parent.angle > child.angle ? 1 : 0;
  return (
    `M ${child.x} ${child.y} L ${touchdown.x} ${touchdown.y} ` +
    `A ${parent.radius} ${parent.radius} 0 0 ${sweep} ${parent.x} ${parent.y}`
  );
}

export interface BracketNode {
  match: Match;
  pos: NodePos;
  connector: string | null;
}

export function layoutBracket(matches: Match[]): BracketNode[] {
  return matches
    .filter((m) => m.stage !== 'GROUP' && m.stage !== 'THIRD_PLACE' && m.bracketSlot != null)
    .map((m) => ({
      match: m,
      pos: nodePos(m.stage, m.bracketSlot!),
      connector: connectorPath(m.stage, m.bracketSlot!),
    }));
}
