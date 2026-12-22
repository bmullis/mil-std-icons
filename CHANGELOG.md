# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed

- **Breaking (`v0.3.0`) — Severed `@mil-std-icons/core/maplibre` → `@mil-std-icons/core/cot` static coupling:** Removed `CotSymbolInput` (`{ cotType }`) from `MapLibreSymbolInput` and `sidcOptions` from `MapLibreRasterizeOptions` so consumers importing `@mil-std-icons/core/maplibre` no longer silently bundle CoT mapping/marker tables or all 11 symbol sets (`sets/all`). Callers rendering CoT types for MapLibre should pass `renderCotSymbol(cotType, { themeMode: 'resolved', ... })` (or a scoped `createCotRenderer(...)` result) directly as a `PreRenderedSymbolInput`.
- **Breaking (`v0.3.0`) — Narrowed Root `@mil-std-icons/core` Renderer Exports:** Collapsed `renderSymbol` and non-atom CoT `renderTacticalMarker` onto a single internal SVG render envelope (`packages/core/src/renderer/envelope.ts`) and pruned internal optical/validator/low-level renderer helpers (`applyOpticalSizingToTokens`, `assertValidDetailLevel`, `assertValidOpticalSizing`, `resolveOptical*`, raw curve/cap/threshold constants, `composeExteriorFeatures`, `resolveFrameContour`, `renderFrameNodes`, `measureSvgNodesBounds`, etc.) from the root entrypoint. High-level public APIs (`renderSymbol`, `createRenderer`, `computeOpticalSizing`, `buildFrameGeometry`, `CONSTRUCTION_OCTAGON`, `FRAME_SAFE_ZONE`, and their public TypeScript interfaces) remain exported.
- **Canonical SIDC Input Resolution & Derived React Props:** Unified `string | ParsedSidc` input validation across `renderSymbol`, `sidcToCot`, and `describeSidc`, derived `@mil-std-icons/react`'s `SymbolComponentBaseProps` directly from `@mil-std-icons/core`'s `RenderSymbolOptions`, and routed `<TacSymbol />` and `<CotSymbol />` through a single internal option-splitting helper.
- **Single-Source Parametric Frame Model (`packages/core/src/renderer/frame-model.ts`):** Consolidated frame SVG path generation, bounding boxes, attachment anchors, Space caps (`y = 53`), Activities corner ticks, Land Installation bars, and analytical `FrameContour` / `ConstructionOctagon` solvers into a single parametric source of truth behind one canonical `(BattleDimension, AffiliationPaletteKey)` dispatch table in `buildFrameGeometry`, removing the duplicated `contours.ts` coordinate tables and dispatch switches with exact numerical and SVG parity.

### Added

- **Scoped, Tree-Shakeable `createCotRenderer` (`@mil-std-icons/core/cot`):** Added `createCotRenderer(defaults?)` (returning `CotSymbolRenderer`, mirroring `createRenderer`) with zero static reference to `allSymbolSets`, enabling consumers bundling a subset of symbol sets (such as `[landUnitSymbolSet]`) to completely tree-shake out unused symbol sets while keeping `renderCotSymbol()` as the zero-config 11-set convenience entrypoint.
- **Aligned `describeSidc(input, { sets, registry, entityNameResolver })` (`@mil-std-icons/core`):** Extended `describeSidc` to accept `{ sets, registry }` matching `renderSymbol`'s option shape while preserving standalone built-in entity resolution when omitted, routing `renderSymbol` through the unified description seam without pulling `sidc/entities.ts` into tree-shaken renderer bundles.

## [0.2.0] - 2026-12-21

Architecture and scope recorded in [ADR-0003](docs/adr/0003-v02-legacy-and-extended-symbol-sets.md).

### Added

- **Legacy 15-Character MIL-STD-2525C Converter (`@mil-std-icons/core/legacy`):** Opt-in, side-effect-free `isSidc15`, `sidc15To20`, and `normalizeSidc` converting legacy 15-character 2525C codes into validated 20-digit MIL-STD-2525D/E & APP-6D/E SIDCs with structured lossy-field diagnostics (dropped Country Code / Order of Battle, approximate entity mappings, coding scheme fallbacks) while remaining 100% tree-shaken out of consumers that do not import `/legacy` (Ticket `011`).
- **Extended Frame Geometry & Unframed Point Control Measure Engine:** Analytical `FrameContour` and renderer support for Space (`05`) capped open-bottom arches with top-cap clearances, Activities (`40`) ground frames with MIL-STD top-corner ticks, Cyberspace (`60`) ground frames, and unframed Point Control Measures (`25`) with affiliation fills/strokes, dark-map halos (`data-layer="control-measure-halo"`), Planned/Anticipated dashed styles, automatic `opticalSizing` (`20px–64px`), `detail` LOD, and custom per-entity geospatial anchors (`'bottom-tip'` / `'center'`) flowing into `computeMapLibreIconOffset()` (Ticket `012`).
- **4 New Tree-Shakeable Symbol Sets & `@mil-std-icons/core/sets/all` Barrel:** Expanded catalog from 7 sets (140 entities, 103 modifiers) to **11 sets (224 curated entities, 138 Sector 1/2 modifiers)** while keeping `@mil-std-icons/core/sets/core` strictly backwards-compatible at 7 sets (Tickets `013`–`014`):
  - `@mil-std-icons/core/sets/space` (`05` Space — 17 curated entities, 13 Sector 1/2 modifiers)
  - `@mil-std-icons/core/sets/control-measures` (`25` Point Control Measures — 35 unframed point tactical graphics with explicit `'bottom-tip'` / `'center'` geospatial anchors)
  - `@mil-std-icons/core/sets/activities` (`40` Activities — 18 curated entities, 12 Sector 1/2 modifiers)
  - `@mil-std-icons/core/sets/cyberspace` (`60` Cyberspace — 14 curated entities, 10 Sector 1/2 modifiers)
  - `@mil-std-icons/core/sets/all` (`allSymbolSets` exporting all 11 sets)
- **Extended Cursor on Target (CoT) Bridge (`@mil-std-icons/core/cot`):** Bidirectional `cotToSidc` / `sidcToCot` and `renderCotSymbol` mappings for Space (`a-*-P-*`), Point Control Measures (`a-*-G-G-*`), Activities (`a-*-O-*`), and Cyberspace (`a-*-C-*` / `a-*-G-U-C-Y-*`) without regressing v0.1 markers or tree-shaking (Ticket `014`).
- **Playground v0.2 Upgrade & Expanded Playwright E2E Verification:** Added 15-character MIL-STD-2525C auto-normalization with structured lossy-field diagnostics banner and one-click Apply in the Composer, 11-set filtering across the 236-item Symbol Catalog and 31-specimen Multi-Scale Readability Lab, and unframed Point Control Measure (`25`) + extended-set markers in the offline MapLibre GL smoke demo with verified `'bottom-tip'` vs. `'center'` anchor offsets (Ticket `015`).

## [0.1.0] - 2026-12-20

### Added

- **20-Digit SIDC Engine (`@mil-std-icons/core`):** Full MIL-STD-2525D/E and APP-6D/E 20-digit SIDC parsing (`parseSidc`), validation (`validateSidc`), construction (`buildSidc`), and human-readable ARIA label generation (`describeSidc`) covering all Context, Standard Identity (including Exercise, Joker, and Faker), Symbol Set, Status, HQ/Task Force/Dummy, Amplifier, Entity Code, and Modifier fields.
- **XSS-Safe SVG AST Renderer & Affiliation Frames:** Pure-TypeScript, zero-dependency, pure-ESM SVG AST builder and XML serializer rendering all Standard Identity affiliation frames, Status operational condition bars and Destroyed cross-outs, HQ/Task Force/Feint-Dummy marks, Context badges, Echelon/Mobility/Towed-Array exterior amplifiers, and graceful frame-only fallback symbols.
- **Frame-Aware Geometry & MIL-STD Construction Octagon:** Analytical inner frame contours (`nw`/`ne`/`se`/`sw`/`top`/`bottom`/`left`/`right`, `xSpan`, `ySpan`, `containsPoint`), deterministic `<clipPath>` containment for full-frame icons, and the 8-vertex MIL-STD Construction Octagon ([ADR-0002](docs/adr/0002-frame-aware-geometry-and-optical-sizing.md)).
- **Automatic Optical Sizing & Opt-In Detail LOD:** Default-on `opticalSizing: true` smooth non-linear stroke, halo, and typography compensation below `64px` (converging identically to `1.0×` MIL-STD proportions at `64px+`) paired with opt-in `detail: 'full' | 'auto' | 'compact'` (default `'full'`) across Core, CoT, MapLibre, and React while preserving full ARIA labels.
- **4 Dual-Mode Built-In Themes:** `standard`, `low-light`, `high-contrast`, and `monochrome` palettes supporting both `themeMode: 'resolved'` (concrete inline colors for `<img>`, Canvas, and WebGL textures) and `themeMode: 'css-vars'` (live `--msi-*` CSS custom properties).
- **7 Tree-Shakeable Core Tactical Pack Symbol Sets (`@mil-std-icons/core/sets/*`):** 140 curated entities and 103 Sector 1/2 modifiers across `01` Air, `02` Air Missile, `10` Land Unit, `15` Land Equipment, `20` Land Installations, `30` Sea Surface, and `35` Sea Subsurface, plus the `@mil-std-icons/core/sets/core` barrel with `"sideEffects": false` isolation.
- **Cursor on Target (CoT) Bridge & 12 Tactical Markers (`@mil-std-icons/core/cot`):** `parseCotType`, `cotToSidc`, `sidcToCot`, and `renderCotSymbol` supporting both CoT atom entities (`a-*`) and 12 non-atom tactical markers (`b-a-o-tbl`, `b-m-p-*`, etc.) across all themes.
- **MapLibre GL Helper (`@mil-std-icons/core/maplibre`):** Zero-dependency DPR-aware rasterization (`renderSymbolToImage`, `renderSymbolToImageData`, `svgToDataUri`), anchor offset calculation (`computeMapLibreIconOffset`), and `addMilStdImage` registration helper.
- **SSR-Safe React Components (`@mil-std-icons/react`):** `<TacSymbol />` and `<CotSymbol />` rendered directly from the typed SVG AST (no `dangerouslySetInnerHTML`), with `react >= 18` peer dependency, ARIA accessibility, ref forwarding, and `idPrefix` clip-path scoping.
- **Interactive Playground & Automated Verification:** Offline-capable Vite playground (`apps/playground`) with symbol catalog, SIDC/CoT composer, 4-theme & surface switcher, Multi-Scale Readability Lab (`20px–64px`), MapLibre GL smoke demo, and Vitest + Playwright visual/contrast E2E test suites.
- **Open-Source & npm Release Infrastructure:** Dual licensing (`MIT OR Apache-2.0`), community health files (`CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`), GitHub issue/PR templates, npm release workflow (`.github/workflows/release.yml`), and release playbook (`docs/releasing.md`).

[Unreleased]: https://github.com/bmullis/mil-std-icons/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/bmullis/mil-std-icons/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/bmullis/mil-std-icons/releases/tag/v0.1.0
