# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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

[0.1.0]: https://github.com/bmullis/mil-std-icons/releases/tag/v0.1.0
