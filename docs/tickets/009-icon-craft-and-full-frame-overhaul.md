# Ticket 009: Icon Craft, Full-Frame Land Unit Overhaul, and Octagon Proportion Upgrade

- **Triage Label:** `ready-for-agent` (see [triage labels](../agents/triage-labels.md))
- **Dependencies:** [Ticket 008](008-frame-aware-geometry-engine.md), [ADR-0002](../adr/0002-frame-aware-geometry-and-optical-sizing.md), [Small-Scale Readability & Frame-Aware Geometry Study](../research/small-scale-readability-and-frame-geometry.md)

## Goal

Overhaul all 140 curated v0.1 **Main Icons** and Sector 1/2 **Modifiers** across all 7 **Symbol Sets** to use the frame-aware geometry engine from Ticket [008](008-frame-aware-geometry-engine.md)—upgrading all 15 MIL-STD-2525D/E full-frame icons to clean edge-to-edge attachment, eliminating compound icon collisions (starting with Amphibious Infantry), expanding center-zone icons to Construction Octagon proportions, and enlarging cramped micro-typography.

## Scope

- **Full-Frame Land Unit (`10`) & Hospital (`20`) overhaul (15 entities):**
  - Upgrade `10/121100` Infantry (`nw ↔ se`, `ne ↔ sw`), `10/121101` Amphibious Infantry (full-frame `X` + full-width edge-to-edge sinusoidal wave along `y = 100` with clean center phase, resolving the wave-on-leg collision), `10/121102` Mechanized Infantry (full-frame `X` + expanded octagon Armor stadium), `10/121104` Motorized Infantry (full-frame `X` + full-frame vertical bar `top → bottom`), `10/121000` Combined Arms (full-frame `X` + octagon Armor stadium + distinct central disc), `10/120300` Amphibious (full-width edge-to-edge wave), `10/121300` Reconnaissance (`sw → ne`), `10/111000` Signal (`nw → se` lightning bolt), `10/120400` Anti-Tank (`sw → top → se`), `10/130100` Air Defense (bottom-anchored full-frame dome), `10/130102` Air Defense Missile (full-frame dome + cleanly separated upper missile), `10/161300` Medical (`top → bottom`, `left → right`), `10/161301` Medical Treatment Facility (full-frame Medical cross + spaced H-bars), `10/163400` Supply (full-width lower horizontal bar along `xSpan(y_supply)`), and `20/120702` Hospital (full-frame Medical cross + H-bars).
  - Verify every full-frame icon conforms cleanly to Friend (rectangle), Hostile (diamond), Neutral (square), and Unknown (quatrefoil) inner contours with zero exterior bleed and zero floating gap.
- **Compound collision fixes & Octagon expansion across all 7 symbol sets (`01`, `02`, `10`, `15`, `20`, `30`, `35`):**
  - Expand center-zone graphical icons from `56 × 44` to the `88 × 60` Construction Octagon (`Armor`, `Field Artillery`, `Rotary Wing`, `Fixed Wing`, `UAS`, `Engineer`, `Mechanized Engineer`, `Self-Propelled Artillery`, `Transportation`, `Tank`, `AFV/APC`, `Radar Site`, `Checkpoint`, `Surface Combatant`, `Ship Hulls`, `Submarine`, etc.), resolving cramped interior counters and high-frequency line clutter identified in Section 4.1 of the [research study](../research/small-scale-readability-and-frame-geometry.md).
  - Upgrade `10/110600` Psychological Operations from tiny `12u` `PSYOP` text to the MIL-STD-2525D/E graphical broadcast loudspeaker symbol.
- **Typography legibility upgrade across all 7 symbol sets:**
  - Enlarge text-primary Main Icons (`C2`, `CA`, `SF`, `SOF`, `EOD`, `MP`, `SEC`, `EW`, `MI`, `HQ`, `MIL`) to `28–30u` (2-char) / `22–24u` (3-char) inside the Construction Octagon.
  - Rebalance compound graphic + role-label layouts across Sets `01`, `02`, `15`, `20`, `30`, and `35` so role codes (`A`, `F`, `F/B`, `EW`, `CIV`, `A/A`..`ASM`, `TOC`, `H`, `CV`..`LE`, `NS`, `UUV`) increase from `9.5–13u` to `15–20u`.
  - Adapt Sector 1/2 graphical and textual modifiers (`Airborne`, `Air Assault`, `Mountain`, `Amphibious`, `Tracked`, `Wheeled`, `ATK`, `MOT`, `ASW`, etc.) to each frame's contour-aware `sector1` / `sector2` bounds (`y ∈ [58, 68]` / `[132, 142]`, `xSpan` with `inset >= 5u`, respecting the universal `[88, 112]` fallback sub-box on angled Air/Subsurface Hostile frames) with `10.5–12u` lettering.
- **Update geometry contract tests (`packages/core/test/symbol-sets.test.ts`):**
  - Replace the single static rectangle assertion with dual-contract validation: full-frame entities validated against `frame.contour.containsPoint(...)` (or clip-path containment) across all 4 primary affiliations, and octagon entities validated against the 8-vertex Construction Octagon across all 4 primary affiliations.
  - Preserve strict tree-shaking isolation across `@mil-std-icons/core/sets/*` (`packages/core/test/tree-shaking.test.ts`).

## Non-Goals

- Adding new entities outside the curated 140 v0.1 Core Tactical Pack catalog (keep entity counts stable and backwards-compatible).
- Implementing `opticalSizing` stroke/halo/font compensation or `detail` LOD modes (covered in [Ticket 010](010-optical-sizing-and-detail-lod.md)).

## Observable Completion Criteria

- All 15 full-frame entities attach edge-to-edge cleanly across Friend, Hostile, Neutral, and Unknown frames with zero extrusion outside frame boundaries and zero floating gap.
- Amphibious Infantry (`10/121101`), Mechanized Infantry (`10/121102`), Combined Arms (`10/121000`), Air Defense Missile (`10/130102`), and Mechanized Engineer (`10/140701`) render with zero element collisions in Playwright visual inspection across `20px–64px`.
- All remaining center-zone icons occupy MIL-STD Construction Octagon proportions and pass automated dual-contract containment tests across all 140 entities × 4 primary affiliations (560 combinations) plus all Sector 1/2 modifiers.
- Tree-shaking test (`packages/core/test/tree-shaking.test.ts`), `pnpm typecheck`, `pnpm lint`, `pnpm build`, `pnpm test`, and `pnpm test:e2e` (including the Readability Lab visual baseline) pass cleanly with zero console errors.
