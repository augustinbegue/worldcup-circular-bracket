import type { Match, Stage } from '@wc2026/shared/types';

export interface Pt {
  x: number;
  y: number;
}

export const RING_RADIUS: Record<string, number> = {
  ROUND_OF_32: 430,
  ROUND_OF_16: 330,
  QUARTER_FINAL: 240,
  SEMI_FINAL: 155,
  FINAL: 80,
};

export const FLAG_RADIUS: Record<string, number> = {
  ROUND_OF_32: 17,
  ROUND_OF_16: 16,
  QUARTER_FINAL: 15,
  SEMI_FINAL: 14,
  FINAL: 14,
};

export const KNOCKOUT_ORDER: Stage[] = [
  'ROUND_OF_32',
  'ROUND_OF_16',
  'QUARTER_FINAL',
  'SEMI_FINAL',
  'FINAL',
];

const MATCHES: Record<string, number> = {
  ROUND_OF_32: 16,
  ROUND_OF_16: 8,
  QUARTER_FINAL: 4,
  SEMI_FINAL: 2,
  FINAL: 1,
};

/** Polar -> cartesian; angle in degrees, 0 at 12 o'clock, clockwise. */
export function polar(radius: number, angleDeg: number): Pt {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: radius * Math.cos(rad), y: radius * Math.sin(rad) };
}

/**
 * Every team occupies one vertex on its stage's ring. A stage with M matches
 * has 2M vertices; match k owns vertices 2k (home) and 2k+1 (away).
 */
export function teamAngle(stage: Stage, matchSlot: number, side: 'HOME' | 'AWAY'): number {
  const positions = 2 * (MATCHES[stage] ?? 1);
  const idx = matchSlot * 2 + (side === 'AWAY' ? 1 : 0);
  return ((idx + 0.5) * 360) / positions;
}

export function teamPos(stage: Stage, matchSlot: number, side: 'HOME' | 'AWAY'): Pt {
  return polar(RING_RADIUS[stage] ?? 0, teamAngle(stage, matchSlot, side));
}

/** Midpoint of a match's chord — anchor for popovers / live dot. */
export function matchCenter(stage: Stage, matchSlot: number): Pt {
  const h = teamPos(stage, matchSlot, 'HOME');
  const a = teamPos(stage, matchSlot, 'AWAY');
  return { x: (h.x + a.x) / 2, y: (h.y + a.y) / 2 };
}

/**
 * The winner of match k at stage N advances to vertex k of stage N+1
 * (vertex index = child match slot, since parent match floor(k/2)
 * side k%2 == vertex 2*floor(k/2) + k%2 == k).
 */
export function advanceTarget(stage: Stage, matchSlot: number): Pt | null {
  const idx = KNOCKOUT_ORDER.indexOf(stage);
  if (idx < 0 || idx >= KNOCKOUT_ORDER.length - 1) return null;
  const parentStage = KNOCKOUT_ORDER[idx + 1];
  return teamPos(parentStage, Math.floor(matchSlot / 2), matchSlot % 2 === 0 ? 'HOME' : 'AWAY');
}

export interface BracketNode {
  match: Match;
  home: Pt;
  away: Pt;
  center: Pt;
  /** straight line from the winner's flag to its vertex in the next round */
  advance: { from: Pt; to: Pt } | null;
}

export function layoutBracket(matches: Match[]): BracketNode[] {
  return matches
    .filter((m) => KNOCKOUT_ORDER.includes(m.stage) && m.bracketSlot != null)
    .map((m) => {
      const slot = m.bracketSlot!;
      const home = teamPos(m.stage, slot, 'HOME');
      const away = teamPos(m.stage, slot, 'AWAY');
      const target = advanceTarget(m.stage, slot);
      const winnerPt =
        m.winner === 'HOME' ? home : m.winner === 'AWAY' ? away : null;
      return {
        match: m,
        home,
        away,
        center: matchCenter(m.stage, slot),
        advance:
          m.status === 'FINISHED' && winnerPt && target
            ? { from: winnerPt, to: target }
            : null,
      };
    });
}
