// Seed a complete fake knockout bracket so the UI can be built/tested
// without live tournament data. Idempotent (fixed ids).
import { getSql } from '@wc2026/shared';
import { migrate } from '@wc2026/shared/migrate';

const COUNTRIES = [
  'France', 'Paraguay', 'Brazil', 'Norway', 'Mexico', 'Ecuador', 'England', 'DR Congo',
  'Argentina', 'Cape Verde', 'Australia', 'Egypt', 'Switzerland', 'Algeria', 'Colombia', 'Ghana',
  'Senegal', 'Belgium', 'Bosnia', 'USA', 'Austria', 'Spain', 'Croatia', 'Portugal',
  'Morocco', 'Netherlands', 'Canada', 'Scotland', 'Japan', 'Germany', 'Uruguay', 'Italy',
];

function svgCrest(name: string, hue: number): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="16" r="16" fill="hsl(${hue},60%,45%)"/><text x="16" y="21" font-size="13" text-anchor="middle" fill="#fff" font-family="sans-serif">${name.slice(0, 2).toUpperCase()}</text></svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

await migrate();
const sql = getSql();

const teamIds = COUNTRIES.map((_, i) => `fake${String(i).padStart(4, '0')}`);
for (let i = 0; i < COUNTRIES.length; i++) {
  await sql`
    INSERT INTO teams (id, name, crest_b64) VALUES (${teamIds[i]}, ${COUNTRIES[i]}, ${svgCrest(COUNTRIES[i], (i * 47) % 360)})
    ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, crest_b64 = EXCLUDED.crest_b64
  `;
}

interface Tie { home: number; away: number; slot: number }
const stages = ['ROUND_OF_32', 'ROUND_OF_16', 'QUARTER_FINAL', 'SEMI_FINAL', 'FINAL'] as const;
let current: Tie[] = Array.from({ length: 16 }, (_, k) => ({ home: k * 2, away: k * 2 + 1, slot: k }));
const rand = (seed: number) => () => ((seed = (seed * 9301 + 49297) % 233280), seed / 233280);
const rnd = rand(42);

for (let s = 0; s < stages.length; s++) {
  const stage = stages[s];
  const winners: number[] = [];
  for (const tie of current) {
    const hs = Math.floor(rnd() * 4);
    let as_ = Math.floor(rnd() * 4);
    const pens = hs === as_;
    const hp = pens ? 3 + Math.floor(rnd() * 3) : null;
    const ap = pens ? (hp! > 3 ? 3 : hp! + 1) : null;
    const winner = pens ? (hp! > ap! ? 'HOME' : 'AWAY') : hs > as_ ? 'HOME' : 'AWAY';
    winners.push(winner === 'HOME' ? tie.home : tie.away);
    const id = `seed_${stage}_${tie.slot}`;
    const feedsInto = s < stages.length - 1 ? `seed_${stages[s + 1]}_${Math.floor(tie.slot / 2)}` : null;
    await sql`
      INSERT INTO matches (id, stage, bracket_slot, utc_date, status, home_team_id, away_team_id,
                           home_score, away_score, home_pens, away_pens, winner)
      VALUES (${id}, ${stage}, ${tie.slot}, now() - interval '1 day', 'FINISHED',
              ${teamIds[tie.home]}, ${teamIds[tie.away]}, ${hs}, ${as_}, ${hp}, ${ap}, ${winner})
      ON CONFLICT (id) DO UPDATE SET
        home_team_id = EXCLUDED.home_team_id, away_team_id = EXCLUDED.away_team_id,
        home_score = EXCLUDED.home_score, away_score = EXCLUDED.away_score,
        home_pens = EXCLUDED.home_pens, away_pens = EXCLUDED.away_pens, winner = EXCLUDED.winner
    `;
    if (feedsInto) {
      // parents inserted next iteration; wire afterwards
    }
  }
  const next: Tie[] = [];
  for (let k = 0; k < winners.length; k += 2) next.push({ home: winners[k], away: winners[k + 1], slot: k / 2 });
  current = next;
  if (stage === 'FINAL') break;
}

for (let s = 0; s < stages.length - 1; s++) {
  await sql`
    UPDATE matches SET feeds_into_id = ${'seed_' + stages[s + 1] + '_'} || (bracket_slot / 2)
    WHERE stage = ${stages[s]} AND id LIKE 'seed_%'
  `;
}

console.log('seeded fake bracket');
process.exit(0);
