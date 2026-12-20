# MIL-STD Icons

A modern, zero-dependency TypeScript and SVG tactical symbology library (MIL-STD-2525D/E & APP-6D/E) built for modern browsers, React/web frameworks, and WebGL map engines such as MapLibre GL.

> **Status:** **v0.1 Core Tactical Pack implemented** — 20-digit SIDC parser/validator/builder, XSS-safe SVG AST renderer, 4 built-in themes (`standard`, `low-light`, `high-contrast`, `monochrome`) in dual `resolved` / `css-vars` modes, 7 tree-shakeable Core Tactical Pack Symbol Sets (140 curated entities), Cursor on Target (CoT) bridge + 12 non-atom Tactical Markers, MapLibre GL registration helpers, SSR-safe React components, interactive local playground, and automated Playwright visual/contrast E2E verification.

## Packages

- **`@mil-std-icons/core`** (`packages/core`): Pure-ESM, strict TypeScript, zero-dependency 20-digit SIDC engine, XSS-safe SVG renderer with 4 built-in themes (Standard MIL-STD, Low-Light TOC, High-Contrast, Monochrome), tree-shakeable symbol-set subpaths (`@mil-std-icons/core/sets/*`), Cursor on Target bridge (`@mil-std-icons/core/cot`), and MapLibre GL helper (`@mil-std-icons/core/maplibre`).
- **`@mil-std-icons/react`** (`packages/react`): Thin, SSR-safe React wrappers (`<TacSymbol />`, `<CotSymbol />`) with built-in ARIA accessibility and `react` as a peer dependency.
- **`apps/playground`** (private): Interactive offline-capable Vite catalog, SIDC/CoT composer, 4-theme & surface switcher, and MapLibre GL smoke demo.

## Quick Start

### Core SVG Renderer (`@mil-std-icons/core`)

Import only the symbol sets you need so bundlers tree-shake unused sets:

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
    size: 48,
    theme: 'standard',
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
      <TacSymbol sidc="10031000001211000000" size={56} theme="low-light" sets={coreSymbolSets} />
      <CotSymbol cotType="b-a-o-tbl" size={56} theme="high-contrast" sets={coreSymbolSets} />
    </>
  );
}
```

## Playground & Verification

```bash
# Install workspace dependencies
pnpm install

# Launch the local offline-capable interactive playground
pnpm --filter @mil-std-icons/playground dev

# Run full workspace verification
pnpm typecheck
pnpm lint
pnpm format:check
pnpm build
pnpm test
pnpm test:e2e
```

## Documentation

- [Architecture Decision Record 0001](docs/adr/0001-architecture.md) — package scope, workspace layout, v0.1 Core Tactical Pack, dual-mode theming, and Rusty TAK seam
- [Domain Glossary](GLOSSARY.md) — shared tactical symbology and CoT vocabulary
- [Local Backlog](docs/backlog.md) — staged v0.1 implementation tickets and v0.2+ roadmap
- [Project Brief](PROJECT_BRIEF.md) — product vision and core goals

## License

Dual-licensed under `MIT OR Apache-2.0`. See [LICENSE-MIT](LICENSE-MIT) and [LICENSE-APACHE](LICENSE-APACHE).
