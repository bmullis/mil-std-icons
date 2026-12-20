# `@mil-std-icons/core`

Zero-dependency, pure-ESM TypeScript and SVG tactical symbology library for **MIL-STD-2525D/E**, **APP-6D/E**, and **Cursor on Target (CoT)**.

- **Zero runtime dependencies** & `"sideEffects": false` for aggressive bundler tree-shaking
- **20-digit SIDC engine:** `parseSidc`, `validateSidc`, `buildSidc`, and accessible `describeSidc`
- **Frame-aware SVG AST renderer:** Edge-to-edge full-frame attachment + MIL-STD Construction Octagon across **140 curated entities** and **103 Sector 1/2 modifiers** in **7 tree-shakeable symbol sets**
- **Automatic Optical Sizing + opt-in Detail LOD:** Crisp `20px–36px` map markers by default (`opticalSizing: true`) plus opt-in `detail: 'full' | 'auto' | 'compact'`
- **4 dual-mode themes:** `standard`, `low-light`, `high-contrast`, and `monochrome` in `resolved` (inline colors) or `css-vars` (`--msi-*`) modes
- **Cursor on Target (CoT) bridge + 12 Tactical Markers:** `@mil-std-icons/core/cot`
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
| `@mil-std-icons/core/cot`                     | `parseCotType`, `cotToSidc`, `sidcToCot`, `renderCotSymbol`, and 12 non-atom tactical markers                                                                         |
| `@mil-std-icons/core/maplibre`                | `addMilStdImage`, `renderSymbolToImage`, `renderSymbolToImageData`, `computeMapLibreIconOffset`, `svgToDataUri`                                                       |
| `@mil-std-icons/core/sets/core`               | All 7 Core Tactical Pack symbol sets (`coreSymbolSets`)                                                                                                               |
| `@mil-std-icons/core/sets/air`                | Symbol Set `01` Air (`airSymbolSet` — 21 entities, 19 modifiers)                                                                                                      |
| `@mil-std-icons/core/sets/air-missile`        | Symbol Set `02` Air Missile (`airMissileSymbolSet` — 10 entities, 18 modifiers)                                                                                       |
| `@mil-std-icons/core/sets/land-unit`          | Symbol Set `10` Land Unit (`landUnitSymbolSet` — 40 entities, 22 modifiers)                                                                                           |
| `@mil-std-icons/core/sets/land-equipment`     | Symbol Set `15` Land Equipment (`landEquipmentSymbolSet` — 19 entities, 10 modifiers)                                                                                 |
| `@mil-std-icons/core/sets/land-installations` | Symbol Set `20` Land Installations (`landInstallationsSymbolSet` — 18 entities, 10 modifiers)                                                                         |
| `@mil-std-icons/core/sets/sea-surface`        | Symbol Set `30` Sea Surface (`seaSurfaceSymbolSet` — 20 entities, 11 modifiers)                                                                                       |
| `@mil-std-icons/core/sets/sea-subsurface`     | Symbol Set `35` Sea Subsurface (`seaSubsurfaceSymbolSet` — 12 entities, 13 modifiers)                                                                                 |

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

```ts
import { cotToSidc, renderCotSymbol, sidcToCot } from '@mil-std-icons/core/cot';
import { coreSymbolSets } from '@mil-std-icons/core/sets/core';

const sidcResult = cotToSidc('a-f-G-U-C-I');
const alertSvg = renderCotSymbol('b-a-o-tbl', {
  size: 48,
  theme: 'high-contrast',
  sets: coreSymbolSets,
});
const cotResult = sidcToCot('10031000001211000000');
```

### MapLibre GL Helper

```ts
import { addMilStdImage } from '@mil-std-icons/core/maplibre';
import { coreSymbolSets } from '@mil-std-icons/core/sets/core';

const { iconOffset } = await addMilStdImage(
  map,
  'friendly-infantry',
  { cotType: 'a-f-G-U-C-I' },
  {
    size: 32,
    theme: 'low-light',
    detail: 'auto',
    sets: coreSymbolSets,
    overwrite: true,
  },
);
```

## Documentation & Source

Full documentation, ADRs, domain glossary, and interactive playground live in the [mil-std-icons repository](https://github.com/bmullis/mil-std-icons#readme).

## License

Dual-licensed under `MIT OR Apache-2.0`. See [LICENSE-MIT](./LICENSE-MIT) and [LICENSE-APACHE](./LICENSE-APACHE).
