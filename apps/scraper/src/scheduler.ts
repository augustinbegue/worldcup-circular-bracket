import { getSql } from '@wc2026/shared';
import { migrate } from '@wc2026/shared/migrate';
import { IDLE_INTERVAL_S, LIVE_INTERVAL_S } from './config';
import { closeBrowser } from './browser';
import { scrapeCycle } from './backfill';

const RELAUNCH_EVERY = 50;

async function inLiveWindow(): Promise<boolean> {
  const sql = getSql();
  const [{ count }] = await sql`
    SELECT count(*)::int AS count FROM matches
    WHERE status IN ('LIVE','IN_PLAY','PAUSED')
       OR (status IN ('SCHEDULED','TIMED')
           AND utc_date BETWEEN now() - interval '3 hours' AND now() + interval '15 minutes')
  `;
  return count > 0;
}

const sleep = (s: number) => new Promise((r) => setTimeout(r, s * 1000));
const jitter = (s: number) => s * (0.9 + Math.random() * 0.2);

export async function runDaemon() {
  await migrate();
  let cycles = 0;
  let idleCycles = 0;
  for (;;) {
    const live = await inLiveWindow().catch(() => false);
    try {
      if (live) {
        await scrapeCycle(['live', 'results', 'fixtures']);
      } else {
        // Idle: refresh everything, including bracket structure.
        await scrapeCycle(['results', 'fixtures', 'draw']);
        idleCycles++;
      }
    } catch (err) {
      console.error(`[daemon] cycle failed: ${err}`);
      await closeBrowser();
    }
    if (++cycles % RELAUNCH_EVERY === 0) await closeBrowser();
    const interval = live ? LIVE_INTERVAL_S : IDLE_INTERVAL_S;
    console.log(`[daemon] cycle ${cycles} done (live=${live}), sleeping ~${interval}s`);
    await sleep(jitter(interval));
  }
}
