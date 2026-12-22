# MIL-STD Icons

**A zero-dependency TypeScript and SVG tactical symbology library for MIL-STD-2525D/E, APP-6D/E, legacy MIL-STD-2525C normalization, and Cursor on Target (CoT).**

Built for modern browsers, React and SSR web frameworks, and WebGL map engines such as MapLibre GL.

[![CI](https://github.com/bmullis/mil-std-icons/actions/workflows/ci.yml/badge.svg)](https://github.com/bmullis/mil-std-icons/actions/workflows/ci.yml)
[![npm: @mil-std-icons/core](https://img.shields.io/npm/v/%40mil-std-icons%2Fcore?label=%40mil-std-icons%2Fcore)](https://www.npmjs.com/package/@mil-std-icons/core)
[![npm: @mil-std-icons/react](https://img.shields.io/npm/v/%40mil-std-icons%2Freact?label=%40mil-std-icons%2Freact)](https://www.npmjs.com/package/@mil-std-icons/react)
[![License: MIT OR Apache-2.0](https://img.shields.io/badge/license-MIT%20OR%20Apache--2.0-blue.svg)](LICENSE-MIT)
![TypeScript: strict](https://img.shields.io/badge/TypeScript-strict-3178C6.svg)
![Dependencies: 0](https://img.shields.io/badge/dependencies-0-brightgreen.svg)
![Module: Pure ESM](https://img.shields.io/badge/module-pure%20ESM-yellow.svg)

## Why MIL-STD Icons

- **Standards-grounded 20-digit SIDC engine + ARIA accessibility:** Full parsing, validation, building, and human-readable `aria-label` / `<title>` generation for MIL-STD-2525D/E & APP-6D/E 20-digit SIDCs across all Standard Identity frames (Friend, Hostile, Neutral, Unknown, Assumed Friend, Suspect, Pending, plus Exercise/Joker/Faker variants), Space capped arches, Activities top-corner ticks, unframed Point Control Measures, Status bars, HQ/Task Force/Dummy indicators, and Echelon/Mobility amplifiers — with graceful frame-only fallback for unimplemented entity codes.
- **Tree-shakeable 11-set symbology catalog:** Analytical inner frame contour attachment (`nw`/`ne`/`se`/`sw` chords + `<clipPath>` containment) for full-frame entities and an 8-vertex Construction Octagon across **224 curated entities** and **138 Sector 1/2 modifiers** in **11 tree-shakeable symbol sets** (`~22 KB` gzip / `~72 KB` min for `land-unit` alone, `~27 KB` gzip / `~88 KB` min for the 7-set `sets/core` barrel, and `~32 KB` gzip / `~107 KB` min for all 11 sets via `sets/all`).
- **Opt-in legacy 15-character MIL-STD-2525C converter (`@mil-std-icons/core/legacy`):** Side-effect-free `isSidc15`, `sidc15To20`, and `normalizeSidc` convert legacy 15-character 2525C codes into validated 20-digit SIDCs with structured lossy-field diagnostics (dropped Country Code / Order of Battle, approximate entity mappings) while adding zero bytes when unused.
- **Unframed Point Control Measures (`25`) with exact geospatial anchors:** 35 unframed point tactical graphics (`Checkpoint`, `Landing Zone`, `Target Reference Point`, `Casualty Collection Point`, etc.) with affiliation strokes/fills, crisp dark-map halos, Planned/Anticipated dashed styles, and per-entity `'bottom-tip'` or `'center'` anchors that flow directly into `computeMapLibreIconOffset()`.
- **Automatic small-scale Optical Sizing + opt-in Detail LOD:** Enabled by default (`opticalSizing: true`), smooth non-linear stroke, halo, and typography compensation keeps `20px–36px` map markers crisp while converging to exact `1.0×` MIL-STD proportions at `64px+`. Pair with opt-in `detail: 'full' | 'auto' | 'compact'` (default `'full'`) for dense map views without ever degrading generated ARIA descriptions.
- **4 built-in dual-mode themes:** `standard`, `low-light` (TOC / night-friendly), `high-contrast`, and `monochrome` — emitted either with concrete inline colors (`themeMode: 'resolved'`, default for standalone `<img>`, Canvas, and WebGL textures) or live `--msi-*` CSS custom properties (`themeMode: 'css-vars'`).
- **First-class Cursor on Target (CoT) bridge + 12 Tactical Markers:** Bidirectional `cotToSidc()` / `sidcToCot()` conversion across all 11 symbol sets plus tree-shakeable `createCotRenderer()` and zero-config `renderCotSymbol()` supporting both CoT atom entities (`a-*`) and 12 non-atom tactical markers (`b-a-o-tbl`, `b-m-p-*`, etc.) through one seam.
- **Zero-dependency MapLibre GL helper + SSR-safe React components:** DPR-aware SVG rasterization and `map.addImage()` registration via `@mil-std-icons/core/maplibre`, and typed `<TacSymbol />` / `<CotSymbol />` React components via `@mil-std-icons/react` rendered directly from the SVG AST with zero `dangerouslySetInnerHTML`.

## Packages & Subpath Exports

| Package / Subpath                             | Description                                                                                    | Runtime Deps                               |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------ |
| `@mil-std-icons/core`                         | 20-digit SIDC engine, XSS-safe SVG AST renderer, 4 themes, optical sizing & LOD                | **0**                                      |
| `@mil-std-icons/core/legacy`                  | Opt-in 15-char MIL-STD-2525C converter (`isSidc15`, `sidc15To20`, `normalizeSidc`)             | **0**                                      |
| `@mil-std-icons/core/cot`                     | CoT parser, 11-set SIDC bridge, `createCotRenderer()`, `renderCotSymbol()`, 12 markers         | **0**                                      |
| `@mil-std-icons/core/maplibre`                | DPR-aware SVG rasterizer, `computeMapLibreIconOffset()`, `addMilStdImage()`                    | **0**                                      |
| `@mil-std-icons/core/sets/core`               | Backwards-compatible v0.1 barrel exporting the 7 Core Tactical Pack sets (140 entities, 103 m) | **0**                                      |
| `@mil-std-icons/core/sets/all`                | Convenience barrel exporting all 11 v0.2 sets (224 curated entities, 138 Sector 1/2 modifiers) | **0**                                      |
| `@mil-std-icons/core/sets/air`                | Symbol Set `01` Air (21 entities, 19 modifiers)                                                | **0**                                      |
| `@mil-std-icons/core/sets/air-missile`        | Symbol Set `02` Air Missile (10 entities, 18 modifiers)                                        | **0**                                      |
| `@mil-std-icons/core/sets/space`              | Symbol Set `05` Space (17 entities, 13 modifiers)                                              | **0**                                      |
| `@mil-std-icons/core/sets/land-unit`          | Symbol Set `10` Land Unit (40 entities, 22 modifiers)                                          | **0**                                      |
| `@mil-std-icons/core/sets/land-equipment`     | Symbol Set `15` Land Equipment (19 entities, 10 modifiers)                                     | **0**                                      |
| `@mil-std-icons/core/sets/land-installations` | Symbol Set `20` Land Installations (18 entities, 10 modifiers)                                 | **0**                                      |
| `@mil-std-icons/core/sets/control-measures`   | Symbol Set `25` Control Measures (35 unframed point tactical graphics with custom anchors)     | **0**                                      |
| `@mil-std-icons/core/sets/sea-surface`        | Symbol Set `30` Sea Surface (20 entities, 11 modifiers)                                        | **0**                                      |
| `@mil-std-icons/core/sets/sea-subsurface`     | Symbol Set `35` Sea Subsurface (12 entities, 13 modifiers)                                     | **0**                                      |
| `@mil-std-icons/core/sets/activities`         | Symbol Set `40` Activities (18 entities, 12 modifiers)                                         | **0**                                      |
| `@mil-std-icons/core/sets/cyberspace`         | Symbol Set `60` Cyberspace (14 entities, 10 modifiers)                                         | **0**                                      |
| `@mil-std-icons/react`                        | SSR-safe `<TacSymbol />` & `<CotSymbol />` components with ARIA and ref forwarding             | `@mil-std-icons/core` (`react >= 18` peer) |

> **Tree-shaking tip:** Import only the `@mil-std-icons/core/sets/<id>` and `@mil-std-icons/core/legacy` subpaths your application uses. All entrypoints declare `"sideEffects": false` so unused symbol sets and 2525C conversion tables are completely eliminated by modern bundlers. `@mil-std-icons/core/sets/core` remains pinned to the 7 v0.1 sets for strict backwards compatibility, while `@mil-std-icons/core/sets/all` bundles all 11 sets.

## Installation

```bash
# Core library (TypeScript / vanilla JS / MapLibre GL / CoT / Legacy 2525C)
npm install @mil-std-icons/core
# or
pnpm add @mil-std-icons/core

# Optional React adapter (requires react >= 18)
npm install @mil-std-icons/core @mil-std-icons/react
# or
pnpm add @mil-std-icons/core @mil-std-icons/react
```

## Quick Start

### Core SVG Renderer (`@mil-std-icons/core`)

```ts
import { buildSidc, renderSymbol } from '@mil-std-icons/core';
import { landUnitSymbolSet } from '@mil-std-icons/core/sets/land-unit';

const sidc = buildSidc({
  standardIdentity: '3', // Friend
  symbolSet: '10', // Land Unit
  hqTaskForceDummy: '2', // Headquarters
  amplifier: '16', // Battalion
  entityCode: '121100', // Infantry
});

const { svg, width, height, anchor, ariaLabel } = renderSymbol(sidc, {
  size: 64,
  theme: 'low-light', // 'standard' | 'low-light' | 'high-contrast' | 'monochrome'
  themeMode: 'resolved', // 'resolved' (inline colors) | 'css-vars' (--msi-* tokens)
  sets: [landUnitSymbolSet],
});
```

### Legacy 15-Character MIL-STD-2525C Normalization (`@mil-std-icons/core/legacy`)

Convert legacy 15-character MIL-STD-2525C feeds (or mixed 15-char + 20-digit inputs) without bundling 2525C lookup tables into consumers that do not need them:

```ts
import { renderSymbol } from '@mil-std-icons/core';
import { isSidc15, normalizeSidc } from '@mil-std-icons/core/legacy';
import { allSymbolSets } from '@mil-std-icons/core/sets/all';

const incoming = 'SFGPUCI---E-USG'; // Friendly Infantry Task Force (US / Ground OB)
if (isSidc15(incoming)) {
  const normalized = normalizeSidc(incoming);
  if (normalized.ok) {
    // normalized.sidc === '10031004001211000000'
    // normalized.exact === false
    // normalized.diagnostics => DROPPED_COUNTRY_CODE ("US"), DROPPED_ORDER_OF_BATTLE ("G")
    const rendered = renderSymbol(normalized.sidc, {
      size: 48,
      theme: 'low-light',
      sets: allSymbolSets,
    });
  }
}
```

### Point Control Measures (`25`) & Geospatial Anchors

Point Control Measures render as unframed MIL-STD-2525D/E tactical point graphics with affiliation strokes/fills, crisp dark-map contrast halos, Planned/Anticipated dashed states, and per-entity `'bottom-tip'` or `'center'` anchors:

```ts
import { buildSidc, renderSymbol } from '@mil-std-icons/core';
import { addMilStdImage, computeMapLibreIconOffset } from '@mil-std-icons/core/maplibre';
import { controlMeasuresSymbolSet } from '@mil-std-icons/core/sets/control-measures';

// Bottom-tip pin (Checkpoint — anchor at pin tip)
const checkpointSidc = buildSidc({
  standardIdentity: '3', // Friend
  symbolSet: '25', // Control Measures
  entityCode: '130300', // Checkpoint
});

const checkpoint = renderSymbol(checkpointSidc, {
  size: 48,
  theme: 'low-light',
  sets: [controlMeasuresSymbolSet],
});

// Negative Y offset lifts the pin so its sharp tip lands directly on [lon, lat]
const iconOffset = computeMapLibreIconOffset(
  checkpoint.width,
  checkpoint.height,
  checkpoint.anchor,
);

// Or register directly onto MapLibre GL in one call
await addMilStdImage(map, 'checkpoint-alpha', checkpointSidc, {
  size: 48,
  theme: 'low-light',
  sets: [controlMeasuresSymbolSet],
  overwrite: true,
});
```

### Optical Sizing & Detail LOD

Optical sizing is enabled by default (`opticalSizing: true`) so `20px–36px` map markers remain crisp while `64px+` symbols match exact MIL-STD proportions. Opt into `detail: 'auto'` or `'compact'` when rendering dense map layers:

```ts
import { renderSymbol } from '@mil-std-icons/core';
import { landUnitSymbolSet } from '@mil-std-icons/core/sets/land-unit';

// Small 24px map marker with automatic optical stroke compensation and size-triggered LOD
const marker = renderSymbol('10031000161211000100', {
  size: 24,
  opticalSizing: true, // default: true (set false for strictly linear vector scaling)
  detail: 'auto', // 'full' (default) | 'auto' | 'compact'
  sets: [landUnitSymbolSet],
});
```

### Dual-Mode Themes (`resolved` vs. `css-vars`)

Use `themeMode: 'resolved'` (default) for standalone SVGs, `data:` URIs, Canvas, and WebGL textures. Switch to `themeMode: 'css-vars'` in DOM or React UIs to override palette tokens live via CSS custom properties (`--msi-frame-fill-friend`, `--msi-frame-stroke-friend`, `--msi-icon-color-friend`, `--msi-halo-color`, `--msi-amplifier-color`, etc.):

```ts
import { renderSymbol } from '@mil-std-icons/core';
import { spaceSymbolSet } from '@mil-std-icons/core/sets/space';

const themed = renderSymbol('10030500001102000000', {
  size: 48,
  theme: 'high-contrast',
  themeMode: 'css-vars',
  sets: [spaceSymbolSet],
});
```

### Cursor on Target Bridge (`@mil-std-icons/core/cot`)

Use `createCotRenderer({ sets })` for strict tree-shaking when bundling a subset of symbol sets, or `renderCotSymbol()` for zero-config rendering across all 11 sets:

```ts
import { cotToSidc, createCotRenderer, renderCotSymbol, sidcToCot } from '@mil-std-icons/core/cot';
import { landUnitSymbolSet } from '@mil-std-icons/core/sets/land-unit';

const friendlyInfantry = cotToSidc('a-f-G-U-C-I');
const landingZone = cotToSidc('a-f-G-G-G-P-L-Z'); // Symbol Set 25 Landing Zone

// Scoped, tree-shakeable CoT renderer (only bundles landUnitSymbolSet, never sets/all)
const cotRenderer = createCotRenderer({
  size: 48,
  theme: 'low-light',
  sets: [landUnitSymbolSet],
});
const infantrySvg = cotRenderer.renderCotSymbol('a-f-G-U-C-I');

// Zero-config convenience renderer (defaults to all 11 symbol sets)
const alertMarker = renderCotSymbol('b-a-o-tbl', {
  size: 48,
  theme: 'high-contrast',
});
const roundTrip = sidcToCot('10030500001102000000'); // 'a-f-P-S' (Friendly Satellite)
```

### MapLibre GL Helper (`@mil-std-icons/core/maplibre`)

`@mil-std-icons/core/maplibre` accepts 20-digit SIDC strings, `ParsedSidc` objects, or pre-rendered `{ svg, width, height, anchor }` results without statically pulling in `@mil-std-icons/core/cot` or unused symbol sets. To register a CoT symbol, pass the output of `createCotRenderer(...).renderCotSymbol(...)` or `renderCotSymbol(...)` directly:

```ts
import { createCotRenderer } from '@mil-std-icons/core/cot';
import { addMilStdImage } from '@mil-std-icons/core/maplibre';
import { landUnitSymbolSet } from '@mil-std-icons/core/sets/land-unit';

const cotRenderer = createCotRenderer({
  size: 32,
  theme: 'low-light',
  themeMode: 'resolved',
  detail: 'auto',
  sets: [landUnitSymbolSet],
});

// Rasterizes at active DPR and registers with MapLibre GL
const { iconOffset } = await addMilStdImage(
  map,
  'friendly-infantry',
  cotRenderer.renderCotSymbol('a-f-G-U-C-I'),
  {
    overwrite: true, // Safely updates or replaces when switching themes
  },
);
```

### React Components (`@mil-std-icons/react`)

```tsx
import { allSymbolSets } from '@mil-std-icons/core/sets/all';
import { CotSymbol, TacSymbol } from '@mil-std-icons/react';

export function TacticalBadge() {
  return (
    <>
      <TacSymbol
        sidc="10031000001211000000"
        size={48}
        theme="low-light"
        detail="full"
        sets={allSymbolSets}
      />
      <TacSymbol sidc="10032500001303000000" size={48} theme="low-light" sets={allSymbolSets} />
      <CotSymbol cotType="b-a-o-tbl" size={48} theme="high-contrast" sets={allSymbolSets} />
    </>
  );
}
```

## Interactive Playground & Verification

This workspace includes an offline-capable Vite playground (`apps/playground`) with an 11-set symbol catalog (224 curated entities + 12 CoT markers), interactive SIDC/CoT composer with live 15-character MIL-STD-2525C auto-normalization and lossy-field diagnostics, 4-theme & surface contrast switcher, Multi-Scale Readability Lab (`20px–64px` optical sizing & LOD toggles across all 11 sets), and a MapLibre GL smoke demo showcasing unframed Point Control Measures and anchor alignment.

```bash
# Install workspace dependencies
pnpm install

# Launch the interactive local playground
pnpm --filter @mil-std-icons/playground dev

# Run full workspace verification
pnpm typecheck
pnpm lint
pnpm format:check
pnpm build
pnpm test
pnpm test:e2e
```

## Documentation & Governance

- [ADR-0001: Core Architecture & v0.1 Scope](docs/adr/0001-architecture.md) — monorepo layout, subpath exports, dual-mode theming, and CoT seam
- [ADR-0002: Frame-Aware Geometry, Optical Sizing & Detail LOD](docs/adr/0002-frame-aware-geometry-and-optical-sizing.md) — full-frame contour attachment, Construction Octagon, and small-scale readability curves
- [ADR-0003: v0.2 Legacy 2525C Subpath, Extended Symbol Sets & Frame Expansion](docs/adr/0003-v02-legacy-and-extended-symbol-sets.md) — `@mil-std-icons/core/legacy` isolation, Space/Activities/Cyberspace/Control Measures geometry, and `sets/core` vs `sets/all` compatibility
- [Small-Scale Readability & Frame-Aware Geometry Study](docs/research/small-scale-readability-and-frame-geometry.md) — quantitative `20px–64px` legibility research and geometry audit
- [Domain Glossary](GLOSSARY.md) — shared tactical symbology and CoT terminology
- [Contributing Guide](CONTRIBUTING.md) — local setup, PR standards, icon geometry rules, and license terms
- [Security Policy](SECURITY.md) — supported versions, private vulnerability reporting, and SVG/XSS posture
- [Code of Conduct](CODE_OF_CONDUCT.md) — community participation standards
- [Changelog](CHANGELOG.md) — release history
- [Releasing Guide](docs/releasing.md) — npm registry setup, Trusted Publishing (OIDC), and release checklist
- [Local Backlog](docs/backlog.md) — delivery record and v0.3+ roadmap

## License

Dual-licensed under `MIT OR Apache-2.0`. You may choose either license at your option. See [LICENSE-MIT](LICENSE-MIT) and [LICENSE-APACHE](LICENSE-APACHE).
