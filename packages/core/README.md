# `@mil-std-icons/core`

Zero-dependency, pure-ESM TypeScript and SVG tactical symbology library for **MIL-STD-2525D/E**, **APP-6D/E**, legacy **MIL-STD-2525C** normalization, and **Cursor on Target (CoT)**.

- **Zero runtime dependencies** & `"sideEffects": false` for aggressive bundler tree-shaking
- **20-digit SIDC engine:** `parseSidc`, `validateSidc`, `buildSidc`, and accessible `describeSidc`
- **Opt-in legacy 15-char MIL-STD-2525C converter (`@mil-std-icons/core/legacy`):** `isSidc15`, `sidc15To20`, and `normalizeSidc` with structured lossy-field diagnostics
- **Frame-aware SVG AST renderer:** Edge-to-edge full-frame attachment, MIL-STD Construction Octagon, Space capped arches, Activities top-corner ticks, and unframed Point Control Measures with custom geospatial anchors across **224 curated entities** and **138 Sector 1/2 modifiers** in **11 tree-shakeable symbol sets**
- **Automatic Optical Sizing + opt-in Detail LOD:** Crisp `20px–36px` map markers by default (`opticalSizing: true`) plus opt-in `detail: 'full' | 'auto' | 'compact'`
- **4 dual-mode themes:** `standard`, `low-light`, `high-contrast`, and `monochrome` in `resolved` (inline colors) or `css-vars` (`--msi-*`) modes
- **Cursor on Target (CoT) bridge + 12 Tactical Markers:** `@mil-std-icons/core/cot` (covers all 11 symbol sets)
- **MapLibre GL DPR rasterization helper:** `@mil-std-icons/core/maplibre`

## Installation

```bash
npm install @mil-std-icons/core
# or
pnpm add @mil-std-icons/core
```

> Requires Node.js `>= 20` or any modern ES2022 browser/bundler. For React components (`<TacSymbol />`, `<CotSymbol />`), install [`@mil-std-icons/react`](https://www.npmjs.com/package/@mil-std-icons/react) alongside this package.

## Subpath Exports

| Subpath                                       | Contents                                                                                                                                                              |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@mil-std-icons/core`                         | SIDC engine (`parseSidc`, `validateSidc`, `buildSidc`, `describeSidc`), SVG renderer (`renderSymbol`, `createRenderer`), themes, optical sizing, and registry helpers |
| `@mil-std-icons/core/legacy`                  | Opt-in 15-character MIL-STD-2525C converter (`isSidc15`, `sidc15To20`, `normalizeSidc`) with structured lossy-field diagnostics                                       |
| `@mil-std-icons/core/cot`                     | `parseCotType`, `cotToSidc`, `sidcToCot`, `createCotRenderer`, `renderCotSymbol` across all 11 symbol sets, plus 12 non-atom tactical markers                         |
| `@mil-std-icons/core/maplibre`                | `addMilStdImage`, `renderSymbolToImage`, `renderSymbolToImageData`, `computeMapLibreIconOffset`, `svgToDataUri`                                                       |
| `@mil-std-icons/core/sets/core`               | Backwards-compatible v0.1 barrel exporting the 7 Core Tactical Pack symbol sets (`coreSymbolSets` — 140 entities, 103 modifiers)                                      |
| `@mil-std-icons/core/sets/all`                | Convenience barrel exporting all 11 v0.2 symbol sets (`allSymbolSets` — 224 curated entities, 138 Sector 1/2 modifiers)                                               |
| `@mil-std-icons/core/sets/air`                | Symbol Set `01` Air (`airSymbolSet` — 21 entities, 19 modifiers)                                                                                                      |
| `@mil-std-icons/core/sets/air-missile`        | Symbol Set `02` Air Missile (`airMissileSymbolSet` — 10 entities, 18 modifiers)                                                                                       |
| `@mil-std-icons/core/sets/space`              | Symbol Set `05` Space (`spaceSymbolSet` — 17 entities, 13 modifiers)                                                                                                  |
| `@mil-std-icons/core/sets/land-unit`          | Symbol Set `10` Land Unit (`landUnitSymbolSet` — 40 entities, 22 modifiers)                                                                                           |
| `@mil-std-icons/core/sets/land-equipment`     | Symbol Set `15` Land Equipment (`landEquipmentSymbolSet` — 19 entities, 10 modifiers)                                                                                 |
| `@mil-std-icons/core/sets/land-installations` | Symbol Set `20` Land Installations (`landInstallationsSymbolSet` — 18 entities, 10 modifiers)                                                                         |
| `@mil-std-icons/core/sets/control-measures`   | Symbol Set `25` Control Measures (`controlMeasuresSymbolSet` — 35 unframed point tactical graphics with `'bottom-tip'` / `'center'` anchors)                          |
| `@mil-std-icons/core/sets/sea-surface`        | Symbol Set `30` Sea Surface (`seaSurfaceSymbolSet` — 20 entities, 11 modifiers)                                                                                       |
| `@mil-std-icons/core/sets/sea-subsurface`     | Symbol Set `35` Sea Subsurface (`seaSubsurfaceSymbolSet` — 12 entities, 13 modifiers)                                                                                 |
| `@mil-std-icons/core/sets/activities`         | Symbol Set `40` Activities (`activitiesSymbolSet` — 18 entities, 12 modifiers)                                                                                        |
| `@mil-std-icons/core/sets/cyberspace`         | Symbol Set `60` Cyberspace (`cyberspaceSymbolSet` — 14 entities, 10 modifiers)                                                                                        |

## Usage

### SIDC Engine & SVG Renderer

```ts
import { buildSidc, renderSymbol, validateSidc } from '@mil-std-icons/core';
import { landUnitSymbolSet } from '@mil-std-icons/core/sets/land-unit';

const sidc = buildSidc({
  standardIdentity: '3', // Friend
  symbolSet: '10', // Land Unit
  hqTaskForceDummy: '2', // Headquarters
  amplifier: '16', // Battalion
  entityCode: '121100', // Infantry
});

const validation = validateSidc(sidc);
if (validation.valid) {
  const { svg, width, height, anchor, ariaLabel } = renderSymbol(sidc, {
    size: 64,
    theme: 'standard', // 'standard' | 'low-light' | 'high-contrast' | 'monochrome'
    themeMode: 'resolved', // 'resolved' | 'css-vars'
    sets: [landUnitSymbolSet],
  });
}
```

### Legacy 15-Character MIL-STD-2525C Normalization

```ts
import { renderSymbol } from '@mil-std-icons/core';
import { isSidc15, normalizeSidc } from '@mil-std-icons/core/legacy';
import { allSymbolSets } from '@mil-std-icons/core/sets/all';

const raw = 'SFGPUCI---E-USG';
if (isSidc15(raw)) {
  const normalized = normalizeSidc(raw);
  if (normalized.ok) {
    // normalized.sidc === '10031004001211000000'
    // normalized.diagnostics reports dropped Country Code ("US") and Order of Battle ("G")
    const rendered = renderSymbol(normalized.sidc, {
      size: 48,
      theme: 'low-light',
      sets: allSymbolSets,
    });
  }
}
```

### Point Control Measures (`25`) & Custom Anchors

```ts
import { buildSidc, renderSymbol } from '@mil-std-icons/core';
import { computeMapLibreIconOffset } from '@mil-std-icons/core/maplibre';
import { controlMeasuresSymbolSet } from '@mil-std-icons/core/sets/control-measures';

const checkpointSidc = buildSidc({
  standardIdentity: '3', // Friend
  symbolSet: '25', // Control Measures
  entityCode: '130300', // Checkpoint (bottom-tip anchor)
});

const result = renderSymbol(checkpointSidc, {
  size: 48,
  theme: 'low-light',
  sets: [controlMeasuresSymbolSet],
});

// Exact logical-pixel offset aligning the bottom tip onto the map coordinate
const iconOffset = computeMapLibreIconOffset(result.width, result.height, result.anchor);
```

### Optical Sizing & Detail LOD

Below `64px`, `opticalSizing: true` (default) boosts frame, icon, halo, and typography weights smoothly so `20px–36px` map symbols stay crisp without distorting `64px+` geometry. Pass `detail: 'auto'` or `'compact'` to simplify secondary exterior amplifiers and Sector 1/2 modifiers on dense maps while preserving full ARIA labels:

```ts
import { renderSymbol } from '@mil-std-icons/core';
import { landUnitSymbolSet } from '@mil-std-icons/core/sets/land-unit';

const compactMarker = renderSymbol('10031000161211000100', {
  size: 24,
  opticalSizing: true, // set false for strictly linear vector scaling
  detail: 'auto', // 'full' (default) | 'auto' | 'compact'
  sets: [landUnitSymbolSet],
});
```

### Cursor on Target (CoT) Bridge

Use `createCotRenderer({ sets })` when bundling a subset of symbol sets so unused sets are completely tree-shaken, or `renderCotSymbol()` for zero-config rendering across all 11 sets:

```ts
import { cotToSidc, createCotRenderer, renderCotSymbol, sidcToCot } from '@mil-std-icons/core/cot';
import { landUnitSymbolSet } from '@mil-std-icons/core/sets/land-unit';

const sidcResult = cotToSidc('a-f-G-U-C-I');
const landingZone = cotToSidc('a-f-G-G-G-P-L-Z');

// Tree-shakeable scoped CoT renderer (excludes unused symbol sets and sets/all)
const cotRenderer = createCotRenderer({
  size: 48,
  theme: 'low-light',
  sets: [landUnitSymbolSet],
});
const infantrySvg = cotRenderer.renderCotSymbol('a-f-G-U-C-I');

// Zero-config convenience entrypoint (defaults to all 11 symbol sets)
const alertSvg = renderCotSymbol('b-a-o-tbl', {
  size: 48,
  theme: 'high-contrast',
});
const cotResult = sidcToCot('10030500001102000000'); // 'a-f-P-S'
```

### MapLibre GL Helper

`@mil-std-icons/core/maplibre` accepts 20-digit SIDC strings, `ParsedSidc` objects, or pre-rendered `{ svg, width, height, anchor }` results without statically pulling in `@mil-std-icons/core/cot` or unused symbol sets:

```ts
import { createCotRenderer } from '@mil-std-icons/core/cot';
import { addMilStdImage } from '@mil-std-icons/core/maplibre';
import { controlMeasuresSymbolSet } from '@mil-std-icons/core/sets/control-measures';
import { landUnitSymbolSet } from '@mil-std-icons/core/sets/land-unit';

// Register a 20-digit SIDC directly (CoT tables and unused symbol sets stay tree-shaken out)
const { iconOffset } = await addMilStdImage(map, 'friendly-checkpoint', '10032500001303000000', {
  size: 40,
  theme: 'low-light',
  detail: 'auto',
  sets: [controlMeasuresSymbolSet],
  overwrite: true,
});

// Or pass a pre-rendered CoT symbol directly into addMilStdImage
const cotRenderer = createCotRenderer({
  size: 40,
  theme: 'low-light',
  themeMode: 'resolved',
  sets: [landUnitSymbolSet],
});
await addMilStdImage(map, 'cot-infantry', cotRenderer.renderCotSymbol('a-f-G-U-C-I'), {
  overwrite: true,
});
```

## Documentation & Source

Full documentation, ADRs, domain glossary, and interactive playground live in the [mil-std-icons repository](https://github.com/bmullis/mil-std-icons#readme).

## License

Dual-licensed under `MIT OR Apache-2.0`. See [LICENSE-MIT](./LICENSE-MIT) and [LICENSE-APACHE](./LICENSE-APACHE).
