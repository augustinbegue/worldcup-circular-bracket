import { migrate } from '@wc2026/shared/migrate';
import { scrapeFixtures, scrapeResults } from './scrapers/matches';
import { scrapeDraw } from './scrapers/draw';
import { parseMatchRow } from './parsers';
import { recordRun, syncDraw, upsertMatches } from './persist';

// Group stage lives under "World Championship"; the knockout under
// "World Championship - Play Offs". Qualification leagues must NOT match.
const WC_LEAGUE = /^world championship( - play offs)?$/i;

export async function scrapeCycle(targets: ('results' | 'fixtures' | 'draw')[]): Promise<void> {
  for (const target of targets) {
    await recordRun(target, async () => {
      if (target === 'draw') {
        const ties = await scrapeDraw();
        console.log(`[draw] ${ties.length} ties`);
        return syncDraw(ties);
      }
      const rows = await (target === 'results' ? scrapeResults() : scrapeFixtures());
      const wcRows = rows.filter((r) => r.leagueTitle != null && WC_LEAGUE.test(r.leagueTitle));
      const parsed = wcRows.map(parseMatchRow).filter((m) => m !== null);
      console.log(`[${target}] ${rows.length} rows scraped, ${parsed.length} parsed as WC matches`);
      return upsertMatches(parsed);
    });
  }
}

export async function backfill() {
  await migrate();
  await scrapeCycle(['results', 'fixtures', 'draw']);
  console.log('backfill complete');
}
