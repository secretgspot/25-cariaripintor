<script>
	import { m } from '#lib/paraglide/messages.js';
	import HouseCanvas from './HouseCanvas.svelte';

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

	let area = $state(DEFAULT_AREA);
	let wall = $state(DEFAULT_WALL);
	let trim = $state(DEFAULT_TRIM);
	let booted = $state(false);
	let sceneFailed = $state(false);

	const progress = $derived(((area - MIN_AREA) / (MAX_AREA - MIN_AREA)) * 100);
	const band = $derived(
		STYLES.find((entry) => area >= entry.min && area <= entry.max) ?? STYLES[STYLES.length - 1]
	);
	const rooms = $derived(Math.max(1, Math.round(area / 30)));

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
		// The server cannot know the stored design, so the deck stays hidden
		// until this first read lands instead of flashing the defaults.
		booted = true;
	});

	// Dragging the slider fires on every step; write once the design settles
	// rather than three synchronous `setItem` calls per pixel.
	$effect(() => {
		const design = { area, wall, trim };
		const id = setTimeout(() => {
			try {
				localStorage.setItem('cariari.house.area.v2', String(design.area));
				localStorage.setItem('cariari.house.wall.v2', design.wall);
				localStorage.setItem('cariari.house.trim.v2', design.trim);
			} catch {
				// Storage is optional.
			}
		}, 250);
		return () => clearTimeout(id);
	});

	// The colour value is applied from state rather than rendered on the server:
	// a server-rendered `value` is stripped during hydration, and Chrome complains
	// that the temporary empty colour is not a valid CSS colour.
	function syncColor(node, value) {
		node.value = value;
		return {
			update(next) {
				if (node.value !== next) node.value = next;
			}
		};
	}

	function reset() {
		area = DEFAULT_AREA;
		wall = DEFAULT_WALL;
		trim = DEFAULT_TRIM;
	}
</script>

<HouseCanvas bind:failed={sceneFailed} {area} {wall} {trim} />

<div class="deck" class:boot={!booted}>
	<div class="deck-head">
		<div class="readout">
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
			aria-valuetext={`${area} ${m.estimator_unit_m2()} · ${band.name}`} />
	</label>

	<div class="ticks" aria-hidden="true">
		{#each STYLES as entry, index (entry.id)}
			<span class:on={index <= (progress / 100) * (STYLES.length - 1)}></span>
		{/each}
	</div>

	{#if !sceneFailed}
		<div class="palette">
			<div class="color-row">
				<span class="color-label">{m.house_walls()}</span>
				<label
					class="wheel"
					style={`--c:${wall}`}
					title={`${m.house_walls()} · ${m.house_custom_color()}`}>
					<input
						type="color"
						use:syncColor={wall}
						oninput={(event) => (wall = event.currentTarget.value)}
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
						use:syncColor={trim}
						oninput={(event) => (trim = event.currentTarget.value)}
						aria-label={`${m.house_trim()} · ${m.house_custom_color()}`} />
				</label>
			</div>
		</div>
	{/if}
</div>

<style>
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
		transition: opacity 0.25s ease;

		@media (min-width: 769px) {
			top: 26px;
			right: 34px;
			left: auto;
			width: clamp(280px, 28vw, 340px);
		}
	}

	/* Until the stored design has been read, the deck stays invisible so the
	   server-rendered defaults never flash before the real values arrive. */
	.deck.boot {
		opacity: 0;
		pointer-events: none;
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
		position: relative;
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
		touch-action: manipulation;
		transition:
			opacity 0.2s ease,
			transform 0.35s ease;
	}

	/* 24 px of ink, 44 px of thumb: the pseudo-element takes the taps. */
	.reset::before {
		content: '';
		position: absolute;
		inset: -10px;
		border-radius: 50%;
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
		gap: 22px;
		margin-top: 2px;
	}

	.color-row {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: 9px;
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
		touch-action: manipulation;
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
		inset: -8px;
		width: calc(100% + 16px);
		height: calc(100% + 16px);
		padding: 0;
		border: 0;
		opacity: 0;
		cursor: pointer;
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
			left: 10px;
			right: 10px;
			gap: 3px;
		}

		.deck-head {
			justify-content: space-between;
		}

		.area {
			font-size: 2.1rem;
		}

		.palette {
			justify-content: flex-start;
			gap: 20px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.deck,
		.reset,
		.wheel,
		.ticks span {
			transition: none;
		}
	}
</style>
