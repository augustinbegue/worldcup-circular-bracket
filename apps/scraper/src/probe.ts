// Ad-hoc probe: headless render check on the canonical results URL.
import { closeBrowser, getBrowser, preparePage } from './browser';

const url =
  process.argv[2] ??
  `${process.env.SCRAPING_URL ?? 'https://results.example.com/football/world/world-championship'}/results/`;
const b = await getBrowser();
const page = await b.newPage();
await preparePage(page);
page.on('pageerror', (e) => console.log(`[pageerror] ${String(e).slice(0, 150)}`));
await page.goto(url, { waitUntil: 'networkidle2', timeout: 60_000 });
await page
  .waitForSelector('.event__match, .draw__brackets', { timeout: 25_000 })
  .catch(() => console.log('(no content after 25s)'));
const state = await page.evaluate(() => ({
  eventMatch: document.querySelectorAll('.event__match').length,
  brackets: document.querySelectorAll('.draw__brackets .bracket').length,
}));
console.log(JSON.stringify(state));
await closeBrowser();
