import { getSql } from './db';
import type { BracketData, Match, Team } from './types';

export async function getBracket(): Promise<BracketData> {
  const sql = getSql();
  const matches = (await sql`
    SELECT id, stage, group_name, fifa_match_number, bracket_slot, utc_date, status,
           home_team_id, away_team_id, home_placeholder, away_placeholder,
           home_score, away_score, home_score_ht, away_score_ht,
           home_score_et, away_score_et, home_pens, away_pens,
           winner, feeds_into_id
    FROM matches
    WHERE stage != 'GROUP'
    ORDER BY stage, bracket_slot
  `) as unknown as Match[];

  const teamRows = (await sql`
    SELECT id, name, short_name, tla, crest_b64 FROM teams
  `) as unknown as Team[];

  const teams: Record<string, Team> = {};
  for (const t of teamRows) teams[t.id] = t;

  return { matches, teams, updatedAt: new Date().toISOString() };
}
