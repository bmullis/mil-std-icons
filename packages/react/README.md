# `@mil-std-icons/react`

SSR-safe React components (`<TacSymbol />`, `<CotSymbol />`) for **MIL-STD Icons** tactical symbology (MIL-STD-2525D/E, APP-6D/E, legacy MIL-STD-2525C via `@mil-std-icons/core/legacy`, and Cursor on Target).

- **SSR-safe & XSS-safe:** Renders SVG elements directly from `@mil-std-icons/core`'s typed SVG AST — zero `dangerouslySetInnerHTML` and zero browser globals at module load
- **Built-in ARIA accessibility:** Emits `role="img"`, `aria-label`, and `<title>` automatically (with optional `ariaLabel` override and `includeTitle` toggle)
- **Full v0.2 catalog support:** Works seamlessly with all **11 tree-shakeable symbol sets** (224 curated entities + 138 Sector 1/2 modifiers, including Space `05`, unframed Point Control Measures `25`, Activities `40`, and Cyberspace `60`) plus 12 CoT tactical markers
- **Full optical sizing, LOD, and theming support:** Supports `opticalSizing`, `detail: 'full' | 'auto' | 'compact'`, all 4 themes (`standard`, `low-light`, `high-contrast`, `monochrome`), and both `resolved` and `css-vars` modes
- **Ref & `<svg>` attribute forwarding:** Supports `ref`, `className`, `style`, `id`, `data-*`, and standard SVG props

## Installation

`@mil-std-icons/react` declares `react >= 18` as a peer dependency and pairs with `@mil-std-icons/core` for tree-shakeable symbol sets:

```bash
npm install @mil-std-icons/core @mil-std-icons/react
# or
pnpm add @mil-std-icons/core @mil-std-icons/react
```

## Usage

### `<TacSymbol />` (20-digit SIDC & Point Control Measures)

Import only the symbol sets you need from `@mil-std-icons/core/sets/*` (or `sets/core` for the 7 v0.1 sets, or `sets/all` for all 11 sets) so bundlers tree-shake unused sets:

```tsx
import { controlMeasuresSymbolSet } from '@mil-std-icons/core/sets/control-measures';
import { landUnitSymbolSet } from '@mil-std-icons/core/sets/land-unit';
import { TacSymbol } from '@mil-std-icons/react';

export function TacticalBadges() {
  return (
    <>
      <TacSymbol
        sidc="10031000001211000000"
        size={48}
        theme="low-light"
        sets={[landUnitSymbolSet]}
      />
      {/* Unframed Point Control Measure (Symbol Set 25 Checkpoint) */}
      <TacSymbol
        sidc="10032500001303000000"
        size={48}
        theme="low-light"
        sets={[controlMeasuresSymbolSet]}
      />
    </>
  );
}
```

### Legacy 15-Character MIL-STD-2525C Input

Pair `<TacSymbol />` with `normalizeSidc` from `@mil-std-icons/core/legacy` to render legacy 15-character codes with explicit lossy-field diagnostics:

```tsx
import { normalizeSidc } from '@mil-std-icons/core/legacy';
import { allSymbolSets } from '@mil-std-icons/core/sets/all';
import { TacSymbol } from '@mil-std-icons/react';

export function LegacySymbol({ code }: { readonly code: string }) {
  const result = normalizeSidc(code);
  if (!result.ok) return null;
  return <TacSymbol sidc={result.sidc} size={48} theme="low-light" sets={allSymbolSets} />;
}
```

### `<CotSymbol />` (Cursor on Target)

Renders CoT atom entities (`a-*`) across all 11 symbol sets and 12 non-atom tactical markers (`b-a-o-tbl`, `b-m-p-*`, etc.):

```tsx
import { allSymbolSets } from '@mil-std-icons/core/sets/all';
import { CotSymbol } from '@mil-std-icons/react';

export function AlertMarker() {
  return <CotSymbol cotType="b-a-o-tbl" size={40} theme="high-contrast" sets={allSymbolSets} />;
}
```

### Optical Sizing, Detail LOD & CSS Custom Properties

```tsx
import { landUnitSymbolSet } from '@mil-std-icons/core/sets/land-unit';
import { TacSymbol } from '@mil-std-icons/react';

export function CompactMapPin() {
  return (
    <TacSymbol
      sidc="10031000161211000100"
      size={24}
      opticalSizing={true}
      detail="auto"
      theme="standard"
      themeMode="css-vars"
      idPrefix="pin-alpha"
      sets={[landUnitSymbolSet]}
    />
  );
}
```

> **Tip:** When rendering multiple clipped full-frame symbols on the same page, pass a unique `idPrefix` (ASCII `[a-zA-Z0-9_-]+`) to scope `<clipPath>` IDs cleanly.

### Key Props

| Prop                    | Type                                                                           | Default        | Description                                                              |
| ----------------------- | ------------------------------------------------------------------------------ | -------------- | ------------------------------------------------------------------------ |
| `sidc` (`TacSymbol`)    | `string \| ParsedSidc`                                                         | —              | 20-digit MIL-STD-2525D/E or APP-6D/E SIDC                                |
| `cotType` (`CotSymbol`) | `string`                                                                       | —              | Cursor on Target classification string (e.g. `a-f-G-U-C-I`, `b-a-o-tbl`) |
| `size`                  | `number`                                                                       | `64`           | Nominal symbol frame size in CSS pixels                                  |
| `theme`                 | `'standard' \| 'low-light' \| 'high-contrast' \| 'monochrome' \| ThemePalette` | `'standard'`   | Built-in or custom visual palette                                        |
| `themeMode` / `mode`    | `'resolved' \| 'css-vars'`                                                     | `'resolved'`   | Inline resolved colors or `--msi-*` CSS custom properties                |
| `opticalSizing`         | `boolean`                                                                      | `true`         | Smooth small-scale stroke/halo/font compensation below `64px`            |
| `detail`                | `'full' \| 'auto' \| 'compact'`                                                | `'full'`       | Opt-in level of detail (ARIA descriptions always remain complete)        |
| `sets` / `registry`     | `SymbolSetDefinition[]` / `IconRegistry`                                       | —              | Tree-shakeable symbol set catalog for Main Icons and Modifiers           |
| `ariaLabel`             | `string`                                                                       | auto-generated | Explicit accessible label override                                       |
| `includeTitle`          | `boolean`                                                                      | `true`         | Emit `<title>` inside `<svg>`                                            |

### Symbol Set Subpaths (`@mil-std-icons/core`)

- `@mil-std-icons/core/sets/core` — 7 v0.1 Core Tactical Pack sets (140 entities, 103 modifiers)
- `@mil-std-icons/core/sets/all` — All 11 v0.2 symbol sets (224 entities, 138 modifiers)
- Individual sets: `sets/air`, `sets/air-missile`, `sets/space`, `sets/land-unit`, `sets/land-equipment`, `sets/land-installations`, `sets/control-measures`, `sets/sea-surface`, `sets/sea-subsurface`, `sets/activities`, `sets/cyberspace`
- Legacy 2525C conversion: `@mil-std-icons/core/legacy`

## Documentation & Source

Full documentation, ADRs, and interactive playground live in the [mil-std-icons repository](https://github.com/bmullis/mil-std-icons#readme).

## License

Dual-licensed under `MIT OR Apache-2.0`. See [LICENSE-MIT](./LICENSE-MIT) and [LICENSE-APACHE](./LICENSE-APACHE).
