<script>
	import { m } from '#lib/paraglide/messages.js';
	import { track } from '#lib/analytics.js';
	import {
		design,
		BANDS,
		WALLS,
		TRIMS,
		MIN_AREA,
		MAX_AREA,
		bandFor,
		setArea,
		setWall,
		setTrim,
		resetDesign,
		hydrateDesign,
	} from '#lib/houseDesign.svelte.js';
	import HouseCanvas from './HouseCanvas.svelte';

	let sceneFailed = $state(false);

	const progress = $derived(((design.area - MIN_AREA) / (MAX_AREA - MIN_AREA)) * 100);
	const band = $derived(bandFor(design.area));
	const bandName = $derived(m[`house_style_${band.id}`]());
	const rooms = $derived(Math.max(1, Math.round(design.area / 30)));

	// Storage or a deep link lands after hydration; the deck's `.boot` veil
	// hides the server defaults until then.
	$effect(() => {
		hydrateDesign();
	});

	const trackArea = (source) =>
		track('house_area', { area: design.area, band: bandFor(design.area).id, source });

	function chooseWall(swatch) {
		setWall(swatch.value);
		track('house_color', { surface: 'wall', color: swatch.id });
	}

	function chooseTrim(swatch) {
		setTrim(swatch.value);
		track('house_color', { surface: 'trim', color: swatch.id });
	}
</script>

<HouseCanvas
	bind:failed={sceneFailed}
	area={design.area}
	wall={design.wall}
	trim={design.trim}
/>

<div class="deck" class:boot={!design.loaded}>
	<div class="deck-head">
		<div class="readout">
			<span class="area">{design.area}</span>
			<span class="unit">{m.estimator_unit_m2()}</span>
			<span class="rooms">
				{rooms === 1 ? m.house_room() : m.house_rooms({ count: rooms })}
			</span>
		</div>
	</div>

	<label class="range-row">
		<span class="sr-only">{m.house_size()}</span>
		<input
			type="range"
			min={MIN_AREA}
			max={MAX_AREA}
			step="1"
			value={design.area}
			oninput={(event) => setArea(event.currentTarget.value)}
			onchange={() => trackArea('hero')}
			style={`--progress:${progress}%`}
			aria-valuetext={`${design.area} ${m.estimator_unit_m2()} · ${bandName}`}
		/>
	</label>

	<div class="ticks" aria-hidden="true">
		{#each BANDS as entry, index (entry.id)}
			<span class:on={index <= (progress / 100) * (BANDS.length - 1)}></span>
		{/each}
	</div>

	{#if !sceneFailed}
		<div class="presets">
			<div class="group" role="group" aria-label={m.house_walls()}>
				{#each WALLS as swatch (swatch.id)}
					<button
						type="button"
						class="swatch wall"
						class:on={design.wall === swatch.value}
						style={`--c:${swatch.value}`}
						aria-pressed={design.wall === swatch.value}
						aria-label={`${m.house_walls()} · ${m[`house_color_${swatch.id}`]()}`}
						title={m[`house_color_${swatch.id}`]()}
						onclick={() => chooseWall(swatch)}
					></button>
				{/each}
			</div>
			<div class="group" role="group" aria-label={m.house_trim()}>
				{#each TRIMS as swatch (swatch.id)}
					<button
						type="button"
						class="swatch trim"
						class:on={design.trim === swatch.value}
						style={`--c:${swatch.value}`}
						aria-pressed={design.trim === swatch.value}
						aria-label={`${m.house_trim()} · ${m[`house_color_${swatch.id}`]()}`}
						title={m[`house_color_${swatch.id}`]()}
						onclick={() => chooseTrim(swatch)}
					></button>
				{/each}
			</div>
			<button
				type="button"
				class="reset"
				onclick={resetDesign}
				title={m.house_reset()}
				aria-label={m.house_reset()}
			>
				<svg
					viewBox="0 0 24 24"
					width="16"
					height="16"
					fill="none"
					stroke="currentColor"
					stroke-width="1.8"
					stroke-linecap="round"
					stroke-linejoin="round"
					aria-hidden="true"
				>
					<path d="M3 12a9 9 0 1 0 3-6.7" />
					<path d="M3 4v5h5" />
				</svg>
			</button>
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
		gap: 1px;
		color: var(--txt-primary);
		transition: opacity 0.25s ease;

		@media (min-width: 769px) {
			top: 26px;
			right: 34px;
			left: auto;
			width: clamp(368px, 30vw, 388px);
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
		margin-left: 2px;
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

	.reset:hover {
		opacity: 1;
		transform: rotate(-40deg);
	}

	/* 24 px of ink, 44 px of thumb: the pseudo-element takes the taps. */
	.reset::before {
		content: '';
		position: absolute;
		inset: -10px;
		border-radius: 50%;
	}

	.reset:focus-visible {
		outline: 2px solid #c4992f;
		outline-offset: 2px;
		opacity: 1;
	}

	.range-row {
		display: block;
		margin-top: 3px;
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

	/* One row: wall discs, a wider gap, trim rings, then reset. Below ~360 px
	   the trim group and reset wrap onto a second line intact. */
	.presets {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		column-gap: 14px;
		row-gap: 2px;
		margin-top: 2px;
	}

	.group {
		display: flex;
		align-items: center;
	}

	.swatch {
		position: relative;
		flex: 0 0 auto;
		width: 38px;
		height: 38px;
		padding: 0;
		border: 0;
		background: none;
		cursor: pointer;
		touch-action: manipulation;
	}

	.swatch::before {
		content: '';
		position: absolute;
		inset: 9.5px;
		border-radius: 50%;
		background: var(--c);
		box-shadow: 0 0 0 1px rgb(0 0 0 / 0.22);
		transition: transform 0.15s ease;
	}

	/* Trim reads as a ring, walls as a filled disc — no labels needed. */
	.trim::before {
		background: radial-gradient(circle, transparent 0 44%, var(--c) 45%);
	}

	.swatch:hover::before {
		transform: scale(1.12);
	}

	.swatch.on::before {
		box-shadow: 0 0 0 2px #c4992f;
	}

	.swatch:focus-visible {
		outline: 2px solid #c4992f;
		outline-offset: -6px;
		border-radius: 50%;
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
			gap: 0;
		}

		.area {
			font-size: 2.1rem;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.deck,
		.reset,
		.swatch::before,
		.ticks span {
			transition: none;
		}
	}
</style>
