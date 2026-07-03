import { BASE_URL, PAGES } from '../config';
import { withPage } from '../browser';

export interface ScrapedBracketTie {
  roundLabel: string;
  slot: number;
  eventless: boolean;
  homeName: string | null;
  awayName: string | null;
  homeCrest: string | null;
  awayCrest: string | null;
  homeScore: string | null;
  awayScore: string | null;
  homePens: string | null;
  awayPens: string | null;
  winnerSide: 'HOME' | 'AWAY' | null;
  dateStr: string | null;
  town: string | null;
  venue: string | null;
}

export async function scrapeDraw(): Promise<ScrapedBracketTie[]> {
  const url = `${BASE_URL}/${PAGES.draw}`;
  return withPage(url, async (page) => {
    await page.waitForSelector('.draw__brackets', { timeout: 25_000 });
    return page.evaluate(() => {
      const ties: ScrapedBracketTie[] = [];
      const rounds = document.querySelectorAll('.draw__round');
      for (const round of rounds) {
        let roundLabel =
          round.querySelector('.draw__header .draw__label')?.textContent?.trim() ?? '';
        const slotCounters: Record<string, number> = {};
        // The final round nests a second header ("3rd place") between brackets;
        // walk brackets in document order and switch label when we pass it.
        const walker = document.createTreeWalker(round, NodeFilter.SHOW_ELEMENT);
        let node: Element | null = walker.currentNode as Element;
        const seen: { label: string; el: Element }[] = [];
        while ((node = walker.nextNode() as Element | null)) {
          if (node.classList.contains('draw__header') && node.classList.contains('draw__header--final')) {
            roundLabel = node.textContent?.trim() || roundLabel;
          } else if (
            node.classList.contains('bracket') &&
            !node.classList.contains('bracket__result')
          ) {
            seen.push({ label: roundLabel, el: node });
          }
        }
        for (const { label, el } of seen) {
          const slot = (slotCounters[label] = (slotCounters[label] ?? -1) + 1);
          const eventless = el.classList.contains('bracket--eventless');
          const part = (side: string) => {
            const row = el.querySelector(`.bracket__participantRow--${side}`);
            const nameEl = row?.querySelector('[class*="wcl-name"]');
            return {
              name: nameEl?.textContent?.trim() ?? null,
              crest:
                row?.querySelector<HTMLImageElement>('img[data-testid="wcl-participantLogo"]')?.src ?? null,
              bold: nameEl?.className.includes('wcl-bold') ?? false,
            };
          };
          const score = (side: string) => {
            const span = el.querySelector(`.bracket__result--${side} [data-testid="wcl-tableScore"]`);
            if (!span) return { score: null, pens: null };
            return {
              score: span.childNodes[0]?.textContent?.trim() ?? null,
              pens: span.querySelector('sup')?.textContent?.replace(/[()]/g, '') ?? null,
            };
          };
          const home = part('home');
          const away = part('away');
          const hs = score('home');
          const as_ = score('away');
          ties.push({
            roundLabel: label,
            slot,
            eventless,
            homeName: home.name,
            awayName: away.name,
            homeCrest: home.crest,
            awayCrest: away.crest,
            homeScore: hs.score,
            awayScore: as_.score,
            homePens: hs.pens,
            awayPens: as_.pens,
            winnerSide: home.bold ? 'HOME' : away.bold ? 'AWAY' : null,
            dateStr: el.querySelector('.bracket__date')?.textContent?.trim() ?? null,
            town: el.querySelector('.bracket__town')?.textContent?.trim() ?? null,
            venue: el.querySelector('.bracket__venue')?.textContent?.trim() ?? null,
          });
        }
      }
      return ties;
    });
  });
}
