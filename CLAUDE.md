# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Live FIFA World Cup 2026 knockout bracket rendered as a circular/radial SVG (trophy at the center, 32 teams on the outer ring). A Bun scraper polls a public football-results website with headless Chromium and writes to Postgres; the SvelteKit site reads from the same database. The scraping target is configured entirely via the `SCRAPING_URL` environment variable and is not committed to the repo.

## Commands

```bash
bun install                          # workspace install (apps/*, packages/*)
docker compose up -d postgres        # local Postgres on port 5433
export DATABASE_URL=postgresql://wc2026:wc2026@localhost:5433/wc2026

bun run migrate                      # apply packages/shared/src/migrations/*.sql
export SCRAPING_URL=…                 # base tournament URL of the data source
bun run apps/scraper/src/index.ts backfill    # one-shot full scrape (results+fixtures+draw)
bun run apps/scraper/src/index.ts daemon      # adaptive polling loop (45s live / 30min idle)
bun run apps/scraper/src/index.ts dump-html   # save rendered pages to apps/scraper/dumps/ for selector work
HEADLESS=0 bun run apps/scraper/src/index.ts …  # headed Chrome (debugging)

bun run dev:web                      # SvelteKit dev server (needs DATABASE_URL)
cd apps/web && bun run build         # production build (adapter-node → build/)
bun test apps/web/src/lib/bracket/layout.test.ts   # layout math unit tests

bun run apps/web/scripts/seed-fake-bracket.ts      # fake completed bracket for UI work
```

Images build from the **repo root** as docker context: `docker build -f apps/web/Dockerfile .`. CI (`.github/workflows/build.yml`) pushes the `wc2026-{web,scraper}` images to GHCR on pushes to main.

## Architecture

Three workspace packages; the database schema is the contract between the two apps:

- **packages/shared** — `migrations/001_init.sql` (tables `teams`, `matches`, `scrape_runs`; enums `match_stage`, `match_status`), TS types, `postgres.js` client (`getSql()`, camelCase transform), and `getBracket()` used by both the page load and `/api/bracket`.
- **apps/scraper** — puppeteer-core + system Chromium. `scrapers/matches.ts` and `scrapers/draw.ts` do one `page.evaluate()` each; `parsers.ts` normalizes rows (stage/group mapping, AET/pens); `persist.ts` upserts (writes only when something changed) and `syncDraw()` assigns `bracket_slot`, creates rows for ties missing from paginated results, and wires `feeds_into_id`; `scheduler.ts` is the daemon loop. Every cycle is recorded in `scrape_runs`.
- **apps/web** — SvelteKit + adapter-node. `lib/bracket/layout.ts` is pure polar geometry: every team is a vertex on its stage ring (2M vertices for M matches), match = arc chord between the pair, winner advances along a radial line from the chord's mid-angle to vertex k of the next ring. `CircularBracket.svelte` renders the SVG; `MatchPopover` shows scores on hover/click (no scores on the bracket itself). Flags come from the circle-flags CDN via `lib/bracket/flags.ts` (name → ISO map, scraped crest as fallback). Client polls `/api/bracket` every 30s.

### Bracket invariants

- Knockout matches are keyed by `(stage, bracket_slot)`; slot order comes from the draw page (top-to-bottom per round). Winner of match k at stage N lands on **vertex k** of stage N+1 (= parent match ⌊k/2⌋, side k%2). `layout.test.ts` asserts this.
- Draw-page ties carry no provider match id — they join to results rows by (stage, lowercased team names). Undecided ties get placeholder rows with id `draw_<stage>_<slot>`.

## Data source specifics (read before touching the scraper)

`apps/scraper/SELECTORS.md` is the DOM reference — keep it updated when selectors change. Key traps, learned the hard way:

- Set the tournament base URL via `SCRAPING_URL`; some vanity slugs on the provider serve broken hub pages, so prefer the canonical league URL.
- The knockout is filed under league title "World Championship - Play Offs", groups under "World Championship"; `WC_LEAGUE` in `backfill.ts` must match both but exclude "…Qualification…" leagues.
- Match lists render asynchronously after `networkidle2`, and a transient failed bundle load kills the whole SPA — content waits + retries live in `browser.ts`.
- Scores/times parse from the rendered DOM; a raw JSON feed embedded in the page (`window.cjs.initialFeeds`) is the documented fallback if the DOM breaks.
