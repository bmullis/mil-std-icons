# Ticket 003: Pure-TS SVG Renderer, Affiliation Frames, Amplifiers, and Dual-Mode Themes

- **Triage Label:** `ready-for-agent` (see [triage labels](../agents/triage-labels.md))
- **Dependencies:** [Ticket 001](001-workspace-ci-foundation.md), [Ticket 002](002-sidc-engine.md), [ADR-0001](../adr/0001-architecture.md)

## Goal

Build the zero-dependency, XSS-safe SVG descriptor/AST renderer in `@mil-std-icons/core` that composes MIL-STD-2525D/E & APP-6D/E **Frames**, **Status** indicators, **HQ/Task Force/Dummy** marks, **Amplifiers**, dual-mode **Themes**, and **Fallback Symbol** rendering.

## Scope

- Typed, immutable SVG AST/descriptor model (`SvgNode`, `SvgDocument`) with an XSS-safe serializer (`serializeSvg`) that strictly escapes attribute values and text content (including `<title>` / accessible labels) and validates element/attribute names.
- Complete **Frame** geometry generator for all 7 Core Tactical Pack battle dimensions (Air / Air Missile open-bottom arches, Land Unit / Land Equipment / Land Installations ground frames, Sea Surface full frames, Sea Subsurface open-top arches) across all **Standard Identity** variants:
  - Friend, Hostile, Neutral, Unknown, Assumed Friend, Suspect, Pending
  - Exercise, Joker, and Faker variants (appropriate frame shape/stroke/badge conventions)
  - Dashed frame styling for Assumed Friend, Suspect, Pending, and Planned/Anticipated **Status**.
- **Status** operational condition bar rendering (Fully Capable, Damaged, Destroyed, Full to Capacity) and cross-out/indicator treatments.
- **HQ/Task Force/Dummy** graphical overlays (HQ staff, Task Force bracket, Feint/Dummy chevron, and all valid combinations).
- Exterior **Amplifier** rendering:
  - Echelon marks (Team/Crew through Army Group / Region)
  - Land mobility marks (Wheeled, Tracked, Half-Track, Towed, Rail, Over-Snow, Sled, Pack Animals, Barge, Amphibious)
  - Sea/Subsurface towed array marks
  - Dynamic `viewBox` and anchor calculation so exterior amplifiers and HQ staffs never clip.
- Four built-in **Themes**:
  - `standard` (Standard MIL-STD colors)
  - `low-light` (Low-Light TOC / NVG-friendly desaturated dark-map palette with legible halo/contrast)
  - `high-contrast` (WCAG-oriented high-contrast fill/stroke separation)
  - `monochrome` (single-ink dark/light adaptable strokes)
- Dual-mode theme output:
  - Default `mode: 'resolved'` embeds concrete hex/rgba colors inline so standalone `<img>`, `data:image/svg+xml`, Canvas, and MapLibre `map.addImage()` work with zero external CSS.
  - Opt-in `mode: 'css-vars'` emits `var(--msi-*, <fallback>)` CSS custom properties for live DOM/React theming while preserving sensible fallbacks.
- Pluggable icon-registry lookup so rendering any valid 20-digit **SIDC** whose **Entity Code** is unregistered (or not yet implemented) automatically produces a clean **Fallback Symbol** (accurate frame, status, HQ/TF/Dummy, amplifiers) with a `fallback: true` metadata flag.
- Unit tests covering SVG escaping/XSS vectors (e.g., `<script>`, quotes, angle brackets in custom labels/options), all affiliation frame geometries, status/HQ/TF/echelon/mobility combinations, all 4 themes in both `resolved` and `css-vars` modes, and fallback behavior.

## Non-Goals

- Populating the ~100–150 curated **Main Icon** and **Modifier** graphics for the 7 symbol sets (covered by Ticket 004).
- CoT Type mapping or non-atom **Tactical Markers** (covered by Ticket 005).
- Browser Canvas/ImageBitmap rasterization or React JSX components (covered by Ticket 006).

## Observable Completion Criteria

- `renderSymbol(sidc, options)` returns a structured result containing `{ svg, ast, width, height, anchor, ariaLabel, fallback, parsed }` with zero browser-global dependencies (runs identically in Node/Vitest).
- Serialized SVG output parses as valid XML and passes automated XSS-injection unit tests for all user-supplied string options.
- All 7 **Standard Identity** classes + Exercise/Joker/Faker variants, all **Status** codes, all 8 **HQ/Task Force/Dummy** states, and echelon/mobility **Amplifiers** render without clipping outside the computed `viewBox`.
- All 4 built-in **Themes** produce valid color tokens in both `resolved` (no `var(` occurrences) and `css-vars` (contains `--msi-` tokens with fallbacks) modes.
- Valid 20-digit SIDCs with unimplemented entity codes return `fallback: true` and render a valid frame-only **Fallback Symbol**.
- `pnpm --filter @mil-std-icons/core test` and `pnpm typecheck` pass cleanly.
