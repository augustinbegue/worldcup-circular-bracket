# Example DOM selectors (derived 2026-07-03)

Canonical tournament base: `https://www.example.com/football/world/world-championship`
(the `/world-cup-2026/` vanity slug serves a broken hub page — do not use it).

Pages:
- results: `results/`
- fixtures: `fixtures/`
- standings: `standings/SbLsX4y7/standings/`
- draw: `standings/6kKoWOjD/draw/`

## Match lists (results/fixtures)

Rendered rows live under `.leagues--static.event--leagues.sportName.soccer`.
Children are flat siblings: `headerLeague__wrapper` (league title),
`div.event__round.event__round--static` (round header text, e.g. `1/16-finals`,
`1/8-finals`, `Quarter-finals`, `Semi-finals`, `Final`, `Round 1..3` for groups),
and `div.event__match` rows.

Per `.event__match` row:
| field | selector |
|---|---|
| match id | element `id` = `g_1_<mid>` |
| detail link | `a.eventRowLink` href (`/match/football/<home-slug>-<homeId>/<away-slug>-<awayId>/?mid=`; slug order ≠ home/away order — match by slugified name) |
| date | `.event__stageTime` first span (`DD.MM. HH:MM`, browser-local tz) |
| status suffix | second span in `.event__stageTime` (`AET`, `Pen`, `Postp.` …) |
| scheduled | row class `event__match--scheduled`; score spans absent |
| live | `.event__stageTime[data-live="true"]` |
| team names | `.event__homeParticipant .wcl-name_jjfMf` / `.event__awayParticipant …` |
| crests | `img[data-testid="wcl-participantLogo"]` src inside each participant |
| FT scores | `.event__score--home` / `--away` first text node (strip `<sup>`) |
| pens | `sup.wcl-penaltyScore_4PzJ4` inside score span, text `(N)` |

No half-time/extra-time splits in list rows (detail page only).

## Draw page

`.draw` > `.draw__round` × 5 (R32→Final, document order = round order).
Round title: `.draw__header .draw__label`. The Final round contains a second
header `.draw__header--final` ("3rd place") and its bracket as siblings inside
the same `.draw__brackets` area.

Tie slots: `.draw__bracket` (flat siblings, top-to-bottom order = bracket slot;
slot `k` of round N+1 is fed by slots `2k`, `2k+1` of round N).
Inside each: `.bracket`, or `.bracket--eventless` for undecided ties.

Decided tie: participants `.bracket__participantRow--home/--away` with
`img[data-testid="wcl-participantLogo"]` + `.wcl-name_jjfMf`; scores
`.bracket__result--home/--away [data-testid="wcl-tableScore"]` (pens in
`sup.wcl-penaltyScore_4PzJ4`); winner = name span carrying `wcl-bold_NZXv6`.
No match id in the draw DOM → join to results rows by (stage, team names).

Eventless tie: `.bracket__date` (`DD.MM. HH:MM`), `.bracket__town`, `.bracket__venue`.

## Gotchas

- Content renders asynchronously after `networkidle2`; wait for
  `.event__match` / `.draw__brackets`.
- A transient `ERR_CONNECTION_CLOSED` on a core bundle
  (`static.example.com/res/_fs/build/*.js`) breaks the whole SPA
  (`getIdent` TypeError) — retry the page load when content never appears.
- Raw feed also embedded at `window.cjs.initialFeeds` (¬/÷-delimited) if the
  DOM approach breaks.
