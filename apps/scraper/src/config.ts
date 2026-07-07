// Base tournament URL for the upstream football-results provider.
// Set SCRAPING_URL in the environment; the default below is a non-functional
// placeholder so the repo carries no live target.
export const BASE_URL =
  process.env.SCRAPING_URL ?? 'https://results.example.com/football/world/world-championship';

// Page URLs, relative to BASE_URL.
export const PAGES = {
  // Base league page: the only view that renders in-progress matches as
  // event__match rows with data-live="true". Live matches are absent from
  // results/ (not finished) and dropped from fixtures/ (already kicked off).
  live: '',
  results: 'results/',
  fixtures: 'fixtures/',
  standings: 'standings/SbLsX4y7/standings/',
  draw: 'standings/6kKoWOjD/draw/',
} as const;
export type Target = keyof typeof PAGES;
export const TARGETS = Object.keys(PAGES) as Target[];

export const LIVE_INTERVAL_S = Number(process.env.LIVE_INTERVAL_S ?? 45);
export const IDLE_INTERVAL_S = Number(process.env.IDLE_INTERVAL_S ?? 1800);
