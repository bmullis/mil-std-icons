# Ticket 007: Interactive Playground and Playwright Visual/Contrast Verification

- **Triage Label:** `ready-for-agent` (see [triage labels](../agents/triage-labels.md))
- **Dependencies:** [Ticket 004](004-core-symbol-sets.md), [Ticket 005](005-cot-bridge-and-markers.md), [Ticket 006](006-maplibre-and-react-adapters.md), [ADR-0001](../adr/0001-architecture.md)

## Goal

Build the private `apps/playground` Vite web app for browsing, composing, and inspecting all v0.1 symbols across themes and MapLibre GL, backed by an automated Playwright visual, contrast, and smoke test suite.

## Scope

- Interactive Vite + React catalog in `apps/playground`:
  - **Symbol Catalog:** Searchable, filterable grid covering all 7 Core Tactical Pack **Symbol Sets** (~100–150 curated icons) and non-atom CoT **Tactical Markers**, showing rendered icon, canonical name, 20-digit **SIDC**, and **CoT Type** (where applicable).
  - **SIDC & CoT Composer:** Interactive controls for **Context**, **Standard Identity**, **Symbol Set**, **Status**, **HQ/Task Force/Dummy**, **Amplifier** (echelon/mobility), **Entity Code**, and raw **SIDC** / **CoT Type** input with live validation feedback, generated ARIA label preview, and copyable SVG / SIDC output.
  - **Theme & Surface Switcher:** Toggle between all 4 built-in **Themes** (`standard`, `low-light`, `high-contrast`, `monochrome`), `resolved` vs `css-vars` modes, and light / dark charcoal TOC map backgrounds to verify legibility.
  - **MapLibre GL Smoke Demo:** Interactive MapLibre GL map (using an offline-safe local/blank vector style so tests work without external tile network access) rendering friendly, hostile, neutral, unknown, and non-atom CoT markers via `@mil-std-icons/core/maplibre`.
- Automated Playwright test suite:
  - Renders representative symbols across all 7 symbol sets, all affiliation frames, status/HQ/TF/echelon/mobility amplifiers, fallback symbols, and non-atom CoT markers in a real Chromium browser.
  - Verifies zero console errors, zero page errors, non-zero SVG bounding boxes, valid ARIA attributes (`role="img"`, non-empty `aria-label`), and no clipped child geometry outside SVG viewBoxes.
  - Verifies dark, light, and low-light TOC theme contrast and visual rendering checks (capturing deterministic screenshots / snapshot checks across themes).
  - Verifies MapLibre GL smoke canvas mounts cleanly and registers symbol images via `@mil-std-icons/core/maplibre` without WebGL/image-decode errors.
- Wire Playwright smoke verification into CI (`.github/workflows/ci.yml`) or a documented `pnpm test:e2e` script.

## Non-Goals

- Hosting or deploying the playground to a public production domain.
- Requiring external API keys or live internet map tiles to run Playwright checks.

## Observable Completion Criteria

- `pnpm --filter playground build` produces a clean static Vite bundle with zero TypeScript or bundler errors.
- Playground UI displays searchable catalog entries for all 7 Core Tactical Pack symbol sets and CoT non-atom markers, interactive SIDC/CoT composer, 4-theme + light/dark surface toggle, and an offline-capable MapLibre GL smoke map.
- `pnpm test:e2e` (Playwright) executes headless Chromium against the playground, passing SVG rendering, bounding-box/clipping, ARIA accessibility, light/dark/low-light contrast, and MapLibre/React smoke assertions with zero console or uncaught errors.
- CI workflow runs the full suite (`typecheck`, `lint`, `build`, unit tests, and Playwright checks) cleanly.
