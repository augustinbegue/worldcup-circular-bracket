<script lang="ts">
  import { onMount } from "svelte";
  import type { BracketData } from "@wc2026/shared/types";
  import CircularBracket from "$lib/components/CircularBracket.svelte";
  import { untilKickoff } from "$lib/bracket/time";

  let { data } = $props();
  let bracket = $state<BracketData>(data.bracket);
  let now = $state(new Date());

  const anyLive = $derived(
    bracket.matches.some((m) =>
      ["LIVE", "IN_PLAY", "PAUSED"].includes(m.status),
    ),
  );

  const nextMatch = $derived.by(() => {
    const upcoming = bracket.matches
      .filter(
        (m) =>
          ["SCHEDULED", "TIMED"].includes(m.status) &&
          m.utcDate &&
          new Date(m.utcDate) > now,
      )
      .sort(
        (a, b) =>
          new Date(a.utcDate!).getTime() - new Date(b.utcDate!).getTime(),
      );
    return upcoming[0] ?? null;
  });
  const nextLabel = $derived.by(() => {
    if (!nextMatch) return null;
    const name = (id: string | null) =>
      (id && bracket.teams[id]?.name) ?? "TBD";
    const when = untilKickoff(nextMatch.utcDate, now);
    return when
      ? `${name(nextMatch.homeTeamId)} – ${name(nextMatch.awayTeamId)} ${when}`
      : null;
  });

  onMount(() => {
    const tick = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const res = await fetch("/api/bracket");
        if (res.ok) bracket = await res.json();
      } catch {
        /* keep last data */
      }
    };
    const id = setInterval(tick, 30_000);
    const clock = setInterval(() => (now = new Date()), 60_000);
    return () => {
      clearInterval(id);
      clearInterval(clock);
    };
  });
</script>

<svelte:head>
  <title>World Cup 2026 — Knockout Bracket</title>
  <meta
    name="description"
    content="FIFA World Cup 2026 knockout stage as a circular bracket, updated live."
  />
</svelte:head>

<main>
  <header>
    <h1>WORLD CUP <span>2026</span></h1>
    <p class="sub">
      KNOCKOUT STAGE
      {#if anyLive}<span class="live-badge">● LIVE</span>{/if}
    </p>
    {#if nextLabel}
      <p class="next">NEXT · {nextLabel}</p>
    {/if}
  </header>
  <CircularBracket {bracket} />
  <footer>
    <p>Updated {new Date(bracket.updatedAt).toLocaleTimeString()}</p>
  </footer>
</main>

<style>
  :global(:root) {
    --bg: #0b0b0f;
    --bg-node: #17161d;
    --line: #3a3730;
    --gold: #e8bf5e;
    --gold-dim: #9a7f3d;
    --live: #ff5d5d;
    --text: #ece7dc;
    --text-dim: #7d7868;
    --font-display: "Unbounded", sans-serif;
    --font-body: "Archivo", sans-serif;
  }
  :global(body) {
    margin: 0;
    background: radial-gradient(
        ellipse 80% 60% at 50% 40%,
        #14121a 0%,
        var(--bg) 70%
      ),
      var(--bg);
    color: var(--text);
    font-family: var(--font-body);
    min-height: 100dvh;
  }
  main {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.5rem;
    min-height: 100dvh;
  }
  header {
    text-align: center;
    padding: 1.5rem 1rem 1rem;
  }
  h1 {
    font-family: var(--font-display);
    font-weight: 300;
    font-size: clamp(1.4rem, 4vw, 2.2rem);
    letter-spacing: 0.35em;
    margin: 0;
  }
  h1 span {
    color: var(--gold);
    font-weight: 700;
  }
  .sub {
    color: var(--text-dim);
    letter-spacing: 0.5em;
    font-size: 0.7rem;
    margin: 0.5rem 0 0;
  }
  .next {
    color: var(--gold-dim);
    letter-spacing: 0.15em;
    font-size: 0.68rem;
    margin: 0.6rem 0 0;
  }
  .live-badge {
    color: var(--live);
    letter-spacing: 0.1em;
    margin-left: 0.75rem;
    animation: blink 1.6s ease-in-out infinite;
  }
  @keyframes blink {
    50% {
      opacity: 0.4;
    }
  }
  footer p {
    color: var(--text-dim);
    font-size: 0.7rem;
    letter-spacing: 0.05em;
  }
</style>
