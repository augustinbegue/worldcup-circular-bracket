<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		onclose: () => void;
		children: Snippet;
	}
	let { onclose, children }: Props = $props();
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && onclose()} />

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="backdrop" onclick={onclose}></div>
<aside class="drawer">
	<div class="handle"></div>
	<button class="close" onclick={onclose} aria-label="Close">×</button>
	{@render children()}
</aside>

<style>
	.backdrop {
		position: fixed;
		inset: 0;
		z-index: 40;
		background: transparent;
	}
	.drawer {
		position: fixed;
		z-index: 50;
		box-sizing: border-box;
		left: 0;
		right: 0;
		bottom: 0;
		background: rgba(16, 15, 20, 0.96);
		border-top: 1px solid var(--line);
		border-radius: 16px 16px 0 0;
		padding: 1.1rem 1.1rem calc(1rem + env(safe-area-inset-bottom));
		max-height: 55dvh;
		overflow-y: auto;
		backdrop-filter: blur(8px);
		box-shadow: 0 -10px 40px rgba(0, 0, 0, 0.6);
		font-family: var(--font-body);
		animation: slide-up 0.22s ease;
	}
	.handle {
		width: 36px;
		height: 4px;
		border-radius: 2px;
		background: var(--line);
		margin: -0.35rem auto 0.7rem;
	}
	.close {
		position: absolute;
		top: 0.7rem;
		right: 0.8rem;
		background: none;
		border: none;
		color: var(--text-dim);
		font-size: 1.3rem;
		line-height: 1;
		cursor: pointer;
		padding: 0.1rem 0.2rem;
	}
	@keyframes slide-up {
		from {
			transform: translateY(100%);
		}
	}
	@media (min-width: 768px) {
		.backdrop {
			background: rgba(0, 0, 0, 0.35);
		}
		.drawer {
			left: auto;
			top: 0;
			bottom: 0;
			width: min(360px, 90vw);
			max-height: none;
			border-radius: 0;
			border-top: none;
			border-left: 1px solid var(--line);
			padding: 1.2rem 1.2rem 1rem;
			box-shadow: -10px 0 40px rgba(0, 0, 0, 0.6);
			animation: slide-in 0.22s ease;
		}
		.handle {
			display: none;
		}
	}
	@keyframes slide-in {
		from {
			transform: translateX(100%);
		}
	}
</style>
