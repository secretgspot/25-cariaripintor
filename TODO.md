# TODO

House hero review (2026-12-01). Everything below is optional; nothing here is
a known bug. IDs are stable so we can say "do I1, I2" and know what it means.

Status: `[ ]` open · `[~]` in progress · `[x]` done

---

## 1. Refactor — no behaviour change

- [x] **R1 — Theme table instead of 26 hand-written pairs**
      `src/lib/houseScene.js:21` (`LIGHT`/`DARK`), `:981` (color declarations),
      `:1011` (`applyTheme`). Collapse the three parallel lists into one palette
      pair plus two helpers. **S–M / low risk**
- [x] **R2 — Hoist mutable state to the top of `createHouseScene`**
      `let disposed` is declared ~900 lines below the functions that read it.
      One runtime-state block near the top so declaration order can never bite.
      **S / none**
- [x] **R3 — Delete dead mesh metadata**
      `userData.paintable` (`:526`), `glass.userData.solid` (`:573`),
      `rail.userData.solid` (`:692`) are written and never read. Remove them and
      the now-unused `paint` box option. **S / low**
- [x] **R4 — Remove two no-op indirections**
      `roofSlab()` (`:533`) only returns an object; `BASE_RADIUS()` (`:960`) only
      returns `radius`. **S / none**
- [x] **R5 — `paintChunk()` is a constant**
      `:308` → `const PAINT_CHUNK = /* glsl */ \`…\``. **S / none**
- [x] **R6 — Declaration order in the material section**
      `makePaintMaterial` uses `recipes` before it is declared. Move `recipes`
      and `track` above the factory. **S / none**
- [x] **R7 — `progress` / `tickProgress` are the same number twice**
      `src/components/House.svelte:26,31`. **S / none**
- [x] **R8 — Rename the `style` local to `band`**
      `src/components/House.svelte:27` (reads badly next to `style={…}`). **S / none**
- [x] **R9 — Split the scene host from the controls**
      `House.svelte` owns storage + lifecycle + UI. New `HouseCanvas.svelte`
      (canvas, wash, three import and sync effects); `House.svelte` keeps the
      deck. **M / low risk**

---

## 2. Improve — measurable wins

- [ ] **I1 — The rAF loop never idles (biggest win)**
      `houseScene.js:1157`. After the intro settles the scene re-renders an
      identical frame at 60 fps forever; with reduced motion *everything* is
      already static and it still renders. Render on demand and stop when
      nothing is converging. **M / low-medium**
- [ ] **I2 — Three `localStorage.setItem` per slider tick**
      `House.svelte:52`. Debounce to ~250 ms or persist on `change`. **S / none**
- [ ] **I3 — Stored value flashes the default on load**
      `House.svelte:39`. Keep the deck hidden until mounted/ready, or hydrate
      from the URL. **S–M**
- [ ] **I4 — No fallback when WebGL or the import fails** `House.svelte:86`.
      Hide/annotate the deck on failure; handle `webglcontextlost`. **S**
- [ ] **I5 — DPR sampled only once** `houseScene.js:258`. Recompute in
      `resize()` for zoom / monitor changes. **S**
- [ ] **I6 — `aria-live` on the readout spams screen readers** `House.svelte:141`.
      The slider already announces `aria-valuetext`. **S / a11y**
- [ ] **I7 — Touch targets under 44 px** `.reset` 24 px (`:317`), `.wheel` 28 px
      (`:458`). Add padded hit areas. **S / a11y**
- [ ] **I8 — Quality tiers for small screens** `houseScene.js:277`. Lower DPR
      cap / shadow map / skip one env map on phones. **M**
- [ ] **I9 — Redundant theme pass at startup** `houseScene.js:1069`.
      Read `prefers-color-scheme` once, apply once. **S**
- [ ] **I10 — Payload**: three.js chunk is 542.9 KB minified. Already lazy;
      consider idle-loading or a hardware threshold. **S–M**

---

## 3. Add — product value

- [ ] **A1 — Carry the design into the quote** ⭐
      Pass `area` + `wall` + `trim` into `Estimator` and `Contact` (shared
      `houseDesign.svelte.js`). Turns the hero into a funnel. **M / high value**
- [ ] **A2 — Shareable design link** (`#a=220&w=e8dcc8&t=ffffff`). Also solves
      I3. **S–M**
- [ ] **A3 — "Send this to us" snapshot**
      `canvas.toDataURL()` on a manual render → WhatsApp / mailto with the
      painted façade. **M / high value**
- [ ] **A4 — Finish selector** (Mate / Satinado / Texturizado) — the shader
      already has `uGloss` and `bumpScale`. **M**
- [ ] **A5 — Instrument interactions** GA4 events for area bands and colour
      picks. **S / medium value**
- [ ] **A6 — Tests** Vitest over `clampArea` + style bands (extract to a plain
      module), Playwright smoke that the canvas is non-blank. **S–M**
- [ ] **A7 — Reduced-motion freeze** — ship the reduced-motion half of I1 on
      its own if the full on-demand loop feels invasive. **S**

---

## Deliberately not doing

Presets / colour palettes, a "Paint All" button, drag-to-orbit, and an
instruction hint in the deck — all removed on purpose earlier.
