<script lang="ts">
	import type { BracketData, Match } from '@wc2026/shared/types';
	import { layoutBracket, RING_RADIUS, KNOCKOUT_ORDER } from '$lib/bracket/layout';
	import MatchNode from './MatchNode.svelte';
	import Trophy from './Trophy.svelte';

	interface Props {
		bracket: BracketData;
	}
	let { bracket }: Props = $props();

	const nodes = $derived(layoutBracket(bracket.matches));
	const final = $derived(bracket.matches.find((m) => m.stage === 'FINAL'));

	function winnerAdvanced(m: Match): boolean {
		return m.status === 'FINISHED' && m.winner != null;
	}

	const crestR = (stage: string) =>
		stage === 'ROUND_OF_32' ? 13 : stage === 'ROUND_OF_16' ? 12 : 11;
</script>

<svg viewBox="-500 -500 1000 1000" role="img" aria-label="World Cup 2026 knockout bracket">
	<defs>
		<radialGradient id="field-glow" cx="50%" cy="50%" r="50%">
			<stop offset="0%" stop-color="#2a2416" />
			<stop offset="55%" stop-color="#121118" />
			<stop offset="100%" stop-color="transparent" />
		</radialGradient>
	</defs>

	<circle r="500" fill="url(#field-glow)" />

	<!-- faint guide rings -->
	{#each Object.values(RING_RADIUS).filter((r) => r > 0) as r}
		<circle {r} class="guide-ring" />
	{/each}

	<!-- connectors under nodes -->
	{#each nodes as node (node.match.id)}
		{#if node.connector}
			<path
				d={node.connector}
				class="connector"
				class:advanced={winnerAdvanced(node.match)}
			/>
		{/if}
	{/each}

	<Trophy />
	{#if final?.status === 'FINISHED' && final.winner}
		{@const champId = final.winner === 'HOME' ? final.homeTeamId : final.awayTeamId}
		{@const champ = champId ? bracket.teams[champId] : null}
		{#if champ}
			<text class="champion" y="64">{champ.name.toUpperCase()}</text>
		{/if}
	{/if}

	{#each nodes as node (node.match.id)}
		<MatchNode
			match={node.match}
			pos={node.pos}
			teams={bracket.teams}
			crestR={crestR(node.match.stage)}
		/>
	{/each}
</svg>

<style>
	svg {
		width: min(100vmin, 1100px);
		height: auto;
		display: block;
	}
	.guide-ring {
		fill: none;
		stroke: var(--line);
		stroke-opacity: 0.25;
		stroke-dasharray: 1 6;
	}
	.connector {
		fill: none;
		stroke: var(--line);
		stroke-width: 1;
	}
	.connector.advanced {
		stroke: var(--gold-dim);
		stroke-width: 1.4;
	}
	.champion {
		fill: var(--gold);
		text-anchor: middle;
		font-family: var(--font-display);
		font-size: 15px;
		font-weight: 700;
		letter-spacing: 0.25em;
	}
</style>
