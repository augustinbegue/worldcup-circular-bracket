import { getSql } from '@wc2026/shared';
import type { LiveUpdate, ParsedMatch, TeamRef } from './parsers';
import { roundLabelToStage, parseDateStr } from './parsers';
import type { ScrapedBracketTie } from './scrapers/draw';

const crestCache = new Map<string, string | null>();

async function crestB64(url: string | null): Promise<string | null> {
  if (!url) return null;
  if (crestCache.has(url)) return crestCache.get(url)!;
  let data: string | null = null;
  try {
    const res = await fetch(url);
    if (res.ok) {
      const buf = Buffer.from(await res.arrayBuffer());
      const mime = res.headers.get('content-type') ?? 'image/png';
      data = `data:${mime};base64,${buf.toString('base64')}`;
    }
  } catch {}
  crestCache.set(url, data);
  return data;
}

export async function upsertTeam(team: TeamRef) {
  const sql = getSql();
  const crest = await crestB64(team.crestUrl);
  await sql`
    INSERT INTO teams (id, name, crest_b64)
    VALUES (${team.id}, ${team.name}, ${crest})
    ON CONFLICT (id) DO UPDATE SET
      name = EXCLUDED.name,
      crest_b64 = COALESCE(EXCLUDED.crest_b64, teams.crest_b64),
      updated_at = now()
  `;
}

export async function upsertMatches(matches: ParsedMatch[]): Promise<number> {
  const sql = getSql();
  let upserted = 0;
  const seenTeams = new Set<string>();
  for (const m of matches) {
    for (const t of [m.home, m.away]) {
      if (t && !seenTeams.has(t.id)) {
        seenTeams.add(t.id);
        await upsertTeam(t);
      }
    }
    const res = await sql`
      INSERT INTO matches (
        id, stage, group_name, utc_date, status,
        home_team_id, away_team_id,
        home_score, away_score, home_pens, away_pens,
        winner, last_updated, raw
      ) VALUES (
        ${m.id}, ${m.stage}, ${m.groupName}, ${m.utcDate}, ${m.status},
        ${m.home?.id ?? null}, ${m.away?.id ?? null},
        ${m.homeScore}, ${m.awayScore}, ${m.homePens}, ${m.awayPens},
        ${m.winner}, now(), ${JSON.stringify(m.raw)}
      )
      ON CONFLICT (id) DO UPDATE SET
        stage = EXCLUDED.stage,
        group_name = COALESCE(EXCLUDED.group_name, matches.group_name),
        utc_date = COALESCE(EXCLUDED.utc_date, matches.utc_date),
        status = EXCLUDED.status,
        home_team_id = COALESCE(EXCLUDED.home_team_id, matches.home_team_id),
        away_team_id = COALESCE(EXCLUDED.away_team_id, matches.away_team_id),
        home_score = EXCLUDED.home_score,
        away_score = EXCLUDED.away_score,
        home_pens = EXCLUDED.home_pens,
        away_pens = EXCLUDED.away_pens,
        winner = EXCLUDED.winner,
        last_updated = now(),
        raw = EXCLUDED.raw
      WHERE matches.status IS DISTINCT FROM EXCLUDED.status
         OR matches.home_score IS DISTINCT FROM EXCLUDED.home_score
         OR matches.away_score IS DISTINCT FROM EXCLUDED.away_score
         OR matches.home_pens IS DISTINCT FROM EXCLUDED.home_pens
         OR matches.away_pens IS DISTINCT FROM EXCLUDED.away_pens
         OR matches.home_team_id IS DISTINCT FROM EXCLUDED.home_team_id
         OR matches.away_team_id IS DISTINCT FROM EXCLUDED.away_team_id
         OR matches.utc_date IS DISTINCT FROM COALESCE(EXCLUDED.utc_date, matches.utc_date)
    `;
    upserted += res.count;
  }
  return upserted;
}

/**
 * Live status/score update from the base page, keyed by match id. Only touches
 * status + scores (stage/teams/bracket_slot are owned by results/fixtures/draw)
 * and only writes when something actually changed.
 */
export async function updateLiveScores(updates: LiveUpdate[]): Promise<number> {
  const sql = getSql();
  let n = 0;
  for (const u of updates) {
    const res = await sql`
      UPDATE matches SET
        status = ${u.status},
        home_score = ${u.homeScore},
        away_score = ${u.awayScore},
        home_pens = ${u.homePens},
        away_pens = ${u.awayPens},
        last_updated = now()
      WHERE id = ${u.id}
        AND (status IS DISTINCT FROM ${u.status}
          OR home_score IS DISTINCT FROM ${u.homeScore}
          OR away_score IS DISTINCT FROM ${u.awayScore}
          OR home_pens IS DISTINCT FROM ${u.homePens}
          OR away_pens IS DISTINCT FROM ${u.awayPens})
    `;
    n += res.count;
  }
  return n;
}

const norm = (s: string | null | undefined) => (s ?? '').toLowerCase().trim();

// Parent stage -> the stage feeding into it (positionally, slot k <- 2k, 2k+1).
const CHILD_STAGE: Record<string, string> = {
  ROUND_OF_16: 'ROUND_OF_32',
  QUARTER_FINAL: 'ROUND_OF_16',
  SEMI_FINAL: 'QUARTER_FINAL',
  FINAL: 'SEMI_FINAL',
};

/**
 * Sync the knockout bracket structure: assign bracket_slot to real matches
 * (joined by stage + team names), create placeholder rows for undecided ties,
 * then wire feeds_into_id positionally (slot k of stage N+1 <- slots 2k, 2k+1).
 */
export async function syncDraw(ties: ScrapedBracketTie[]): Promise<number> {
  const sql = getSql();
  let updated = 0;
  for (const tie of ties) {
    const stage = roundLabelToStage(tie.roundLabel);
    if (!stage) continue;
    const placeholderId = `draw_${stage}_${tie.slot}`;

    // Claim the slot from whichever names the draw page shows. Partially
    // named ties (one side undecided) are still unambiguous: a team appears
    // at most once per knockout stage.
    if (tie.homeName || tie.awayName) {
      const rows = await sql`
        UPDATE matches m SET bracket_slot = ${tie.slot}, last_updated = now()
        FROM teams th, teams ta
        WHERE m.stage = ${stage}
          AND m.home_team_id = th.id AND m.away_team_id = ta.id
          AND (${norm(tie.homeName)} = '' OR lower(th.name) = ${norm(tie.homeName)})
          AND (${norm(tie.awayName)} = '' OR lower(ta.name) = ${norm(tie.awayName)})
          AND m.bracket_slot IS DISTINCT FROM ${tie.slot}
      `;
      updated += rows.count;
    } else {
      // Draw page hasn't published names for this tie yet (still shows as
      // eventless). If both feeder matches are already decided we know the
      // two teams anyway — claim the real fixture by resolved team ids so it
      // doesn't sit unslotted alongside a placeholder that winner-propagation
      // (queries.ts) fills in with the same two teams.
      const childStage = CHILD_STAGE[stage];
      if (childStage) {
        const rows = await sql`
          UPDATE matches m SET bracket_slot = ${tie.slot}, last_updated = now()
          FROM matches c0, matches c1
          WHERE m.stage = ${stage} AND m.id != ${placeholderId}
            AND c0.stage = ${childStage} AND c0.bracket_slot = ${tie.slot * 2}
            AND c1.stage = ${childStage} AND c1.bracket_slot = ${tie.slot * 2 + 1}
            AND c0.status = 'FINISHED' AND c0.winner IN ('HOME', 'AWAY')
            AND c1.status = 'FINISHED' AND c1.winner IN ('HOME', 'AWAY')
            AND m.home_team_id = (CASE c0.winner WHEN 'HOME' THEN c0.home_team_id ELSE c0.away_team_id END)
            AND m.away_team_id = (CASE c1.winner WHEN 'HOME' THEN c1.home_team_id ELSE c1.away_team_id END)
            AND m.bracket_slot IS DISTINCT FROM ${tie.slot}
        `;
        updated += rows.count;
      }
    }
    const claimed = await sql`
      SELECT id FROM matches
      WHERE stage = ${stage} AND bracket_slot = ${tie.slot} AND id != ${placeholderId}
    `;
    if (claimed.length > 0) {
      // A real match holds the slot — a leftover placeholder would show the
      // same tie twice (winner propagation fills its team ids), so drop it,
      // re-pointing any children that fed into it first.
      await sql`UPDATE matches SET feeds_into_id = ${claimed[0].id} WHERE feeds_into_id = ${placeholderId}`;
      await sql`DELETE FROM matches WHERE id = ${placeholderId}`;
    } else if (!tie.eventless && tie.homeName && tie.awayName) {
      // Tie decided on the draw page but absent from results (pagination
      // gaps happen) — persist it from draw data so the bracket is complete.
      const hs = tie.homeScore != null ? Number(tie.homeScore) : null;
      const as_ = tie.awayScore != null ? Number(tie.awayScore) : null;
      const hp = tie.homePens != null ? Number(tie.homePens) : null;
      const ap = tie.awayPens != null ? Number(tie.awayPens) : null;
      await sql`
        INSERT INTO matches (id, stage, bracket_slot, status,
                             home_team_id, away_team_id,
                             home_placeholder, away_placeholder,
                             home_score, away_score, home_pens, away_pens, winner, raw)
        VALUES (${placeholderId}, ${stage}, ${tie.slot}, 'FINISHED',
                (SELECT id FROM teams WHERE lower(name) = ${norm(tie.homeName)} LIMIT 1),
                (SELECT id FROM teams WHERE lower(name) = ${norm(tie.awayName)} LIMIT 1),
                ${tie.homeName}, ${tie.awayName},
                ${hs}, ${as_}, ${hp}, ${ap}, ${tie.winnerSide}, ${JSON.stringify(tie)})
        ON CONFLICT (id) DO UPDATE SET
          home_score = EXCLUDED.home_score, away_score = EXCLUDED.away_score,
          home_pens = EXCLUDED.home_pens, away_pens = EXCLUDED.away_pens,
          winner = EXCLUDED.winner, raw = EXCLUDED.raw, last_updated = now()
      `;
    } else {
      const date = parseDateStr(tie.dateStr);
      await sql`
        INSERT INTO matches (id, stage, bracket_slot, utc_date, status, home_placeholder, away_placeholder, raw)
        VALUES (${placeholderId}, ${stage}, ${tie.slot}, ${date}, 'SCHEDULED', ${tie.homeName}, ${tie.awayName}, ${JSON.stringify(tie)})
        ON CONFLICT (id) DO UPDATE SET
          utc_date = COALESCE(EXCLUDED.utc_date, matches.utc_date),
          raw = EXCLUDED.raw
      `;
    }
  }

  // Wire bracket edges positionally.
  const order = ['ROUND_OF_32', 'ROUND_OF_16', 'QUARTER_FINAL', 'SEMI_FINAL', 'FINAL'];
  for (let i = 0; i < order.length - 1; i++) {
    await sql`
      UPDATE matches child SET feeds_into_id = parent.id
      FROM matches parent
      WHERE child.stage = ${order[i]} AND parent.stage = ${order[i + 1]}
        AND parent.bracket_slot = child.bracket_slot / 2
        AND child.bracket_slot IS NOT NULL
        AND child.feeds_into_id IS DISTINCT FROM parent.id
    `;
  }
  return updated;
}

export async function recordRun(
  target: string,
  fn: () => Promise<number>,
): Promise<{ ok: boolean; count: number }> {
  const sql = getSql();
  const [{ id }] = await sql`INSERT INTO scrape_runs (target) VALUES (${target}) RETURNING id`;
  try {
    const count = await fn();
    await sql`UPDATE scrape_runs SET finished_at = now(), ok = true, matches_upserted = ${count} WHERE id = ${id}`;
    return { ok: true, count };
  } catch (err) {
    await sql`UPDATE scrape_runs SET finished_at = now(), ok = false, error = ${String(err).slice(0, 2000)} WHERE id = ${id}`;
    throw err;
  }
}
