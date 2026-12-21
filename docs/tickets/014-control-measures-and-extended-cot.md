# Ticket 014: Point Control Measures (`25`), `sets/all` Barrel, and Extended CoT Bridge

- **Triage Label:** `ready-for-agent` (see [triage labels](../agents/triage-labels.md))
- **Dependencies:** [Ticket 005](005-cot-bridge-and-markers.md), [Ticket 012](012-extended-frame-geometry.md), [Ticket 013](013-space-activities-cyberspace-sets.md), [ADR-0003](../adr/0003-v02-legacy-and-extended-symbol-sets.md)

## Goal

Author the unframed MIL-STD-2525D/E Point Control Measures **Symbol Set** (`@mil-std-icons/core/sets/control-measures`, `25`), introduce the `@mil-std-icons/core/sets/all` convenience barrel exporting all 11 sets while keeping `sets/core` frozen at 7 sets, and extend `@mil-std-icons/core/cot` with bidirectional mappings for Space, Control Measures, Activities, and Cyberspace.

## Scope

- **`@mil-std-icons/core/sets/control-measures` (Symbol Set `25`, ~25–35 curated point tactical graphics):**
  - Export `controlMeasuresSymbolSet` from `packages/core/src/sets/control-measures.ts` and declare `./sets/control-measures` in [`packages/core/package.json`](../../packages/core/package.json) `exports`.
  - Render using the unframed Control Measure contract from Ticket [012](012-extended-frame-geometry.md): affiliation color strokes/fills, crisp dark-map halos (`tokens.haloWidth` / `tokens.haloColor`), Planned/Anticipated dashed support, automatic `opticalSizing` (`20px–64px`), and explicit per-entity geospatial anchors (`'bottom-tip'` vs. `'center'`).
  - Curated point tactical graphics (~25–35) spanning core operational categories:
    - **Maneuver & Navigation (`'bottom-tip'` pins / points):** Checkpoint, Contact Point, Coordination Point, Decision Point, Linkup Point, Passage Point, Rally Point, Release Point, Start Point, Waypoint, Point of Departure.
    - **Aviation & Airspace (`'bottom-tip'` / `'center'`):** Landing Zone (LZ), Pickup Zone (PZ), Drop Zone (DZ), Air Control Point (ACP), Forward Arming and Refueling Point (FARP), Downed Aircrew Pickup Point.
    - **Fires & Targets (`'center'` crosshairs / target marks):** Target Reference Point (TRP), Point / Single Target, Nuclear Target, Fire Support / Aim Point.
    - **Reconnaissance & Tactical (`'bottom-tip'` / `'center'`):** Observation Post / Outpost (OP), Combat Outpost, Sensor Outpost, Ambush (point), Pass / Defile, Bridge / Crossing Point.
    - **Protection & Obstacles (`'center'` / `'bottom-tip'`):** Minefield (point), Obstacle Point, Booby Trap / IED Point, CBRN Contaminated Point.
    - **Sustainment & Medical (`'bottom-tip'`):** Supply Point, Ammunition Supply Point (ASP), Medevac / Casevac / Casualty Collection Point (CCP), Ambulance Exchange Point (AXP), Detainee Collection Point.
- **`@mil-std-icons/core/sets/all` convenience barrel:**
  - Add `packages/core/src/sets/all.ts` exporting `allSymbolSets` (an immutable 11-tuple combining the 7 `coreSymbolSets` + `spaceSymbolSet`, `controlMeasuresSymbolSet`, `activitiesSymbolSet`, `cyberspaceSymbolSet`) and re-exporting all 11 individual set definitions.
  - Declare `./sets/all` in `packages/core/package.json` `exports` while leaving `@mil-std-icons/core/sets/core` strictly backwards-compatible (7 v0.1 sets).
- **Extended CoT Bridge mappings (`@mil-std-icons/core/cot`):**
  - Extend [`packages/core/src/cot/mappings.ts`](../../packages/core/src/cot/mappings.ts) (and `SYMBOL_SET_DEFAULT_COT_PATH`) with bidirectional CoT ↔ 20-digit **SIDC** mappings covering:
    - **Space (`05`):** `a-*-P-*` (space vehicle, satellite, crewed spacecraft, space station, launch vehicle, comms/ISR/navigation/weather/ASAT satellite, space debris).
    - **Activities (`40`):** `a-*-O-*` stability/incident atom paths mapped cleanly to Set `40` entities (disturbances, bombings/IED, kidnapping, hijacking, piracy, smuggling, SAR/humanitarian).
    - **Cyberspace (`60`):** Cyberspace operations/threat/infrastructure CoT paths mapped cleanly to Set `60` entities with reverse `sidcToCot` support.
    - **Point Control Measures (`25`):** Tactical point graphic CoT atom mappings (`a-*-G-G-G-P-*` / control measure paths) and documented interoperability with existing non-atom `b-m-p-*` tactical markers without breaking any v0.1 `renderCotSymbol` behavior.
  - Update `renderCotSymbol` default registry behavior cleanly (using `allSymbolSets` when no explicit `sets`/`registry` is passed, OR documenting and verifying that `cotToSidc`/`sidcToCot` remain completely tree-shakeable from SVG icon geometry).
- **Tests:**
  - Add unit tests in `packages/core/test/symbol-sets.test.ts` validating all 25–35 Control Measure entities across all 4 primary affiliations and all 4 built-in themes, verifying unframed rendering, halo emission, `20px–64px` optical sizing, and exact `'bottom-tip'` vs. `'center'` anchor coordinates (including `computeMapLibreIconOffset()`).
  - Expand `packages/core/test/cot.test.ts` covering round-trip `cotToSidc` / `sidcToCot` and `renderCotSymbol` vectors for Space, Control Measures, Activities, and Cyberspace alongside existing v0.1 CoT atom and non-atom marker tests.
  - Expand `packages/core/test/exports.test.ts` and `packages/core/test/tree-shaking.test.ts` verifying `sets/all` exports all 11 sets, `sets/core` stays at 7 sets, importing `control-measures` alone excludes the other 10 sets, and importing `cotToSidc`/`sidcToCot` excludes all 11 symbol-set SVG bundles.

## Non-Goals

- Multi-point, polyline, corridor, or polygon area Control Measures (deferred to v0.3+).
- Playground UI updates or Playwright E2E changes (covered in [Ticket 015](015-playground-v02-and-release-prep.md)).

## Observable Completion Criteria

- `@mil-std-icons/core/sets/control-measures` exports 25–35 curated unframed MIL-STD-2525D/E point tactical graphics with explicit `'bottom-tip'` / `'center'` geospatial anchors, affiliation colors, dark-map halos, optical sizing, and canonical ARIA labels.
- `@mil-std-icons/core/sets/all` exports all 11 symbol sets (`allSymbolSets`), while `@mil-std-icons/core/sets/core` remains strictly unchanged at the 7 v0.1 sets.
- `@mil-std-icons/core/cot` maps and round-trips Space (`a-*-P-*`), Point Control Measures, Activities, and Cyberspace CoT types with zero regressions to v0.1 atom or non-atom marker behavior.
- Automated esbuild tree-shaking tests confirm strict isolation of `sets/control-measures` and `cotToSidc`/`sidcToCot`.
- `pnpm typecheck`, `pnpm lint`, `pnpm build`, and `pnpm test` pass cleanly.
