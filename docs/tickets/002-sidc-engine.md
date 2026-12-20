# Ticket 002: 20-Digit SIDC Parser, Validator, Builder, and ARIA Labels

- **Triage Label:** `ready-for-agent` (see [triage labels](../agents/triage-labels.md))
- **Dependencies:** [Ticket 001](001-workspace-ci-foundation.md), [ADR-0001](../adr/0001-architecture.md), [GLOSSARY.md](../../GLOSSARY.md)

## Goal

Implement a strictly typed, standards-grounded 20-digit MIL-STD-2525D/E and APP-6D/E **SIDC** engine in `@mil-std-icons/core` covering parsing, structured validation, ergonomic building, and human-readable ARIA label generation.

## Scope

- Typed representations for all 20-digit **SIDC** fields:
  - Version (`10` / `11` / `13`, covering MIL-STD-2525D/E & APP-6D/E)
  - **Context** (`0` Reality, `1` Exercise, `2` Simulation)
  - **Standard Identity** (`0` Pending, `1` Unknown, `2` Assumed Friend, `3` Friend, `4` Neutral, `5` Suspect/Joker, `6` Hostile/Faker)
  - **Symbol Set** (`01` Air, `02` Air Missile, `10` Land Unit, `15` Land Equipment, `20` Land Installations, `30` Sea Surface, `35` Sea Subsurface, plus recognition of other valid spec two-digit symbol sets for graceful fallback)
  - **Status** (`0` Present, `1` Planned/Anticipated/Suspect, `2` Present/Fully Capable, `3` Present/Damaged, `4` Present/Destroyed, `5` Present/Full to Capacity)
  - **HQ/Task Force/Dummy** (`0`–`7` combinations)
  - **Amplifier** / Echelon / Mobility / Towed Array descriptor (`00`–`99` spec codes)
  - **Entity Code** (6 digits: entity, entity type, entity subtype)
  - Sector 1 **Modifier** (2 digits) and Sector 2 **Modifier** (2 digits)
- `parseSidc(sidc: string)` returning a discriminated result (valid parsed object or structured validation errors with digit span and reason) without throwing on malformed user input.
- `validateSidc(sidc: string)` returning boolean/structured diagnostics (length, numeric characters, known field ranges, context-identity compatibility).
- `buildSidc(input)` constructing a normalized 20-digit **SIDC** string with sensible defaults (e.g., Version `10`, Reality context, Present status, `00` unused modifiers).
- `describeSidc(sidcOrParsed)` generating concise, accessible English descriptions suitable for `aria-label` and SVG `<title>` (e.g., `"Friendly Infantry Unit"`, `"Hostile Rotary Wing Aircraft (Exercise)"`, `"Neutral Surface Combatant (Damaged)"`), gracefully falling back to identity + symbol set when an **Entity Code** is unrecognized.
- Comprehensive Vitest unit test suite covering valid SIDCs across all 7 Core Tactical Pack sets, edge cases (Exercise/Joker/Faker, all HQ/TF/Dummy combinations, all Status codes, invalid lengths, non-digit input, round-trip `parseSidc(buildSidc(x))`).

## Non-Goals

- 15-character MIL-STD-2525C parsing or normalization (explicitly deferred to v0.2).
- SVG path data or graphical rendering (covered by Tickets 003 and 004).
- CoT Type parsing or mapping (covered by Ticket 005).

## Observable Completion Criteria

- `parseSidc`, `validateSidc`, `buildSidc`, `describeSidc`, and supporting TypeScript enums/types are exported from `@mil-std-icons/core`.
- Round-trip property tests confirm `buildSidc(parseSidc(code).value) === code` across representative valid 20-digit SIDCs in all 7 Core Tactical Pack symbol sets.
- Invalid inputs (wrong length, non-ASCII/non-numeric characters, out-of-range fields) return structured error objects and never throw uncaught exceptions.
- `describeSidc` produces accurate, deterministic ARIA labels for known entities and clean fallback labels for unrecognized entity codes.
- `pnpm --filter @mil-std-icons/core test` and `pnpm typecheck` pass with zero errors and zero runtime dependencies.
