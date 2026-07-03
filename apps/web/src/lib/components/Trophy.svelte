<!-- Stylized World Cup trophy, drawn at origin, ~90 units tall -->
<g class="trophy">
	<defs>
		<radialGradient id="trophy-glow" cx="50%" cy="50%" r="50%">
			<stop offset="0%" stop-color="var(--gold)" stop-opacity="0.35" />
			<stop offset="60%" stop-color="var(--gold)" stop-opacity="0.08" />
			<stop offset="100%" stop-color="var(--gold)" stop-opacity="0" />
		</radialGradient>
		<linearGradient id="trophy-metal" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0%" stop-color="#f6d77c" />
			<stop offset="45%" stop-color="#d4a638" />
			<stop offset="100%" stop-color="#8f6a1c" />
		</linearGradient>
	</defs>
	<circle r="110" fill="url(#trophy-glow)" />
	<g transform="translate(0, -6)">
		<!-- globe -->
		<circle cy="-24" r="15" fill="url(#trophy-metal)" />
		<path
			d="M -13 -31 Q 0 -20 13 -31 M -15 -22 Q 0 -14 15 -22"
			stroke="#7a5a16"
			stroke-width="1.2"
			fill="none"
			opacity="0.6"
		/>
		<!-- supporting figures / stem -->
		<path
			d="M -11 -12 C -16 -2 -13 8 -8 16 L 8 16 C 13 8 16 -2 11 -12 C 6 -16 -6 -16 -11 -12 Z"
			fill="url(#trophy-metal)"
		/>
		<!-- base -->
		<rect x="-13" y="16" width="26" height="7" rx="2" fill="url(#trophy-metal)" />
		<rect x="-17" y="23" width="34" height="9" rx="3" fill="#5c451a" />
		<rect x="-17" y="25" width="34" height="2.5" fill="#3d8f5f" opacity="0.9" />
	</g>
</g>

<style>
	.trophy {
		filter: drop-shadow(0 0 18px rgba(232, 191, 94, 0.35));
	}
</style>
