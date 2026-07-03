<script lang="ts">
	import type { Match, Team } from '@wc2026/shared/types';
	import type { NodePos } from '$lib/bracket/layout';
	import { polar } from '$lib/bracket/layout';

	interface Props {
		match: Match;
		pos: NodePos;
		teams: Record<string, Team>;
		crestR?: number;
	}
	let { match, pos, teams, crestR = 13 }: Props = $props();

	const home = $derived(match.homeTeamId ? teams[match.homeTeamId] : null);
	const away = $derived(match.awayTeamId ? teams[match.awayTeamId] : null);
	const live = $derived(match.status === 'LIVE' || match.status === 'IN_PLAY' || match.status === 'PAUSED');
	const finished = $derived(match.status === 'FINISHED');

	// Offset the two crests perpendicular to the radius so pairs hug the ring.
	const sep = $derived(crestR + 3);
	const homeP = $derived(polar(pos.radius, pos.angle - (sep / Math.max(pos.radius, 1)) * 57.3));
	const awayP = $derived(polar(pos.radius, pos.angle + (sep / Math.max(pos.radius, 1)) * 57.3));

	const score = $derived(
		match.homeScore != null && match.awayScore != null
			? `${match.homeScore} – ${match.awayScore}`
			: null
	);
	const pens = $derived(
		match.homePens != null && match.awayPens != null ? `(${match.homePens}–${match.awayPens})` : null
	);
	const clipBase = $derived(`clip-${match.id}`);
</script>

{#snippet crest(team: Team | null, placeholder: string | null, p: { x: number; y: number }, side: 'HOME' | 'AWAY')}
	{@const won = finished && match.winner === side}
	{@const lost = finished && match.winner != null && match.winner !== side}
	<g class="crest" class:lost transform="translate({p.x} {p.y})">
		<circle r={crestR + 2} class="crest-ring" class:won />
		{#if team?.crestB64}
			<clipPath id="{clipBase}-{side}"><circle r={crestR} /></clipPath>
			<image
				href={team.crestB64}
				x={-crestR}
				y={-crestR}
				width={crestR * 2}
				height={crestR * 2}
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

<g class="match-node">
	{@render crest(home, match.homePlaceholder, homeP, 'HOME')}
	{@render crest(away, match.awayPlaceholder, awayP, 'AWAY')}
	{#if score}
		<g transform="translate({pos.x} {pos.y})">
			<text class="score" class:live dy={crestR + 14}>{score}{#if pens}<tspan class="pens"> {pens}</tspan>{/if}</text>
		</g>
	{/if}
	{#if live}
		<circle cx={pos.x} cy={pos.y} r={3} class="live-dot" />
	{/if}
</g>

<style>
	.crest-ring {
		fill: var(--bg-node);
		stroke: var(--line);
		stroke-width: 1;
	}
	.crest-ring.won {
		stroke: var(--gold);
		stroke-width: 1.6;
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
	.score {
		fill: var(--text);
		font-size: 11px;
		font-weight: 600;
		text-anchor: middle;
		font-family: var(--font-body);
		letter-spacing: 0.03em;
	}
	.score.live {
		fill: var(--live);
	}
	.pens {
		fill: var(--text-dim);
		font-size: 9px;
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
