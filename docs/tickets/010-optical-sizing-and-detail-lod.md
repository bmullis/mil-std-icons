# Ticket 010: Automatic Optical Sizing & Opt-In Detail LOD Across Core, MapLibre, React, and Playground

- **Triage Label:** `ready-for-agent` (see [triage labels](../agents/triage-labels.md))
- **Dependencies:** [Ticket 008](008-frame-aware-geometry-engine.md), [Ticket 009](009-icon-craft-and-full-frame-overhaul.md), [ADR-0002](../adr/0002-frame-aware-geometry-and-optical-sizing.md), [Small-Scale Readability & Frame-Aware Geometry Study](../research/small-scale-readability-and-frame-geometry.md)

## Goal

Implement default automatic optical sizing (`opticalSizing: true`) and opt-in level-of-detail simplification (`detail: 'full' | 'auto' | 'compact'`, default `'full'`) end-to-end across `@mil-std-icons/core`, `@mil-std-icons/core/cot`, `@mil-std-icons/core/maplibre`, `@mil-std-icons/react`, and the `apps/playground` Multi-Scale Readability Lab, guaranteeing crisp legibility at `20px–36px` map marker scales without ever silently dropping tactical modifiers by default.

## Scope

- **Optical sizing engine (`packages/core/src/renderer/optical.ts` & theme token resolution):**
  - Add `opticalSizing?: boolean` (default `true`) to `RenderSymbolOptions`, `RenderCotSymbolOptions`, `MapLibreRasterizeOptions`, and `SymbolComponentBaseProps` (`<TacSymbol />` and `<CotSymbol />`).
  - Implement the smooth non-linear compensation curves specified in Section 5 of the [research study](../research/small-scale-readability-and-frame-geometry.md):
    - Frame stroke multiplier `m_frame(s) = clamp((64 / s_c)^0.80, 1, 2.65)` (base cap `11.5u`), yielding `1.27–1.60 CSS px` frame strokes across `20px–64px` and converging to exact `1.0×` at `size >= 64`.
    - Main icon stroke multiplier `m_icon(s) = clamp((64 / s_c)^0.78, 1, 2.45)` (base cap `8.8u`) and fine stroke multiplier `m_fine(s) = clamp((64 / s_c)^0.85, 1, 2.65)` (base cap `7.0u`).
    - Adaptive dark-map halo multiplier `m_halo(s) = clamp((64 / s_c)^0.65, 1, 2.20)` (base cap `9.5u`) applied whenever `tokens.haloWidth > 0`.
    - Optical typography scale `m_font(s) = clamp((64 / s_c)^0.20, 1, 1.25)` plus bold weight (`800`) below `36px`.
  - Apply matching optical stroke/halo compensation to CoT non-atom **Tactical Markers** in `packages/core/src/cot/markers.ts` so `911 / Emergency Alert` (`b-a-o-tbl`) and waypoint pins stay visually balanced alongside MIL-STD symbols at `20px–64px`.
  - Respect explicit `opticalSizing: false` by bypassing all compensation (`m = 1.0`) for strict proportional MIL-STD plots, and keep `viewBox` padding dynamically sized so optical strokes/halos never clip.
- **Opt-in `detail: 'full' | 'auto' | 'compact'` LOD:**
  - Add `detail?: 'full' | 'auto' | 'compact'` (default `'full'`) across `renderSymbol`, `renderCotSymbol`, `@mil-std-icons/core/maplibre`, and `@mil-std-icons/react`.
  - Enforce the exact feature matrix in Section 5.4 of the [research study](../research/small-scale-readability-and-frame-geometry.md):
    - `'full'` (default): renders every Frame, Main Icon, Sector 1/2 Modifier, Status bar, HQ/TF/Dummy mark, Context badge, and Exterior Amplifier.
    - `'auto'`: omits Sector 1/2 modifiers at `size < 32`, lower mobility/towed-array amplifiers at `size < 28`, and upper echelon/TF brackets at `size < 24`; always retains Frame, Main Icon, Status, HQ staff, and Context badge.
    - `'compact'`: always omits Sector 1/2 modifiers and upper/lower echelon/mobility amplifiers while preserving Frame, Main Icon, Status, HQ staff, and Context badge.
  - Guarantee `ariaLabel` and `<title>` always emit the complete SIDC description regardless of `detail` mode.
- **MapLibre & React forwarding:**
  - Forward `opticalSizing` and `detail` through `renderSymbolToImage`, `renderSymbolToImageData`, `addMilStdImage`, `<TacSymbol />`, and `<CotSymbol />` with full TypeScript JSDoc and unit tests.
- **Playground Readability Lab live before/after controls & Playwright verification:**
  - Add live `Optical Sizing` (`On (Default)` vs. `Off (Raw Linear)`) and `Detail LOD` (`Full` / `Auto` / `Compact`) toggles to [`apps/playground/src/components/ReadabilityLab.tsx`](../../apps/playground/src/components/ReadabilityLab.tsx) (and Composer) so reviewers can compare before/after side-by-side at `20px`, `24px`, `32px`, `48px`, and `64px`.
  - Expand `e2e/playground.spec.ts` to assert computed screen stroke widths at `20px–64px` (optical `On` vs. `Off`), `detail` LOD layer visibility (`full` vs. `auto` vs. `compact`), preserved ARIA labels under LOD, dark/light/low-light contrast, and zero clipped viewBoxes or console errors.

## Non-Goals

- Changing default `detail` away from `'full'` (modifiers must never be silently dropped by default).
- Introducing runtime browser or third-party dependencies to `@mil-std-icons/core`.

## Observable Completion Criteria

- `renderSymbol(sidc, { size: 20 })` and `{ size: 24 }` with default options (`opticalSizing: true`, `detail: 'full'`) produce frame strokes `≥ 1.25 CSS px` (`≥ 2.5 dev px` at `2×` DPR) and main icon strokes `≥ 0.95 CSS px`, while `{ size: 64 }` and `{ size: 96 }` converge identically to `opticalSizing: false` (`strokeWidth = 4.0` base units for Standard/Low-Light).
- `opticalSizing: false` reproduces exact linear scaling across all sizes; `detail: 'full'` preserves all modifiers/amplifiers at `20px`; `detail: 'auto'` and `detail: 'compact'` apply documented LOD thresholds while preserving full `ariaLabel` text.
- `@mil-std-icons/core/cot`, `@mil-std-icons/core/maplibre`, and `@mil-std-icons/react` forward `opticalSizing` and `detail` cleanly with unit tests covering all combinations.
- `apps/playground` Readability Lab exposes live `opticalSizing` and `detail` controls, and Playwright verifies `20px–64px` rendering, contrast, unclipped viewBoxes, and visual comparison artifacts with zero console/page errors.
- `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm build`, `pnpm test`, and `pnpm test:e2e` pass cleanly.
