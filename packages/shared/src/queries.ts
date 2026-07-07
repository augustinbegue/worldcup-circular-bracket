import { getSql } from './db';
import type { BracketData, Match, Team } from './types';

const MATCH_COLUMNS = `
  id, stage, group_name, fifa_match_number, bracket_slot, utc_date, status,
  home_team_id, away_team_id, home_placeholder, away_placeholder,
  home_score, away_score, home_score_ht, away_score_ht,
  home_score_et, away_score_et, home_pens, away_pens,
  winner, feeds_into_id
`;

/**
 * Fill in next-round slots from decided feeders: rows created from the draw
 * page (draw_<stage>_<slot>) have no team ids until the upstream provider
 * publishes the fixture, but the winner is already known. Winner of slot k
 * takes side k%2.
 */
function propagateWinners(matches: Match[]): void {
  const byId = new Map(matches.map((m) => [m.id, m]));
  for (const m of matches) {
    if (m.status !== 'FINISHED' || !m.winner || m.winner === 'DRAW') continue;
    if (!m.feedsIntoId || m.bracketSlot == null) continue;
    const winnerId = m.winner === 'HOME' ? m.homeTeamId : m.awayTeamId;
    const next = byId.get(m.feedsIntoId);
    if (!next || !winnerId) continue;
    if (m.bracketSlot % 2 === 0) next.homeTeamId ??= winnerId;
    else next.awayTeamId ??= winnerId;
  }
}

export async function getBracket(): Promise<BracketData> {
  const sql = getSql();
  const matches = (await sql`
    SELECT ${sql.unsafe(MATCH_COLUMNS)}
    FROM matches
    WHERE stage != 'GROUP'
    ORDER BY stage, bracket_slot
  `) as unknown as Match[];

  propagateWinners(matches);

  const teamRows = (await sql`
    SELECT id, name, short_name, tla, crest_b64 FROM teams
  `) as unknown as Team[];

  const teams: Record<string, Team> = {};
  for (const t of teamRows) teams[t.id] = t;

  return { matches, teams, updatedAt: new Date().toISOString() };
}

/**
 * Every match a team plays (group stage included), plus the teams involved.
 * Winners are propagated into draw placeholders first, so an upcoming
 * knockout tie appears as soon as the team has won its way into it.
 */
export async function getTeamMatches(
  teamId: string,
): Promise<{ matches: Match[]; teams: Record<string, Team> }> {
  const sql = getSql();
  const groupMatches = (await sql`
    SELECT ${sql.unsafe(MATCH_COLUMNS)}
    FROM matches
    WHERE stage = 'GROUP' AND (home_team_id = ${teamId} OR away_team_id = ${teamId})
  `) as unknown as Match[];

  const knockout = (await sql`
    SELECT ${sql.unsafe(MATCH_COLUMNS)}
    FROM matches
    WHERE stage != 'GROUP'
  `) as unknown as Match[];

  propagateWinners(knockout);

  const matches = [
    ...groupMatches,
    ...knockout.filter((m) => m.homeTeamId === teamId || m.awayTeamId === teamId),
  ].sort((a, b) => {
    if (!a.utcDate) return 1;
    if (!b.utcDate) return -1;
    return new Date(a.utcDate).getTime() - new Date(b.utcDate).getTime();
  });

  const ids = [
    ...new Set(matches.flatMap((m) => [m.homeTeamId, m.awayTeamId]).filter(Boolean)),
  ] as string[];
  const teamRows = ids.length
    ? ((await sql`
        SELECT id, name, short_name, tla, crest_b64 FROM teams WHERE id = ANY(${ids})
      `) as unknown as Team[])
    : [];

  const teams: Record<string, Team> = {};
  for (const t of teamRows) teams[t.id] = t;
  return { matches, teams };
}
