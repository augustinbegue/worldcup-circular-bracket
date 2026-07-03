<script lang="ts">
	import type { Match, Team } from '@wc2026/shared/types';
	import type { BracketNode, Pt } from '$lib/bracket/layout';
	import { FLAG_RADIUS, winnerArcPath } from '$lib/bracket/layout';
	import { flagUrl } from '$lib/bracket/flags';

	interface Props {
		node: BracketNode;
		teams: Record<string, Team>;
		onhover?: (match: Match, anchor: Pt | null) => void;
		onselect?: (match: Match, anchor: Pt) => void;
		onteamselect?: (teamId: string) => void;
		focusTeamId?: string | null;
	}
	let { node, teams, onhover, onselect, onteamselect, focusTeamId = null }: Props = $props();

	const match = $derived(node.match);
	const home = $derived(match.homeTeamId ? teams[match.homeTeamId] : null);
	const away = $derived(match.awayTeamId ? teams[match.awayTeamId] : null);
	const live = $derived(['LIVE', 'IN_PLAY', 'PAUSED'].includes(match.status));
	const finished = $derived(match.status === 'FINISHED');
	const upcoming = $derived(
		['SCHEDULED', 'TIMED'].includes(match.status) && home != null && away != null
	);
	const flagR = $derived(FLAG_RADIUS[match.stage] ?? 15);
	const clipBase = $derived(`clip-${match.id}`);
	const faded = $derived(
		focusTeamId != null && match.homeTeamId !== focusTeamId && match.awayTeamId !== focusTeamId
	);
	const winnerArc = $derived(
		finished && match.winner && match.winner !== 'DRAW' && match.bracketSlot != null
			? winnerArcPath(match.stage, match.bracketSlot, match.winner)
			: null
	);
</script>

{#snippet flag(team: Team | null, placeholder: string | null, p: Pt, side: 'HOME' | 'AWAY')}
	{@const won = finished && match.winner === side}
	{@const lost = finished && match.winner != null && match.winner !== side}
	{@const round = flagUrl(team?.name)}
	{@const opponentKnown = (side === 'HOME' ? away : home) != null}
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
	<g
		class="crest"
		transform="translate({p.x} {p.y})"
		onclick={(e) => {
			if (team && onteamselect) {
				e.stopPropagation();
				onteamselect(team.id);
			}
		}}
	>
		<!-- opaque backdrop so lines never show through a dimmed flag -->
		<circle r={flagR} class="crest-backdrop" />
		<g class:lost>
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
				<text
					class="tbd"
					style:font-size="{opponentKnown ? flagR * 0.62 : 12}px"
					text-anchor="middle"
					dominant-baseline="central">{opponentKnown ? 'TBD' : '?'}</text
				>
			{/if}
		</g>
		<title>{team?.name ?? placeholder ?? 'TBD'}</title>
	</g>
{/snippet}

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<g
	class="match-node"
	class:faded
	role="button"
	tabindex="-1"
	onmouseenter={() => onhover?.(match, node.center)}
	onmouseleave={() => onhover?.(match, null)}
	onclick={() => onselect?.(match, node.center)}
>
	<!-- generous invisible hit area along the whole chord -->
	<path d={node.chord} class="hit" />
	<!-- arc along the ring joining the two countries -->
	<path d={node.chord} class="chord" class:live />
	{#if winnerArc}
		<!-- first leg of the winner path: flag -> chord center -->
		<path d={winnerArc} class="winner-arc" />
	{/if}
	{@render flag(home, match.homePlaceholder, node.home, 'HOME')}
	{@render flag(away, match.awayPlaceholder, node.away, 'AWAY')}
	{#if live}
		<circle cx={node.center.x} cy={node.center.y} r={7} class="live-ring" />
		<circle cx={node.center.x} cy={node.center.y} r={3.5} class="live-dot" />
	{:else if upcoming}
		<circle cx={node.center.x} cy={node.center.y} r={3} class="upcoming-dot" />
	{:else if finished}
		<circle cx={node.center.x} cy={node.center.y} r={2.6} class="finished-dot" />
	{/if}
</g>

<style>
	.match-node {
		cursor: pointer;
		transition: opacity 0.25s ease;
		outline: none;
	}
	.match-node:focus,
	.match-node:focus-visible {
		outline: none;
	}
	.match-node.faded {
		opacity: 0.22;
	}
	.hit {
		fill: none;
		stroke: transparent;
		stroke-width: 48;
		stroke-linecap: round;
		pointer-events: stroke;
	}
	.winner-arc {
		fill: none;
		stroke: var(--gold);
		stroke-width: 2.4;
		stroke-opacity: 0.9;
		filter: drop-shadow(0 0 3.5px rgba(232, 191, 94, 0.65));
	}
	.chord {
		fill: none;
		stroke: var(--line);
		stroke-width: 1.2;
		filter: drop-shadow(0 0 2px rgba(236, 231, 220, 0.12));
	}
	.chord.live {
		stroke: var(--live);
		stroke-opacity: 0.7;
		filter: drop-shadow(0 0 4px rgba(255, 93, 93, 0.55));
	}
	.crest-backdrop {
		fill: var(--bg);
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
	.lost {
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
		filter: drop-shadow(0 0 4px rgba(255, 93, 93, 0.8));
		animation: pulse 1.6s ease-in-out infinite;
	}
	.live-ring {
		fill: none;
		stroke: var(--live);
		stroke-width: 1;
		animation: pulse 1.6s ease-in-out infinite;
	}
	.upcoming-dot {
		fill: none;
		stroke: var(--gold-dim);
		stroke-width: 1.2;
		filter: drop-shadow(0 0 3px rgba(154, 127, 61, 0.7));
		animation: pulse 2.4s ease-in-out infinite;
	}
	.finished-dot {
		fill: var(--gold-dim);
		stroke: none;
		filter: drop-shadow(0 0 2.5px rgba(154, 127, 61, 0.6));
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
