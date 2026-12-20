# Ticket 005: CoT Bridge, Non-Atom Tactical Markers, and Rusty TAK Seam

- **Triage Label:** `ready-for-agent` (see [triage labels](../agents/triage-labels.md))
- **Dependencies:** [Ticket 002](002-sidc-engine.md), [Ticket 003](003-svg-renderer-frames-themes.md), [Ticket 004](004-core-symbol-sets.md), [ADR-0001](../adr/0001-architecture.md)

## Goal

Implement `@mil-std-icons/core/cot` to translate Cursor on Target (**CoT Type**) strings to and from 20-digit **SIDCs**, render non-atom **Tactical Markers** (alerts, waypoints, pins), and expose the `renderCotSymbol(cotType, options)` seam for Rusty TAK.

## Scope

- CoT Atom (`a-*`) ↔ 20-digit **SIDC** bidirectional bridge:
  - `cotToSidc(cotType: string)` mapping CoT affiliation characters (`f`, `h`, `n`, `u`, `a`, `s`, `p`, `j`, `k`, etc.), battle dimension (`A` Air, `G` Ground, `S` Sea Surface, `U` Subsurface), and hierarchical function codes (e.g., `a-f-G-U-C-I`, `a-h-A-M-F-Q`, `a-n-S`, `a-u-G`, `a-f-G-E-V`, `a-f-G-I`) into valid 20-digit MIL-STD-2525D/E **SIDCs**.
  - `sidcToCot(sidc: string)` converting supported 20-digit **SIDCs** back into canonical CoT Atom type strings.
  - Hierarchical prefix fallback: if an extended CoT leaf subtype (e.g., `a-f-G-U-C-I-Z-X`) is not explicitly mapped, walk up the CoT hierarchy to the most specific known **Entity Code** before falling back to a framed **Fallback Symbol**.
- CoT non-atom **Tactical Markers** (`b-*` and operational TAK events) rendered through the same XSS-safe SVG AST and dual-mode **Theme** pipeline:
  - Emergency / Alert beacons (`b-a-o-tbl` 911/Alert, `b-a-o-can` Cancel, `b-a-o-pan` Ring the Bell / Panic, `b-a-o-opn` Troops in Contact / GeoFence breach, `b-a-g` generic alarm)
  - Waypoints, checkpoints, and map pins (`b-m-p-w`, `b-m-p-s-p-i` SPI / Sensor Point of Interest, `b-m-p-s-m` Spot Map / colored pin, `b-m-p-c` Checkpoint / Contact point, `b-m-p-t` Target / Objective)
  - Generic non-atom fallback marker so any unrecognized `b-*` or non-atom **CoT Type** still renders a crisp, legible marker with an accessible label rather than failing.
- First-class Rusty TAK integration seam:
  - `renderCotSymbol(cotType: string, options?: RenderCotSymbolOptions)` accepting any atom or non-atom **CoT Type** (plus theme, mode, size, custom title/ARIA override, and optional symbol sets) and returning the standard rendered SVG result (`{ svg, ast, width, height, anchor, ariaLabel, fallback, sidc?, cotType }`).
  - Always returns a valid, non-empty SVG symbol even for unknown/malformed CoT inputs (using an unknown-affiliation fallback or generic marker and flagging `fallback: true`).
- Unit tests covering common TAK/CoT vectors (atom units, aircraft, ships, submarines, equipment, installations, hierarchical fallback, non-atom alerts/waypoints/pins, round-trip `cotToSidc`/`sidcToCot`, theme compatibility, and malformed input resilience).

## Non-Goals

- Full XML CoT event envelope parsing (latitude/longitude/stale/detail XML belongs in TAK clients such as Rusty TAK, not in an icon library).
- Legacy 15-character MIL-STD-2525C conversion (deferred to v0.2).
- Custom TAK iconset `.zip` ingestion.

## Observable Completion Criteria

- `@mil-std-icons/core/cot` exports `cotToSidc`, `sidcToCot`, `parseCotType`, `renderCotSymbol`, and typed non-atom marker metadata with zero runtime dependencies.
- `renderCotSymbol` renders valid SVG across all 4 built-in **Themes** (both `resolved` and `css-vars` modes) for representative atom types (`a-f-G-U-C-I`, `a-h-A-M-F-Q`, `a-n-S`, `a-u-G`) and non-atom types (`b-a-o-tbl`, `b-m-p-w`, `b-m-p-s-p-i`, `b-m-p-c`).
- Unknown deep CoT atom subtypes degrade gracefully up the CoT hierarchy; unknown non-atom or malformed CoT strings return a clean fallback symbol with `fallback: true` and never throw.
- `pnpm --filter @mil-std-icons/core test` and `pnpm build` pass cleanly.
