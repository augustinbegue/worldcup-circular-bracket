import type { Page } from 'puppeteer-core';
import { BASE_URL, PAGES } from '../config';
import { loadFullTable, withPage } from '../browser';

export interface ScrapedMatchRow {
  mid: string;
  detailHref: string | null;
  roundLabel: string | null;
  leagueTitle: string | null;
  dateStr: string | null;
  stageSuffix: string | null;
  scheduled: boolean;
  live: boolean;
  homeName: string | null;
  awayName: string | null;
  homeCrest: string | null;
  awayCrest: string | null;
  homeScore: string | null;
  awayScore: string | null;
  homePens: string | null;
  awayPens: string | null;
}

async function extractRows(page: Page): Promise<ScrapedMatchRow[]> {
  return page.evaluate(() => {
    const rows: ScrapedMatchRow[] = [];
    const containers = document.querySelectorAll('.leagues--static.event--leagues');
    for (const container of containers) {
      let roundLabel: string | null = null;
      let leagueTitle: string | null = null;
      for (const el of Array.from(container.children) as HTMLElement[]) {
        const titleEl = el.querySelector?.('.headerLeague__title-text');
        if (titleEl) {
          leagueTitle = titleEl.textContent?.trim() ?? null;
          roundLabel = null;
        } else if (el.classList.contains('event__round')) {
          roundLabel = el.textContent?.trim() ?? null;
        } else if (el.classList.contains('event__match')) {
          const scoreText = (side: string) => {
            const span = el.querySelector(`.event__score--${side}`);
            if (!span) return { score: null, pens: null };
            const pens = span.querySelector('sup')?.textContent?.replace(/[()]/g, '') ?? null;
            const score = span.childNodes[0]?.textContent?.trim() ?? null;
            return { score, pens };
          };
          const stageTime = el.querySelector('.event__stageTime');
          const timeSpans = stageTime ? Array.from(stageTime.querySelectorAll('span')) : [];
          const home = scoreText('home');
          const away = scoreText('away');
          rows.push({
            mid: el.id.replace(/^g_\d+_/, ''),
            detailHref: el.querySelector<HTMLAnchorElement>('a.eventRowLink')?.href ?? null,
            roundLabel,
            leagueTitle,
            dateStr: timeSpans[0]?.textContent?.trim() ?? null,
            stageSuffix: timeSpans[1]?.textContent?.trim() ?? null,
            scheduled: el.className.includes('event__match--scheduled'),
            live: stageTime?.getAttribute('data-live') === 'true',
            homeName:
              el.querySelector('.event__homeParticipant [class*="wcl-name"]')?.textContent?.trim() ?? null,
            awayName:
              el.querySelector('.event__awayParticipant [class*="wcl-name"]')?.textContent?.trim() ?? null,
            homeCrest:
              el
                .querySelector<HTMLImageElement>('.event__homeParticipant img[data-testid="wcl-participantLogo"]')
                ?.src ?? null,
            awayCrest:
              el
                .querySelector<HTMLImageElement>('.event__awayParticipant img[data-testid="wcl-participantLogo"]')
                ?.src ?? null,
            homeScore: home.score,
            awayScore: away.score,
            homePens: home.pens,
            awayPens: away.pens,
          });
        }
      }
    }
    return rows;
  });
}

async function scrapeList(target: 'results' | 'fixtures' | 'live'): Promise<ScrapedMatchRow[]> {
  const url = `${BASE_URL}/${PAGES[target]}`;
  return withPage(url, async (page) => {
    await page.waitForSelector('.event__match', { timeout: 25_000 });
    await loadFullTable(page);
    return extractRows(page);
  });
}

export const scrapeResults = () => scrapeList('results');
export const scrapeFixtures = () => scrapeList('fixtures');
// Base page; rows carry no event__round header (roundLabel is null), so these
// are only usable for live status/score updates keyed by match id.
export const scrapeLive = () => scrapeList('live');
