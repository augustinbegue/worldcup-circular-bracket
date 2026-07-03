<script lang="ts">
	import type { Match, Team } from '@wc2026/shared/types';
	import { untilKickoff } from '$lib/bracket/time';

	interface Props {
		match: Match;
		teams: Record<string, Team>;
		anchor: { x: number; y: number }; // svg viewBox coords (-500..500)
		pinned?: boolean;
		onclose?: () => void;
	}
	let { match, teams, anchor, pinned = false, onclose }: Props = $props();

	const home = $derived(match.homeTeamId ? teams[match.homeTeamId] : null);
	const away = $derived(match.awayTeamId ? teams[match.awayTeamId] : null);
	const live = $derived(['LIVE', 'IN_PLAY', 'PAUSED'].includes(match.status));

	const STAGE_LABEL: Record<string, string> = {
		ROUND_OF_32: 'Round of 32',
		ROUND_OF_16: 'Round of 16',
		QUARTER_FINAL: 'Quarter-final',
		SEMI_FINAL: 'Semi-final',
		THIRD_PLACE: 'Third place',
		FINAL: 'Final',
	};

	// Map viewBox coords to % of the container; flip near edges.
	const leftPct = $derived(((anchor.x + 500) / 1000) * 100);
	const topPct = $derived(((anchor.y + 500) / 1000) * 100);
	const flipX = $derived(anchor.x > 200);
	const flipY = $derived(anchor.y > 250);

	const dateFmt = $derived(
		match.utcDate
			? new Date(match.utcDate).toLocaleString(undefined, {
					day: '2-digit',
					month: 'short',
					hour: '2-digit',
					minute: '2-digit',
				})
			: null
	);

	function scoreLine(side: 'HOME' | 'AWAY'): string {
		const s = side === 'HOME' ? match.homeScore : match.awayScore;
		return s == null ? '–' : String(s);
	}

	const wentToExtraTime = $derived(match.homeScoreEt != null || match.awayScoreEt != null);
	const wentToPens = $derived(match.homePens != null && match.awayPens != null);
	const halfTime = $derived(
		match.homeScoreHt != null && match.awayScoreHt != null
			? `HT ${match.homeScoreHt}–${match.awayScoreHt}`
			: null
	);
	const countdown = $derived(
		['SCHEDULED', 'TIMED'].includes(match.status) ? untilKickoff(match.utcDate, new Date()) : null
	);
</script>

<div
	class="popover"
	class:pinned
	style="left: {leftPct}%; top: {topPct}%; transform: translate({flipX ? '-105%' : '12px'}, {flipY
		? '-105%'
		: '12px'});"
>
	<div class="head">
		<span class="stage">{STAGE_LABEL[match.stage] ?? match.stage}</span>
		{#if live}<span class="live">● LIVE</span>{/if}
		{#if pinned}
			<button class="close" onclick={onclose} aria-label="Close">×</button>
		{/if}
	</div>
	{#each [{ team: home, ph: match.homePlaceholder, side: 'HOME' as const, pens: match.homePens }, { team: away, ph: match.awayPlaceholder, side: 'AWAY' as const, pens: match.awayPens }] as row}
		<div class="team" class:won={match.winner === row.side && match.status === 'FINISHED'}>
			{#if row.team?.crestB64}
				<img src={row.team.crestB64} alt="" />
			{:else}
				<span class="noflag"></span>
			{/if}
			<span class="name">{row.team?.name ?? row.ph ?? 'TBD'}</span>
			<span class="score">
				{scoreLine(row.side)}{#if row.pens != null}<sup>({row.pens})</sup>{/if}
			</span>
		</div>
	{/each}
	<div class="meta">
		{#if dateFmt}<span>{dateFmt}</span>{/if}
		{#if countdown}<span class="countdown">· {countdown}</span>{/if}
		{#if halfTime}<span>· {halfTime}</span>{/if}
		{#if wentToPens}<span>· {match.homePens}–{match.awayPens} pens</span>
		{:else if wentToExtraTime}<span>· aet</span>{/if}
		{#if match.status !== 'FINISHED' && !live && !countdown}<span
				>· {match.status.toLowerCase()}</span
			>{/if}
	</div>
</div>

<style>
	.popover {
		position: absolute;
		z-index: 10;
		min-width: 180px;
		background: rgba(16, 15, 20, 0.95);
		border: 1px solid var(--line);
		border-radius: 10px;
		padding: 0.6rem 0.75rem;
		backdrop-filter: blur(6px);
		box-shadow: 0 8px 30px rgba(0, 0, 0, 0.6);
		pointer-events: none;
		font-family: var(--font-body);
	}
	.popover.pinned {
		pointer-events: auto;
	}
	.head {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin-bottom: 0.45rem;
	}
	.stage {
		color: var(--gold);
		font-size: 0.62rem;
		letter-spacing: 0.2em;
		text-transform: uppercase;
	}
	.live {
		color: var(--live);
		font-size: 0.62rem;
		letter-spacing: 0.1em;
	}
	.close {
		margin-left: auto;
		background: none;
		border: none;
		color: var(--text-dim);
		font-size: 1rem;
		cursor: pointer;
		padding: 0 0.1rem;
		line-height: 1;
	}
	.team {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.15rem 0;
		color: var(--text-dim);
	}
	.team.won {
		color: var(--text);
	}
	.team.won .score {
		color: var(--gold);
	}
	.team img {
		width: 18px;
		height: 18px;
		object-fit: contain;
	}
	.noflag {
		width: 18px;
		height: 18px;
		border-radius: 4px;
		background: #1c1b22;
		display: inline-block;
	}
	.name {
		flex: 1;
		font-size: 0.82rem;
	}
	.score {
		font-size: 0.85rem;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}
	.score sup {
		font-size: 0.6rem;
		color: var(--text-dim);
	}
	.countdown {
		color: var(--gold-dim);
	}
	.meta {
		margin-top: 0.4rem;
		color: var(--text-dim);
		font-size: 0.65rem;
		letter-spacing: 0.05em;
		display: flex;
		gap: 0.3rem;
	}
</style>
