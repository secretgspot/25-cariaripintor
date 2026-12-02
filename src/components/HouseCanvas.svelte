<script>
	import { untrack } from 'svelte';

	let { area, wall, trim } = $props();

	let canvasEl = $state.raw(null);
	let scene = $state.raw(null);
	let ready = $state(false);

	// Three.js is loaded only where there is a canvas, so the server render and
	// the initial HTML stay free of the WebGL payload. The scene owns WebGL;
	// this component only keeps its lifecycle and forwards the design state.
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
</script>

<div class="scene-wrap" aria-hidden="true">
	<div class="wash"></div>
	<canvas bind:this={canvasEl} class="gl" class:ready></canvas>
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
		pointer-events: none;
		opacity: 0;
		transition: opacity 0.8s ease;
	}

	.gl.ready {
		opacity: 1;
	}

	@media (prefers-color-scheme: dark) {
		.scene-wrap {
			background:
				radial-gradient(58% 48% at 72% 16%, rgb(255 184 102 / 0.1), transparent 68%),
				radial-gradient(72% 62% at 16% 0%, rgb(58 98 148 / 0.16), transparent 72%);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.gl {
			transition: none;
		}
	}
</style>
