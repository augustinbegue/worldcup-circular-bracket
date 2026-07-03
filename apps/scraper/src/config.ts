export const BASE_URL =
  process.env.SCRAPING_URL ?? 'https://www.example.com/football/world/world-championship';

// Page URLs, relative to BASE_URL.
export const PAGES = {
  results: 'results/',
  fixtures: 'fixtures/',
  standings: 'standings/SbLsX4y7/standings/',
  draw: 'standings/6kKoWOjD/draw/',
} as const;
export type Target = keyof typeof PAGES;
export const TARGETS = Object.keys(PAGES) as Target[];

export const LIVE_INTERVAL_S = Number(process.env.LIVE_INTERVAL_S ?? 45);
export const IDLE_INTERVAL_S = Number(process.env.IDLE_INTERVAL_S ?? 1800);
