<!-- World Cup trophy image, centered at origin with gold glow -->
<g class="trophy">
	<defs>
		<radialGradient id="trophy-glow" cx="50%" cy="50%" r="50%">
			<stop offset="0%" stop-color="var(--gold)" stop-opacity="0.35" />
			<stop offset="60%" stop-color="var(--gold)" stop-opacity="0.08" />
			<stop offset="100%" stop-color="var(--gold)" stop-opacity="0" />
		</radialGradient>
	</defs>
	<circle r="110" fill="url(#trophy-glow)" />
	<image href="/wctrophy.png" x="-45" y="-55" width="90" height="110" preserveAspectRatio="xMidYMid meet" />
</g>

<style>
	.trophy image {
		filter: drop-shadow(0 0 18px rgba(232, 191, 94, 0.4));
	}
</style>
