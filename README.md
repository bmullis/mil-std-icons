# MIL-STD Icons

**A zero-dependency TypeScript and SVG tactical symbology library for MIL-STD-2525D/E, APP-6D/E, and Cursor on Target (CoT).**

Built for modern browsers, React and SSR web frameworks, and WebGL map engines such as MapLibre GL.

[![CI](https://github.com/bmullis/mil-std-icons/actions/workflows/ci.yml/badge.svg)](https://github.com/bmullis/mil-std-icons/actions/workflows/ci.yml)
[![npm: @mil-std-icons/core](https://img.shields.io/npm/v/%40mil-std-icons%2Fcore?label=%40mil-std-icons%2Fcore)](https://www.npmjs.com/package/@mil-std-icons/core)
[![npm: @mil-std-icons/react](https://img.shields.io/npm/v/%40mil-std-icons%2Freact?label=%40mil-std-icons%2Freact)](https://www.npmjs.com/package/@mil-std-icons/react)
[![License: MIT OR Apache-2.0](https://img.shields.io/badge/license-MIT%20OR%20Apache--2.0-blue.svg)](LICENSE-MIT)
![TypeScript: strict](https://img.shields.io/badge/TypeScript-strict-3178C6.svg)
![Dependencies: 0](https://img.shields.io/badge/dependencies-0-brightgreen.svg)
![Module: Pure ESM](https://img.shields.io/badge/module-pure%20ESM-yellow.svg)

## Why MIL-STD Icons

- **Standards-grounded 20-digit SIDC engine + ARIA accessibility:** Full parsing, validation, building, and human-readable `aria-label` / `<title>` generation for MIL-STD-2525D/E & APP-6D/E 20-digit SIDCs across all Standard Identity frames (Friend, Hostile, Neutral, Unknown, Assumed Friend, Suspect, Pending, plus Exercise/Joker/Faker variants), Status bars, HQ/Task Force/Dummy indicators, and Echelon/Mobility amplifiers — with graceful frame-only fallback for unimplemented entity codes.
- **Frame-aware geometry & MIL-STD Construction Octagon:** Analytical inner frame contour attachment (`nw`/`ne`/`se`/`sw` chords + `<clipPath>` containment) for full-frame entities and an 8-vertex Construction Octagon across **140 curated entities** and **103 Sector 1/2 modifiers** in **7 tree-shakeable symbol sets** (`~19 KB` gzip / `~60 KB` min for `land-unit` alone vs. `~24 KB` gzip / `~77 KB` min for all 7 sets).
- **Automatic small-scale Optical Sizing + opt-in Detail LOD:** Enabled by default (`opticalSizing: true`), smooth non-linear stroke, halo, and typography compensation keeps `20px–36px` map markers crisp while converging to exact `1.0×` MIL-STD proportions at `64px+`. Pair with opt-in `detail: 'full' | 'auto' | 'compact'` (default `'full'`) for dense map views without ever degrading generated ARIA descriptions.
- **4 built-in dual-mode themes:** `standard`, `low-light` (TOC / night-friendly), `high-contrast`, and `monochrome` — emitted either with concrete inline colors (`themeMode: 'resolved'`, default for standalone `<img>`, Canvas, and WebGL textures) or live `--msi-*` CSS custom properties (`themeMode: 'css-vars'`).
- **First-class Cursor on Target (CoT) bridge + 12 Tactical Markers:** Bidirectional `cotToSidc()` / `sidcToCot()` conversion plus `renderCotSymbol()` supporting both CoT atom entities (`a-*`) and 12 non-atom tactical markers (`b-a-o-tbl`, `b-m-p-*`, etc.) through one seam.
- **Zero-dependency MapLibre GL helper + SSR-safe React components:** DPR-aware SVG rasterization and `map.addImage()` registration via `@mil-std-icons/core/maplibre`, and typed `<TacSymbol />` / `<CotSymbol />` React components via `@mil-std-icons/react` rendered directly from the SVG AST with zero `dangerouslySetInnerHTML`.

## Packages & Subpath Exports

| Package / Subpath                             | Description                                                                                 | Runtime Deps                               |
| --------------------------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------ |
| `@mil-std-icons/core`                         | 20-digit SIDC engine, XSS-safe SVG AST renderer, 4 themes, optical sizing & LOD             | **0**                                      |
| `@mil-std-icons/core/cot`                     | Cursor on Target (`CoT Type`) parser, SIDC bridge, `renderCotSymbol()`, 12 non-atom markers | **0**                                      |
| `@mil-std-icons/core/maplibre`                | DPR-aware SVG rasterizer, `computeMapLibreIconOffset()`, `addMilStdImage()`                 | **0**                                      |
| `@mil-std-icons/core/sets/core`               | Convenience barrel exporting all 7 Core Tactical Pack sets (140 entities, 103 modifiers)    | **0**                                      |
| `@mil-std-icons/core/sets/air`                | Symbol Set `01` Air (21 entities, 19 modifiers)                                             | **0**                                      |
| `@mil-std-icons/core/sets/air-missile`        | Symbol Set `02` Air Missile (10 entities, 18 modifiers)                                     | **0**                                      |
| `@mil-std-icons/core/sets/land-unit`          | Symbol Set `10` Land Unit (40 entities, 22 modifiers)                                       | **0**                                      |
| `@mil-std-icons/core/sets/land-equipment`     | Symbol Set `15` Land Equipment (19 entities, 10 modifiers)                                  | **0**                                      |
| `@mil-std-icons/core/sets/land-installations` | Symbol Set `20` Land Installations (18 entities, 10 modifiers)                              | **0**                                      |
| `@mil-std-icons/core/sets/sea-surface`        | Symbol Set `30` Sea Surface (20 entities, 11 modifiers)                                     | **0**                                      |
| `@mil-std-icons/core/sets/sea-subsurface`     | Symbol Set `35` Sea Subsurface (12 entities, 13 modifiers)                                  | **0**                                      |
| `@mil-std-icons/react`                        | SSR-safe `<TacSymbol />` & `<CotSymbol />` components with ARIA and ref forwarding          | `@mil-std-icons/core` (`react >= 18` peer) |

> **Tree-shaking tip:** Import only the `@mil-std-icons/core/sets/<id>` subpaths your application uses. All entrypoints declare `"sideEffects": false` so unused symbol sets are eliminated by modern bundlers.

## Installation

```bash
# Core library (TypeScript / vanilla JS / MapLibre GL / CoT)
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
import { airSymbolSet } from '@mil-std-icons/core/sets/air';

const themed = renderSymbol('10030100001101040000', {
  size: 48,
  theme: 'high-contrast',
  themeMode: 'css-vars',
  sets: [airSymbolSet],
});
```

### Cursor on Target Bridge (`@mil-std-icons/core/cot`)

```ts
import { cotToSidc, renderCotSymbol, sidcToCot } from '@mil-std-icons/core/cot';
import { coreSymbolSets } from '@mil-std-icons/core/sets/core';

const friendlyInfantry = cotToSidc('a-f-G-U-C-I');
const alertMarker = renderCotSymbol('b-a-o-tbl', {
  size: 48,
  theme: 'high-contrast',
  sets: coreSymbolSets,
});
const roundTrip = sidcToCot('10031000001211000000');
```

### MapLibre GL Helper (`@mil-std-icons/core/maplibre`)

```ts
import { addMilStdImage } from '@mil-std-icons/core/maplibre';
import { coreSymbolSets } from '@mil-std-icons/core/sets/core';

// Rasterizes at active DPR in resolved color mode and registers with MapLibre GL
const { iconOffset } = await addMilStdImage(
  map,
  'friendly-infantry',
  { cotType: 'a-f-G-U-C-I' },
  {
    size: 32,
    theme: 'low-light',
    detail: 'auto',
    sets: coreSymbolSets,
    overwrite: true, // Safely updates or replaces when switching themes
  },
);
```

### React Components (`@mil-std-icons/react`)

```tsx
import { coreSymbolSets } from '@mil-std-icons/core/sets/core';
import { CotSymbol, TacSymbol } from '@mil-std-icons/react';

export function TacticalBadge() {
  return (
    <>
      <TacSymbol
        sidc="10031000001211000000"
        size={48}
        theme="low-light"
        detail="full"
        sets={coreSymbolSets}
      />
      <CotSymbol cotType="b-a-o-tbl" size={48} theme="high-contrast" sets={coreSymbolSets} />
    </>
  );
}
```

## Interactive Playground & Verification

This workspace includes an offline-capable Vite playground (`apps/playground`) with a live symbol catalog, SIDC/CoT composer, 4-theme & surface contrast switcher, Multi-Scale Readability Lab (`20px–64px` optical sizing & LOD toggles), and a MapLibre GL smoke demo.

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
- [Small-Scale Readability & Frame-Aware Geometry Study](docs/research/small-scale-readability-and-frame-geometry.md) — quantitative `20px–64px` legibility research and 140-entity geometry audit
- [Domain Glossary](GLOSSARY.md) — shared tactical symbology and CoT terminology
- [Contributing Guide](CONTRIBUTING.md) — local setup, PR standards, icon geometry rules, and license terms
- [Security Policy](SECURITY.md) — supported versions, private vulnerability reporting, and SVG/XSS posture
- [Code of Conduct](CODE_OF_CONDUCT.md) — community participation standards
- [Changelog](CHANGELOG.md) — release history
- [Releasing Guide](docs/releasing.md) — npm registry setup, Trusted Publishing (OIDC), and release checklist
- [Local Backlog](docs/backlog.md) — v0.1 delivery record and v0.2+ roadmap

## License

Dual-licensed under `MIT OR Apache-2.0`. You may choose either license at your option. See [LICENSE-MIT](LICENSE-MIT) and [LICENSE-APACHE](LICENSE-APACHE).
