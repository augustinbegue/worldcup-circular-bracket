<script lang="ts">
	import type { Match, Team } from '@wc2026/shared/types';
	import type { NodePos } from '$lib/bracket/layout';
	import { polar } from '$lib/bracket/layout';

	interface Props {
		match: Match;
		pos: NodePos;
		teams: Record<string, Team>;
		crestR?: number;
		onhover?: (match: Match, anchor: { x: number; y: number } | null) => void;
		onselect?: (match: Match, anchor: { x: number; y: number }) => void;
	}
	let { match, pos, teams, crestR = 13, onhover, onselect }: Props = $props();

	const home = $derived(match.homeTeamId ? teams[match.homeTeamId] : null);
	const away = $derived(match.awayTeamId ? teams[match.awayTeamId] : null);
	const live = $derived(['LIVE', 'IN_PLAY', 'PAUSED'].includes(match.status));
	const finished = $derived(match.status === 'FINISHED');

	// Offset the two flags perpendicular to the radius so pairs hug the ring.
	const sep = $derived(crestR + 3);
	const homeP = $derived(polar(pos.radius, pos.angle - (sep / Math.max(pos.radius, 1)) * 57.3));
	const awayP = $derived(polar(pos.radius, pos.angle + (sep / Math.max(pos.radius, 1)) * 57.3));

	// Square flag inscribed in the circular medallion.
	const flagSide = $derived(crestR * Math.SQRT2);
	const clipBase = $derived(`clip-${match.id}`);
</script>

{#snippet flag(team: Team | null, placeholder: string | null, p: { x: number; y: number }, side: 'HOME' | 'AWAY')}
	{@const won = finished && match.winner === side}
	{@const lost = finished && match.winner != null && match.winner !== side}
	<g class="crest" class:lost transform="translate({p.x} {p.y})">
		<circle r={crestR + 2} class="crest-ring" class:won />
		{#if team?.crestB64}
			<!-- square flag, cropped (slice) and inscribed in the medallion -->
			<clipPath id="{clipBase}-{side}">
				<rect x={-flagSide / 2} y={-flagSide / 2} width={flagSide} height={flagSide} rx="2" />
			</clipPath>
			<circle r={crestR} class="crest-bg" />
			<image
				href={team.crestB64}
				x={-flagSide / 2}
				y={-flagSide / 2}
				width={flagSide}
				height={flagSide}
				clip-path="url(#{clipBase}-{side})"
				preserveAspectRatio="xMidYMid slice"
			/>
		{:else}
			<circle r={crestR} class="crest-empty" />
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
	onmouseenter={() => onhover?.(match, { x: pos.x, y: pos.y })}
	onmouseleave={() => onhover?.(match, null)}
	onclick={() => onselect?.(match, { x: pos.x, y: pos.y })}
>
	{@render flag(home, match.homePlaceholder, homeP, 'HOME')}
	{@render flag(away, match.awayPlaceholder, awayP, 'AWAY')}
	{#if live}
		<circle cx={pos.x} cy={pos.y} r={3} class="live-dot" />
	{/if}
	<!-- generous invisible hit area -->
	<circle cx={pos.x} cy={pos.y} r={sep + crestR + 4} class="hit" />
</g>

<style>
	.match-node {
		cursor: pointer;
	}
	.hit {
		fill: transparent;
		stroke: none;
	}
	.crest-ring {
		fill: var(--bg-node);
		stroke: var(--line);
		stroke-width: 1;
	}
	.crest-ring.won {
		stroke: var(--gold);
		stroke-width: 1.6;
	}
	.crest-bg {
		fill: #101016;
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
		font-size: 11px;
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
