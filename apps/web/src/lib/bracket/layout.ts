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

/**
 * Center of a match: on the ring, at the angle midway between its two
 * vertices — the advancement line leaves radially (90° to the chord) from here.
 */
export function matchCenter(stage: Stage, matchSlot: number): Pt {
  const mid = (teamAngle(stage, matchSlot, 'HOME') + teamAngle(stage, matchSlot, 'AWAY')) / 2;
  return polar(RING_RADIUS[stage] ?? 0, mid);
}

/** Arc along the ring joining the two countries of a match. */
export function chordPath(stage: Stage, matchSlot: number): string {
  const r = RING_RADIUS[stage] ?? 0;
  const h = teamPos(stage, matchSlot, 'HOME');
  const a = teamPos(stage, matchSlot, 'AWAY');
  return `M ${h.x} ${h.y} A ${r} ${r} 0 0 1 ${a.x} ${a.y}`;
}

/** Arc from the winner's flag to the chord center — the first leg of the winner path. */
export function winnerArcPath(stage: Stage, matchSlot: number, side: 'HOME' | 'AWAY'): string {
  const r = RING_RADIUS[stage] ?? 0;
  const from = teamPos(stage, matchSlot, side);
  const c = matchCenter(stage, matchSlot);
  const sweep = side === 'HOME' ? 1 : 0;
  return `M ${from.x} ${from.y} A ${r} ${r} 0 0 ${sweep} ${c.x} ${c.y}`;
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
  chord: string;
  /** radial line from the chord center to the match's vertex in the next round */
  advance: { from: Pt; to: Pt; decided: boolean } | null;
}

export function layoutBracket(matches: Match[]): BracketNode[] {
  return matches
    .filter((m) => KNOCKOUT_ORDER.includes(m.stage) && m.bracketSlot != null)
    .map((m) => {
      const slot = m.bracketSlot!;
      const center = matchCenter(m.stage, slot);
      const target = advanceTarget(m.stage, slot);
      return {
        match: m,
        home: teamPos(m.stage, slot, 'HOME'),
        away: teamPos(m.stage, slot, 'AWAY'),
        center,
        chord: chordPath(m.stage, slot),
        advance: target
          ? {
              from: center,
              to: target,
              decided: m.status === 'FINISHED' && m.winner != null,
            }
          : null,
      };
    });
}
