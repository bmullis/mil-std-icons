# Ticket 008: Frame-Aware Geometry Engine & MIL-STD Construction Octagon

- **Triage Label:** `ready-for-agent` (see [triage labels](../agents/triage-labels.md))
- **Dependencies:** [Ticket 003](003-svg-renderer-frames-themes.md), [ADR-0002](../adr/0002-frame-aware-geometry-and-optical-sizing.md), [Small-Scale Readability & Frame-Aware Geometry Study](../research/small-scale-readability-and-frame-geometry.md)

## Goal

Upgrade `@mil-std-icons/core`'s frame geometry and `IconRenderContext` so icons can attach cleanly to the analytical inner contour of every affiliation **Frame** (Friend rectangle/circle, Hostile diamond, Neutral square, Unknown quatrefoil, and open Air/Subsurface arches) and position center-zone graphics inside the standardized 8-vertex MIL-STD-2525D/E **Construction Octagon**.

## Scope

- Extend [`packages/core/src/renderer/geometry.ts`](../../packages/core/src/renderer/geometry.ts) and [`packages/core/src/renderer/frames.ts`](../../packages/core/src/renderer/frames.ts) with a pure, zero-dependency `FrameContour` & `ConstructionOctagon` model:
  - **Analytical inner contour anchors (`FrameContour`):** Expose `nw`, `ne`, `se`, `sw`, `top`, `bottom`, `left`, `right` attachment points for every battle dimension (`air`, `land-unit`, `land-equipment`, `land-installation`, `sea-surface`, `sea-subsurface`) and shape identity (`friend`, `hostile`, `neutral`, `unknown`), matching the exact coordinates in Section 3.1 of the [research study](../research/small-scale-readability-and-frame-geometry.md).
  - **Chord & boundary helpers:** Provide `xSpan(y)` (left/right interior intersection at vertical position `y`), `ySpan(x)` (top/bottom interior intersection at horizontal position `x`), and `containsPoint(x, y, inset?)` for analytical containment checks across rectangles, diamonds, squares, circles, quatrefoils, and open arches.
  - **Inner frame clip helper:** Support an optional deterministic `<defs><clipPath id="...">` referencing `frame.fillPath` when a full-frame icon marks itself as frame-clipped (e.g., curved Amphibious wave or Air Defense dome), ensuring zero stroke bleed outside angled or lobed frame walls while keeping SVG IDs unique/deterministic and XSS-safe (no random IDs breaking snapshot determinism).
  - **MIL-STD Construction Octagon (`CONSTRUCTION_OCTAGON` / `frame.octagon`) & frame-contour-aware Sector 1/2 regions:** Expose the 8-vertex Construction Octagon (`(76,70), (124,70), (144,88), (144,112), (124,130), (76,130), (56,112), (56,88)`, verified `≥ 5.92u` perpendicular clearance across all 16 frame contours) plus frame-contour-aware Sector 1 (`y ∈ [58, 68]`) and Sector 2 (`y ∈ [132, 142]`) regions computed from `xSpan(y)` with perpendicular `inset >= 5u` (capped at `[64, 136]` on wide frames, plus the universal `[88, 112]` fallback sub-box maintaining `≥ 5.25u` clearance inside `AIR_HOSTILE`, `SUB_HOSTILE`, and `DIAMOND_PATH`) alongside the existing `FRAME_SAFE_ZONE` export for backward compatibility.
- Extend `IconRenderContext` in [`packages/core/src/registry/types.ts`](../../packages/core/src/registry/types.ts) so icon renderers receive `contour: FrameContour`, `octagon: ConstructionOctagon`, and optional full-frame clip metadata (e.g., `layout?: 'octagon' | 'full-frame'` on `EntityIconDefinition` or helper wrapper).
- Add shared full-frame path builders in [`packages/core/src/sets-helpers.ts`](../../packages/core/src/sets-helpers.ts) (e.g., `fullFrameCross`, `fullFrameDiagonal`, `fullFrameHorizontalBar`, `fullFrameVerticalBar`, `fullFrameChevron`, `fullFrameBottomDome`, `fullFrameWave`) ready for Ticket [009](009-icon-craft-and-full-frame-overhaul.md).
- Update SVG AST builders/serializer in `packages/core/src/svg/` if `<defs>` / `<clipPath>` support is needed, preserving strict XSS-safe attribute escaping and zero runtime dependencies.
- Add comprehensive unit tests in `packages/core/test/` verifying:
  - Exact analytical anchor points and `xSpan(y)` / `ySpan(x)` intersections across all 16 frame geometries (6 battle dimensions × 4 affiliation shapes).
  - All 8 Construction Octagon vertices maintain `≥ 5.5` base units perpendicular clearance inside every frame geometry (including Hostile Diamond, Air Hostile pointed roof, and Sea Subsurface Hostile V-bottom), and frame-contour-aware Sector 1/2 regions (plus the universal `[88, 112]` fallback sub-box) maintain `≥ 5.0` base units perpendicular clearance across all 16 frame contours.
  - Deterministic `<clipPath>` emission and collision-free unique IDs when multiple clipped symbols appear on the same HTML page.

## Non-Goals

- Re-authoring the 140 curated symbol set icons to use full-frame / octagon coordinates (covered in [Ticket 009](009-icon-craft-and-full-frame-overhaul.md)).
- Implementing `opticalSizing` curves or `detail` LOD options (covered in [Ticket 010](010-optical-sizing-and-detail-lod.md)).
- Changing `@mil-std-icons/react` or `apps/playground` UI.

## Observable Completion Criteria

- `FrameGeometry` exposes `contour` (anchors + `xSpan`/`ySpan`/`containsPoint`) and `octagon` (8-vertex Construction Octagon + frame-contour-aware Sector 1/2 bounds with `inset >= 5u` and universal `[88, 112]` fallback) for every supported battle dimension and affiliation shape.
- `IconRenderContext` provides `frame.contour` and `octagon`, and `packages/core/src/sets-helpers.ts` exports reusable full-frame geometry helpers.
- Deterministic, XSS-safe inner frame `<clipPath>` support works cleanly in serialized SVG strings and `@mil-std-icons/react` AST-to-React rendering without breaking existing v0.1 tests.
- New unit tests verify exact anchor math, chord intersections, octagon clearance across all 16 frame variants, and clip-path determinism.
- `pnpm typecheck`, `pnpm lint`, `pnpm build`, `pnpm test`, and `pnpm test:e2e` pass cleanly.
