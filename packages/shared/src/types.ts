export const STAGES = [
  'GROUP',
  'ROUND_OF_32',
  'ROUND_OF_16',
  'QUARTER_FINAL',
  'SEMI_FINAL',
  'THIRD_PLACE',
  'FINAL',
] as const;
export type Stage = (typeof STAGES)[number];

export const KNOCKOUT_STAGES: Stage[] = [
  'ROUND_OF_32',
  'ROUND_OF_16',
  'QUARTER_FINAL',
  'SEMI_FINAL',
  'THIRD_PLACE',
  'FINAL',
];

export const MATCH_STATUSES = [
  'SCHEDULED',
  'TIMED',
  'LIVE',
  'IN_PLAY',
  'PAUSED',
  'FINISHED',
  'POSTPONED',
  'CANCELED',
] as const;
export type MatchStatus = (typeof MATCH_STATUSES)[number];

export interface Team {
  id: string;
  name: string;
  shortName: string | null;
  tla: string | null;
  crestB64: string | null;
}

export interface Match {
  id: string;
  stage: Stage;
  groupName: string | null;
  fifaMatchNumber: number | null;
  bracketSlot: number | null;
  utcDate: string | null;
  status: MatchStatus;
  homeTeamId: string | null;
  awayTeamId: string | null;
  homePlaceholder: string | null;
  awayPlaceholder: string | null;
  homeScore: number | null;
  awayScore: number | null;
  homeScoreHt: number | null;
  awayScoreHt: number | null;
  homeScoreEt: number | null;
  awayScoreEt: number | null;
  homePens: number | null;
  awayPens: number | null;
  winner: 'HOME' | 'AWAY' | 'DRAW' | null;
  feedsIntoId: string | null;
}

export interface BracketData {
  matches: Match[];
  teams: Record<string, Team>;
  updatedAt: string;
}
