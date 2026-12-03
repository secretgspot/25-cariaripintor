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

- [x] **I1 — The rAF loop never idles (biggest win)**
      Render on demand: the loop stops once the intro, morph, sweep, theme and
      pointer spring have all settled, and `start()` wakes it from pointer,
      resize, colour, area and theme changes. Idle rAF: **51 per 2 s → 0**.
- [x] **I2 — Three `localStorage.setItem` per slider tick**
      Writes are debounced 250 ms from an effect cleanup. Verified during a drag:
      storage still held the old value at +80 ms and the new one at +480 ms.
- [x] **I3 — Stored value flashes the default on load**
      The deck ships with `.boot` (opacity 0 + no pointer events) and is revealed
      once the storage read lands, so the server defaults never paint first.
- [x] **I4 — No fallback when WebGL or the import fails**
      `failed` is now a bindable prop: import/scene errors and `webglcontextlost`
      leave the CSS backdrop in place and hide the colour pickers that would do
      nothing. Restore goes through `webglcontextrestored`.
- [x] **I5 — DPR sampled only once**
      `resize()` re-reads `devicePixelRatio` and calls `setPixelRatio` when it
      changes (zoom / monitor switch).
- [x] **I6 — `aria-live` on the readout spams screen readers**
      Removed; the slider's `aria-valuetext` already announces area + band.
- [x] **I7 — Touch targets under 44 px**
      `.reset` gets a 44 px `::before` hit area; the colour input is inset −8 px
      (44 px) while the visual wheel stays 28 px. `touch-action: manipulation`.
- [x] **I8 — Quality tiers for small screens**
      Phones: DPR cap 1.5 (desktop 2) and 1024 px shadow map (desktop 2048).
      Environment maps are now built on first use, so the unused mode is skipped.
- [x] **I9 — Redundant theme pass at startup**
      `prefers-color-scheme` is read once and applied in a single pass.
- [x] **I10 — Payload**: three.js chunk is 542.9 KB minified. Already lazy;
      now also skipped entirely on 2-core / ≤ 2 GB devices (the CSS backdrop
      remains). Safari exposes no `deviceMemory`, so it keeps the scene.

---

## 3. Add — product value

- [x] **A1 — Carry the design into the quote** ⭐
      Pass `area` + `wall` + `trim` into `Estimator` and `Contact` (shared
      `houseDesign.svelte.js`). Turns the hero into a funnel. **M / high value**
- [x] **A2 — Shareable design link** (`#a=220&w=e8dcc8&t=ffffff`). Also solves
      I3. **S–M**
      Only the reader ships now: a `#a=…&w=…&t=…` URL hydrates the design, the
      address bar is never rewritten (gtag wraps `history.replaceState`, which
      trips Kit's dev-only `history_api_conflict` warning). The copy-link button
      was removed with the rest of the share UI.
- [ ] **A3 — "Send this to us" snapshot** — dropped on request: a copy/share
      button made no sense for this page. The scene no longer exposes
      `snapshot()` and the canvas is never read back.
- [ ] **A4 — Finish selector** — dropped: the deck now holds six palette
      swatches plus reset in one row, and three finish chips of the same size do
      not fit on that line at any deck width. The shader keeps its single
      satin profile.
- [x] **A5 — Instrument interactions** GA4 events for area bands and colour
      picks. **S / medium value**
- [ ] **A6 — Tests** — skipped on purpose: no test suite in this project.
- [x] **A7 — Reduced-motion freeze** — shipped with I1: the loop runs a single
      frame and never schedules another. **S**

---

## Launch audit — 2026-12-02

Full pass: Svelte autofixer (12/12 components clean), production build, axe at
320/390/1440 in light and dark, keyboard order, WebKit, locale SSR + switch, and
the contact action end to end.

- [x] `robots.txt` + `sitemap.xml`; canonical, OG, Twitter and JSON-LD all point
      at `https://25-cariaripintor.vercel.app` (single source: `src/lib/site.js`
      and `src/app.html`)
- [x] Paraglide strategy is `['cookie', 'baseLocale']`, so crawlers and
      first-time visitors get Spanish; English stays opt-in via the cookie
- [x] `<main>` landmark (`display: contents`, grids untouched); Process heading
      restored as `sr-only` so `aria-labelledby` resolves
- [x] Contrast: `--txt-tertiary` 42 % light / 66 % dark, new `--txt-footer` for
      the navy contact + footer text — axe reports 0 violations
- [x] Visible `:focus-visible` ring on the Send button
- [x] Duplicate `id="a"` gradients renamed (Intro seal, Footer house)
- [x] `logo_alt` and the two flag `aria-label`s localized (es + en)
- [x] Honeypot (`company`) + 2 s time-trap in `+page.server.js`; subject line
      strips CR/LF
- [x] Light/dark `theme-color`, `og:image:alt`, 180 px apple-touch-icon
- [x] ~8 MB of unused assets removed; dead `Mission Script` `@font-face` and
      unused `src/lib/utils.js` deleted; header paths are root-absolute
- [x] `project.inlang/cache` untracked and ignored
- [ ] GA4 consent gating — deliberately not implemented: needs a cookie/consent
      decision from the owner, not a silent code change

---

## Deliberately not doing

A "Paint All" button, drag-to-orbit, and an instruction hint in the deck — all
removed on purpose earlier. Palette presets are in (the deck's swatch row).
