<script>
	import { untrack } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';

	const MIN_AREA = 10;
	const MAX_AREA = 500;
	const DEFAULT_AREA = 140;
	const DEFAULT_WALL = '#ffffff';
	const DEFAULT_TRIM = '#ffffff';

	const STYLES = [
		{ id: 'cottage', min: 10, max: 110, name: m.house_style_cottage() },
		{ id: 'porch', min: 111, max: 200, name: m.house_style_porch() },
		{ id: 'colonial', min: 201, max: 300, name: m.house_style_colonial() },
		{ id: 'manor', min: 301, max: 400, name: m.house_style_manor() },
		{ id: 'modern', min: 401, max: 500, name: m.house_style_modern() }
	];

	// Architectural pairs rather than a lone colour: walls and trim are read
	// together, the way an exterior scheme is actually chosen.
	const PRESETS = [
		{ key: 'alabaster', wall: '#f3ecdd', trim: '#ffffff', name: m.house_preset_alabaster() },
		{ key: 'slate', wall: '#6d7a82', trim: '#f2f1ec', name: m.house_preset_slate() },
		{ key: 'sandstone', wall: '#d7b28a', trim: '#fbf5e9', name: m.house_preset_sandstone() },
		{ key: 'charcoal', wall: '#e9e4d9', trim: '#2b3034', name: m.house_preset_charcoal() }
	];

	let area = $state(DEFAULT_AREA);
	let wall = $state(DEFAULT_WALL);
	let trim = $state(DEFAULT_TRIM);
	let painted = $state(false);
	let ready = $state(false);
	let canvasEl = $state.raw(null);
	let scene = $state.raw(null);

	const progress = $derived(((area - MIN_AREA) / (MAX_AREA - MIN_AREA)) * 100);
	const style = $derived(
		STYLES.find((entry) => area >= entry.min && area <= entry.max) ?? STYLES[STYLES.length - 1]
	);
	const rooms = $derived(Math.max(1, Math.round(area / 30)));
	const tickProgress = $derived(((area - MIN_AREA) / (MAX_AREA - MIN_AREA)) * (STYLES.length - 1));
	const activePreset = $derived(
		PRESETS.find(
			(preset) =>
				preset.wall.toLowerCase() === wall.toLowerCase() &&
				preset.trim.toLowerCase() === trim.toLowerCase()
		)?.key ?? null
	);

	const clampArea = (value) => {
		const number = Number(value);
		if (!Number.isFinite(number)) return DEFAULT_AREA;
		return Math.round(Math.min(MAX_AREA, Math.max(MIN_AREA, number)));
	};

	$effect(() => {
		try {
			const storedArea = localStorage.getItem('cariari.house.area.v2');
			if (storedArea !== null) area = clampArea(storedArea);
			const storedWall = localStorage.getItem('cariari.house.wall.v2');
			if (/^#[0-9a-f]{6}$/i.test(storedWall ?? '')) wall = storedWall;
			const storedTrim = localStorage.getItem('cariari.house.trim.v2');
			if (/^#[0-9a-f]{6}$/i.test(storedTrim ?? '')) trim = storedTrim;
		} catch {
			// Private mode and storage-denied contexts keep the defaults.
		}
	});

	$effect(() => {
		try {
			localStorage.setItem('cariari.house.area.v2', String(area));
			localStorage.setItem('cariari.house.wall.v2', wall);
			localStorage.setItem('cariari.house.trim.v2', trim);
		} catch {
			// Storage is optional.
		}
	});

	// Three.js is loaded only where there is a canvas, so the server render and
	// the initial HTML stay free of the WebGL payload.
	$effect(() => {
		const canvas = canvasEl;
		if (!canvas) return;

		let cancelled = false;
		let instance = null;

		import('#lib/houseScene.js')
			.then(({ createHouseScene }) => {
				if (cancelled) return;
				instance = createHouseScene({
					canvas,
					host: canvas.parentElement,
					initialWall: untrack(() => wall),
					initialTrim: untrack(() => trim),
					initialArea: untrack(() => area),
					onPaintChange: (value) => {
						painted = value;
					},
					onReady: () => {
						ready = true;
					}
				});
				scene = instance;
			})
			.catch((error) => {
				console.warn('The 3D house could not start; the painted backdrop remains.', error);
			});

		return () => {
			cancelled = true;
			instance?.dispose();
			if (scene === instance) scene = null;
		};
	});

	$effect(() => {
		const current = scene;
		if (!current) return;
		current.setArea(area);
	});

	$effect(() => {
		const current = scene;
		if (!current) return;
		current.setWallColor(wall);
	});

	$effect(() => {
		const current = scene;
		if (!current) return;
		current.setTrimColor(trim);
	});

	function reset() {
		area = DEFAULT_AREA;
		wall = DEFAULT_WALL;
		trim = DEFAULT_TRIM;
	}

	function applyPreset(preset) {
		wall = preset.wall;
		trim = preset.trim;
	}

	function togglePaint() {
		scene?.togglePaint();
	}
</script>

<div class="scene-wrap" aria-hidden="true">
	<div class="wash"></div>
	<canvas bind:this={canvasEl} class="gl" class:ready></canvas>
</div>

<div class="deck">
	<div class="deck-head">
		<div class="readout" aria-live="polite">
			<span class="area">{area}</span>
			<span class="unit">{m.estimator_unit_m2()}</span>
			<span class="rooms">{rooms === 1 ? m.house_room() : m.house_rooms({ count: rooms })}</span>
		</div>
		<button
			type="button"
			class="reset"
			onclick={reset}
			title={m.house_reset()}
			aria-label={m.house_reset()}>
			<svg
				viewBox="0 0 24 24"
				width="16"
				height="16"
				fill="none"
				stroke="currentColor"
				stroke-width="1.8"
				stroke-linecap="round"
				stroke-linejoin="round"
				aria-hidden="true">
				<path d="M3 12a9 9 0 1 0 3-6.7" />
				<path d="M3 4v5h5" />
			</svg>
		</button>
	</div>

	<label class="range-row">
		<span class="sr-only">{m.house_size()}</span>
		<input
			type="range"
			min={MIN_AREA}
			max={MAX_AREA}
			step="1"
			bind:value={area}
			style={`--progress:${progress}%`}
			aria-valuetext={`${area} ${m.estimator_unit_m2()} · ${style.name}`} />
	</label>

	<div class="ticks" aria-hidden="true">
		{#each STYLES as entry, index (entry.id)}
			<span class:on={index <= tickProgress}></span>
		{/each}
	</div>

	<div class="palette">
		<div class="colors">
			<div class="color-row">
				<span class="color-label">{m.house_walls()}</span>
				<label
					class="wheel"
					style={`--c:${wall}`}
					title={`${m.house_walls()} · ${m.house_custom_color()}`}>
					<input
						type="color"
						bind:value={wall}
						aria-label={`${m.house_walls()} · ${m.house_custom_color()}`} />
				</label>
			</div>
			<div class="color-row">
				<span class="color-label">{m.house_trim()}</span>
				<label
					class="wheel"
					style={`--c:${trim}`}
					title={`${m.house_trim()} · ${m.house_custom_color()}`}>
					<input
						type="color"
						bind:value={trim}
						aria-label={`${m.house_trim()} · ${m.house_custom_color()}`} />
				</label>
			</div>
		</div>

		<div class="presets" role="group" aria-label={m.house_presets()}>
			{#each PRESETS as preset (preset.key)}
				<button
					type="button"
					class="preset"
					class:active={activePreset === preset.key}
					style={`--wall:${preset.wall}; --trim:${preset.trim}`}
					onclick={() => applyPreset(preset)}
					title={preset.name}
					aria-label={preset.name}
					aria-pressed={activePreset === preset.key}>
					<span></span>
				</button>
			{/each}
		</div>
	</div>

	<div class="actions">
		<button
			type="button"
			class="paint-toggle"
			class:on={painted}
			onclick={togglePaint}
			disabled={!scene}
			aria-pressed={painted}>
			<svg
				viewBox="0 0 24 24"
				width="15"
				height="15"
				fill="none"
				stroke="currentColor"
				stroke-width="1.7"
				stroke-linecap="round"
				stroke-linejoin="round"
				aria-hidden="true">
				<rect x="3" y="4" width="13" height="6" rx="1.4" />
				<path d="M16 7h3.2A1.8 1.8 0 0 1 21 8.8V11a1.8 1.8 0 0 1-1.8 1.8H12V15" />
				<rect x="9.4" y="15" width="5.2" height="6" rx="1" />
			</svg>
			<span>{painted ? m.house_repaint() : m.house_paint_all()}</span>
		</button>
		<p class="hint">{m.house_hint()}</p>
	</div>
</div>

<style>
	.scene-wrap {
		position: absolute;
		inset: 0;
		z-index: 0;
		overflow: hidden;
		border-top-left-radius: inherit;
		border-top-right-radius: inherit;
		pointer-events: none;
		background:
			radial-gradient(58% 48% at 72% 16%, rgb(255 246 222 / 0.62), transparent 68%),
			radial-gradient(72% 62% at 16% 0%, rgb(205 226 242 / 0.4), transparent 70%);
	}

	.wash {
		position: absolute;
		inset: 0;
		background: linear-gradient(
			180deg,
			transparent 58%,
			color-mix(in oklab, var(--bg-primary) 12%, transparent) 78%,
			color-mix(in oklab, var(--bg-primary) 55%, transparent) 100%
		);
		pointer-events: none;
	}

	.gl {
		position: absolute;
		inset: 0;
		z-index: 1;
		display: block;
		width: 100%;
		height: 100%;
		cursor: crosshair;
		touch-action: pan-y;
		pointer-events: auto;
		opacity: 0;
		transition: opacity 0.8s ease;
	}

	.gl.ready {
		opacity: 1;
	}

	.deck {
		position: absolute;
		z-index: 3;
		top: 10px;
		left: 14px;
		right: 14px;
		display: flex;
		flex-direction: column;
		gap: 5px;
		color: var(--txt-primary);

		@media (min-width: 769px) {
			top: 26px;
			right: 34px;
			left: auto;
			width: clamp(300px, 30vw, 366px);
		}
	}

	.deck-head {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: 10px;
	}

	.readout {
		display: flex;
		align-items: baseline;
		gap: 6px;
		min-width: 0;
		white-space: nowrap;
	}

	.area {
		font-size: 2.7rem;
		font-weight: 600;
		line-height: 0.9;
		letter-spacing: -0.035em;
		background: var(--gradient-gold) fixed;
		-webkit-background-clip: text;
		background-clip: text;
		color: transparent;
	}

	.unit {
		font-size: 0.76rem;
		font-weight: 650;
		text-transform: uppercase;
		letter-spacing: 0.07em;
		color: var(--txt-primary);
	}

	.rooms {
		font-size: 0.76rem;
		color: var(--txt-tertiary);
		white-space: nowrap;
	}

	.reset {
		flex: 0 0 auto;
		display: grid;
		place-items: center;
		width: 24px;
		height: 24px;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: transparent;
		color: var(--txt-primary);
		opacity: 0.5;
		cursor: pointer;
		transition:
			opacity 0.2s ease,
			transform 0.35s ease;
	}

	.reset:hover {
		opacity: 1;
		transform: rotate(-40deg);
	}

	.reset:focus-visible {
		outline: 2px solid #c4992f;
		outline-offset: 2px;
		opacity: 1;
	}

	.range-row {
		display: block;
		margin-top: 1px;
	}

	.ticks {
		display: flex;
		justify-content: space-between;
		padding: 0 7px;
		margin-top: -4px;
	}

	.ticks span {
		width: 3px;
		height: 3px;
		border-radius: 50%;
		background: var(--txt-primary);
		opacity: 0.26;
		transition:
			background 0.2s ease,
			opacity 0.2s ease;
	}

	.ticks span.on {
		background: #c4992f;
		opacity: 1;
	}

	input[type='range'] {
		-webkit-appearance: none;
		appearance: none;
		display: block;
		width: 100%;
		height: 22px;
		margin: 0;
		background: transparent;
		cursor: pointer;
	}

	input[type='range']::-webkit-slider-runnable-track {
		height: 4px;
		border-radius: 999px;
		background: linear-gradient(
			to right,
			#c4992f 0 var(--progress),
			color-mix(in oklab, var(--txt-primary) 24%, transparent) var(--progress) 100%
		);
	}

	input[type='range']::-webkit-slider-thumb {
		-webkit-appearance: none;
		appearance: none;
		width: 18px;
		height: 18px;
		margin-top: -7px;
		border: 1px solid color-mix(in oklab, var(--txt-primary) 55%, transparent);
		border-radius: 50%;
		background: radial-gradient(circle at 35% 30%, #fff6d5, #e6bf55 55%, #b8871f);
		box-shadow:
			0 0 0 3px color-mix(in oklab, var(--bg-primary) 55%, transparent),
			0 1px 4px rgb(0 0 0 / 0.28);
	}

	input[type='range']::-moz-range-track {
		height: 4px;
		border-radius: 999px;
		background: color-mix(in oklab, var(--txt-primary) 24%, transparent);
	}

	input[type='range']::-moz-range-progress {
		height: 4px;
		border-radius: 999px;
		background: #c4992f;
	}

	input[type='range']::-moz-range-thumb {
		width: 16px;
		height: 16px;
		border: 1px solid color-mix(in oklab, var(--txt-primary) 55%, transparent);
		border-radius: 50%;
		background: #e6bf55;
	}

	input[type='range']:focus-visible {
		outline: 2px solid #c4992f;
		outline-offset: 4px;
		border-radius: 4px;
	}

	.palette {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: 16px;
		margin-top: 2px;
	}

	.colors {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}

	.color-row {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: 10px;
	}

	.color-label {
		font-size: 0.68rem;
		font-weight: 650;
		text-transform: uppercase;
		letter-spacing: 0.14em;
		color: var(--txt-primary);
	}

	.wheel {
		position: relative;
		display: block;
		width: 28px;
		height: 28px;
		border-radius: 50%;
		background: conic-gradient(
			from 210deg,
			#f16a6a,
			#f2c14e,
			#7bd88f,
			#5aa9d6,
			#b07be0,
			#f16a6a
		);
		box-shadow:
			inset 0 0 0 1px rgb(0 0 0 / 0.22),
			0 1px 2px rgb(0 0 0 / 0.16);
		cursor: pointer;
		transition: transform 0.15s ease;
	}

	.wheel::after {
		content: '';
		position: absolute;
		inset: 9px;
		border-radius: 50%;
		background: var(--c);
		box-shadow:
			0 0 0 2px color-mix(in oklab, var(--bg-primary) 85%, transparent),
			0 1px 2px rgb(0 0 0 / 0.18);
	}

	.wheel:hover {
		transform: scale(1.08);
	}

	.wheel:focus-within {
		outline: 2px solid #c4992f;
		outline-offset: 3px;
	}

	.wheel input {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		padding: 0;
		border: 0;
		opacity: 0;
		cursor: pointer;
	}

	.presets {
		display: grid;
		grid-template-columns: repeat(2, 18px);
		gap: 6px;
	}

	.preset {
		display: grid;
		place-items: center;
		width: 18px;
		height: 18px;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: transparent;
		cursor: pointer;
	}

	.preset span {
		display: block;
		width: 14px;
		height: 14px;
		border-radius: 50%;
		background: linear-gradient(135deg, var(--wall) 0 50%, var(--trim) 50% 100%);
		box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--txt-primary) 32%, transparent);
		transition:
			transform 0.16s ease,
			box-shadow 0.16s ease;
	}

	.preset:hover span {
		transform: scale(1.14);
	}

	.preset.active span {
		box-shadow:
			inset 0 0 0 1px color-mix(in oklab, var(--txt-primary) 32%, transparent),
			0 0 0 2px #c4992f;
	}

	.preset:focus-visible {
		outline: 2px solid #c4992f;
		outline-offset: 2px;
		border-radius: 50%;
	}

	.actions {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: 12px;
		margin-top: 1px;
	}

	.paint-toggle {
		display: inline-flex;
		align-items: center;
		gap: 7px;
		padding: 5px 11px 5px 9px;
		border: 1px solid color-mix(in oklab, var(--txt-primary) 22%, transparent);
		border-radius: 999px;
		background: color-mix(in oklab, var(--bg-primary) 34%, transparent);
		backdrop-filter: blur(6px);
		color: var(--txt-primary);
		font-size: 0.72rem;
		font-weight: 600;
		line-height: 1;
		cursor: pointer;
		transition:
			border-color 0.2s ease,
			color 0.2s ease,
			background 0.2s ease;
	}

	.paint-toggle:hover {
		border-color: #c4992f;
		color: #a97d1f;
	}

	.paint-toggle.on {
		border-color: color-mix(in oklab, #c4992f 70%, transparent);
		color: #a97d1f;
	}

	.paint-toggle:disabled {
		opacity: 0.35;
		cursor: default;
	}

	.paint-toggle:focus-visible {
		outline: 2px solid #c4992f;
		outline-offset: 2px;
	}

	.hint {
		max-width: 27ch;
		margin: 0;
		font-size: 0.66rem;
		line-height: 1.35;
		text-align: right;
		color: var(--txt-tertiary);
	}

	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
		border: 0;
	}

	@media (max-width: 768px) {
		.deck {
			top: 8px;
			left: 12px;
			right: 12px;
			gap: 3px;
		}

		.deck-head {
			justify-content: space-between;
		}

		.area {
			font-size: 2.1rem;
		}

		.palette {
			justify-content: space-between;
			gap: 10px;
		}

		.colors {
			flex-direction: row;
			gap: 14px;
		}

		.presets {
			grid-template-columns: repeat(4, 18px);
		}

		.actions {
			margin-top: 0;
		}

		.hint {
			display: none;
		}
	}

	@media (prefers-color-scheme: dark) {
		.scene-wrap {
			background:
				radial-gradient(58% 48% at 72% 16%, rgb(255 184 102 / 0.1), transparent 68%),
				radial-gradient(72% 62% at 16% 0%, rgb(58 98 148 / 0.16), transparent 72%);
		}

		.gl {
			cursor: crosshair;
		}

		.paint-toggle {
			background: color-mix(in oklab, var(--bg-primary) 58%, transparent);
		}

		.paint-toggle:hover,
		.paint-toggle.on {
			color: #e0b45a;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.gl,
		.reset,
		.wheel,
		.ticks span,
		.preset span,
		.paint-toggle {
			transition: none;
		}
	}
</style>
