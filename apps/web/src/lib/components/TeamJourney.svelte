<script lang="ts">
	import type { Match, Team } from '@wc2026/shared/types';
	import { flagUrl } from '$lib/bracket/flags';
	import { untilKickoff } from '$lib/bracket/time';

	interface Props {
		teamId: string;
	}
	let { teamId }: Props = $props();

	let data = $state<{ matches: Match[]; teams: Record<string, Team> } | null>(null);
	let failed = $state(false);

	$effect(() => {
		data = null;
		failed = false;
		fetch(`/api/team/${teamId}`)
			.then((r) => (r.ok ? r.json() : Promise.reject()))
			.then((d) => (data = d))
			.catch(() => (failed = true));
	});

	const team = $derived(data?.teams[teamId] ?? null);

	const STAGE_LABEL: Record<string, string> = {
		GROUP: 'GRP',
		ROUND_OF_32: 'R32',
		ROUND_OF_16: 'R16',
		QUARTER_FINAL: 'QF',
		SEMI_FINAL: 'SF',
		THIRD_PLACE: '3rd',
		FINAL: 'Final',
	};

	function row(m: Match) {
		const isHome = m.homeTeamId === teamId;
		const oppId = isHome ? m.awayTeamId : m.homeTeamId;
		const opp = oppId ? (data?.teams[oppId] ?? null) : null;
		const us = isHome ? m.homeScore : m.awayScore;
		const them = isHome ? m.awayScore : m.homeScore;
		const usPens = isHome ? m.homePens : m.awayPens;
		const themPens = isHome ? m.awayPens : m.homePens;
		const finished = m.status === 'FINISHED';
		let result: 'W' | 'L' | 'D' | null = null;
		if (finished && m.winner) {
			if (m.winner === 'DRAW') result = 'D';
			else result = (m.winner === 'HOME') === isHome ? 'W' : 'L';
		}
		const stage =
			m.stage === 'GROUP' && m.groupName ? `Grp ${m.groupName.replace(/^Group /i, '')}` : (STAGE_LABEL[m.stage] ?? m.stage);
		return { m, opp, us, them, usPens, themPens, finished, result, stage };
	}
</script>

<aside>
	<header>
		{#if team}
			{@const round = flagUrl(team.name)}
			{#if round}
				<img class="flag" src={round} alt="" />
			{:else if team.crestB64}
				<img class="flag" src={team.crestB64} alt="" />
			{/if}
			<h2>{team.name}</h2>
		{:else if failed}
			<h2>Unavailable</h2>
		{:else}
			<h2 class="loading">Loading…</h2>
		{/if}
	</header>

	{#if data}
		<ol>
			{#each data.matches as m (m.id)}
				{@const r = row(m)}
				<li class:upcoming={!r.finished}>
					<span class="stage">{r.stage}</span>
					<span class="opp">
						{#if r.opp}
							{@const oflag = flagUrl(r.opp.name)}
							{#if oflag}<img src={oflag} alt="" />{/if}
							{r.opp.name}
						{:else}
							TBD
						{/if}
					</span>
					{#if r.finished}
						<span class="score">
							{r.us}–{r.them}{#if r.usPens != null}<small>
									({r.usPens}–{r.themPens}p)</small
								>{/if}
						</span>
						<span class="result {r.result}">{r.result ?? ''}</span>
					{:else}
						<span class="when">{untilKickoff(m.utcDate, new Date()) ?? m.status.toLowerCase()}</span>
					{/if}
				</li>
			{/each}
		</ol>
	{/if}
</aside>

<style>
	header {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin-bottom: 0.5rem;
	}
	.flag {
		width: 22px;
		height: 22px;
		border-radius: 50%;
		object-fit: cover;
	}
	h2 {
		font-size: 0.9rem;
		font-weight: 600;
		margin: 0;
		flex: 1;
		letter-spacing: 0.05em;
	}
	.loading {
		color: var(--text-dim);
	}
	ol {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	li {
		display: flex;
		align-items: center;
		gap: 0.45rem;
		padding: 0.3rem 0;
		border-top: 1px solid rgba(58, 55, 48, 0.4);
		font-size: 0.76rem;
	}
	li.upcoming {
		color: var(--text-dim);
	}
	.stage {
		color: var(--gold-dim);
		font-size: 0.62rem;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		width: 3.2em;
		flex-shrink: 0;
	}
	.opp {
		flex: 1;
		display: flex;
		align-items: center;
		gap: 0.35rem;
		min-width: 0;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.opp img {
		width: 14px;
		height: 14px;
		border-radius: 50%;
		flex-shrink: 0;
	}
	.score {
		font-variant-numeric: tabular-nums;
		font-weight: 600;
	}
	.score small {
		color: var(--text-dim);
		font-weight: 400;
	}
	.result {
		width: 1.1em;
		text-align: center;
		font-weight: 700;
		font-size: 0.7rem;
	}
	.result.W {
		color: var(--gold);
	}
	.result.L {
		color: var(--live);
	}
	.result.D {
		color: var(--text-dim);
	}
	.when {
		color: var(--gold-dim);
		font-size: 0.68rem;
	}
</style>
