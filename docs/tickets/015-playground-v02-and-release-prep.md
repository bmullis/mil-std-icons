# Ticket 015: Playground v0.2 Upgrade, Playwright E2E Expansion, and v0.2.0 Docs Prep

- **Triage Label:** `ready-for-agent` (see [triage labels](../agents/triage-labels.md))
- **Dependencies:** [Ticket 011](011-legacy-2525c-converter.md), [Ticket 012](012-extended-frame-geometry.md), [Ticket 013](013-space-activities-cyberspace-sets.md), [Ticket 014](014-control-measures-and-extended-cot.md), [ADR-0003](../adr/0003-v02-legacy-and-extended-symbol-sets.md)

## Goal

Upgrade `apps/playground` to showcase all v0.2 capabilities — legacy 15-character MIL-STD-2525C auto-normalization in the Composer, the 4 new **Symbol Sets** (`05` Space, `25` Control Measures, `40` Activities, `60` Cyberspace) across Catalog and Readability Lab, and unframed Control Measure markers in the MapLibre GL smoke demo — expand the Playwright visual/contrast E2E suite, and prepare `README.md` / `CHANGELOG.md` for `v0.2.0` without bumping `package.json` versions or publishing yet.

## Scope

- **Composer 15-character SIDC auto-normalization (`apps/playground/src/components/SymbolComposer.tsx`):**
  - Integrate `isSidc15` and `normalizeSidc` from `@mil-std-icons/core/legacy` into the SIDC input field so pasting or typing a legacy 15-character MIL-STD-2525C string automatically converts and previews the resulting 20-digit **SIDC**.
  - Render a clear, accessible auto-normalization banner displaying the source 15-char string, normalized 20-digit **SIDC**, any structured lossy-field diagnostics (e.g., dropped Country Code / Order of Battle or approximate Function ID mapping), and a one-click action to apply the normalized 20-digit SIDC into the interactive field controls.
  - Add quick-load 15-character MIL-STD-2525C presets alongside 20-digit and CoT presets.
- **Catalog & Readability Lab 4 new symbol-set filters (`apps/playground/src/catalog-data.ts`, `SymbolCatalog.tsx`, `ReadabilityLab.tsx`):**
  - Switch playground rendering/catalog sets from `coreSymbolSets` to `allSymbolSets` (`@mil-std-icons/core/sets/all`).
  - Add filter pills and entity counts for `05` Space, `25` Control Measures, `40` Activities, and `60` Cyberspace in the Symbol Catalog alongside the 7 Core Tactical Pack sets and CoT Tactical Markers.
  - Expand the Multi-Scale Readability Lab (`20px`, `24px`, `32px`, `48px`, `64px`) with representative specimens from Space (`05`), Point Control Measures (`25`), Activities (`40`), and Cyberspace (`60`) plus symbol-set filter pills to inspect `opticalSizing`, `detail` LOD, and light/dark/low-light contrast across all 11 sets.
- **MapLibre GL smoke demo with Control Measures (`apps/playground/src/components/MapLibreDemo.tsx`):**
  - Add representative unframed Point Control Measures (`25` — e.g., Checkpoint, Landing Zone, Target Reference Point, Medevac Point) plus Space/Activities/Cyberspace markers to the offline-safe MapLibre GL smoke demo using `addMilStdImage` and `computeMapLibreIconOffset()`, verifying custom `'bottom-tip'` vs. `'center'` anchor alignment and dark-map halos.
- **Playwright E2E expansion (`e2e/playground.spec.ts`):**
  - Verify legacy 15-character MIL-STD-2525C input renders the auto-normalization banner, displays structured lossy-field diagnostics when applicable, and produces a valid non-empty SVG symbol.
  - Verify filtering and rendering across all 11 symbol sets in Catalog and Readability Lab (non-zero bounding boxes, zero clipped child geometry outside `viewBox`, valid `role="img"` / `aria-label`, and light/dark/low-light/high-contrast/monochrome contrast checks).
  - Verify MapLibre GL smoke canvas mounts and registers the new Control Measure and extended markers with zero console or uncaught page errors.
- **v0.2.0 Documentation & Changelog Preparation:**
  - Update [`README.md`](../../README.md), [`packages/core/README.md`](../../packages/core/README.md), and [`packages/react/README.md`](../../packages/react/README.md) with the v0.2 subpath table (`@mil-std-icons/core/legacy`, `sets/space`, `sets/control-measures`, `sets/activities`, `sets/cyberspace`, `sets/all`), updated entity/modifier totals, legacy 2525C normalization snippet, and Control Measures usage example.
  - Add a draft `## [0.2.0] - Unreleased` (or `## [Unreleased]`) section to [`CHANGELOG.md`](../../CHANGELOG.md) summarizing all v0.2 additions and referencing [ADR-0003](../adr/0003-v02-legacy-and-extended-symbol-sets.md).
  - Update footer metadata in `apps/playground/src/App.tsx` to reflect the 11-set v0.2 catalog.

## Non-Goals

- Bumping `version` in `packages/core/package.json` or `packages/react/package.json`, creating a git tag, or publishing to npm (handled in the dedicated release cut step following [docs/releasing.md](../releasing.md)).
- Adding Vue, Svelte, or Solid adapter packages (deferred to v0.3+).

## Observable Completion Criteria

- Pasting a 15-character MIL-STD-2525C code into the Playground Composer renders the normalized 20-digit symbol, shows the auto-normalization banner with structured lossy-field diagnostics, and lets the user apply the 20-digit code in one click.
- Playground Catalog and Readability Lab display filter pills and live interactive previews for all 11 symbol sets (`01`, `02`, `05`, `10`, `15`, `20`, `25`, `30`, `35`, `40`, `60`) plus CoT Tactical Markers across all 4 built-in themes and light/dark surfaces.
- Offline MapLibre GL smoke demo registers and renders Control Measure (`25`) markers with exact anchor alignment alongside extended set markers with zero WebGL or console errors.
- `README.md`, `packages/core/README.md`, `packages/react/README.md`, and `CHANGELOG.md` document all v0.2 subpaths and capabilities accurately while `package.json` versions remain untouched at `0.1.0`.
- `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm build`, `pnpm test`, and `pnpm test:e2e` pass cleanly with zero console or page errors.
