# Ticket 004: Core Tactical Pack Symbol Sets (7 Sets, Tree-Shakeable Subpaths)

- **Triage Label:** `ready-for-agent` (see [triage labels](../agents/triage-labels.md))
- **Dependencies:** [Ticket 002](002-sidc-engine.md), [Ticket 003](003-svg-renderer-frames-themes.md), [ADR-0001](../adr/0001-architecture.md)

## Goal

Author ~100–150 curated, spec-grounded **Main Icon** and high-frequency Sector 1/2 **Modifier** definitions across the 7 v0.1 Core Tactical Pack **Symbol Sets**, exposed via strictly tree-shakeable `@mil-std-icons/core/sets/*` subpath exports.

## Scope

- Modular, side-effect-free subpath entrypoints under `@mil-std-icons/core/sets/*`:
  - `@mil-std-icons/core/sets/air` (`01` Air): fixed-wing, rotary-wing, UAV/UAS, fighter, bomber, attack, cargo/transport, tanker, reconnaissance/ISR, medevac, civilian aircraft, plus core sector modifiers.
  - `@mil-std-icons/core/sets/air-missile` (`02` Air Missile): generic missile, ballistic, cruise, air-to-air, air-to-surface, surface-to-air, anti-ship, interceptor.
  - `@mil-std-icons/core/sets/land-unit` (`10` Land Unit): infantry, mechanized infantry, motorized infantry, airborne, air assault, armor/tank, cavalry/reconnaissance, field artillery, air defense, engineer, signal, intelligence/EW, aviation, logistics/supply, medical, military police, headquarters, special operations, mortar, anti-tank, CBRN, civil affairs, plus common Sector 1 & 2 modifiers (e.g., airborne, mountain, amphibious, heavy/medium/light, HQ/command).
  - `@mil-std-icons/core/sets/land-equipment` (`15` Land Equipment): rifle/small arms, machine gun, mortar, howitzer/artillery, tank, armored personnel carrier/IFV, utility/wheeled vehicle, truck, radar/sensor, launcher/SAM, UAV ground station, bridging/engineering vehicle.
  - `@mil-std-icons/core/sets/land-installations` (`20` Land Installations): military base/camp, airport/airbase, seaport, logistics depot, communications/relay tower, radar site, hospital/medical facility, power plant, bridge, command post/TOC, fuel storage, checkpoint.
  - `@mil-std-icons/core/sets/sea-surface` (`30` Sea Surface): combatant, carrier, cruiser, destroyer, frigate, corvette, littoral/patrol craft, amphibious warfare ship, mine warfare, auxiliary/logistics, merchant/cargo, tanker, fishing, civilian/leisure, unmanned surface vessel (USV).
  - `@mil-std-icons/core/sets/sea-subsurface` (`35` Sea Subsurface): submarine, nuclear/conventional submarine, autonomous underwater vehicle (UUV/ROV), sea mine, torpedo, diver, underwater decoy.
  - Optional convenience barrel `@mil-std-icons/core/sets/core` exporting the full v0.1 Core Tactical Pack bundle for apps that want all 7 sets at once.
- Explicit registration / passing API so `renderSymbol(sidc, { sets: [landUnit, air] })` (or a scoped renderer instance `createRenderer({ sets: [...] })`) lets bundlers tree-shake unused symbol sets completely.
- Metadata catalog per symbol set (entity code → canonical name for ARIA labels + icon AST geometry) so `describeSidc` and the playground catalog share a single source of truth.
- Unit tests verifying:
  - Total curated icon coverage falls cleanly in the ~100–150 range across all 7 sets.
  - Every icon entry has valid geometry within the frame inner safe-zone bounds, valid XML serialization, and non-empty canonical label metadata.
  - Bundle/tree-shaking check confirming importing only `@mil-std-icons/core/sets/land-unit` does not pull in sea or air symbol tables.

## Non-Goals

- Full ~2,500+ MIL-STD-2525D/E entity completeness.
- Space (`05`), Control Measures (`25`), Activities (`40`), or Cyberspace (`60`) symbol sets (deferred to v0.2+).
- CoT non-atom tactical markers (covered by Ticket 005).

## Observable Completion Criteria

- All 7 subpath exports (`air`, `air-missile`, `land-unit`, `land-equipment`, `land-installations`, `sea-surface`, `sea-subsurface`) plus `core` build cleanly and are declared in `packages/core/package.json` `exports`.
- At least 100 curated **Entity Code** icons (target 100–150) are implemented across the 7 sets with `fallback: false` when rendered with their corresponding symbol set.
- Every curated icon renders cleanly inside Friend, Hostile, Neutral, and Unknown **Frames** without overflowing the frame safe zone.
- An automated bundler/tree-shaking test verifies that a minimal entry importing only `land-unit` excludes icon tables from the other 6 symbol sets.
- `pnpm --filter @mil-std-icons/core test` and `pnpm build` pass cleanly.
