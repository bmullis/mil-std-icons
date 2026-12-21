# Ticket 012: Extended Frame Geometry for Space, Activities, Cyberspace, and Unframed Control Measures

- **Triage Label:** `ready-for-agent` (see [triage labels](../agents/triage-labels.md))
- **Dependencies:** [Ticket 008](008-frame-aware-geometry-engine.md), [Ticket 010](010-optical-sizing-and-detail-lod.md), [ADR-0002](../adr/0002-frame-aware-geometry-and-optical-sizing.md), [ADR-0003](../adr/0003-v02-legacy-and-extended-symbol-sets.md)

## Goal

Extend `@mil-std-icons/core`'s analytical `FrameContour`, `frames.ts`, and `renderSymbol` geometry pipeline to support MIL-STD-2525D/E **Frame** shapes for Space (`05`), Activities (`40`), and Cyberspace (`60`), plus unframed rendering and custom per-entity geospatial anchors for Point Control Measures (`25`) with full `opticalSizing` and `detail` LOD compatibility.

## Scope

- **Space (`05` / `06` / `50`) capped open-bottom arch frame (`BattleDimension: 'space'`):**
  - Separate `'space'` from `'air'` in [`packages/core/src/renderer/frames.ts`](../../packages/core/src/renderer/frames.ts) `resolveBattleDimension()` and `getRawFrameSpec()`.
  - Render the MIL-STD-2525D/E Space **Frame**: open-bottom arch matching Air geometry plus the solid dark/black interior top cap across all four affiliation shapes — Friend (domed arch cap), Hostile (pointed triangular roof cap), Neutral (rectangular top cap), and Unknown (top-lobe cap) — respecting all 4 built-in **Themes** (`standard`, `low-light`, `high-contrast`, `monochrome`), `resolved` vs. `css-vars` modes, dark-map halos, and dashed Planned/Suspect/Assumed strokes.
  - Implement exact analytical `FrameContour` entries in [`packages/core/src/renderer/contours.ts`](../../packages/core/src/renderer/contours.ts) for all 4 Space shapes (`nw`/`ne`/`se`/`sw`/`top`/`bottom`/`left`/`right`, `xSpan`, `ySpan`, `containsPoint`, `sector1Bounds`, `sector2Bounds`) accounting for top-cap interior clearance so Space Main Icons and Sector 1 modifiers never collide with the cap.
- **Activities (`40`) frame treatment (`BattleDimension: 'activity'`):**
  - Add `'activity'` to `BattleDimension` in `frames.ts`, rendering the MIL-STD-2525D/E Activities **Frame** (standard closed ground frame shapes across Friend rectangle, Hostile diamond, Neutral square, and Unknown quatrefoil paired with the characteristic Activities solid top-corner/interior tick bars per MIL-STD-2525D/E).
  - Verify analytical `FrameContour`, `ConstructionOctagon`, and Sector 1/2 bounds maintain clean clearance from the Activities corner markers across all 4 affiliation shapes.
- **Cyberspace (`60`) frame family (`BattleDimension: 'cyberspace'` or ground-family mapping):**
  - Support MIL-STD-2525D/E Cyberspace (`60`) across Friend, Hostile, Neutral, and Unknown ground frame contours with full Status, HQ/Task Force/Dummy, Context badge, and Exterior Amplifier support.
- **Unframed Point Control Measures (`25`) rendering (`BattleDimension: 'control-measure'`):**
  - Add `'control-measure'` to `BattleDimension` with an explicit unframed contract (`isUnframed: true` on `FrameGeometry`) so Symbol Set `25` does not draw an enclosing affiliation **Frame** fill or border.
  - Provide unframed point graphics access to affiliation stroke/fill tokens, dark-map halo rendering (`tokens.haloWidth` / `tokens.haloColor`), Planned/Anticipated dashed line state (`frame.dashed`), automatic `opticalSizing` compensation (`20px–64px`), and `detail` LOD compatibility.
  - Provide a crisp unframed fallback glyph (e.g., affiliation-colored tactical point crosshair/diamond marker) when a Set `25` entity code is unregistered so `fallback: true` remains visibly clear on both light and dark maps.
- **Per-entity custom geospatial anchor points:**
  - Extend `EntityIconDefinition` in [`packages/core/src/registry/types.ts`](../../packages/core/src/registry/types.ts) with an optional anchor declaration (e.g., `anchor?: 'center' | 'bottom-tip' | Point2D`) and optional unframed layout contract (`layout?: 'octagon' | 'full-frame' | 'unframed'`).
  - Update [`packages/core/src/renderer/render.ts`](../../packages/core/src/renderer/render.ts) so `RenderSymbolResult.anchor` computes exact CSS pixel coordinates for custom entity anchors (respecting `hqAnchor` precedence when an HQ staff is present) and expands `viewBox` cleanly around unframed graphics and their optical halos.
  - Verify `@mil-std-icons/core/maplibre` `computeMapLibreIconOffset()` produces exact pixel offsets for both `'bottom-tip'` and `'center'` Control Measure anchors.
- **Unit tests:**
  - Expand `packages/core/test/frame-geometry.test.ts` to cover all new Space (`05`), Activities (`40`), Cyberspace (`60`), and Control Measures (`25`) contours, anchor points, `xSpan`/`ySpan`/`containsPoint` math, and Construction Octagon / Sector 1–2 clearances.
  - Expand `packages/core/test/renderer.test.ts`, `packages/core/test/optical-and-lod.test.ts`, and `packages/core/test/maplibre.test.ts` to verify Space caps, Activities corner marks, unframed Control Measure rendering (including Planned dashed stroke, dark-map halos, optical sizing at `20px–64px`, and `detail` LOD), and custom `'bottom-tip'` vs. `'center'` anchor offsets.

## Non-Goals

- Authoring the curated entity catalogs for Sets `05`, `40`, `60` (covered in [Ticket 013](013-space-activities-cyberspace-sets.md)) or Set `25` (covered in [Ticket 014](014-control-measures-and-extended-cot.md)).
- Multi-point, line, corridor, or polygon area tactical graphics (deferred to v0.3+).

## Observable Completion Criteria

- `buildFrameGeometry` produces exact analytical `FrameContour` and `ConstructionOctagon` geometry for Space (`05`), Activities (`40`), Cyberspace (`60`), and Control Measures (`25`) across all 4 affiliation shapes without regressing any existing v0.1 frame geometry tests.
- Space (`05`) renders its distinct top-capped open arch and Activities (`40`) renders its distinct activity frame treatment cleanly across all 4 built-in themes in both `resolved` and `css-vars` modes.
- Control Measures (`25`) render unframed with affiliation colors, dark-map halos, `opticalSizing` compensation (`20px–64px`), `detail` LOD compatibility, and exact `'bottom-tip'` / `'center'` / custom `Point2D` geospatial anchors reflected in `RenderSymbolResult.anchor` and `computeMapLibreIconOffset()`.
- `pnpm typecheck`, `pnpm lint`, `pnpm build`, and `pnpm test` pass cleanly.
