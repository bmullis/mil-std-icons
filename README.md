# MIL-STD Icons

A modern, zero-dependency TypeScript and SVG tactical symbology library (MIL-STD-2525D/E & APP-6D/E) built for modern browsers, React/web frameworks, and WebGL map engines such as MapLibre GL.

## Packages

- **`@mil-std-icons/core`** (`packages/core`): Pure-ESM, strict TypeScript, zero-dependency 20-digit SIDC engine, XSS-safe SVG renderer with 4 built-in themes (Standard MIL-STD, Low-Light TOC, High-Contrast, Monochrome), tree-shakeable symbol-set subpaths (`@mil-std-icons/core/sets/*`), Cursor on Target bridge (`@mil-std-icons/core/cot`), and MapLibre GL helper (`@mil-std-icons/core/maplibre`).
- **`@mil-std-icons/react`** (`packages/react`): Thin, SSR-safe React wrappers (`<TacSymbol />`, `<CotSymbol />`) with built-in ARIA accessibility and `react` as a peer dependency.
- **`apps/playground`** (private): Interactive Vite catalog, SIDC/CoT composer, theme switcher, and MapLibre GL smoke demo.

## Documentation

- [Architecture Decision Record 0001](docs/adr/0001-architecture.md) — package scope, workspace layout, v0.1 Core Tactical Pack, dual-mode theming, and Rusty TAK seam
- [Domain Glossary](GLOSSARY.md) — shared tactical symbology and CoT vocabulary
- [Local Backlog](docs/backlog.md) — staged v0.1 implementation tickets and v0.2+ roadmap
- [Project Brief](PROJECT_BRIEF.md) — product vision and core goals

## License

Dual-licensed under `MIT OR Apache-2.0`. See [LICENSE-MIT](LICENSE-MIT) and [LICENSE-APACHE](LICENSE-APACHE).
