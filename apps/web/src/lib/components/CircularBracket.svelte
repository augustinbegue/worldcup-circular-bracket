<script lang="ts">
  import type { BracketData, Match } from "@wc2026/shared/types";
  import { layoutBracket, type Pt } from "$lib/bracket/layout";
  import MatchNode from "./MatchNode.svelte";
  import MatchPopover from "./MatchPopover.svelte";
  import TeamJourney from "./TeamJourney.svelte";
  import Trophy from "./Trophy.svelte";

  interface Props {
    bracket: BracketData;
  }
  let { bracket }: Props = $props();

  const nodes = $derived(layoutBracket(bracket.matches));
  const final = $derived(bracket.matches.find((m) => m.stage === "FINAL"));

  let hovered = $state<{ match: Match; anchor: Pt } | null>(null);
  let pinned = $state<{ match: Match; anchor: Pt } | null>(null);
  const popover = $derived(pinned ?? hovered);

  function onhover(match: Match, anchor: Pt | null) {
    hovered = anchor ? { match, anchor } : null;
  }
  function onselect(match: Match, anchor: Pt) {
    pinned = pinned?.match.id === match.id ? null : { match, anchor };
  }

  let selectedTeamId = $state<string | null>(null);
  function onteamselect(teamId: string) {
    selectedTeamId = selectedTeamId === teamId ? null : teamId;
    pinned = null;
  }

  function winnerTeamId(m: Match): string | null {
    if (m.winner === "HOME") return m.homeTeamId;
    if (m.winner === "AWAY") return m.awayTeamId;
    return null;
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div
  class="wrap"
  onclick={(e) => e.target === e.currentTarget && (pinned = null)}
>
  <svg
    viewBox="-500 -500 1000 1000"
    role="img"
    aria-label="World Cup 2026 knockout bracket"
  >
    <defs>
      <radialGradient id="field-glow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#2a2416" />
        <stop offset="55%" stop-color="#121118" />
        <stop offset="100%" stop-color="transparent" />
      </radialGradient>
    </defs>

    <circle r="500" fill="url(#field-glow)" pointer-events="none" />

    <!-- advancement lines under everything else -->
    {#each nodes as node (node.match.id)}
      {#if node.advance}
        <line
          x1={node.advance.from.x}
          y1={node.advance.from.y}
          x2={node.advance.to.x}
          y2={node.advance.to.y}
          class="advance"
          class:decided={node.advance.decided}
          class:path={selectedTeamId != null &&
            node.advance.decided &&
            winnerTeamId(node.match) === selectedTeamId}
          class:offpath={selectedTeamId != null &&
            node.match.homeTeamId !== selectedTeamId &&
            node.match.awayTeamId !== selectedTeamId}
        />
      {/if}
    {/each}

    <Trophy />
    {#if final?.status === "FINISHED" && final.winner}
      {@const champId =
        final.winner === "HOME" ? final.homeTeamId : final.awayTeamId}
      {@const champ = champId ? bracket.teams[champId] : null}
      {#if champ}
        <text class="champion" y="150">{champ.name.toUpperCase()}</text>
      {/if}
    {/if}

    {#each nodes as node (node.match.id)}
      <MatchNode
        {node}
        teams={bracket.teams}
        {onhover}
        {onselect}
        {onteamselect}
        focusTeamId={selectedTeamId}
      />
    {/each}
  </svg>

  {#if selectedTeamId}
    <TeamJourney
      teamId={selectedTeamId}
      onclose={() => (selectedTeamId = null)}
    />
  {/if}

  {#if popover}
    <MatchPopover
      match={popover.match}
      teams={bracket.teams}
      anchor={popover.anchor}
      pinned={pinned != null}
      onclose={() => (pinned = null)}
    />
  {/if}
</div>

<style>
  .wrap {
    position: relative;
    width: min(100vmin, 900px);
    height: 100%;
    max-height: 100%;
    margin: 0 auto;
    overflow: hidden;
  }
  svg {
    width: 100%;
    height: auto;
    display: block;
  }
  .advance {
    stroke: var(--line);
    stroke-width: 1.1;
    stroke-opacity: 0.7;
    pointer-events: none;
    filter: drop-shadow(0 0 2px rgba(236, 231, 220, 0.12));
  }
  .advance.decided {
    stroke: var(--gold);
    stroke-width: 2.4;
    stroke-opacity: 0.9;
    filter: drop-shadow(0 0 3.5px rgba(232, 191, 94, 0.65));
  }
  .advance.path {
    stroke-width: 3.2;
    stroke-opacity: 1;
    filter: drop-shadow(0 0 6px rgba(232, 191, 94, 0.9));
  }
  .advance.offpath {
    stroke-opacity: 0.15;
    filter: none;
  }
  .champion {
    fill: var(--gold);
    text-anchor: middle;
    font-family: var(--font-display);
    font-size: 16px;
    font-weight: 700;
    letter-spacing: 0.25em;
  }
</style>
