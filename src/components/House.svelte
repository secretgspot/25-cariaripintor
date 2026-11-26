<script>
	import { onMount } from 'svelte';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { m } from '#lib/paraglide/messages.js';

	const locale = getLocale();

	const MIN_AREA = 10;
	const MAX_AREA = 500;
	const DEFAULT_AREA = 140;

	const WALL_COLORS = [
		{ key: 'cream', value: '#f1e4ce' },
		{ key: 'white', value: '#faf8f2' },
		{ key: 'sage', value: '#b9cbb2' },
		{ key: 'sky', value: '#a9c9dc' },
		{ key: 'terracotta', value: '#c9825f' },
		{ key: 'charcoal', value: '#4f5a64' }
	];

	const TRIM_COLORS = [
		{ key: 'gold', value: '#c4992f' },
		{ key: 'white', value: '#ffffff' },
		{ key: 'forest', value: '#3f5f4c' },
		{ key: 'navy', value: '#2f4a6d' },
		{ key: 'clay', value: '#8c5a3c' },
		{ key: 'black', value: '#23282d' }
	];

	const COLOR_NAMES = {
		es: {
			cream: 'Crema',
			white: 'Blanco',
			sage: 'Salvia',
			sky: 'Celeste',
			terracotta: 'Terracota',
			charcoal: 'Carbón',
			gold: 'Dorado',
			forest: 'Verde bosque',
			navy: 'Azul marino',
			clay: 'Arcilla',
			black: 'Negro'
		},
		en: {
			cream: 'Cream',
			white: 'White',
			sage: 'Sage',
			sky: 'Sky blue',
			terracotta: 'Terracotta',
			charcoal: 'Charcoal',
			gold: 'Gold',
			forest: 'Forest green',
			navy: 'Navy',
			clay: 'Clay',
			black: 'Black'
		}
	};

	const colorName = (key) => COLOR_NAMES[locale]?.[key] ?? key;

	// Each size band gets a structurally different house, not just a scaled copy.
	const STYLES = [
		{ id: 'cottage', min: 10, max: 110, name: m.house_style_cottage() },
		{ id: 'ranch', min: 111, max: 180, name: m.house_style_ranch() },
		{ id: 'estate', min: 181, max: 260, name: m.house_style_estate() },
		{ id: 'twostorey', min: 261, max: 500, name: m.house_style_twostorey() }
	];

	const PRESETS = [
		{ area: 80, label: m.estimator_size_small() },
		{ area: 140, label: m.estimator_size_medium() },
		{ area: 220, label: m.estimator_size_large() }
	];

	let area = $state(DEFAULT_AREA);
	let wall = $state(WALL_COLORS[0].value);
	let trim = $state(TRIM_COLORS[0].value);

	const clampArea = (value) => Math.min(MAX_AREA, Math.max(MIN_AREA, Number(value) || MIN_AREA));

	const style = $derived(
		STYLES.find((entry) => area >= entry.min && area <= entry.max) ?? STYLES[STYLES.length - 1]
	);
	const styleId = $derived(style.id);
	// Within a style the silhouette grows a little as the area rises, so the
	// slider always feels connected to the drawing.
	const styleScale = $derived(
		0.94 + ((clampArea(area) - style.min) / (style.max - style.min)) * 0.12
	);
	const rooms = $derived(Math.max(1, Math.round(area / 30)));
	const progress = $derived(((area - MIN_AREA) / (MAX_AREA - MIN_AREA)) * 100);

	const wallIsCustom = $derived(
		!WALL_COLORS.some((color) => color.value.toLowerCase() === wall.toLowerCase())
	);
	const trimIsCustom = $derived(
		!TRIM_COLORS.some((color) => color.value.toLowerCase() === trim.toLowerCase())
	);

	const hexToRgb = (hex) => {
		const clean = hex.replace('#', '');
		const full =
			clean.length === 3
				? clean
						.split('')
						.map((character) => character + character)
						.join('')
				: clean;
		const value = Number.parseInt(full, 16);
		return { r: (value >> 16) & 255, g: (value >> 8) & 255, b: value & 255 };
	};

	const mixColor = (from, to, amount) => {
		const a = hexToRgb(from);
		const b = hexToRgb(to);
		const mix = (x, y) => Math.round(x + (y - x) * amount);
		return `rgb(${mix(a.r, b.r)} ${mix(a.g, b.g)} ${mix(a.b, b.b)})`;
	};

	const wallShade = $derived(mixColor(wall, '#1b222a', 0.16));
	const wallLight = $derived(mixColor(wall, '#ffffff', 0.22));
	const roofColor = $derived(mixColor(trim, '#37414d', 0.78));
	const doorShade = $derived(mixColor(trim, '#000000', 0.34));

	const chooseArea = (value) => {
		area = clampArea(value);
	};

	const reset = () => {
		area = DEFAULT_AREA;
		wall = WALL_COLORS[0].value;
		trim = TRIM_COLORS[0].value;
	};

	onMount(() => {
		try {
			const storedArea = Number(localStorage.getItem('cariari.house.area'));
			if (storedArea >= MIN_AREA && storedArea <= MAX_AREA) area = storedArea;
			const storedWall = localStorage.getItem('cariari.house.wall');
			if (/^#[0-9a-f]{6}$/i.test(storedWall ?? '')) wall = storedWall;
			const storedTrim = localStorage.getItem('cariari.house.trim');
			if (/^#[0-9a-f]{6}$/i.test(storedTrim ?? '')) trim = storedTrim;
		} catch {
			// Storage can be unavailable in private mode; defaults are fine.
		}
	});

	$effect(() => {
		try {
			localStorage.setItem('cariari.house.area', String(area));
			localStorage.setItem('cariari.house.wall', wall);
			localStorage.setItem('cariari.house.trim', trim);
		} catch {
			// Ignore storage failures.
		}
	});
</script>

<div class="scene-wrap" aria-hidden="true">
	<svg
		class="scene"
		viewBox="0 0 1200 800"
		preserveAspectRatio="xMidYMid slice"
		focusable="false"
		style={`--wall:${wall}; --wall-shade:${wallShade}; --wall-light:${wallLight}; --trim:${trim}; --roof:${roofColor}; --door-shade:${doorShade};`}>
		<defs>
			<linearGradient id="h-sky" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#4d9fce" />
				<stop offset="0.52" stop-color="#a9d8ea" />
				<stop offset="1" stop-color="#f8e9ca" />
			</linearGradient>
			<linearGradient id="h-lawn" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#a8d48d" />
				<stop offset="1" stop-color="#6fae62" />
			</linearGradient>
			<linearGradient id="h-glass" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#fffbe6" />
				<stop offset="1" stop-color="#ffd97f" />
			</linearGradient>
			<radialGradient id="h-glow" cx="0.5" cy="0.5" r="0.5">
				<stop offset="0" stop-color="#fff5c8" stop-opacity="0.95" />
				<stop offset="0.45" stop-color="#ffe9a3" stop-opacity="0.4" />
				<stop offset="1" stop-color="#ffe9a3" stop-opacity="0" />
			</radialGradient>
			<radialGradient id="h-shadow" cx="0.5" cy="0.5" r="0.5">
				<stop offset="0" stop-color="#1d3a2a" stop-opacity="0.32" />
				<stop offset="1" stop-color="#1d3a2a" stop-opacity="0" />
			</radialGradient>
			<linearGradient id="h-hill" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#bfe0c4" />
				<stop offset="1" stop-color="#93c5a2" />
			</linearGradient>
			<linearGradient id="h-hill2" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#9ecfae" />
				<stop offset="1" stop-color="#7db890" />
			</linearGradient>
		</defs>

		<!-- Sky and late-afternoon light -->
		<rect width="1200" height="800" fill="url(#h-sky)" />
		<circle cx="780" cy="235" r="300" fill="url(#h-glow)" />

		<g class="cloud cloud--a" fill="#ffffff" opacity="0.72">
			<ellipse cx="250" cy="170" rx="78" ry="26" />
			<ellipse cx="300" cy="152" rx="52" ry="30" />
			<ellipse cx="205" cy="156" rx="40" ry="22" />
		</g>
		<g class="cloud cloud--b" fill="#ffffff" opacity="0.55">
			<ellipse cx="700" cy="120" rx="62" ry="20" />
			<ellipse cx="742" cy="108" rx="40" ry="22" />
		</g>
		<g class="cloud cloud--c" fill="#ffffff" opacity="0.5">
			<ellipse cx="1030" cy="270" rx="70" ry="22" />
			<ellipse cx="980" cy="260" rx="42" ry="20" />
		</g>

		<g fill="none" stroke="#4a6b7a" stroke-width="3" stroke-linecap="round" opacity="0.5">
			<path d="M470 210 q 10 -9 20 0 q 10 -9 20 0" />
			<path d="M540 250 q 8 -7 16 0 q 8 -7 16 0" />
		</g>

		<g class="ground">
		<!-- Hills and lawn -->
		<path
			d="M0 585 Q 180 500 380 545 T 760 520 T 1200 560 L1200 800 L0 800 Z"
			fill="url(#h-hill2)"
			opacity="0.85" />
		<path d="M0 610 Q 240 545 520 585 T 1200 590 L1200 800 L0 800 Z" fill="url(#h-hill)" />
		<rect y="590" width="1200" height="210" fill="url(#h-lawn)" />
		<path d="M0 590 H1200" stroke="#5e9a58" stroke-width="4" opacity="0.5" />

		<!-- Lawn details -->
		<g fill="#f2c14e" opacity="0.9">
			<circle cx="352" cy="656" r="5" />
			<circle cx="368" cy="664" r="4" />
			<circle cx="340" cy="670" r="4" />
			<circle cx="846" cy="676" r="5" />
			<circle cx="862" cy="686" r="4" />
			<circle cx="832" cy="690" r="4" />
			<circle cx="296" cy="742" r="5" />
			<circle cx="900" cy="748" r="5" />
		</g>
		<g fill="#e57a8a" opacity="0.85">
			<circle cx="360" cy="640" r="4" />
			<circle cx="854" cy="660" r="4" />
			<circle cx="312" cy="720" r="4" />
			<circle cx="884" cy="726" r="4" />
		</g>

		<!-- Walkway from the front door -->
		<path d="M570 590 h60 l 62 210 h-184 Z" fill="#e6d9bf" opacity="0.92" />
		<path d="M588 590 h24 l 26 210 h-76 Z" fill="#d9c9a8" opacity="0.55" />

		<!-- Framing trees -->
		<g>
			<rect x="238" y="505" width="18" height="86" rx="6" fill="#7a5233" />
			<ellipse cx="247" cy="482" rx="64" ry="60" fill="#4f8f5c" />
			<ellipse cx="213" cy="504" rx="42" ry="38" fill="#5da368" />
			<ellipse cx="281" cy="507" rx="40" ry="36" fill="#5da368" />
		</g>
		<g>
			<rect x="944" y="515" width="16" height="76" rx="6" fill="#7a5233" />
			<ellipse cx="952" cy="496" rx="56" ry="52" fill="#4f8f5c" />
			<ellipse cx="922" cy="516" rx="36" ry="32" fill="#5da368" />
			<ellipse cx="982" cy="518" rx="34" ry="30" fill="#5da368" />
		</g>

		<g class="stage">
			<!-- Cottage: compact single-storey gable -->
			<g
				class="house house--cottage"
				class:active={styleId === 'cottage'}
				aria-hidden={styleId !== 'cottage'}
				style={`--s:${styleId === 'cottage' ? styleScale : 1}`}>
				<ellipse cx="600" cy="596" rx="205" ry="18" fill="url(#h-shadow)" />

				<rect x="690" y="360" width="34" height="78" rx="3" class="roof" />
				<rect x="683" y="352" width="48" height="14" rx="4" class="trim" />

				<rect x="440" y="500" width="320" height="90" rx="3" class="wall" />
				<rect x="440" y="574" width="320" height="16" class="wall-shade" />

				<path d="M415 505 L600 372 L785 505 Z" class="roof" />
				<path d="M415 505 L600 372 L785 505" class="roof-edge" />
				<rect x="408" y="500" width="384" height="12" rx="4" class="fascia" />

				<rect x="566" y="520" width="68" height="70" rx="5" class="door" />
				<rect x="576" y="530" width="48" height="50" rx="3" class="door-inset" />
				<circle cx="624" cy="556" r="3.5" fill="#f7edc8" />
				<path d="M545 522 L600 496 L655 522 Z" class="roof" />
				<path d="M545 522 L600 496 L655 522" class="roof-edge" />

				<g class="window">
					<rect x="470" y="522" width="60" height="50" rx="3" class="frame" />
					<rect x="476" y="528" width="48" height="38" rx="2" fill="url(#h-glass)" />
					<path d="M500 528 V566 M476 547 H524" class="mullion" />
				</g>
				<g class="window">
					<rect x="670" y="522" width="60" height="50" rx="3" class="frame" />
					<rect x="676" y="528" width="48" height="38" rx="2" fill="url(#h-glass)" />
					<path d="M700 528 V566 M676 547 H724" class="mullion" />
				</g>

				<g>
					<rect x="468" y="570" width="64" height="12" rx="3" fill="#7d4f33" />
					<circle cx="480" cy="568" r="5" fill="#e57a8a" />
					<circle cx="496" cy="566" r="5" fill="#f2c14e" />
					<circle cx="512" cy="568" r="5" fill="#e57a8a" />
					<rect x="668" y="570" width="64" height="12" rx="3" fill="#7d4f33" />
					<circle cx="680" cy="568" r="5" fill="#f2c14e" />
					<circle cx="696" cy="566" r="5" fill="#e57a8a" />
					<circle cx="712" cy="568" r="5" fill="#f2c14e" />
				</g>

				<rect x="436" y="588" width="328" height="7" rx="2" fill="#8d7c63" />
				<g fill="#d9c9a8" stroke="#b9a784" stroke-width="2">
					<rect x="548" y="590" width="104" height="10" rx="2" />
					<rect x="558" y="600" width="84" height="10" rx="2" />
				</g>

				<ellipse cx="455" cy="590" rx="34" ry="22" fill="#4f8f5c" />
				<ellipse cx="505" cy="594" rx="26" ry="17" fill="#5da368" />
				<ellipse cx="745" cy="590" rx="34" ry="22" fill="#4f8f5c" />
				<ellipse cx="695" cy="594" rx="26" ry="17" fill="#5da368" />
			</g>

			<!-- Ranch: low wide body with two side wings, dormer and garage -->
			<g
				class="house house--ranch"
				class:active={styleId === 'ranch'}
				aria-hidden={styleId !== 'ranch'}
				style={`--s:${styleId === 'ranch' ? styleScale : 1}`}>
				<ellipse cx="600" cy="596" rx="335" ry="20" fill="url(#h-shadow)" />

				<rect x="400" y="365" width="30" height="80" rx="3" class="roof" />
				<rect x="394" y="358" width="42" height="12" rx="4" class="trim" />

				<rect x="300" y="505" width="160" height="85" rx="3" class="wall" />
				<rect x="300" y="574" width="160" height="16" class="wall-shade" />
				<path d="M286 514 L455 480 L455 502 L286 536 Z" class="roof" />
				<path d="M286 536 L455 502" class="roof-edge" />
				<rect x="738" y="505" width="162" height="85" rx="3" class="wall" />
				<rect x="738" y="574" width="162" height="16" class="wall-shade" />
				<path d="M745 480 L914 514 L914 536 L745 502 Z" class="roof" />
				<path d="M745 502 L914 536" class="roof-edge" />

				<rect x="420" y="482" width="360" height="108" rx="3" class="wall" />
				<rect x="420" y="570" width="360" height="20" class="wall-shade" />
				<path d="M392 488 L600 352 L808 488 Z" class="roof" />
				<path d="M392 488 L600 352 L808 488" class="roof-edge" />
				<rect x="385" y="483" width="430" height="12" rx="4" class="fascia" />

				<rect x="562" y="438" width="76" height="44" rx="3" class="wall" />
				<path d="M548 440 L600 405 L652 440 Z" class="roof" />
				<path d="M548 440 L600 405 L652 440" class="roof-edge" />
				<g class="window">
					<rect x="574" y="446" width="52" height="30" rx="2" class="frame" />
					<rect x="579" y="451" width="42" height="20" rx="2" fill="url(#h-glass)" />
					<path d="M600 451 V471" class="mullion" />
				</g>

				<rect x="790" y="522" width="100" height="68" rx="3" class="wall-light" stroke="#3b4650" stroke-width="2.5" />
				<g stroke="var(--trim)" stroke-width="3" opacity="0.75">
					<path d="M792 540 H888 M792 556 H888 M792 572 H888" />
				</g>
				<rect x="790" y="522" width="100" height="68" rx="3" fill="none" stroke="var(--trim)" stroke-width="5" />

				<rect x="570" y="522" width="62" height="68" rx="4" class="door" />
				<rect x="579" y="531" width="44" height="48" rx="3" class="door-inset" />
				<circle cx="622" cy="556" r="3.2" fill="#f7edc8" />
				<path d="M545 518 L600 488 L655 518 Z" class="roof" />
				<path d="M545 518 L600 488 L655 518" class="roof-edge" />

				<g class="window">
					<rect x="330" y="535" width="44" height="38" rx="3" class="frame" />
					<rect x="335" y="540" width="34" height="28" rx="2" fill="url(#h-glass)" />
					<path d="M352 540 V568 M335 554 H369" class="mullion" />
				</g>
				<g class="window">
					<rect x="470" y="520" width="56" height="46" rx="3" class="frame" />
					<rect x="476" y="526" width="44" height="34" rx="2" fill="url(#h-glass)" />
					<path d="M498 526 V560 M476 543 H520" class="mullion" />
				</g>
				<g class="window">
					<rect x="674" y="520" width="56" height="46" rx="3" class="frame" />
					<rect x="680" y="526" width="44" height="34" rx="2" fill="url(#h-glass)" />
					<path d="M702 526 V560 M680 543 H724" class="mullion" />
				</g>

				<rect x="296" y="588" width="608" height="7" rx="2" fill="#8d7c63" />
				<g fill="#d9c9a8" stroke="#b9a784" stroke-width="2">
					<rect x="552" y="590" width="98" height="10" rx="2" />
					<rect x="562" y="600" width="78" height="10" rx="2" />
				</g>

				<ellipse cx="330" cy="590" rx="36" ry="22" fill="#4f8f5c" />
				<ellipse cx="386" cy="594" rx="26" ry="17" fill="#5da368" />
				<ellipse cx="872" cy="590" rx="36" ry="22" fill="#4f8f5c" />
				<ellipse cx="816" cy="594" rx="26" ry="17" fill="#5da368" />
			</g>

			<!-- Estate: tall central mass, two wings and a double garage -->
			<g
				class="house house--estate"
				class:active={styleId === 'estate'}
				aria-hidden={styleId !== 'estate'}
				style={`--s:${styleId === 'estate' ? styleScale : 1}`}>
				<ellipse cx="600" cy="596" rx="390" ry="22" fill="url(#h-shadow)" />

				<rect x="300" y="415" width="26" height="76" rx="3" class="roof" />
				<rect x="294" y="408" width="38" height="12" rx="4" class="trim" />
				<rect x="872" y="415" width="26" height="76" rx="3" class="roof" />
				<rect x="866" y="408" width="38" height="12" rx="4" class="trim" />

				<rect x="235" y="490" width="200" height="100" rx="3" class="wall" />
				<rect x="235" y="574" width="200" height="16" class="wall-shade" />
				<path d="M220 496 L335 436 L450 496 Z" class="roof" />
				<path d="M220 496 L335 436 L450 496" class="roof-edge" />
				<rect x="213" y="491" width="244" height="11" rx="4" class="fascia" />

				<rect x="765" y="490" width="200" height="100" rx="3" class="wall" />
				<rect x="765" y="574" width="200" height="16" class="wall-shade" />
				<path d="M750 496 L865 436 L980 496 Z" class="roof" />
				<path d="M750 496 L865 436 L980 496" class="roof-edge" />
				<rect x="743" y="491" width="244" height="11" rx="4" class="fascia" />

				<rect x="425" y="420" width="350" height="170" rx="3" class="wall" />
				<rect x="425" y="568" width="350" height="22" class="wall-shade" />
				<path d="M395 430 L600 290 L805 430 Z" class="roof" />
				<path d="M395 430 L600 290 L805 430" class="roof-edge" />
				<rect x="388" y="425" width="424" height="12" rx="4" class="fascia" />

				<circle cx="600" cy="382" r="23" class="frame" />
				<circle cx="600" cy="382" r="16" fill="url(#h-glass)" />
				<path d="M600 366 V398 M584 382 H616" class="mullion" stroke-width="3" />

				<g class="window">
					<rect x="455" y="445" width="56" height="48" rx="3" class="frame" />
					<rect x="461" y="451" width="44" height="36" rx="2" fill="url(#h-glass)" />
					<path d="M483 451 V487 M461 469 H505" class="mullion" />
				</g>
				<g class="window">
					<rect x="689" y="445" width="56" height="48" rx="3" class="frame" />
					<rect x="695" y="451" width="44" height="36" rx="2" fill="url(#h-glass)" />
					<path d="M717 451 V487 M695 469 H739" class="mullion" />
				</g>

				<rect x="545" y="500" width="14" height="90" class="trim" />
				<rect x="641" y="500" width="14" height="90" class="trim" />
				<path d="M528 502 L600 470 L672 502 Z" class="roof" />
				<path d="M528 502 L600 470 L672 502" class="roof-edge" />
				<rect x="565" y="510" width="70" height="80" rx="4" class="door" />
				<rect x="574" y="519" width="52" height="60" rx="3" class="door-inset" />
				<circle cx="626" cy="551" r="3.5" fill="#f7edc8" />

				<g class="window">
					<rect x="262" y="522" width="50" height="44" rx="3" class="frame" />
					<rect x="268" y="528" width="38" height="32" rx="2" fill="url(#h-glass)" />
					<path d="M287 528 V560 M268 544 H306" class="mullion" />
				</g>
				<g class="window">
					<rect x="358" y="522" width="50" height="44" rx="3" class="frame" />
					<rect x="364" y="528" width="38" height="32" rx="2" fill="url(#h-glass)" />
					<path d="M383 528 V560 M364 544 H402" class="mullion" />
				</g>

				<rect x="790" y="520" width="150" height="70" rx="3" class="wall-light" stroke="#3b4650" stroke-width="2.5" />
				<g stroke="var(--trim)" stroke-width="3" opacity="0.75">
					<path d="M865 522 V588 M792 540 H938 M792 556 H938 M792 572 H938" />
				</g>
				<rect x="790" y="520" width="150" height="70" rx="3" fill="none" stroke="var(--trim)" stroke-width="5" />

				<rect x="231" y="588" width="738" height="7" rx="2" fill="#8d7c63" />
				<g fill="#d9c9a8" stroke="#b9a784" stroke-width="2">
					<rect x="544" y="590" width="112" height="10" rx="2" />
					<rect x="554" y="600" width="92" height="10" rx="2" />
				</g>

				<ellipse cx="258" cy="590" rx="34" ry="22" fill="#4f8f5c" />
				<ellipse cx="312" cy="594" rx="26" ry="17" fill="#5da368" />
				<ellipse cx="942" cy="590" rx="34" ry="22" fill="#4f8f5c" />
				<ellipse cx="888" cy="594" rx="26" ry="17" fill="#5da368" />
			</g>

			<!-- Two-storey: balcony, dormer and a tall facade -->
			<g
				class="house house--twostorey"
				class:active={styleId === 'twostorey'}
				aria-hidden={styleId !== 'twostorey'}
				style={`--s:${styleId === 'twostorey' ? styleScale : 1}`}>
				<ellipse cx="600" cy="596" rx="300" ry="20" fill="url(#h-shadow)" />

				<rect x="782" y="215" width="34" height="90" rx="3" class="roof" />
				<rect x="775" y="207" width="48" height="14" rx="4" class="trim" />

				<rect x="360" y="330" width="480" height="260" rx="3" class="wall" />
				<rect x="360" y="560" width="480" height="30" class="wall-shade" />
				<path d="M332 342 L600 190 L868 342 Z" class="roof" />
				<path d="M332 342 L600 190 L868 342" class="roof-edge" />
				<rect x="324" y="337" width="552" height="13" rx="4" class="fascia" />

				<rect x="562" y="278" width="76" height="48" rx="3" class="wall" />
				<path d="M552 280 L600 244 L648 280 Z" class="roof" />
				<path d="M552 280 L600 244 L648 280" class="roof-edge" />
				<circle cx="600" cy="299" r="16" class="frame" />
				<circle cx="600" cy="299" r="10" fill="url(#h-glass)" />

				<rect x="360" y="430" width="480" height="8" class="wall-shade" />

				<g class="window">
					<rect x="405" y="345" width="58" height="50" rx="3" class="frame" />
					<rect x="411" y="351" width="46" height="38" rx="2" fill="url(#h-glass)" />
					<path d="M434 351 V389 M411 370 H457" class="mullion" />
				</g>
				<g class="window">
					<rect x="571" y="345" width="58" height="50" rx="3" class="frame" />
					<rect x="577" y="351" width="46" height="38" rx="2" fill="url(#h-glass)" />
					<path d="M600 351 V389 M577 370 H623" class="mullion" />
				</g>
				<g class="window">
					<rect x="737" y="345" width="58" height="50" rx="3" class="frame" />
					<rect x="743" y="351" width="46" height="38" rx="2" fill="url(#h-glass)" />
					<path d="M766 351 V389 M743 370 H789" class="mullion" />
				</g>

				<rect x="382" y="422" width="436" height="14" rx="3" class="fascia" />
				<rect x="392" y="398" width="416" height="7" rx="3" class="trim" />
				<g class="trim" stroke="none">
					<rect x="400" y="405" width="6" height="17" rx="2" />
					<rect x="425" y="405" width="6" height="17" rx="2" />
					<rect x="450" y="405" width="6" height="17" rx="2" />
					<rect x="475" y="405" width="6" height="17" rx="2" />
					<rect x="500" y="405" width="6" height="17" rx="2" />
					<rect x="525" y="405" width="6" height="17" rx="2" />
					<rect x="550" y="405" width="6" height="17" rx="2" />
					<rect x="575" y="405" width="6" height="17" rx="2" />
					<rect x="600" y="405" width="6" height="17" rx="2" />
					<rect x="625" y="405" width="6" height="17" rx="2" />
					<rect x="650" y="405" width="6" height="17" rx="2" />
					<rect x="675" y="405" width="6" height="17" rx="2" />
					<rect x="700" y="405" width="6" height="17" rx="2" />
					<rect x="725" y="405" width="6" height="17" rx="2" />
					<rect x="750" y="405" width="6" height="17" rx="2" />
					<rect x="775" y="405" width="6" height="17" rx="2" />
					<rect x="800" y="405" width="6" height="17" rx="2" />
				</g>

				<rect x="392" y="436" width="14" height="154" class="trim" />
				<rect x="794" y="436" width="14" height="154" class="trim" />

				<g class="window">
					<rect x="425" y="500" width="60" height="52" rx="3" class="frame" />
					<rect x="431" y="506" width="48" height="40" rx="2" fill="url(#h-glass)" />
					<path d="M455 506 V546 M431 526 H479" class="mullion" />
				</g>
				<g class="window">
					<rect x="715" y="500" width="60" height="52" rx="3" class="frame" />
					<rect x="721" y="506" width="48" height="40" rx="2" fill="url(#h-glass)" />
					<path d="M745 506 V546 M721 526 H769" class="mullion" />
				</g>

				<rect x="565" y="500" width="70" height="90" rx="4" class="door" />
				<rect x="574" y="509" width="52" height="70" rx="3" class="door-inset" />
				<circle cx="626" cy="546" r="3.5" fill="#f7edc8" />

				<rect x="356" y="588" width="488" height="7" rx="2" fill="#8d7c63" />
				<g fill="#d9c9a8" stroke="#b9a784" stroke-width="2">
					<rect x="544" y="590" width="112" height="10" rx="2" />
					<rect x="554" y="600" width="92" height="10" rx="2" />
				</g>

				<ellipse cx="382" cy="590" rx="34" ry="22" fill="#4f8f5c" />
				<ellipse cx="438" cy="594" rx="26" ry="17" fill="#5da368" />
				<ellipse cx="818" cy="590" rx="34" ry="22" fill="#4f8f5c" />
				<ellipse cx="762" cy="594" rx="26" ry="17" fill="#5da368" />
			</g>
		</g>
		</g>
	</svg>
</div>

<div class="deck">
	<div class="deck-head">
		<div class="readout">
			<span class="area" aria-live="polite">{area}</span>
			<span class="unit">{m.estimator_unit_m2()}</span>
			<span class="meta">
				<span class="style-name">{style.name}</span>
				<span class="rooms">{m.house_rooms({ count: rooms })}</span>
			</span>
		</div>
		<button
			type="button"
			class="reset"
			onclick={reset}
			title={m.house_reset()}
			aria-label={m.house_reset()}>
			<svg
				viewBox="0 0 24 24"
				width="17"
				height="17"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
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
			step="10"
			bind:value={area}
			style={`--progress:${progress}%`}
			aria-valuetext={`${area} m²`} />
	</label>

	<div class="presets" role="group" aria-label={m.house_size()}>
		{#each PRESETS as preset}
			<button
				type="button"
				class="preset"
				class:active={area === preset.area}
				aria-pressed={area === preset.area}
				onclick={() => chooseArea(preset.area)}>
				<span>{preset.label}</span>
				<small>{preset.area}</small>
			</button>
		{/each}
	</div>

	<div class="colors">
		<div class="color-row" role="group" aria-label={m.house_walls()}>
			<span class="color-label" aria-hidden="true">{m.house_walls()}</span>
			<div class="swatch-row">
				{#each WALL_COLORS as color}
					<button
						type="button"
						class="swatch"
						class:active={wall.toLowerCase() === color.value}
						style={`--c:${color.value}`}
						aria-label={colorName(color.key)}
						aria-pressed={wall.toLowerCase() === color.value}
						onclick={() => (wall = color.value)}></button>
				{/each}
				<label
					class="swatch custom"
					class:active={wallIsCustom}
					style={`--c:${wall}`}
					title={m.house_custom_color()}>
					<input type="color" bind:value={wall} aria-label={m.house_custom_color()} />
				</label>
			</div>
		</div>

		<div class="color-row" role="group" aria-label={m.house_trim()}>
			<span class="color-label" aria-hidden="true">{m.house_trim()}</span>
			<div class="swatch-row">
				{#each TRIM_COLORS as color}
					<button
						type="button"
						class="swatch"
						class:active={trim.toLowerCase() === color.value}
						style={`--c:${color.value}`}
						aria-label={colorName(color.key)}
						aria-pressed={trim.toLowerCase() === color.value}
						onclick={() => (trim = color.value)}></button>
				{/each}
				<label
					class="swatch custom"
					class:active={trimIsCustom}
					style={`--c:${trim}`}
					title={m.house_custom_color()}>
					<input type="color" bind:value={trim} aria-label={m.house_custom_color()} />
				</label>
			</div>
		</div>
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
	}

	.scene {
		display: block;
		width: 100%;
		height: 100%;
		filter: brightness(var(--brightness, 1));
	}

	.cloud {
		animation: cloud-drift 18s ease-in-out infinite alternate;
		transform-box: fill-box;
		transform-origin: center;
	}

	.cloud--b {
		animation-duration: 24s;
		animation-delay: -6s;
	}

	.cloud--c {
		animation-duration: 21s;
		animation-delay: -12s;
	}

	@keyframes cloud-drift {
		from {
			transform: translateX(-14px);
		}
		to {
			transform: translateX(16px);
		}
	}

	/* Phones crop the wide scene at the sides. Shrinking the staged house
	   around its ground line keeps every silhouette inside the crop. */
	@media (max-width: 768px) {
		.stage {
			transform-box: view-box;
			transform-origin: 600px 590px;
			transform: scale(0.66);
		}

		/* Drop the landscape so the floating header sits on the roof instead
		   of covering the windows. */
		.ground {
			transform: translateY(74px);
		}
	}

	.house {
		opacity: 0;
		transform: scale(calc(var(--s, 1) * var(--fit, 1)));
		transform-box: fill-box;
		transform-origin: 50% 100%;
		transition:
			opacity 0.5s ease,
			transform 0.5s cubic-bezier(0.2, 0.8, 0.2, 1);
		pointer-events: none;
	}

	.house.active {
		opacity: 1;
	}

	/* Desktop framing: each silhouette gets the scale that fills the hero
	   without pushing the tallest roofs under the control deck. */
	.house--cottage {
		--fit: 1.35;
	}

	.house--ranch {
		--fit: 1.25;
	}

	.house--estate {
		--fit: 1.1;
	}

	.house--twostorey {
		--fit: 0.82;
	}

	@media (max-width: 768px) {
		.house--cottage {
			--fit: 1.4;
		}

		.house--ranch {
			--fit: 1.25;
		}

		.house--estate {
			--fit: 0.95;
		}

		.house--twostorey {
			--fit: 1.05;
		}
	}

	.wall {
		fill: var(--wall);
		stroke: #3b4650;
		stroke-width: 2.5;
		transition: fill 0.45s ease;
	}

	.wall-shade {
		fill: var(--wall-shade);
		transition: fill 0.45s ease;
	}

	.wall-light {
		fill: var(--wall-light);
		transition: fill 0.45s ease;
	}

	.roof {
		fill: var(--roof);
		stroke: #3b4650;
		stroke-width: 2.5;
		transition: fill 0.45s ease;
	}

	.roof-edge {
		fill: none;
		stroke: var(--trim);
		stroke-width: 7;
		stroke-linejoin: round;
		stroke-linecap: round;
		transition: stroke 0.45s ease;
	}

	.fascia,
	.trim {
		fill: var(--trim);
		stroke: #3b4650;
		stroke-width: 2.5;
		transition: fill 0.45s ease;
	}

	.door {
		fill: var(--trim);
		stroke: #3b4650;
		stroke-width: 2.5;
		transition: fill 0.45s ease;
	}

	.door-inset {
		fill: var(--door-shade);
		opacity: 0.55;
		transition: fill 0.45s ease;
	}

	.frame {
		fill: var(--trim);
		stroke: #3b4650;
		stroke-width: 2.5;
		transition: fill 0.45s ease;
	}

	.mullion {
		fill: none;
		stroke: var(--trim);
		stroke-width: 4;
		stroke-linecap: round;
		transition: stroke 0.45s ease;
	}

	.deck {
		position: absolute;
		z-index: 3;
		top: 12px;
		left: 12px;
		right: 12px;
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 12px 14px;
		border: 1px solid color-mix(in oklab, var(--color-white) 18%, transparent);
		border-radius: var(--border-radius);
		background: color-mix(in oklab, var(--bg-primary) 78%, transparent);
		-webkit-backdrop-filter: blur(16px) saturate(1.25);
		backdrop-filter: blur(16px) saturate(1.25);
		box-shadow: 0 14px 44px rgb(0 0 0 / 0.28);
		color: var(--txt-primary);

		/* Tablets and larger */
		@media (min-width: 769px) {
			top: 30px;
			right: 30px;
			left: auto;
			width: clamp(320px, 36vw, 400px);
			padding: 14px 16px;
		}
	}

	.deck-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
	}

	.readout {
		display: flex;
		align-items: baseline;
		gap: 5px;
		min-width: 0;
	}

	.area {
		font-size: 1.85rem;
		font-weight: 300;
		line-height: 1;
		letter-spacing: -0.02em;
		background: var(--gradient-gold) fixed;
		-webkit-background-clip: text;
		background-clip: text;
		color: transparent;
	}

	.unit {
		font-size: 0.68rem;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: var(--txt-secondary);
	}

	.meta {
		display: flex;
		flex-direction: column;
		gap: 1px;
		margin-left: 6px;
		min-width: 0;
	}

	.style-name {
		font-size: 0.78rem;
		font-weight: 600;
		line-height: 1.1;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.rooms {
		font-size: 0.64rem;
		line-height: 1.1;
		color: var(--txt-tertiary);
		white-space: nowrap;
	}

	.reset {
		flex: 0 0 auto;
		display: grid;
		place-items: center;
		width: 28px;
		height: 28px;
		padding: 0;
		border: 1px solid color-mix(in oklab, var(--txt-primary) 22%, transparent);
		border-radius: 50%;
		background: color-mix(in oklab, var(--txt-primary) 8%, transparent);
		color: var(--txt-secondary);
		cursor: pointer;
		transition:
			transform 0.2s ease,
			background 0.2s ease,
			color 0.2s ease;
	}

	.reset:hover {
		transform: rotate(-40deg);
		background: color-mix(in oklab, var(--txt-primary) 16%, transparent);
		color: var(--txt-primary);
	}

	.reset:focus-visible {
		outline: 2px solid #c4992f;
		outline-offset: 2px;
	}

	.range-row {
		display: block;
	}

	input[type='range'] {
		-webkit-appearance: none;
		appearance: none;
		display: block;
		width: 100%;
		height: 20px;
		margin: 0;
		background: transparent;
		cursor: pointer;
	}

	input[type='range']::-webkit-slider-runnable-track {
		height: 6px;
		border-radius: 999px;
		background: linear-gradient(
			to right,
			#c4992f 0 var(--progress),
			color-mix(in oklab, var(--txt-primary) 20%, transparent) var(--progress) 100%
		);
	}

	input[type='range']::-webkit-slider-thumb {
		-webkit-appearance: none;
		appearance: none;
		width: 18px;
		height: 18px;
		margin-top: -6px;
		border: 2px solid #7d5f1a;
		border-radius: 50%;
		background: radial-gradient(circle at 35% 30%, #fff8d6, #e9c766 55%, #b8871f);
		box-shadow:
			0 0 0 4px rgb(196 153 47 / 0.22),
			0 2px 6px rgb(0 0 0 / 0.35);
	}

	input[type='range']::-moz-range-track {
		height: 6px;
		border-radius: 999px;
		background: color-mix(in oklab, var(--txt-primary) 20%, transparent);
	}

	input[type='range']::-moz-range-progress {
		height: 6px;
		border-radius: 999px;
		background: #c4992f;
	}

	input[type='range']::-moz-range-thumb {
		width: 16px;
		height: 16px;
		border: 2px solid #7d5f1a;
		border-radius: 50%;
		background: #e9c766;
	}

	input[type='range']:focus-visible {
		outline: 2px solid var(--txt-secondary);
		outline-offset: 4px;
		border-radius: 4px;
	}

	.presets {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 5px;
	}

	.preset {
		display: flex;
		align-items: baseline;
		justify-content: center;
		gap: 4px;
		padding: 4px 6px;
		border: 1px solid color-mix(in oklab, var(--txt-primary) 16%, transparent);
		border-radius: calc(var(--border-radius) / 1.5);
		background: color-mix(in oklab, var(--txt-primary) 6%, transparent);
		color: var(--txt-secondary);
		font-size: 0.68rem;
		line-height: 1.2;
		cursor: pointer;
		transition: var(--duration) ease;
	}

	.preset small {
		font-size: 0.6rem;
		color: var(--txt-tertiary);
	}

	.preset:hover {
		border-color: #c4992f;
		color: var(--txt-primary);
	}

	.preset.active {
		border-color: #c4992f;
		background: color-mix(in oklab, #c4992f 14%, transparent);
		box-shadow: inset 0 0 0 1px #c4992f;
		color: var(--txt-primary);
	}

	.preset:focus-visible {
		outline: 2px solid #c4992f;
		outline-offset: 1px;
	}

	.colors {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}

	.color-row {
		display: flex;
		align-items: center;
		gap: 8px;
	}

	.color-label {
		flex: 0 0 42px;
		font-size: 0.62rem;
		text-transform: uppercase;
		letter-spacing: 0.07em;
		color: var(--txt-tertiary);
	}

	.swatch-row {
		display: flex;
		flex: 1 1 auto;
		align-items: center;
		gap: 4px;
	}

	.swatch {
		position: relative;
		flex: 0 0 auto;
		width: 24px;
		height: 24px;
		padding: 3px;
		border: 0;
		border-radius: 50%;
		background: var(--c);
		background-clip: content-box;
		box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.18);
		cursor: pointer;
		transition:
			transform 0.15s ease,
			box-shadow 0.15s ease;
	}

	.swatch:hover {
		transform: scale(1.14);
	}

	.swatch.active {
		box-shadow:
			inset 0 0 0 1px rgb(0 0 0 / 0.18),
			0 0 0 2px var(--bg-primary),
			0 0 0 4px #c4992f;
	}

	.swatch:focus-visible,
	.swatch.custom:focus-within {
		outline: 2px solid #c4992f;
		outline-offset: 2px;
	}

	.swatch.custom {
		background: conic-gradient(from 210deg, #f16a6a, #f2c14e, #7bd88f, #5aa9d6, #b07be0, #f16a6a);
		background-clip: content-box;
	}

	.swatch.custom.active {
		background: var(--c);
		background-clip: content-box;
	}

	.swatch.custom input {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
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

	@media (max-width: 480px) {
		.area {
			font-size: 1.7rem;
		}

		.color-label {
			flex-basis: 38px;
		}

		.swatch-row {
			gap: 3px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.cloud {
			animation: none;
		}

		.house {
			transition: none;
		}

		.wall,
		.wall-shade,
		.wall-light,
		.roof,
		.roof-edge,
		.fascia,
		.trim,
		.door,
		.door-inset,
		.frame,
		.mullion {
			transition: none;
		}

		.reset,
		.swatch,
		.preset {
			transition: none;
		}
	}
</style>
