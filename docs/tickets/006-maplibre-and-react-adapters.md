# Ticket 006: MapLibre GL Helper and React Component Wrapper

- **Triage Label:** `ready-for-agent` (see [triage labels](../agents/triage-labels.md))
- **Dependencies:** [Ticket 003](003-svg-renderer-frames-themes.md), [Ticket 005](005-cot-bridge-and-markers.md), [ADR-0001](../adr/0001-architecture.md)

## Goal

Deliver the MapLibre GL rasterization/registration adapter at `@mil-std-icons/core/maplibre` and the thin, SSR-safe React component package at `@mil-std-icons/react` (`<TacSymbol />` and `<CotSymbol />`).

## Scope

- `@mil-std-icons/core/maplibre`:
  - DPR-aware rasterization utilities converting rendered SVG symbols into `HTMLImageElement` and `ImageData` (`{ width, height, data }`) using resolved inline theme tokens (ensuring symbols render identically on WebGL canvases without external CSS).
  - MapLibre-compatible registration helper (`addMilStdImage(map, id, input, options)` / `registerSymbolImage`) using minimal structural typing for the MapLibre `map.addImage` / `map.hasImage` contract so `@mil-std-icons/core` keeps **zero runtime dependencies** (no dependency on `maplibre-gl`).
  - Automatic pixel-ratio scaling (`pixelRatio` option defaulting to `window.devicePixelRatio` when available) and clean anchor metadata so MapLibre `icon-offset` / `icon-anchor` aligns symbols accurately on tactical coordinates.
  - Safe module import in SSR/Node environments (browser APIs accessed only inside rasterization functions, never at top-level import time).
- `@mil-std-icons/react`:
  - `<TacSymbol sidc="..." theme="..." mode="..." size={...} sets={...} ... />` rendering crisp inline SVG directly from the `@mil-std-icons/core` SVG AST (avoiding `dangerouslySetInnerHTML`).
  - `<CotSymbol cotType="..." theme="..." mode="..." size={...} sets={...} ... />` wrapping `renderCotSymbol` with the same clean React ergonomics.
  - Built-in accessibility: `role="img"`, generated `aria-label` (with prop override), `<title>` element option, and explicit `width`/`height` attributes to prevent layout shift (CLS).
  - Full SSR compatibility (`react-dom/server` `renderToStaticMarkup` / `renderToString` tested in Node with zero hydration mismatches or browser-global errors).
  - Supports both `resolved` and `css-vars` theme modes, forwarded standard SVG props (`className`, `style`, `data-*`), and React `ref` forwarding.

## Non-Goals

- Bundling `maplibre-gl` or `react` inside `@mil-std-icons/core`.
- Vue, Svelte, or Solid component wrappers (deferred to v0.2+).
- Building the interactive catalog UI (covered by Ticket 007).

## Observable Completion Criteria

- `@mil-std-icons/core/maplibre` builds cleanly with zero added dependencies in `packages/core/package.json` and can be imported in Node/SSR without throwing.
- Unit tests verify MapLibre helper argument handling (`pixelRatio`, `hasImage` skip/overwrite behavior, structural `addImage` invocation, resolved-mode enforcement for Canvas/WebGL).
- `@mil-std-icons/react` exports `<TacSymbol />` and `<CotSymbol />` with strict TypeScript prop types and `react` declared only under `peerDependencies`.
- Unit tests verify `renderToStaticMarkup` output for both `<TacSymbol />` and `<CotSymbol />`, confirming `role="img"`, deterministic `aria-label`, explicit dimensions, no `dangerouslySetInnerHTML`, and support for all 4 themes in both `resolved` and `css-vars` modes.
- `pnpm typecheck`, `pnpm build`, and `pnpm test` pass across both packages.
