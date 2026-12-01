import * as THREE from 'three';

/**
 * Cariari Painter — "live paint reveal" hero.
 *
 * A procedural, fully code-built modern house. No model files, no bitmaps:
 * every texture is drawn into a canvas at runtime. The walls and trim are
 * patched `MeshStandardMaterial`s that mix a sun-faded base coat into the
 * chosen paint colour wherever the cursor has been (or where the repaint
 * wave has already passed), with a short-lived wet edge.
 *
 * Everything here is imperative on purpose: Svelte owns the controls, this
 * module owns WebGL. `createHouseScene()` returns a tiny API and a `dispose()`
 * that removes every listener, observer, geometry, material, texture and the
 * WebGL context itself.
 */

const SWEEP_SPEED = 0.82;
const SWEEP_MAX = 1.14;

const LIGHT = {
	hemiSky: '#dbe8fb',
	hemiGround: '#a89a83',
	hemi: 0.62,
	sun: '#fff2d8',
	sunI: 2.35,
	rim: '#ffd9a2',
	rimI: 1.1,
	fill: '#d8e6ff',
	fillI: 0.45,
	env: 1.05,
	exposure: 0.94,
	glassEmissive: '#dceaf3',
	glassEmissiveI: 0.46,
	glassColor: '#101a1f',
	shadow: 0.28,
	pad: '#dcd5c6',
	padOpacity: 0.45,
	roof: '#3e4448',
	stone: '#cfc8b8',
	drive: '#bdb7a9',
	plant: '#5f7f4c',
	trunk: '#5d4838',
	entry: 0.0
};

const DARK = {
	hemiSky: '#3d5c88',
	hemiGround: '#0b0c0f',
	hemi: 0.72,
	sun: '#bed3ff',
	sunI: 1.55,
	rim: '#ffc079',
	rimI: 2.1,
	fill: '#253f6b',
	fillI: 0.6,
	env: 0.5,
	exposure: 1.12,
	glassEmissive: '#ffb066',
	glassEmissiveI: 0.72,
	glassColor: '#0b1218',
	shadow: 0.55,
	pad: '#1a1f26',
	padOpacity: 0.7,
	roof: '#1c2024',
	stone: '#464c53',
	drive: '#2f353b',
	plant: '#496843',
	trunk: '#443830',
	entry: 1.0
};

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (x, a, b) => {
	const t = clamp((x - a) / (b - a), 0, 1);
	return t * t * (3 - 2 * t);
};
const damp = (current, target, lambda, dt) =>
	lerp(current, target, 1 - Math.exp(-lambda * dt));

function mulberry(seed) {
	let a = seed >>> 0;
	return () => {
		a += 0x6d2b79f5;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

function makeStuccoTexture(size = 384) {
	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = size;
	const ctx = canvas.getContext('2d');
	const rnd = mulberry(731);

	ctx.fillStyle = '#808080';
	ctx.fillRect(0, 0, size, size);

	// Broad, soft trowel blooms.
	for (let i = 0; i < 220; i++) {
		const x = rnd() * size;
		const y = rnd() * size;
		const r = 8 + rnd() * 46;
		const light = 108 + Math.floor(rnd() * 46);
		const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
		grad.addColorStop(0, `rgba(${light},${light},${light},${0.05 + rnd() * 0.06})`);
		grad.addColorStop(1, 'rgba(128,128,128,0)');
		ctx.fillStyle = grad;
		ctx.fillRect(x - r, y - r, r * 2, r * 2);
	}

	// Fine aggregate.
	for (let i = 0; i < 4800; i++) {
		const v = 104 + Math.floor(rnd() * 48);
		ctx.fillStyle = `rgba(${v},${v},${v},${0.08 + rnd() * 0.14})`;
		ctx.fillRect(rnd() * size, rnd() * size, 1, 1);
	}

	const tex = new THREE.CanvasTexture(canvas);
	tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
	tex.repeat.set(5, 5);
	tex.anisotropy = 4;
	return tex;
}

function makeRadialTexture(size = 256, stops = [[0, 1], [0.4, 0.82], [0.72, 0.26], [1, 0]]) {
	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = size;
	const ctx = canvas.getContext('2d');
	const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
	for (const [at, alpha] of stops) {
		g.addColorStop(at, `rgba(255,255,255,${alpha})`);
	}
	ctx.fillStyle = g;
	ctx.fillRect(0, 0, size, size);
	const tex = new THREE.CanvasTexture(canvas);
	tex.colorSpace = THREE.NoColorSpace;
	return tex;
}

function makeContactTexture(size = 256) {
	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = size;
	const ctx = canvas.getContext('2d');
	const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
	g.addColorStop(0, 'rgba(0,0,0,0.72)');
	g.addColorStop(0.48, 'rgba(0,0,0,0.42)');
	g.addColorStop(0.78, 'rgba(0,0,0,0.12)');
	g.addColorStop(1, 'rgba(0,0,0,0)');
	ctx.fillStyle = g;
	ctx.fillRect(0, 0, size, size);
	const tex = new THREE.CanvasTexture(canvas);
	tex.colorSpace = THREE.SRGBColorSpace;
	return tex;
}

function makeEnvironmentTexture(dark) {
	const canvas = document.createElement('canvas');
	canvas.width = 512;
	canvas.height = 256;
	const ctx = canvas.getContext('2d');
	const g = ctx.createLinearGradient(0, 0, 0, canvas.height);
	if (dark) {
		g.addColorStop(0, '#060a14');
		g.addColorStop(0.34, '#16233a');
		g.addColorStop(0.52, '#33415a');
		g.addColorStop(0.6, '#171a1d');
		g.addColorStop(1, '#050607');
	} else {
		g.addColorStop(0, '#bcd8ff');
		g.addColorStop(0.36, '#eaf2fb');
		g.addColorStop(0.52, '#fff4dd');
		g.addColorStop(0.6, '#cfc6b6');
		g.addColorStop(1, '#8f8779');
	}
	ctx.fillStyle = g;
	ctx.fillRect(0, 0, canvas.width, canvas.height);

	// A warm sun / moon blob gives glass and satin trim something to catch.
	const sx = canvas.width * 0.7;
	const sy = canvas.height * (dark ? 0.36 : 0.3);
	const warm = ctx.createRadialGradient(sx, sy, 0, sx, sy, dark ? 46 : 82);
	warm.addColorStop(0, dark ? 'rgba(255,221,176,0.95)' : 'rgba(255,255,255,1)');
	warm.addColorStop(0.22, dark ? 'rgba(255,196,126,0.5)' : 'rgba(255,244,214,0.9)');
	warm.addColorStop(1, 'rgba(255,255,255,0)');
	ctx.fillStyle = warm;
	ctx.fillRect(0, 0, canvas.width, canvas.height);

	const tex = new THREE.CanvasTexture(canvas);
	tex.mapping = THREE.EquirectangularReflectionMapping;
	tex.colorSpace = THREE.SRGBColorSpace;
	return tex;
}

/**
 * Glazing reads as a reflected sky: a bright horizon at the top of each pane
 * fading to a dark reveal at the sill, with one soft diagonal sheen across it.
 * Used as an emissive map so the windows keep their depth in every light.
 */
function makeGlassTexture() {
	const canvas = document.createElement('canvas');
	canvas.width = 64;
	canvas.height = 256;
	const ctx = canvas.getContext('2d');

	const sky = ctx.createLinearGradient(0, 0, 0, canvas.height);
	sky.addColorStop(0, '#f4fafd');
	sky.addColorStop(0.16, '#b6c8d3');
	sky.addColorStop(0.44, '#7c8f9b');
	sky.addColorStop(0.7, '#47575f');
	sky.addColorStop(1, '#37454d');
	ctx.fillStyle = sky;
	ctx.fillRect(0, 0, canvas.width, canvas.height);

	const sheen = ctx.createLinearGradient(0, canvas.height, canvas.width, 0);
	sheen.addColorStop(0, 'rgba(255,255,255,0)');
	sheen.addColorStop(0.4, 'rgba(255,255,255,0.04)');
	sheen.addColorStop(0.5, 'rgba(255,255,255,0.3)');
	sheen.addColorStop(0.6, 'rgba(255,255,255,0.04)');
	sheen.addColorStop(1, 'rgba(255,255,255,0)');
	ctx.fillStyle = sheen;
	ctx.fillRect(0, 0, canvas.width, canvas.height);

	const tex = new THREE.CanvasTexture(canvas);
	tex.colorSpace = THREE.SRGBColorSpace;
	return tex;
}

/**
 * @param {object} options
 * @param {HTMLCanvasElement} options.canvas
 * @param {HTMLElement} [options.host]
 * @param {() => void} [options.onReady]
 */
export function createHouseScene({
	canvas,
	host,
	initialWall = '#ffffff',
	initialTrim = '#ffffff',
	initialArea = 140,
	onReady
}) {
	const stage = host ?? canvas.parentElement;
	const reduced =
		typeof matchMedia === 'function' &&
		matchMedia('(prefers-reduced-motion: reduce)').matches;

	const renderer = new THREE.WebGLRenderer({
		canvas,
		antialias: true,
		alpha: true,
		powerPreference: 'high-performance'
	});
	renderer.setClearColor(0x000000, 0);
	renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
	renderer.outputColorSpace = THREE.SRGBColorSpace;
	renderer.toneMapping = THREE.ACESFilmicToneMapping;
	renderer.toneMappingExposure = LIGHT.exposure;
	renderer.shadowMap.enabled = true;
	renderer.shadowMap.type = THREE.PCFShadowMap;

	const scene = new THREE.Scene();
	const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 120);
	const target = new THREE.Vector3(0, 3.0, 0);

	// ---------------------------------------------------------------- lights
	const hemi = new THREE.HemisphereLight(0xffffff, 0x333333, 1);
	scene.add(hemi);

	const sun = new THREE.DirectionalLight(0xffffff, 2.5);
	sun.position.set(-14, 18, 10);
	sun.target.position.set(0, 2, 0);
	sun.castShadow = true;
	const shadowSize = window.matchMedia('(max-width: 768px)').matches ? 1024 : 2048;
	sun.shadow.mapSize.set(shadowSize, shadowSize);
	sun.shadow.bias = -0.00045;
	sun.shadow.normalBias = 0.026;
	sun.shadow.radius = 2.4;
	sun.shadow.camera.near = 1;
	sun.shadow.camera.far = 60;
	scene.add(sun, sun.target);

	const rim = new THREE.DirectionalLight(0xffd9a2, 1.2);
	rim.position.set(12, 7, -9);
	scene.add(rim);

	const fill = new THREE.DirectionalLight(0xdfeaff, 0.5);
	fill.position.set(4, 4, 14);
	scene.add(fill);

	const entryLight = new THREE.PointLight(0xffb066, 0, 8, 2);
	entryLight.position.set(0, 2.5, 4);
	scene.add(entryLight);

	// ------------------------------------------------------------ paint state
	const shared = {
		uSweep: { value: 1 },
		uSweepBounds: { value: new THREE.Vector2(-10, 10) },
		uEdgeGlow: { value: 0.3 }
	};

	let sweep = 1;
	let sweepTarget = 1;

	function paintChunk() {
		return `
			float sx = clamp((vPaintWorld.x - uSweepBounds.x) / max(uSweepBounds.y - uSweepBounds.x, 0.001), 0.0, 1.0);
			float front = uSweep;
			float reveal = 1.0 - smoothstep(front - 0.1, front + 0.005, sx);
			float wet = smoothstep(front - 0.13, front - 0.01, sx) * (1.0 - smoothstep(front - 0.01, front + 0.03, sx));
			wet *= smoothstep(0.02, 0.07, front) * (1.0 - smoothstep(0.97, 1.08, front));
		`;
	}

	function patchPaintMaterial(material) {
		material.onBeforeCompile = (shader) => {
			Object.assign(shader.uniforms, shared);
			shader.uniforms.uPaintColor = material.userData.paint.uPaintColor;
			shader.uniforms.uPaintPrev = material.userData.paint.uPaintPrev;
			shader.uniforms.uGloss = material.userData.paint.uGloss;

			shader.vertexShader = shader.vertexShader
				.replace(
					'#include <common>',
					`#include <common>
					varying vec3 vPaintWorld;`
				)
				.replace(
					'#include <begin_vertex>',
					`#include <begin_vertex>
					vPaintWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;`
				);

			shader.fragmentShader = shader.fragmentShader
				.replace(
					'#include <common>',
					`#include <common>
					uniform vec3 uPaintColor;
					uniform vec3 uPaintPrev;
					uniform float uSweep;
					uniform vec2 uSweepBounds;
					uniform float uEdgeGlow;
					uniform float uGloss;
					varying vec3 vPaintWorld;`
				)
				.replace(
					'#include <color_fragment>',
					`#include <color_fragment>
					${paintChunk()}
					vec3 coat = mix(uPaintPrev, uPaintColor, reveal);
					// Dust and rain streaks collect near grade.
					float grime = smoothstep(0.05, 2.1, vPaintWorld.y);
					diffuseColor.rgb = coat * mix(0.87, 1.0, grime);`
				)
				.replace(
					'#include <roughnessmap_fragment>',
					`#include <roughnessmap_fragment>
					roughnessFactor = mix(roughnessFactor, uGloss, reveal);
					roughnessFactor = mix(roughnessFactor, 0.1, wet);`
				)
				.replace(
					'#include <emissivemap_fragment>',
					`#include <emissivemap_fragment>
					totalEmissiveRadiance += wet * uEdgeGlow * vec3(1.0, 0.94, 0.82);`
				);
		};
	}

	function makePaintMaterial(kind, hex) {
		const uPaintColor = { value: new THREE.Color(hex) };
		const uPaintPrev = { value: new THREE.Color(hex) };
		const uGloss = { value: kind === 'trim' ? 0.36 : 0.32 };
		const material = new THREE.MeshStandardMaterial({
			color: 0xffffff,
			roughness: kind === 'trim' ? 0.45 : 0.82,
			metalness: kind === 'trim' ? 0.12 : 0.0,
			envMapIntensity: kind === 'trim' ? 1.25 : 0.85
		});
		material.userData.paint = { uPaintColor, uPaintPrev, uGloss, kind };
		material.customProgramCacheKey = () => `cariari-live-paint-v2-${kind}`;
		patchPaintMaterial(material);
		recipes.materials.add(material);
		return material;
	}

	// ---------------------------------------------------------------- recipes
	const recipes = { geometries: new Set(), materials: new Set(), textures: new Set() };
	const track = (tex) => {
		recipes.textures.add(tex);
		return tex;
	};

	const stuccoTex = track(makeStuccoTexture());
	const radialTex = track(makeRadialTexture());
	const contactTex = track(makeContactTexture());
	const glassTex = track(makeGlassTexture());

	const wallMat = makePaintMaterial('wall', '#ffffff');
	wallMat.bumpMap = stuccoTex;
	wallMat.bumpScale = 0.018;
	const trimMat = makePaintMaterial('trim', '#ffffff');

	const darkMat = new THREE.MeshStandardMaterial({
		color: 0x1b1f22,
		roughness: 0.55,
		metalness: 0.35
	});
	const roofMat = new THREE.MeshStandardMaterial({
		color: 0x4b4f52,
		roughness: 0.72,
		metalness: 0.08
	});
	const plinthMat = new THREE.MeshStandardMaterial({
		color: 0x24282b,
		roughness: 0.88,
		metalness: 0.02
	});
	const glassMat = new THREE.MeshStandardMaterial({
		color: 0x26343c,
		roughness: 0.055,
		metalness: 0.32,
		envMapIntensity: 4.2,
		emissiveMap: glassTex,
		emissive: 0xffbf78,
		emissiveIntensity: 0.01
	});
	const railGlassMat = new THREE.MeshStandardMaterial({
		color: 0xd8e6e8,
		roughness: 0.05,
		metalness: 0.0,
		transparent: true,
		opacity: 0.2,
		envMapIntensity: 2.8,
		depthWrite: false,
		side: THREE.DoubleSide
	});
	const goldMat = new THREE.MeshStandardMaterial({
		color: 0xb98b3f,
		roughness: 0.28,
		metalness: 0.9
	});
	const stoneMat = new THREE.MeshStandardMaterial({
		color: 0xd8d2c4,
		roughness: 0.9,
		metalness: 0
	});
	const driveMat = new THREE.MeshStandardMaterial({
		color: 0xc9c4b8,
		roughness: 0.95,
		metalness: 0
	});
	const plantMat = new THREE.MeshStandardMaterial({
		color: 0x6f8a58,
		roughness: 0.92,
		flatShading: true
	});
	const trunkMat = new THREE.MeshStandardMaterial({
		color: 0x6a5342,
		roughness: 0.95
	});
	const lampMat = new THREE.MeshStandardMaterial({
		color: 0x241d15,
		emissive: 0xffb066,
		emissiveIntensity: 0
	});
	const padMat = new THREE.MeshBasicMaterial({
		color: 0xdcd5c6,
		alphaMap: radialTex,
		transparent: true,
		opacity: 0.45,
		depthWrite: false,
		fog: false
	});
	const shadowCatcherMat = new THREE.ShadowMaterial({
		color: 0x000000,
		opacity: 0.4,
		transparent: true
	});
	const contactMat = new THREE.MeshBasicMaterial({
		map: contactTex,
		transparent: true,
		opacity: 0.5,
		depthWrite: false,
		color: 0x000000,
		fog: false
	});

	for (const material of [
		darkMat,
		roofMat,
		plinthMat,
		glassMat,
		railGlassMat,
		goldMat,
		stoneMat,
		driveMat,
		plantMat,
		trunkMat,
		lampMat,
		padMat,
		shadowCatcherMat,
		contactMat
	]) {
		recipes.materials.add(material);
	}

	// ------------------------------------------------------------------ house
	const unitBox = new THREE.BoxGeometry(1, 1, 1);
	recipes.geometries.add(unitBox);
	const house = new THREE.Group();
	scene.add(house);

	const setBox = (mesh, w, h, d, x, y, z) => {
		mesh.scale.set(Math.max(w, 0.0001), Math.max(h, 0.0001), Math.max(d, 0.0001));
		mesh.position.set(x, y, z);
	};

	function box(parent, material, w, h, d, x, y, z, opts = {}) {
		const mesh = new THREE.Mesh(unitBox, material);
		setBox(mesh, w, h, d, x, y, z);
		mesh.castShadow = opts.cast ?? true;
		mesh.receiveShadow = opts.receive ?? true;
		mesh.userData.paintable =
			opts.paint ?? (material === wallMat || material === trimMat);
		parent.add(mesh);
		return mesh;
	}

	// Roof sandwich: a painted fascia band with a dark cap above it.
	function roofSlab(parent, fascia, cap) {
		return { fascia, cap };
	}

	function makeRoofPair(parent) {
		const fascia = box(parent, trimMat, 1, 0.26, 1, 0, 0, 0, { paint: true });
		const cap = box(parent, roofMat, 1, 0.1, 1, 0, 0.17, 0, { paint: false });
		return roofSlab(parent, fascia, cap);
	}

	const plinth = box(house, plinthMat, 1, 0.22, 1, 0, 0.11, 0);
	const mainWall = box(house, wallMat, 1, 1, 1, 0, 0, 0, { paint: true });
	const mainRoof = makeRoofPair(house);

	// Garage / service wing on the left.
	const garage = box(house, wallMat, 1, 1, 1, 0, 0, 0, { paint: true });
	const garageRoof = makeRoofPair(house);

	// Upper storey is built at its own origin and scaled vertically so the
	// house genuinely grows from a one-storey casita into a two-storey home.
	const upper = new THREE.Group();
	house.add(upper);
	const upperWall = box(upper, wallMat, 1, 1, 1, 0, 0, 0, { paint: true });
	const upperRoof = makeRoofPair(upper);

	// ------------------------------------------------------------- window kit
	function makeWindow(width, height, { cols = 2, rows = 1, side = false } = {}) {
		const group = new THREE.Group();

		// The wall is solid, so the "reveal" is a shallow dark box laid over the
		// stucco. It reads as the shadowed depth of the opening.
		box(group, darkMat, width + 0.2, height + 0.2, 0.09, 0, 0, 0.005, {
			cast: false,
			paint: false
		});

		const glass = box(group, glassMat, width - 0.02, height - 0.02, 0.015, 0, 0, 0.058, {
			cast: false,
			paint: false
		});
		glass.userData.solid = true;

		// Slim anodised frame sits inside the painted surround.
		const inn = 0.055;
		const fz = 0.082;
		const inner = [
			[width, inn, 0.05, 0, height / 2 - inn / 2, fz],
			[width, inn, 0.05, 0, -height / 2 + inn / 2, fz],
			[inn, height - inn * 2, 0.05, -width / 2 + inn / 2, 0, fz],
			[inn, height - inn * 2, 0.05, width / 2 - inn / 2, 0, fz]
		];
		for (const [w, h, d, x, y, pz] of inner) {
			box(group, darkMat, w, h, d, x, y, pz, { cast: false, paint: false });
		}

		// Painted surround: the crisp architectural band around the opening.
		const band = 0.18;
		const depth = 0.11;
		const z = 0.1;
		const parts = [
			[width + band * 2, band, depth, 0, height / 2 + band / 2, z],
			[width + band * 2, band, depth, 0, -height / 2 - band / 2, z],
			[band, height, depth, -width / 2 - band / 2, 0, z],
			[band, height, depth, width / 2 + band / 2, 0, z]
		];
		for (const [w, h, d, x, y, pz] of parts) {
			box(group, trimMat, w, h, d, x, y, pz, { paint: true });
		}

		for (let i = 1; i < cols; i++) {
			const x = -width / 2 + (width / cols) * i;
			box(group, darkMat, 0.032, height - inn * 2, 0.045, x, 0, fz + 0.005, {
				cast: false,
				paint: false
			});
		}
		for (let i = 1; i < rows; i++) {
			const y = -height / 2 + (height / rows) * i;
			box(group, darkMat, width - inn * 2, 0.032, 0.045, 0, y, fz + 0.005, {
				cast: false,
				paint: false
			});
		}

		// Sill reads as a shadow line against the stucco.
		box(group, trimMat, width + band * 2 + 0.14, 0.08, 0.24, 0, -height / 2 - band - 0.04, z + 0.02, {
			paint: true
		});
		group.userData.side = side;
		return group;
	}

	const mainWindow = makeWindow(3.25, 1.92, { cols: 3 });
	house.add(mainWindow);
	const upperWindow = makeWindow(3.55, 2.15, { cols: 2 });
	upper.add(upperWindow);
	const upperSide = makeWindow(1.45, 1.65, { cols: 1, side: true });
	upper.add(upperSide);
	upperSide.rotation.y = Math.PI / 2;

	// Entry door: dark fluted leaf with a slim brass pull.
	const door = new THREE.Group();
	house.add(door);
	box(door, darkMat, 1.12, 2.32, 0.09, 0, 1.16, 0.03, { cast: false, paint: false });
	box(door, trimMat, 1.3, 2.44, 0.1, 0, 1.22, -0.01, { paint: true });
	for (let i = -2; i <= 2; i++) {
		box(door, darkMat, 0.025, 2.0, 0.03, i * 0.19, 1.12, 0.085, {
			cast: false,
			paint: false
		});
	}
	const pull = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.46, 10), goldMat);
	pull.position.set(0.38, 1.08, 0.11);
	pull.castShadow = true;
	door.add(pull);
	recipes.geometries.add(pull.geometry);

	// Paneled garage door, framed by a dark reveal so the white panels still
	// read against white stucco.
	const garageDoor = new THREE.Group();
	house.add(garageDoor);
	box(garageDoor, darkMat, 4.08, 2.36, 0.06, 0, 1.14, -0.035, {
		cast: false,
		paint: false
	});
	box(garageDoor, trimMat, 4, 2.28, 0.1, 0, 1.14, 0, { paint: true });
	for (let i = 0; i < 5; i++) {
		box(garageDoor, darkMat, 3.9, 0.035, 0.045, 0, 0.24 + i * 0.44, 0.065, {
			cast: false,
			paint: false
		});
	}
	box(garageDoor, darkMat, 0.045, 2.16, 0.05, 0, 1.14, 0.066, {
		cast: false,
		paint: false
	});

	// ------------------------------------------------------------- portico
	const canopy = box(house, trimMat, 3.05, 0.22, 2.34, 0, 2.72, 0, { paint: true });
	const canopyCap = box(house, roofMat, 3.12, 0.06, 2.42, 0, 2.86, 0, { paint: false });
	const postL = box(house, trimMat, 0.15, 2.62, 0.15, 0, 1.31, 0, { paint: true });
	const postR = box(house, trimMat, 0.15, 2.62, 0.15, 0, 1.31, 0, { paint: true });
	const stepA = box(house, stoneMat, 2.05, 0.14, 0.5, 0, 0.07, 0);
	const stepB = box(house, stoneMat, 2.25, 0.1, 0.5, 0, 0.05, 0);
	const stepC = box(house, stoneMat, 2.45, 0.06, 0.5, 0, 0.03, 0);
	const lampDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.035, 14), lampMat);
	lampDisc.rotation.x = Math.PI / 2;
	lampDisc.castShadow = false;
	house.add(lampDisc);
	recipes.geometries.add(lampDisc.geometry);

	// Glass balcony: slab + frameless-looking glass panels with slim posts.
	const balcony = new THREE.Group();
	upper.add(balcony);
	const balconySlab = box(balcony, trimMat, 1, 0.2, 1.72, 0, 0.1, 0.86, { paint: true });
	const balconyUnder = box(balcony, darkMat, 0.99, 0.08, 1.7, 0, -0.02, 0.86, {
		paint: false
	});
	const rail = box(balcony, railGlassMat, 1, 0.94, 0.03, 0, 0.7, 1.69, {
		cast: false,
		receive: false,
		paint: false
	});
	rail.userData.solid = true;
	const topRail = box(balcony, trimMat, 1, 0.06, 0.07, 0, 1.2, 1.69, { paint: true });
	const bottomRail = box(balcony, darkMat, 1, 0.045, 0.07, 0, 0.23, 1.69, {
		paint: false
	});
	const posts = [];
	for (const x of [-0.5, 0, 0.5]) {
		posts.push(box(balcony, darkMat, 0.035, 0.98, 0.035, x, 0.71, 1.69, { paint: false }));
	}

	// ------------------------------------------------------------- landscaping
	const pad = new THREE.Mesh(new THREE.CircleGeometry(1, 64), padMat);
	pad.rotation.x = -Math.PI / 2;
	pad.position.y = -0.035;
	pad.scale.set(20, 13, 1);
	pad.renderOrder = -2;
	scene.add(pad);
	recipes.geometries.add(pad.geometry);

	const shadowCatcher = new THREE.Mesh(new THREE.PlaneGeometry(44, 34), shadowCatcherMat);
	shadowCatcher.rotation.x = -Math.PI / 2;
	shadowCatcher.position.y = 0;
	shadowCatcher.receiveShadow = true;
	shadowCatcher.renderOrder = -1;
	scene.add(shadowCatcher);
	recipes.geometries.add(shadowCatcher.geometry);

	const contact = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), contactMat);
	contact.rotation.x = -Math.PI / 2;
	contact.position.y = 0.012;
	contact.renderOrder = 0;
	scene.add(contact);
	recipes.geometries.add(contact.geometry);

	const path = box(house, stoneMat, 1.5, 0.045, 3.6, 0, 0.02, 0, {
		cast: false,
		receive: true,
		paint: false
	});
	const drive = box(house, driveMat, 1, 0.04, 4.6, 0, 0.015, 0, {
		cast: false,
		receive: true,
		paint: false
	});

	function makePlanter() {
		const group = new THREE.Group();
		box(group, stoneMat, 1.45, 0.42, 1.45, 0, 0.21, 0, { paint: false });
		box(group, plinthMat, 1.28, 0.05, 1.28, 0, 0.44, 0, { paint: false });
		const rnd = mulberry(91);
		for (let i = 0; i < 5; i++) {
			const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.35 + rnd() * 0.18, 1), plantMat);
			mesh.position.set((rnd() - 0.5) * 0.85, 0.55 + rnd() * 0.28, (rnd() - 0.5) * 0.85);
			mesh.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
			mesh.castShadow = true;
			mesh.receiveShadow = true;
			group.add(mesh);
			recipes.geometries.add(mesh.geometry);
		}
		return group;
	}

	const planterL = makePlanter();
	const planterR = makePlanter();
	house.add(planterL, planterR);

	function makeTree(seed) {
		const group = new THREE.Group();
		const rnd = mulberry(seed);
		const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 2.4, 7), trunkMat);
		trunk.position.y = 1.2;
		trunk.castShadow = true;
		group.add(trunk);
		recipes.geometries.add(trunk.geometry);
		for (let i = 0; i < 4; i++) {
			const r = 0.7 + rnd() * 0.45;
			const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), plantMat);
			blob.position.set((rnd() - 0.5) * 1.1, 2.3 + rnd() * 0.8, (rnd() - 0.5) * 1.1);
			blob.scale.y = 0.82;
			blob.castShadow = true;
			blob.receiveShadow = true;
			group.add(blob);
			recipes.geometries.add(blob.geometry);
		}
		return group;
	}

	const treeA = makeTree(13);
	const treeB = makeTree(47);
	house.add(treeA, treeB);

	const cypressA = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.34, 2.5, 7), plantMat);
	cypressA.position.y = 1.25;
	cypressA.castShadow = true;
	const cypressB = cypressA.clone();
	cypressB.position.y = 1.25;
	house.add(cypressA, cypressB);
	recipes.geometries.add(cypressA.geometry);

	// -------------------------------------------------------------- layout
	let currentT = clamp((Number(initialArea) - 10) / 490, 0, 1);
	let targetT = currentT;
	let houseWidth = 12;
	let houseHeight = 6.6;
	let lastShadowSpan = -1;

	function applyLayout(t) {
		const w = lerp(7.4, 13.8, t);
		const d = lerp(5.8, 8.2, t);
		const h1 = 3.02;
		const garageT = smoothstep(t, 0.3, 0.82);
		const gw = 4.3 * garageT;
		const gh = 2.72;
		const gd = d * 0.76;
		const blockX = gw * 0.5;
		const totalW = w + gw;
		const front = d / 2;
		const upperT = smoothstep(t, 0.22, 0.6);
		const upW = w * lerp(0.84, 0.95, upperT);
		const upD = d * 0.84;
		const upH = 2.86;
		const balconyT = smoothstep(t, 0.48, 0.78);
		const entryX = blockX - w * 0.12;
		const garageX = blockX - w / 2 - gw / 2 + 0.02;

		houseWidth = totalW;
		houseHeight = h1 + 0.38 + (upH + 0.44) * upperT;

		setBox(plinth, totalW + 1.2, 0.22, d + 1.15, 0, 0.11, 0);
		setBox(mainWall, w, h1, d, blockX, h1 / 2, 0);
		// Parapet: a painted rim standing above a recessed dark roof deck.
		setBox(mainRoof.fascia, w + 0.62, 0.46, d + 0.62, blockX, h1 + 0.23, 0);
		setBox(mainRoof.cap, w + 0.18, 0.08, d + 0.18, blockX, h1 + 0.33, 0);

		garage.visible = garageT > 0.015;
		garageRoof.fascia.visible = garageRoof.cap.visible = garage.visible;
		setBox(garage, gw, gh, gd, garageX, gh / 2, front - gd / 2);
		setBox(garageRoof.fascia, gw + 0.52, 0.4, gd + 0.52, garageX, gh + 0.2, front - gd / 2);
		setBox(garageRoof.cap, gw + 0.16, 0.08, gd + 0.16, garageX, gh + 0.28, front - gd / 2);

		upper.visible = upperT > 0.012;
		upper.position.set(blockX - 0.1, h1 + 0.38, -0.42);
		upper.scale.y = Math.max(upperT, 0.0001);
		setBox(upperWall, upW, upH, upD, 0, upH / 2, 0);
		setBox(upperRoof.fascia, upW + 0.54, 0.44, upD + 0.54, 0, upH + 0.22, 0);
		setBox(upperRoof.cap, upW + 0.16, 0.08, upD + 0.16, 0, upH + 0.31, 0);

		// Ground-floor glazing, door and portico.
		const winX = blockX + Math.min(w * 0.3, w / 2 - 2.0);
		mainWindow.position.set(winX, 1.72, front + 0.02);
		door.position.set(entryX, 0.02, front + 0.01);
		canopy.position.set(entryX, 2.72, front + 0.55);
		canopyCap.position.set(entryX, 2.86, front + 0.58);
		postL.position.set(entryX - 1.22, 1.31, front + 1.46);
		postR.position.set(entryX + 1.22, 1.31, front + 1.46);
		lampDisc.position.set(entryX, 2.58, front + 1.3);
		entryLight.position.set(entryX, 2.35, front + 1.1);
		stepA.position.set(entryX, 0.16, front + 0.5);
		stepB.position.set(entryX, 0.1, front + 0.92);
		stepC.position.set(entryX, 0.05, front + 1.34);

		// Upper storey glazing and balcony.
		upperWindow.position.set(-upW * 0.12, 1.22, upD / 2 + 0.03);
		upperSide.position.set(upW / 2 + 0.04, 1.5, 0.6);
		balcony.visible = balconyT > 0.015;
		balcony.position.set(0, 0.02, upD / 2 - 0.02);
		balcony.scale.set(upW * 0.63, 1, Math.max(balconyT, 0.0001));

		// Garage door slides into existence once the wing has real width.
		garageDoor.visible = garageT > 0.5;
		garageDoor.position.set(garageX, 0.04, front + 0.045);
		garageDoor.scale.x = Math.max(0.0001, (gw - 0.62) / 4);

		// Landscaping follows the footprint.
		path.position.set(entryX, 0.026, front + 2.0);
		drive.visible = garageT > 0.04;
		drive.position.set(garageX, 0.02, front + 2.35);
		drive.scale.set(Math.max(0.0001, gw + 0.3), 0.04, 4.6);
		planterR.position.set(blockX + w / 2 + 0.72, 0, front + 0.45);
		planterL.position.set(garageX - gw / 2 - 0.78, 0, front + 0.45);
		treeA.position.set(blockX + w / 2 + 2.6, 0, -d / 2 - 1.7);
		treeB.position.set(-w / 2 + blockX - gw - 2.4, 0, -d / 2 - 1.6);
		cypressA.position.set(blockX + w / 2 + 1.35, 1.25, -d / 2 - 2.5);
		cypressB.position.set(-w / 2 + blockX - gw - 1.25, 1.25, -d / 2 - 2.4);

		pad.scale.set(totalW * 0.92, totalW * 0.62, 1);
		contact.scale.set(totalW * 1.2, d * 1.15, 1);
		contact.position.z = 0.3;

		shared.uSweepBounds.value.set(-totalW / 2 - 0.8, totalW / 2 + 0.8);

		// Shadow frustum tracks the footprint (kept tight for crisp contact).
		const span = Math.max(15, totalW / 2 + 6.5);
		if (Math.abs(span - lastShadowSpan) > 0.25) {
			lastShadowSpan = span;
			const sc = sun.shadow.camera;
			sc.left = -span;
			sc.right = span;
			sc.top = span;
			sc.bottom = -span;
			sc.updateProjectionMatrix();
		}

		target.x = (blockX - w / 2 - gw + (blockX + w / 2)) * 0.5;
		target.y = houseHeight * 0.5;
		fitBox.minX = blockX - w / 2 - gw - 0.35;
		fitBox.maxX = blockX + w / 2 + 0.35;
		fitBox.top = houseHeight + 0.04;
		fitBox.back = -d / 2 - 0.4;
		fitBox.front = front + 1.9;
		syncFitPoints();
		fitCamera();
	}

	// ---------------------------------------------------------------- camera
	const baseYaw = 0.32;
	const baseElev = 0.115;
	let radius = 20.5;
	let cover = 1;

	const fitPoints = Array.from({ length: 8 }, () => new THREE.Vector3());
	const fitPoint = new THREE.Vector3();
	const fitBox = { minX: -6, maxX: 6, top: 3.4, back: -3, front: 4 };

	function syncFitPoints() {
		const { minX, maxX, top, back, front } = fitBox;
		let i = 0;
		for (const x of [minX, maxX]) {
			for (const y of [0, top]) {
				for (const z of [back, front]) fitPoints[i++].set(x, y, z);
			}
		}
	}

	function fitCamera() {
		const aspect = camera.aspect || 1;
		camera.fov = aspect >= 1.9 ? 30 : aspect >= 1.3 ? 33 : 40;
		const halfTan = Math.tan((camera.fov * Math.PI) / 360);
		const w = Math.max(1, width);
		const h = Math.max(1, height);

		// Architectural shift lens: the frame is lifted instead of the camera
		// being tilted, so the verticals stay parallel and the house clears the
		// wordmark below.
		const lift = aspect >= 1.3 ? 0.12 : 0.05;
		camera.setViewOffset(w, h, 0, Math.round(h * lift), w, h);
		camera.updateProjectionMatrix();

		radius =
			Math.max(houseHeight / 1.04, houseWidth / 1.54 / aspect) / (2 * halfTan) / cover;

		// Perspective grows the near corner, so refine against the real projected
		// bounds instead of trusting the naive footprint.
		for (let i = 0; i < 3; i++) {
			placeCamera();
			let maxX = 0;
			let top = -9;
			let bottom = 9;
			for (const point of fitPoints) {
				const p = fitPoint.copy(point).project(camera);
				maxX = Math.max(maxX, Math.abs(p.x));
				top = Math.max(top, p.y);
				bottom = Math.min(bottom, p.y);
			}
			const k = Math.max(maxX / 0.84, (top - bottom) / 1.16);
			radius *= k;
		}
	}

	const pointer = { x: 0, y: 0 };
	const rig = { yaw: 0, pitch: 0 };
	const BASE_RADIUS = () => radius;

	function placeCamera() {
		const yaw = baseYaw + rig.yaw;
		const elev = baseElev + rig.pitch;
		const r = BASE_RADIUS();
		camera.position.set(
			target.x + Math.sin(yaw) * Math.cos(elev) * r,
			target.y + Math.sin(elev) * r,
			target.z + Math.cos(yaw) * Math.cos(elev) * r
		);
		camera.lookAt(target);
	}

	// --------------------------------------------------------------- theme
	let themeTarget = 0;
	let themeValue = 0;
	let envDark = null;
	let envLight = null;
	let environmentDark = null;

	const lightSky = new THREE.Color(LIGHT.hemiSky);
	const lightGround = new THREE.Color(LIGHT.hemiGround);
	const lightSun = new THREE.Color(LIGHT.sun);
	const lightRim = new THREE.Color(LIGHT.rim);
	const lightFill = new THREE.Color(LIGHT.fill);
	const lightGlass = new THREE.Color(LIGHT.glassColor);
	const lightEmissive = new THREE.Color(LIGHT.glassEmissive);
	const lightPad = new THREE.Color(LIGHT.pad);
	const lightRoof = new THREE.Color(LIGHT.roof);
	const lightStone = new THREE.Color(LIGHT.stone);
	const lightDrive = new THREE.Color(LIGHT.drive);
	const lightPlant = new THREE.Color(LIGHT.plant);
	const lightTrunk = new THREE.Color(LIGHT.trunk);

	const darkSky = new THREE.Color(DARK.hemiSky);
	const darkGround = new THREE.Color(DARK.hemiGround);
	const darkSun = new THREE.Color(DARK.sun);
	const darkRim = new THREE.Color(DARK.rim);
	const darkFill = new THREE.Color(DARK.fill);
	const darkGlass = new THREE.Color(DARK.glassColor);
	const darkEmissive = new THREE.Color(DARK.glassEmissive);
	const darkPad = new THREE.Color(DARK.pad);
	const darkRoof = new THREE.Color(DARK.roof);
	const darkStone = new THREE.Color(DARK.stone);
	const darkDrive = new THREE.Color(DARK.drive);
	const darkPlant = new THREE.Color(DARK.plant);
	const darkTrunk = new THREE.Color(DARK.trunk);

	const scratch = new THREE.Color();

	function applyTheme(k) {
		hemi.color.copy(lightSky).lerp(darkSky, k);
		hemi.groundColor.copy(lightGround).lerp(darkGround, k);
		hemi.intensity = lerp(LIGHT.hemi, DARK.hemi, k);

		sun.color.copy(lightSun).lerp(darkSun, k);
		sun.intensity = lerp(LIGHT.sunI, DARK.sunI, k);
		rim.color.copy(lightRim).lerp(darkRim, k);
		rim.intensity = lerp(LIGHT.rimI, DARK.rimI, k);
		fill.color.copy(lightFill).lerp(darkFill, k);
		fill.intensity = lerp(LIGHT.fillI, DARK.fillI, k);

		renderer.toneMappingExposure = lerp(LIGHT.exposure, DARK.exposure, k);
		scene.environmentIntensity = lerp(LIGHT.env, DARK.env, k);

		glassMat.color.copy(lightGlass).lerp(darkGlass, k);
		glassMat.emissive.copy(lightEmissive).lerp(darkEmissive, k);
		glassMat.emissiveIntensity = lerp(LIGHT.glassEmissiveI, DARK.glassEmissiveI, k);
		lampMat.emissiveIntensity = k * 1.6;
		entryLight.intensity = k * 3.2;

		padMat.color.copy(lightPad).lerp(darkPad, k);
		padMat.opacity = lerp(LIGHT.padOpacity, DARK.padOpacity, k);
		shadowCatcherMat.opacity = lerp(LIGHT.shadow, DARK.shadow, k);
		contactMat.opacity = lerp(0.42, 0.62, k);

		roofMat.color.copy(lightRoof).lerp(darkRoof, k);
		stoneMat.color.copy(lightStone).lerp(darkStone, k);
		driveMat.color.copy(lightDrive).lerp(darkDrive, k);
		plantMat.color.copy(lightPlant).lerp(darkPlant, k);
		trunkMat.color.copy(lightTrunk).lerp(darkTrunk, k);
		scratch.copy(lightStone).lerp(darkStone, k);
		plinthMat.color.copy(scratch).multiplyScalar(0.26);

		// Roof should stay a touch darker than the trim in both modes.
		roofMat.roughness = lerp(0.72, 0.65, k);
	}

	// -------------------------------------------------------------- env maps
	const pmrem = new THREE.PMREMGenerator(renderer);
	pmrem.compileEquirectangularShader();

	function buildEnv(dark) {
		const tex = makeEnvironmentTexture(dark);
		const rt = pmrem.fromEquirectangular(tex);
		tex.dispose();
		return rt;
	}

	envLight = buildEnv(false);
	envDark = buildEnv(true);

	function applyEnvironment(dark) {
		if (environmentDark === dark) return;
		environmentDark = dark;
		scene.environment = dark ? envDark.texture : envLight.texture;
	}

	applyEnvironment(
		typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches
	);
	applyTheme(0);

	// ------------------------------------------------------------- listeners
	// The camera leans toward the cursor across the whole hero, including over
	// the wordmark and the controls.
	const onWindowMove = (event) => {
		pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
		pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
	};

	const onPointerLeave = () => {
		pointer.x = 0;
		pointer.y = 0;
	};

	window.addEventListener('pointermove', onWindowMove, { passive: true });
	window.addEventListener('blur', onPointerLeave);
	document.addEventListener('pointerleave', onPointerLeave, { passive: true });

	const media =
		typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null;
	const onThemeChange = (event) => {
		themeTarget = event.matches ? 1 : 0;
		applyEnvironment(event.matches);
	};
	media?.addEventListener?.('change', onThemeChange);
	if (media?.matches) themeTarget = 1;
	themeValue = themeTarget;
	applyTheme(themeValue);
	applyEnvironment(themeTarget > 0.5);

	// --------------------------------------------------------- sizing / loop
	let width = 0;
	let height = 0;

	function resize() {
		const rect = stage.getBoundingClientRect();
		const w = Math.max(1, Math.round(rect.width));
		const h = Math.max(1, Math.round(rect.height));
		if (w === width && h === height) return;
		width = w;
		height = h;
		renderer.setSize(w, h, false);
		camera.aspect = w / h;
		camera.updateProjectionMatrix();
		fitCamera();
		placeCamera();
		if (!running) renderOnce();
	}

	function renderOnce() {
		if (!width || !height) return;
		renderer.render(scene, camera);
		if (!ready) {
			ready = true;
			onReady?.();
		}
	}

	const resizeObserver = new ResizeObserver(resize);
	resizeObserver.observe(stage);

	let visible = true;
	let running = false;
	let raf = 0;
	let last = performance.now();
	let ready = false;
	let intro = reduced ? 1 : 0;

	const intersectionObserver = new IntersectionObserver(
		(entries) => {
			visible = entries.some((entry) => entry.isIntersecting);
			if (visible && !document.hidden) start();
			else stop();
		},
		{ threshold: 0.01 }
	);
	intersectionObserver.observe(stage);

	function onVisibility() {
		if (document.hidden) stop();
		else if (visible) start();
	}
	document.addEventListener('visibilitychange', onVisibility);

	function step(dt) {
		// Camera parallax: damped spring, never more than ±6° yaw / ±3° pitch.
		if (!reduced) {
			const targetYaw = pointer.x * 0.1047;
			const targetPitch = -pointer.y * 0.0524;
			rig.yaw = damp(rig.yaw, targetYaw, 4.2, dt);
			rig.pitch = damp(rig.pitch, targetPitch, 4.2, dt);
		}

		// Area morph.
		if (Math.abs(targetT - currentT) > 0.0004) {
			currentT = damp(currentT, targetT, 4.5, dt);
			if (Math.abs(targetT - currentT) < 0.0004) currentT = targetT;
			applyLayout(currentT);
		}

		// Intro settle (one deliberate reveal, skipped for reduced motion).
		if (intro < 1) {
			intro = Math.min(1, intro + dt / 1.15);
			const e = 1 - Math.pow(1 - intro, 3);
			house.scale.setScalar(0.955 + 0.045 * e);
			house.position.y = (1 - e) * 0.16;
			cover = lerp(1.025, 1, e);
			fitCamera();
		}

		// Paint wave.
		if (sweep !== sweepTarget) {
			sweep = Math.min(sweepTarget, sweep + SWEEP_SPEED * dt);
			shared.uSweep.value = sweep;
		}

		// Theme crossfade.
		if (Math.abs(themeValue - themeTarget) > 0.0005) {
			themeValue = damp(themeValue, themeTarget, 7, dt);
			applyTheme(themeValue);
		}

		placeCamera();
	}

	function frame(now) {
		raf = 0;
		if (!running || disposed) return;
		if (!visible || document.hidden) {
			running = false;
			return;
		}
		const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
		last = now;
		step(dt);
		renderer.render(scene, camera);
		if (!ready) {
			ready = true;
			onReady?.();
		}
		raf = requestAnimationFrame(frame);
	}

	function start() {
		if (running || disposed) return;
		running = true;
		last = performance.now();
		raf = requestAnimationFrame(frame);
	}

	function stop() {
		running = false;
		if (raf) cancelAnimationFrame(raf);
		raf = 0;
	}

	// ---------------------------------------------------------------- public
	function setArea(area) {
		const next = clamp((Number(area) - 10) / 490, 0, 1);
		if (!Number.isFinite(next)) return;
		targetT = next;
		if (reduced) {
			currentT = next;
			applyLayout(currentT);
		}
	}

	function repaint(material, hex) {
		if (!/^#[0-9a-f]{6}$/i.test(hex ?? '')) return;
		const u = material.userData.paint;
		if (u.uPaintColor.value.getHexString() === hex.slice(1).toLowerCase()) return;
		// Keep the outgoing colour under the wave, then sweep the new one in.
		u.uPaintPrev.value.copy(u.uPaintColor.value);
		u.uPaintColor.value.set(hex);
		sweep = 0;
		sweepTarget = SWEEP_MAX;
		shared.uSweep.value = reduced ? SWEEP_MAX : 0;
		if (reduced) {
			sweep = SWEEP_MAX;
			sweepTarget = SWEEP_MAX;
		}
	}

	function setWallColor(hex) {
		repaint(wallMat, hex);
	}

	function setTrimColor(hex) {
		repaint(trimMat, hex);
	}

	const api = {
		setArea,
		setWallColor,
		setTrimColor,
		dispose
	};

	let disposed = false;
	if (/^#[0-9a-f]{6}$/i.test(initialWall ?? '')) {
		wallMat.userData.paint.uPaintColor.value.set(initialWall);
		wallMat.userData.paint.uPaintPrev.value.set(initialWall);
	}
	if (/^#[0-9a-f]{6}$/i.test(initialTrim ?? '')) {
		trimMat.userData.paint.uPaintColor.value.set(initialTrim);
		trimMat.userData.paint.uPaintPrev.value.set(initialTrim);
	}
	applyLayout(currentT);
	placeCamera();
	resize();

	const startTimer = window.setTimeout(() => {
		if (!disposed && visible && !document.hidden) start();
	}, 30);

	function dispose() {
		if (disposed) return;
		disposed = true;
		clearTimeout(startTimer);
		stop();
		resizeObserver.disconnect();
		intersectionObserver.disconnect();
		document.removeEventListener('visibilitychange', onVisibility);
		media?.removeEventListener?.('change', onThemeChange);
		window.removeEventListener('pointermove', onWindowMove);
		window.removeEventListener('blur', onPointerLeave);
		document.removeEventListener('pointerleave', onPointerLeave);

		envLight?.dispose();
		envDark?.dispose();
		pmrem.dispose();

		for (const geometry of recipes.geometries) geometry.dispose();
		for (const material of recipes.materials) material.dispose();
		for (const texture of recipes.textures) texture.dispose();

		renderer.dispose();
		renderer.forceContextLoss();
	}

	return api;
}

export default createHouseScene;
