<script>
	import { m } from '#lib/paraglide/messages.js';
	import { track } from '#lib/analytics.js';
	import {
		design,
		BANDS,
		PALETTES,
		MIN_AREA,
		MAX_AREA,
		bandFor,
		setArea,
		applyPalette,
		resetDesign,
		hydrateDesign,
		designUrl,
		designSummary
	} from '#lib/houseDesign.svelte.js';
	import HouseCanvas from './HouseCanvas.svelte';

	const PHONE = String(import.meta.env.VITE_PHONE ?? '+506 8709 5738').replace(/\D/g, '');

	let canvasApi = $state.raw(null);
	let sceneFailed = $state(false);
	let copied = $state(false);
	let copyTimer = 0;

	const progress = $derived(((design.area - MIN_AREA) / (MAX_AREA - MIN_AREA)) * 100);
	const band = $derived(bandFor(design.area));
	const bandName = $derived(m[`house_style_${band.id}`]());
	const rooms = $derived(Math.max(1, Math.round(design.area / 30)));
	const activePalette = $derived(
		PALETTES.find(
			(palette) => palette.wall === design.wall && palette.trim === design.trim
		)?.id ?? null
	);

	// Storage or a shared link land after hydration; the deck's `.boot` veil
	// hides the server defaults until then.
	$effect(() => {
		hydrateDesign();
	});

	const trackArea = (source) =>
		track('house_area', { area: design.area, band: bandFor(design.area).id, source });

	function choosePalette(palette) {
		applyPalette(palette.id);
		track('house_palette', { palette: palette.id });
	}

	async function copyLink() {
		const url = designUrl();
		try {
			await navigator.clipboard.writeText(url);
		} catch {
			const field = document.createElement('input');
			field.value = url;
			field.setAttribute('readonly', '');
			field.style.position = 'fixed';
			field.style.opacity = '0';
			document.body.append(field);
			field.select();
			document.execCommand('copy');
			field.remove();
		}
		copied = true;
		clearTimeout(copyTimer);
		copyTimer = setTimeout(() => (copied = false), 1800);
		track('house_share', { method: 'copy' });
	}

	function dataUrlToFile(dataUrl) {
		const [meta, encoded] = dataUrl.split(',');
		const mime = meta.slice(5, meta.indexOf(';')) || 'image/png';
		const binary = atob(encoded);
		const bytes = new Uint8Array(binary.length);
		for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
		return new File([bytes], 'cariari-painter-design.png', { type: mime });
	}

	function downloadPng(dataUrl) {
		const link = document.createElement('a');
		link.href = dataUrl;
		link.download = `cariari-painter-${design.area}m2.png`;
		document.body.append(link);
		link.click();
		link.remove();
	}

	async function sendDesign() {
		const dataUrl = canvasApi?.snapshot() ?? null;
		const file = dataUrl ? dataUrlToFile(dataUrl) : null;
		const text = `${designSummary()}\n${designUrl()}`;

		if (file && navigator.canShare?.({ files: [file] })) {
			try {
				await navigator.share({ files: [file], title: m.house_send(), text });
				track('house_send', { method: 'native' });
				return;
			} catch (error) {
				// The visitor closed the share sheet: that is not a failure.
				if (error?.name === 'AbortError') return;
			}
		}

		// Desktop browsers cannot attach files to wa.me, so the image downloads
		// and the chat opens with the design details already written out.
		if (dataUrl) downloadPng(dataUrl);
		window.open(`https://wa.me/${PHONE}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
		track('house_send', { method: 'whatsapp' });
	}
</script>

<HouseCanvas
	bind:this={canvasApi}
	bind:failed={sceneFailed}
	area={design.area}
	wall={design.wall}
	trim={design.trim} />

<div class="deck" class:boot={!design.loaded}>
	<div class="deck-head">
		<div class="readout">
			<span class="area">{design.area}</span>
			<span class="unit">{m.estimator_unit_m2()}</span>
			<span class="rooms"
				>{rooms === 1 ? m.house_room() : m.house_rooms({ count: rooms })}</span
			>
		</div>
		<div class="head-actions">
			<button
				type="button"
				class="icon"
				class:on={copied}
				onclick={copyLink}
				title={copied ? m.house_copied() : m.house_share()}
				aria-label={copied ? m.house_copied() : m.house_share()}>
				{#if copied}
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
						<path d="m20 6-11 11-5-5" />
					</svg>
				{:else}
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
						<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
						<path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
					</svg>
				{/if}
			</button>
			<button
				type="button"
				class="icon"
				onclick={sendDesign}
				title={m.house_send_hint()}
				aria-label={m.house_send()}>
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
					<path d="m22 2-7 20-4-9-9-4Z" />
					<path d="M22 2 11 13" />
				</svg>
			</button>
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
			aria-valuetext={`${design.area} ${m.estimator_unit_m2()} · ${bandName}`} />
	</label>

	<div class="ticks" aria-hidden="true">
		{#each BANDS as entry, index (entry.id)}
			<span class:on={index <= (progress / 100) * (BANDS.length - 1)}></span>
		{/each}
	</div>

	{#if !sceneFailed}
		<div class="presets">
			<div class="swatches" role="group" aria-label={m.house_palettes()}>
				{#each PALETTES as palette (palette.id)}
					<button
						type="button"
						class="swatch"
						class:on={activePalette === palette.id}
						style={`--w:${palette.wall};--t:${palette.trim}`}
						aria-pressed={activePalette === palette.id}
						aria-label={m[`house_palette_${palette.id}`]()}
						title={m[`house_palette_${palette.id}`]()}
						onclick={() => choosePalette(palette)}></button>
				{/each}
			</div>
			<button
				type="button"
				class="reset"
				onclick={resetDesign}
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
			width: clamp(300px, 30vw, 360px);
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
		justify-content: space-between;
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

	.head-actions {
		display: flex;
		align-items: center;
		gap: 12px;
	}

	.icon,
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
			transform 0.35s ease,
			color 0.2s ease;
	}

	.icon:hover,
	.reset:hover {
		opacity: 1;
	}

	.icon.on {
		opacity: 1;
		color: #c4992f;
	}

	.reset:hover {
		transform: rotate(-40deg);
	}

	/* 24 px of ink, 44 px of thumb: the pseudo-element takes the taps. */
	.icon::before,
	.reset::before {
		content: '';
		position: absolute;
		inset: -10px;
		border-radius: 50%;
	}

	.icon:focus-visible,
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

	.presets {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 4px;
		margin-top: 2px;
	}

	.swatches {
		display: flex;
		align-items: center;
	}

	.swatch {
		position: relative;
		flex: 0 0 auto;
		width: 44px;
		height: 44px;
		padding: 0;
		border: 0;
		background: none;
		cursor: pointer;
		touch-action: manipulation;
	}

	.swatch::before {
		content: '';
		position: absolute;
		inset: 11px;
		border-radius: 50%;
		background: var(--w);
		box-shadow:
			inset 0 0 0 3px var(--t),
			0 0 0 1px rgb(0 0 0 / 0.2);
		transition: transform 0.15s ease;
	}

	.swatch:hover::before {
		transform: scale(1.1);
	}

	.swatch.on::before {
		box-shadow:
			inset 0 0 0 3px var(--t),
			0 0 0 2px #c4992f;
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

		.swatches {
			margin-left: -8px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.deck,
		.icon,
		.reset,
		.swatch::before,
		.ticks span {
			transition: none;
		}
	}
</style>
