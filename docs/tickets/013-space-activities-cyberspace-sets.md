# Ticket 013: Space (`05`), Activities (`40`), and Cyberspace (`60`) Symbol Sets

- **Triage Label:** `ready-for-agent` (see [triage labels](../agents/triage-labels.md))
- **Dependencies:** [Ticket 009](009-icon-craft-and-full-frame-overhaul.md), [Ticket 012](012-extended-frame-geometry.md), [ADR-0003](../adr/0003-v02-legacy-and-extended-symbol-sets.md)

## Goal

Author three new, strictly tree-shakeable MIL-STD-2525D/E **Symbol Sets** — Space (`05`), Activities (`40`), and Cyberspace (`60`) — with curated **Main Icons**, Sector 1/2 **Modifiers**, canonical ARIA descriptions, dual-contract geometry tests, and esbuild tree-shaking isolation tests while keeping `@mil-std-icons/core/sets/core` untouched.

## Scope

- **`@mil-std-icons/core/sets/space` (Symbol Set `05` Space, ~15–20 curated entities + Sector 1/2 modifiers):**
  - Export `spaceSymbolSet` from `packages/core/src/sets/space.ts` and declare `./sets/space` in [`packages/core/package.json`](../../packages/core/package.json) `exports`.
  - Curated entities (~15–20): Military Space Vehicle, Crewed Space Vehicle, Satellite, Space Station, Space Launch Vehicle, Communication Satellite, Reconnaissance / ISR Satellite, Navigation (GPS/PNT) Satellite, Weather / Meteorological Satellite, Early Warning / Missile Defense Satellite, Anti-Satellite (ASAT) Weapon, Orbital Transfer / Servicing Vehicle, Civilian / Commercial Satellite, Deep Space Probe, Space Debris, Re-entry Vehicle.
  - Curated Sector 1/2 modifiers: orbit regimes (`LEO`, `MEO`, `GEO`, `HEO`), payload roles (Optical, Radar, SIGINT, Jammer/EW, Communications).
- **`@mil-std-icons/core/sets/activities` (Symbol Set `40` Activities, ~15–20 curated entities + Sector 1/2 modifiers):**
  - Export `activitiesSymbolSet` from `packages/core/src/sets/activities.ts` and declare `./sets/activities` in `packages/core/package.json` `exports`.
  - Curated entities (~15–20): Incident, Criminal Activity, Civil Disturbance / Riot, Demonstration / Protest, Bombing / IED Explosion, Assassination / Murder, Kidnapping / Hostage, Hijacking, Arson / Fire, Sniper / Ambush Incident, Smuggling / Trafficking, Narcotics / Drug Operation, Arrest / Detention, Looting / Pillaging, Piracy, Sabotage, Search & Rescue / Humanitarian Event, Poisoning / CBRN Incident.
  - Curated Sector 1/2 modifiers: e.g., Attempted, Gang / Organized Crime, Terrorism / Insurgent, Jailed / Detained, Civilian, Military.
- **`@mil-std-icons/core/sets/cyberspace` (Symbol Set `60` Cyberspace, ~12–16 curated entities + Sector 1/2 modifiers):**
  - Export `cyberspaceSymbolSet` from `packages/core/src/sets/cyberspace.ts` and declare `./sets/cyberspace` in `packages/core/package.json` `exports`.
  - Curated entities (~12–16): Cyberspace Operations, Defensive Cyber Operations (DCO), Offensive Cyber Operations (OCO), Cyber Operations Center / SOC, Threat Actor / APT, Malware / Exploit, Botnet, Phishing / Social Engineering, Denial of Service (DDoS), Command & Control (C2) Server, Firewall / Network Defense Node, Critical Infrastructure / SCADA / ICS Node, Data Exfiltration / Breach, Wireless / RF Cyber Access Node.
  - Curated Sector 1/2 modifiers: e.g., Nation-State, Criminal, Hacktivist, Insider, Tactical, Strategic.
- **Icon craft, optical sizing, and ARIA consistency:**
  - Author all icons with shared helpers from [`packages/core/src/sets-helpers.ts`](../../packages/core/src/sets-helpers.ts) targeting the analytical `FrameContour` and 8-vertex MIL-STD Construction Octagon from Tickets [008](008-frame-aware-geometry-engine.md) and [012](012-extended-frame-geometry.md), with crisp stroke weights and legible uppercase lettering across `20px–64px` under default `opticalSizing: true`.
  - Register canonical human-readable names so `describeSidc` and `renderSymbol` emit clear ARIA labels (`aria-label` and `<title>`) for every new entity.
- **Keep `sets/core` strictly unchanged:**
  - Do NOT add Sets `05`, `40`, or `60` to `packages/core/src/sets/core.ts` (v0.1 `coreSymbolSets` remains the exact 7-tuple).
- **Tests:**
  - Expand `packages/core/test/symbol-sets.test.ts` with dual-contract geometry containment assertions across every entity and Sector 1/2 modifier in Sets `05`, `40`, and `60` across all 4 primary affiliations (`friend`, `hostile`, `neutral`, `unknown`), verifying zero extrusion outside `frame.contour` / `octagon`, valid XML serialization, and non-empty ARIA labels.
  - Expand `packages/core/test/tree-shaking.test.ts` and `packages/core/test/exports.test.ts` to prove importing any single new set (e.g., `@mil-std-icons/core/sets/space`) excludes all other 9 symbol sets and that `coreSymbolSets` remains pinned to the 7 v0.1 sets.

## Non-Goals

- Point Control Measures (`25`), the `@mil-std-icons/core/sets/all` barrel, or extended CoT bridge mappings (covered in [Ticket 014](014-control-measures-and-extended-cot.md)).
- Playground catalog or Readability Lab UI updates (covered in [Ticket 015](015-playground-v02-and-release-prep.md)).

## Observable Completion Criteria

- `@mil-std-icons/core/sets/space` (15–20 entities), `@mil-std-icons/core/sets/activities` (15–20 entities), and `@mil-std-icons/core/sets/cyberspace` (12–16 entities) build cleanly and are declared in `packages/core/package.json` `exports` with zero runtime dependencies.
- Every curated entity and Sector 1/2 modifier across Sets `05`, `40`, and `60` passes automated dual-contract geometry containment tests across Friend, Hostile, Neutral, and Unknown frames and renders with `fallback: false` and accurate ARIA descriptions.
- `coreSymbolSets` (`@mil-std-icons/core/sets/core`) remains strictly backwards-compatible with exactly the 7 v0.1 Core Tactical Pack sets.
- Automated esbuild tree-shaking tests verify strict per-set isolation for `space`, `activities`, and `cyberspace`.
- `pnpm typecheck`, `pnpm lint`, `pnpm build`, and `pnpm test` pass cleanly.
