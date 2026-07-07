# WC2026 Circular Bracket

A live **FIFA World Cup 2026** knockout bracket, rendered as a circular / radial
SVG — the trophy sits at the center and the 32 teams line the outer ring, with
winners advancing inward round by round toward the final.

A [Bun](https://bun.sh) scraper polls a public football-results website with
headless Chromium and writes matches to Postgres; a [SvelteKit](https://svelte.dev/docs/kit)
site reads from the same database and re-renders the bracket live.

> **Note.** This is a personal, educational project. The upstream data source is
> configured entirely through the `SCRAPING_URL` environment variable and is not
> distributed with this repository. Make sure any site you point it at permits
> automated access, and respect its terms of service and `robots.txt`.

## Architecture

Three workspace packages; the Postgres schema is the contract between the two apps.

| Package | Role |
|---|---|
| `packages/shared` | SQL migrations (`teams`, `matches`, `scrape_runs`), TS types, the `postgres.js` client, and `getBracket()` used by both the web page load and the API. |
| `apps/scraper` | `puppeteer-core` + system Chromium. Renders result/fixture/draw pages, parses rows (stage/group mapping, AET/pens), and upserts only when something changed. An adaptive scheduler polls fast while matches are live and slowly when idle. |
| `apps/web` | SvelteKit + `adapter-node`. `lib/bracket/layout.ts` is pure polar geometry: every team is a vertex on its stage ring, a match is the arc chord between the pair, and the winner advances along a radial line to the next ring. The client polls `/api/bracket` every 30s. |

### Bracket model

Knockout matches are keyed by `(stage, bracket_slot)`; the winner of match *k* at
stage *N* lands on vertex *k* of stage *N+1*. `apps/web/src/lib/bracket/layout.test.ts`
asserts this invariant.

## Quick start

```bash
bun install                          # workspace install (apps/*, packages/*)

docker compose up -d postgres        # local Postgres on port 5433
export DATABASE_URL=postgresql://wc2026:wc2026@localhost:5433/wc2026
bun run migrate                      # apply packages/shared/src/migrations/*.sql

export SCRAPING_URL=...              # base tournament URL of your data source
bun run apps/scraper/src/index.ts backfill   # one-shot full scrape
bun run apps/scraper/src/index.ts daemon     # adaptive polling loop

bun run dev:web                      # SvelteKit dev server (needs DATABASE_URL)
```

No data source handy? Seed a fake completed bracket for UI work:

```bash
bun run apps/web/scripts/seed-fake-bracket.ts
```

Run the layout unit tests:

```bash
bun test apps/web/src/lib/bracket/layout.test.ts
```

## Configuration

| Variable | Used by | Description |
|---|---|---|
| `DATABASE_URL` | both apps | Postgres connection string. |
| `SCRAPING_URL` | scraper | Base tournament URL to scrape. Required for real data. |
| `LIVE_INTERVAL_S` | scraper | Poll interval while matches are live (default `45`). |
| `IDLE_INTERVAL_S` | scraper | Poll interval while idle (default `1800`). |
| `HEADLESS` | scraper | Set `0` to run a headed browser for debugging. |
| `ORIGIN` | web | Public origin for the `adapter-node` server. |

See `.env.example` for a starting point.

## Deployment

Both apps ship as container images built from the **repo root** as the Docker
context:

```bash
docker build -f apps/web/Dockerfile .
docker build -f apps/scraper/Dockerfile .
```

The GitHub Actions workflow in `.github/workflows/build.yml` builds and pushes
both images to GHCR on every push to `main`.

## License

[MIT](LICENSE)
