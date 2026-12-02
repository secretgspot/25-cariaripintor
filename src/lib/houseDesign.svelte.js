import { browser } from '$app/env';
import { m } from '#lib/paraglide/messages.js';

/**
 * The design the visitor builds in the hero. It lives in a module because the
 * hero, the estimator and the contact form all read or write it: the hero is
 * the canvas, the estimator is the quote, the contact form is the handoff.
 *
 * Module-level `$state` is safe under SSR because every mutation below is
 * client-only (`browser` guard or a UI handler). The server always renders the
 * defaults, which is exactly what the deck's `.boot` veil expects.
 */

export const MIN_AREA = 10;
export const MAX_AREA = 500;
export const DEFAULT_AREA = 140;
export const DEFAULT_WALL = '#ffffff';
export const DEFAULT_TRIM = '#ffffff';

/** Size bands shown under the slider; `id` maps to a `house_style_*` message. */
export const BANDS = [
	{ id: 'cottage', min: 10, max: 110 },
	{ id: 'porch', min: 111, max: 200 },
	{ id: 'colonial', min: 201, max: 300 },
	{ id: 'manor', min: 301, max: 400 },
	{ id: 'modern', min: 401, max: 500 }
];

export const bandFor = (area) =>
	BANDS.find((band) => area >= band.min && area <= band.max) ?? BANDS[BANDS.length - 1];

/**
 * One-tap pairings of wall + trim. They cover the creams, greens, warm tones
 * and blues that suit a Cariari façade, so the deck needs nothing else: pick a
 * swatch and the house repaints.
 */
export const PALETTES = [
	{ id: 'blanco', wall: '#ffffff', trim: '#ffffff' },
	{ id: 'arena', wall: '#e6d8c3', trim: '#fffaf2' },
	{ id: 'salvia', wall: '#cdd8c2', trim: '#f7f4ec' },
	{ id: 'terracota', wall: '#c98a6b', trim: '#f4e7d9' },
	{ id: 'niebla', wall: '#b9c9d6', trim: '#ffffff' },
	{ id: 'piedra', wall: '#cfc8bd', trim: '#f6f2ea' }
];

const HEX = /^#[0-9a-f]{6}$/i;
const STORAGE = {
	area: 'cariari.house.area.v2',
	wall: 'cariari.house.wall.v2',
	trim: 'cariari.house.trim.v2'
};

export const design = $state({
	area: DEFAULT_AREA,
	wall: DEFAULT_WALL,
	trim: DEFAULT_TRIM,
	loaded: false
});

export function clampArea(value) {
	const number = Number(value);
	if (!Number.isFinite(number)) return DEFAULT_AREA;
	return Math.round(Math.min(MAX_AREA, Math.max(MIN_AREA, number)));
}

// ---------------------------------------------------------------- persistence
let hydrated = false;
let interacted = false;
let writeTimer = 0;

function writeNow() {
	if (!browser) return;
	try {
		localStorage.setItem(STORAGE.area, String(design.area));
		localStorage.setItem(STORAGE.wall, design.wall);
		localStorage.setItem(STORAGE.trim, design.trim);
	} catch {
		// Private mode and storage-denied contexts simply do not persist.
	}
}

function queuePersist() {
	if (!browser || !design.loaded) return;
	interacted = true;
	// Dragging the slider fires on every step; write once the design settles.
	clearTimeout(writeTimer);
	writeTimer = setTimeout(writeNow, 250);
}

// ---------------------------------------------------------------- mutations
export function setArea(value) {
	design.area = clampArea(value);
	queuePersist();
}

export function setWall(value) {
	if (!HEX.test(value ?? '')) return;
	design.wall = value.toLowerCase();
	queuePersist();
}

export function setTrim(value) {
	if (!HEX.test(value ?? '')) return;
	design.trim = value.toLowerCase();
	queuePersist();
}

export function applyPalette(id) {
	const palette = PALETTES.find((entry) => entry.id === id);
	if (!palette) return;
	design.wall = palette.wall;
	design.trim = palette.trim;
	queuePersist();
}

export function resetDesign() {
	design.area = DEFAULT_AREA;
	design.wall = DEFAULT_WALL;
	design.trim = DEFAULT_TRIM;
	queuePersist();
}

// ---------------------------------------------------------------- hydration
function applyParams(params) {
	const area = params.get('a');
	if (area !== null) design.area = clampArea(area);
	const wall = params.get('w');
	if (HEX.test(`#${wall ?? ''}`)) design.wall = `#${wall.toLowerCase()}`;
	const trim = params.get('t');
	if (HEX.test(`#${trim ?? ''}`)) design.trim = `#${trim.toLowerCase()}`;
}

function onHashChange() {
	const params = new URLSearchParams(location.hash.slice(1));
	if (![...params.keys()].length) return;
	applyParams(params);
}

/**
 * Called once from the hero on mount. A shared link wins over the stored
 * design; otherwise the stored design wins over the defaults.
 */
export function hydrateDesign() {
	if (!browser || hydrated) return;
	hydrated = true;

	const params = new URLSearchParams(location.hash.slice(1));
	const shared = ['a', 'w', 't'].some((key) => params.has(key));
	if (shared) {
		applyParams(params);
	} else {
		try {
			const area = localStorage.getItem(STORAGE.area);
			if (area !== null) design.area = clampArea(area);
			const wall = localStorage.getItem(STORAGE.wall);
			if (HEX.test(wall ?? '')) design.wall = wall.toLowerCase();
			const trim = localStorage.getItem(STORAGE.trim);
			if (HEX.test(trim ?? '')) design.trim = trim.toLowerCase();
		} catch {
			// Storage is optional.
		}
	}

	design.loaded = true;
	window.addEventListener('hashchange', onHashChange);
	// Flush a pending debounce before the tab goes away so a reopened visit
	// shows the last design rather than one step behind.
	window.addEventListener('pagehide', () => {
		clearTimeout(writeTimer);
		if (interacted) writeNow();
	});
}

// ---------------------------------------------------------------- sharing
export function designHash() {
	const params = new URLSearchParams({
		a: String(design.area),
		w: design.wall.slice(1),
		t: design.trim.slice(1)
	});
	return `#${params.toString()}`;
}

export function designUrl() {
	if (!browser) return '';
	return `${location.href.split('#')[0]}${designHash()}`;
}

/** Plain-text recap used in the share sheet, WhatsApp text and contact email. */
export function designSummary() {
	return `${design.area} m² · ${m.house_walls()} ${design.wall} · ${m.house_trim()} ${design.trim}`;
}
