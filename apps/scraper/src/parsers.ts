import type { MatchStatus, Stage } from '@wc2026/shared';
import type { ScrapedMatchRow } from './scrapers/matches';

const TOURNAMENT_YEAR = Number(process.env.TOURNAMENT_YEAR ?? 2026);

export function roundLabelToStage(label: string | null): Stage | null {
  if (!label) return null;
  const l = label.toLowerCase();
  if (l.includes('1/16')) return 'ROUND_OF_32';
  if (l.includes('1/8')) return 'ROUND_OF_16';
  if (l.includes('quarter')) return 'QUARTER_FINAL';
  if (l.includes('semi')) return 'SEMI_FINAL';
  if (l.includes('3rd') || l.includes('third')) return 'THIRD_PLACE';
  if (l.includes('final')) return 'FINAL';
  if (/^round \d+$/.test(l)) return 'GROUP';
  if (/^group [a-l]$/.test(l)) return 'GROUP';
  return null;
}

export function groupFromLabel(label: string | null): string | null {
  const m = label?.match(/^group ([a-l])$/i);
  return m ? m[1].toUpperCase() : null;
}

/** "30.06. 03:00" (browser-local tz) -> Date */
export function parseDateStr(dateStr: string | null): Date | null {
  const m = dateStr?.match(/(\d{2})\.(\d{2})\.\s+(\d{2}):(\d{2})/);
  if (!m) return null;
  const [, dd, mm, hh, min] = m;
  return new Date(TOURNAMENT_YEAR, Number(mm) - 1, Number(dd), Number(hh), Number(min));
}

export function deriveStatus(row: ScrapedMatchRow): MatchStatus {
  if (row.live) return 'LIVE';
  if (row.scheduled) return 'SCHEDULED';
  const suffix = row.stageSuffix?.toLowerCase() ?? '';
  if (suffix.startsWith('postp')) return 'POSTPONED';
  if (suffix.startsWith('canc')) return 'CANCELED';
  if (row.homeScore != null && row.awayScore != null) return 'FINISHED';
  return 'SCHEDULED';
}

export interface TeamRef {
  id: string;
  name: string;
  crestUrl: string | null;
}

/**
 * Team ids come from the detail link:
 * /match/football/<slugA>-<idA>/<slugB>-<idB>/?mid=...
 * Slug order does not follow home/away; match by slugified team name.
 */
export function extractTeams(row: ScrapedMatchRow): { home: TeamRef | null; away: TeamRef | null } {
  if (!row.detailHref || !row.homeName || !row.awayName) return { home: null, away: null };
  const m = row.detailHref.match(/\/match\/football\/([a-z0-9-]+)-([A-Za-z0-9]{8})\/([a-z0-9-]+)-([A-Za-z0-9]{8})\//);
  if (!m) return { home: null, away: null };
  const [, slugA, idA, slugB, idB] = m;
  const slugify = (s: string) =>
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  const homeSlug = slugify(row.homeName);
  const aFirst = slugA === homeSlug || homeSlug.startsWith(slugA) || slugA.startsWith(homeSlug);
  const [homeId, awayId] = aFirst ? [idA, idB] : [idB, idA];
  return {
    home: { id: homeId, name: row.homeName, crestUrl: row.homeCrest },
    away: { id: awayId, name: row.awayName, crestUrl: row.awayCrest },
  };
}

export interface ParsedMatch {
  id: string;
  stage: Stage;
  groupName: string | null;
  utcDate: Date | null;
  status: MatchStatus;
  home: TeamRef | null;
  away: TeamRef | null;
  homeScore: number | null;
  awayScore: number | null;
  homePens: number | null;
  awayPens: number | null;
  aet: boolean;
  winner: 'HOME' | 'AWAY' | 'DRAW' | null;
  raw: ScrapedMatchRow;
}

const int = (s: string | null) => (s != null && s !== '' && !Number.isNaN(Number(s)) ? Number(s) : null);

export interface LiveUpdate {
  id: string;
  status: MatchStatus;
  homeScore: number | null;
  awayScore: number | null;
  homePens: number | null;
  awayPens: number | null;
}

/**
 * The base/live page has no round header, so we can't derive stage — only
 * update status + running score on the already-existing match row (keyed by
 * id). Restricted to genuinely in-progress rows to avoid clobbering finished
 * rows (which carry winner/stage the results page owns).
 */
export function parseLiveRow(row: ScrapedMatchRow): LiveUpdate | null {
  if (!row.mid || !row.live) return null;
  return {
    id: row.mid,
    status: deriveStatus(row),
    homeScore: int(row.homeScore),
    awayScore: int(row.awayScore),
    homePens: int(row.homePens),
    awayPens: int(row.awayPens),
  };
}

export function parseMatchRow(row: ScrapedMatchRow): ParsedMatch | null {
  const stage = roundLabelToStage(row.roundLabel);
  if (!stage || !row.mid) return null;
  const status = deriveStatus(row);
  const homeScore = int(row.homeScore);
  const awayScore = int(row.awayScore);
  const homePens = int(row.homePens);
  const awayPens = int(row.awayPens);
  let winner: ParsedMatch['winner'] = null;
  if (status === 'FINISHED' && homeScore != null && awayScore != null) {
    if (homePens != null && awayPens != null) winner = homePens > awayPens ? 'HOME' : 'AWAY';
    else if (homeScore === awayScore) winner = 'DRAW';
    else winner = homeScore > awayScore ? 'HOME' : 'AWAY';
  }
  return {
    id: row.mid,
    stage,
    groupName: groupFromLabel(row.roundLabel),
    utcDate: parseDateStr(row.dateStr),
    status,
    ...extractTeams(row),
    homeScore,
    awayScore,
    homePens,
    awayPens,
    aet: (row.stageSuffix ?? '').toUpperCase() === 'AET',
    winner,
    raw: row,
  };
}
