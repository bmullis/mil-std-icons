# Core Architecture, Package Layout, and v0.1 Scope

We are building MIL-STD Icons under the `@mil-std-icons/*` npm scope as a focused pnpm workspace monorepo (`packages/core`, `packages/react`, and private `apps/playground`), dual-licensed under `MIT OR Apache-2.0`. In v0.1 we will render MIL-STD-2525D/E and APP-6D/E 20-digit **SIDC** codes and Cursor on Target (**CoT Type**) inputs through a zero-dependency, pure-ESM, strict TypeScript SVG descriptor/AST pipeline with dual-mode theming and a Core Tactical Pack of 7 symbol sets plus CoT non-atom tactical markers.

## Key Decisions

1. **Workspace & package boundaries (`@mil-std-icons/*`):**
   - `packages/core` (`@mil-std-icons/core`): zero runtime dependencies, pure ESM, `strict: true` TypeScript, exporting modular subpaths for `@mil-std-icons/core/sets/*`, `@mil-std-icons/core/cot`, and `@mil-std-icons/core/maplibre`.
   - `packages/react` (`@mil-std-icons/react`): thin, SSR-safe React wrapper (`<TacSymbol />`, `<CotSymbol />`) with `react` as a `peerDependency`, keeping framework concerns out of `@mil-std-icons/core`.
   - `apps/playground` (private): local Vite symbol catalog, SIDC composer, theme switcher, and MapLibre GL smoke demo used for manual inspection and Playwright visual verification.
2. **Core Tactical Pack v0.1 symbol scope & graceful fallback:**
   - v0.1 ships 7 symbol sets — `01` Air, `02` Air Missile, `10` Land Unit, `15` Land Equipment, `20` Land Installations, `30` Sea Surface, and `35` Sea Subsurface — covering ~100–150 curated high-frequency operational and TAK icons, alongside CoT non-atom tactical markers (such as emergency alerts `b-a-o-tbl` and waypoints/pins `b-m-p-*`).
   - Full 20-digit SIDC parsing, validation, and building covers all Standard Identity affiliation frames (Friend, Hostile, Neutral, Unknown, Assumed Friend, Suspect, Pending, plus Exercise/Joker/Faker variants), Status indicators, HQ/Task Force/Feint-Dummy indicators, and Echelon/Mobility amplifiers.
   - Any syntactically valid 20-digit SIDC whose entity icon is not yet implemented renders a graceful frame-only fallback (with accurate affiliation frame, status, and amplifiers) rather than failing or throwing.
3. **20-digit SIDC + CoT in v0.1; 15-character 2525C deferred to v0.2:**
   - v0.1 natively supports 20-digit MIL-STD-2525D/E & APP-6D/E SIDCs and CoT type strings. Legacy 15-character MIL-STD-2525C normalization is explicitly deferred to v0.2 so the v0.1 type system and icon tables stay clean and unambiguous.
4. **Programmatic SVG AST rendering & dual-mode theming:**
   - Symbols are composed as typed, immutable SVG descriptor/AST nodes and serialized via an XSS-safe string serializer (or rendered directly into React elements) without string-concatenated HTML templates or DOM parser dependencies.
   - Four built-in themes ship in v0.1: Standard MIL-STD, Low-Light TOC (NVG-friendly), High-Contrast, and Monochrome.
   - Theming supports two modes: **resolved token colors inline by default** (so standalone `<img>` tags, Canvas draws, and MapLibre `map.addImage()` work without external stylesheets) and an **opt-in CSS custom property mode** for live DOM and React theming.
5. **Rusty TAK integration seam:**
   - `@mil-std-icons/core/cot` provides a first-class CoT Type ↔ 20-digit SIDC bridge and a `renderCotSymbol(cotType, options)` entry point so Rusty TAK can render both CoT atom events and non-atom tactical markers through a single predictable seam.
6. **Dual licensing (`MIT OR Apache-2.0`):**
   - All packages and documentation are dual-licensed under `MIT OR Apache-2.0` ([LICENSE-MIT](../../LICENSE-MIT), [LICENSE-APACHE](../../LICENSE-APACHE)) to match Rusty TAK and allow frictionless adoption in both commercial and open-source tactical web stacks.

## Considered Options

- **Single package with subpath exports vs. focused pnpm workspace monorepo:** A single package avoids multi-package release mechanics, but forces React peer-dependency metadata and playground devDependencies onto the root package manifest and complicates adding Vue, Svelte, or Solid adapters later. A 2-package monorepo plus private `apps/playground` isolates `@mil-std-icons/core` as strictly zero-dependency while keeping workspace overhead minimal.
- **Full MIL-STD-2525D/E catalog in v0.1 vs. Core Tactical Pack with graceful fallback:** Implementing all ~2,500+ entities (including Space, Control Measures, Activities, and Cyberspace) before shipping v0.1 would delay feedback on the parser, renderer, theming, and Rusty TAK integration by months. Shipping 7 core tactical sets plus graceful frame-only fallback delivers immediate operational value while proving the modular subpath architecture.
- **Static `.svg` asset files vs. programmatic pure-TS SVG AST:** Raw `.svg` files require bundler-specific loaders, complicate dynamic theme/stroke/amplifier composition, and risk XSS or malformed XML when interpolating labels. Programmatic typed SVG descriptors work identically in browsers, SSR/Node, Web Workers, and MapLibre image rasterizers with full tree-shaking per symbol set.
- **CSS custom properties only vs. dual-mode theming:** CSS custom properties alone break whenever an SVG is serialized into a `data:` URI or `Blob` for `<img>`, `<canvas>`, or MapLibre `map.addImage()`, because standalone SVG images cannot inherit page stylesheets. Resolving theme tokens inline by default and offering CSS custom properties as an opt-in mode covers both WebGL map textures and live reactive DOM UIs.
- **Include 15-character MIL-STD-2525C in v0.1 vs. defer to v0.2:** Supporting legacy 15-character SIDCs introduces lossy/ambiguous mapping tables and extra edge cases across affiliation and modifier fields. Deferring it to a dedicated v0.2 normalizer keeps the v0.1 SIDC engine spec-pure.

## Consequences

- **Tree-shaking discipline is mandatory:** `@mil-std-icons/core/sets/*` subpath exports must remain side-effect free (`"sideEffects": false`) so consumers importing only Land Unit (`10`) and Air (`01`) never bundle unused symbol sets.
- **Strict renderer boundaries:** `@mil-std-icons/core` cannot import browser-only globals (`window`, `document`) at module evaluation time so SSR and Node test runners work seamlessly; browser rasterization lives exclusively under `@mil-std-icons/core/maplibre`.
- **Two published npm packages to version together:** `@mil-std-icons/core` and `@mil-std-icons/react` will stay lockstep-versioned during `0.x` releases to prevent peer/core API drift.
- **Unimplemented entities degrade gracefully:** Consumers passing valid 20-digit SIDCs outside the v0.1 ~100–150 curated icons receive a valid framed symbol rather than an error, while metadata flags indicate fallback rendering for telemetry or visual inspection.
