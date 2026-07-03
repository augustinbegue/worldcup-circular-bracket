<script lang="ts">
	import type { Match, Team } from '@wc2026/shared/types';
	import type { BracketNode, Pt } from '$lib/bracket/layout';
	import { FLAG_RADIUS } from '$lib/bracket/layout';
	import { flagUrl } from '$lib/bracket/flags';

	interface Props {
		node: BracketNode;
		teams: Record<string, Team>;
		onhover?: (match: Match, anchor: Pt | null) => void;
		onselect?: (match: Match, anchor: Pt) => void;
	}
	let { node, teams, onhover, onselect }: Props = $props();

	const match = $derived(node.match);
	const home = $derived(match.homeTeamId ? teams[match.homeTeamId] : null);
	const away = $derived(match.awayTeamId ? teams[match.awayTeamId] : null);
	const live = $derived(['LIVE', 'IN_PLAY', 'PAUSED'].includes(match.status));
	const finished = $derived(match.status === 'FINISHED');
	const flagR = $derived(FLAG_RADIUS[match.stage] ?? 15);
	const clipBase = $derived(`clip-${match.id}`);
</script>

{#snippet flag(team: Team | null, placeholder: string | null, p: Pt, side: 'HOME' | 'AWAY')}
	{@const won = finished && match.winner === side}
	{@const lost = finished && match.winner != null && match.winner !== side}
	{@const round = flagUrl(team?.name)}
	<g class="crest" class:lost transform="translate({p.x} {p.y})">
		{#if round}
			<!-- circle-flags SVGs are full-bleed round flags -->
			<image href={round} x={-flagR} y={-flagR} width={flagR * 2} height={flagR * 2} />
			<circle r={flagR} class="crest-ring" class:won />
		{:else if team?.crestB64}
			<clipPath id="{clipBase}-{side}"><circle r={flagR} /></clipPath>
			<image
				href={team.crestB64}
				x={-flagR}
				y={-flagR}
				width={flagR * 2}
				height={flagR * 2}
				clip-path="url(#{clipBase}-{side})"
				preserveAspectRatio="xMidYMid slice"
			/>
			<circle r={flagR} class="crest-ring" class:won />
		{:else}
			<circle r={flagR} class="crest-empty" />
			<text class="tbd" dy="1">?</text>
		{/if}
		<title>{team?.name ?? placeholder ?? 'TBD'}</title>
	</g>
{/snippet}

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<g
	class="match-node"
	role="button"
	tabindex="-1"
	onmouseenter={() => onhover?.(match, node.center)}
	onmouseleave={() => onhover?.(match, null)}
	onclick={() => onselect?.(match, node.center)}
>
	<!-- arc along the ring joining the two countries -->
	<path d={node.chord} class="chord" class:live />
	{@render flag(home, match.homePlaceholder, node.home, 'HOME')}
	{@render flag(away, match.awayPlaceholder, node.away, 'AWAY')}
	{#if live}
		<circle cx={node.center.x} cy={node.center.y} r={3.5} class="live-dot" />
	{/if}
</g>

<style>
	.match-node {
		cursor: pointer;
	}
	.chord {
		fill: none;
		stroke: var(--line);
		stroke-width: 1.2;
	}
	.chord.live {
		stroke: var(--live);
		stroke-opacity: 0.7;
	}
	.crest-ring {
		fill: none;
		stroke: var(--line);
		stroke-width: 1;
	}
	.crest-ring.won {
		stroke: var(--gold);
		stroke-width: 1.8;
	}
	.crest.lost {
		opacity: 0.35;
		filter: saturate(0.3);
	}
	.crest-empty {
		fill: #16161c;
		stroke: var(--line);
		stroke-dasharray: 2 3;
	}
	.tbd {
		fill: var(--text-dim);
		font-size: 12px;
		text-anchor: middle;
		font-family: var(--font-body);
	}
	.live-dot {
		fill: var(--live);
		animation: pulse 1.6s ease-in-out infinite;
	}
	@keyframes pulse {
		0%,
		100% {
			opacity: 1;
		}
		50% {
			opacity: 0.25;
		}
	}
</style>
