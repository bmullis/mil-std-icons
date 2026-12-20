# Contributing to MIL-STD Icons

Thank you for your interest in contributing to **MIL-STD Icons**. We welcome bug reports, new MIL-STD-2525D/E & APP-6D/E entity or modifier contributions, CoT mappings, documentation improvements, and pull requests.

Please review our [Code of Conduct](CODE_OF_CONDUCT.md) and [Domain Glossary](GLOSSARY.md) before getting started.

## Prerequisites

- **Node.js** `>= 20` (CI runs Node 22)
- **pnpm** `12.x` (managed via `packageManager` in `package.json`; enable with `corepack enable`)

## Workspace Setup & Verification

```bash
# Install dependencies across all workspace packages
pnpm install

# Build @mil-std-icons/core, @mil-std-icons/react, and apps/playground
pnpm build

# Run strict TypeScript typechecking
pnpm typecheck

# Run unit tests (Vitest)
pnpm test

# Run browser visual, contrast, and MapLibre/React smoke E2E tests (Playwright)
pnpm exec playwright install --with-deps chromium
pnpm test:e2e

# Check linting and formatting (Biome)
pnpm lint
pnpm format:check
```

To inspect symbols interactively across all 4 themes and scales (`20px–64px`), launch the local playground:

```bash
pnpm --filter @mil-std-icons/playground dev
```

## Architectural & Icon Geometry Guidelines

Before proposing changes to the renderer, symbol sets, or public APIs, read:

- [ADR-0001: Core Architecture & v0.1 Scope](docs/adr/0001-architecture.md)
- [ADR-0002: Frame-Aware Geometry, Optical Sizing & Detail LOD](docs/adr/0002-frame-aware-geometry-and-optical-sizing.md)
- [Small-Scale Readability & Frame-Aware Geometry Study](docs/research/small-scale-readability-and-frame-geometry.md)

Key invariants enforced by unit and E2E tests:

1. **Zero runtime dependencies & pure ESM in `@mil-std-icons/core`:** Never add runtime dependencies or top-level browser globals (`window`, `document`) to `@mil-std-icons/core`. Keep `"sideEffects": false` intact so per-set subpath imports (`@mil-std-icons/core/sets/*`) remain strictly tree-shakeable.
2. **XSS-safe SVG AST pipeline:** Never build SVG strings via raw template concatenation or use `dangerouslySetInnerHTML` in `@mil-std-icons/react`. Compose symbols using the typed SVG AST helpers in `packages/core/src/svg/`.
3. **Dual-contract icon geometry:**
   - **Full-frame Main Icons** (`layout: 'full-frame'`) must derive coordinates analytically from `ctx.frame.contour` (`nw`, `ne`, `se`, `sw`, `xSpan(y)`, `ySpan(x)`) and use `clipToFrame: true` when diagonal or curved strokes could otherwise bleed outside Friend, Hostile, Neutral, or Unknown frames.
   - **Center-zone Main Icons** (`layout: 'octagon'`, default) must stay inside the 8-vertex MIL-STD **Construction Octagon** (`ctx.octagon`) with clean contrast across all 4 affiliation shapes.
   - **Sector 1/2 Modifiers** must stay within the contour-aware upper/lower modifier bands and respect `ctx.optical` stroke/font sizing.
4. **Preserve accessibility under LOD:** Generated `aria-label` and `<title>` strings must always retain the complete SIDC description regardless of `detail: 'full' | 'auto' | 'compact'`.

## Pull Request Conventions

- Use focused branches and conventional commit messages (`feat:`, `fix:`, `docs:`, `test:`, `chore:`).
- Keep PR titles focused strictly on this project's own capabilities.
- Include unit tests (and Playwright visual/contrast coverage for rendering changes) with every change.
- Update [docs/backlog.md](docs/backlog.md) and [CHANGELOG.md](CHANGELOG.md) when completing tracked milestones or user-facing features.
- Ensure `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm build`, `pnpm test`, and `pnpm test:e2e` all pass before requesting review.

## Licensing

MIL-STD Icons is dual-licensed under `MIT OR Apache-2.0` ([LICENSE-MIT](LICENSE-MIT), [LICENSE-APACHE](LICENSE-APACHE)).

Unless you explicitly state otherwise, any contribution intentionally submitted for inclusion in this repository shall be dual-licensed as `MIT OR Apache-2.0`, without any additional terms or conditions.
