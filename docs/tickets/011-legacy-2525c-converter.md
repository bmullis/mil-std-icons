# Ticket 011: Legacy 15-Character MIL-STD-2525C Converter (`@mil-std-icons/core/legacy`)

- **Triage Label:** `ready-for-agent` (see [triage labels](../agents/triage-labels.md))
- **Dependencies:** [Ticket 002](002-sidc-engine.md), [ADR-0003](../adr/0003-v02-legacy-and-extended-symbol-sets.md)

## Goal

Implement a strictly tree-shakeable `@mil-std-icons/core/legacy` subpath that detects and converts legacy 15-character MIL-STD-2525C SIDC strings into valid 20-digit MIL-STD-2525D/E **SIDCs** with structured lossy-field diagnostics, while keeping the root `@mil-std-icons/core` bundle completely free of 2525C lookup tables.

## Scope

- **Subpath entrypoint & manifest exports:**
  - Add `packages/core/src/legacy.ts` and internal implementation modules under `packages/core/src/legacy/` (`types.ts`, `constants.ts`, `mappings.ts`, `convert.ts`, `index.ts`).
  - Declare `./legacy` in [`packages/core/package.json`](../../packages/core/package.json) `exports` (`types: "./dist/legacy.d.ts"`, `import: "./dist/legacy.js"`) with zero runtime dependencies and `"sideEffects": false`.
- **Public API exports:**
  - `isSidc15(input: unknown): input is string`: fast, strict structural detector for 15-character MIL-STD-2525C codes (accepting standard uppercase/case-insensitive coding schemes `S`, `G`, `W`, `I`, `O`, `E` and `-` / `*` filler characters where defined by 2525C, while rejecting 20-digit SIDCs, wrong lengths, and invalid characters).
  - `sidc15To20(sidc15: string, options?: Sidc15To20Options): Sidc15To20Result`: converts a 15-character MIL-STD-2525C code into a validated 20-digit **SIDC** (`sidc: string`, `parsed: ParsedSidc`), returning a discriminated result (`ok: true` with `sidc`, `parsed`, `diagnostics`, `exact: boolean`; or `ok: false` with structured `errors` on malformed input) without throwing on untrusted input.
  - `normalizeSidc(input: string, options?: NormalizeSidcOptions): NormalizeSidcResult`: unified entry point that accepts either a 20-digit MIL-STD-2525D/E **SIDC** (returning `sourceFormat: '20-digit'`, `exact: true`, `diagnostics: []`) or a legacy 15-character MIL-STD-2525C string (converting via `sidc15To20` and returning `sourceFormat: '15-char'`, `sidc`, `parsed`, and `diagnostics`).
- **2525C → 2525D/E field translation & curated mapping tables:**
  - **Coding Scheme + Battle Dimension → Symbol Set:** Map `S` (Warfighting: `P` Space, `A` Air, `G` Ground Units/Equipment/Installations, `S` Sea Surface, `U` Sea Subsurface, `F` SOF), `G` (Tactical Graphics point control measures → `25`), and `O` (Stability Operations / Activities → `40`) to 20-digit **Symbol Set** codes (`01`, `02`, `05`, `10`, `15`, `20`, `25`, `30`, `35`, `40`, `60`).
  - **Affiliation (char 1) → Context + Standard Identity:** Map `P`, `U`, `A`, `F`, `N`, `S`, `H` (Reality) and `G`, `W`, `M`, `D`, `L`, `J`, `K` (Exercise including Joker/Faker) accurately into 20-digit **Context** and **Standard Identity**.
  - **Status (char 3) → Status:** Map `P` Present, `A` Anticipated/Planned, `C` Fully Capable, `D` Damaged, `X` Destroyed, `F` Full to Capacity into 20-digit **Status** digits.
  - **Symbol Modifiers (chars 10–11) → HQ/Task Force/Dummy + Amplifier:** Map 2525C command/echelon (`A`–`N`, HQ/TF/Feint-Dummy codes) and equipment mobility (`MO`–`MY`, towed arrays `NS`/`NL`) cleanly into 20-digit digit 7 and digits 8–9.
  - **Curated 6-character Function ID (chars 4–9) → 6-digit Entity Code + Sector 1/2 Modifiers:** Cover high-frequency Air, Air Missile, Space, Land Unit, Land Equipment, Land Installations, Control Measures (point graphics), Sea Surface, Sea Subsurface, Activities, and Cyber function IDs with hierarchical prefix fallback to the closest known parent entity or `000000` framed fallback.
- **Structured lossy-field diagnostics:**
  - Define typed `Sidc15Diagnostic` entries (`field`, `code`, `legacyValue`, `mappedValue`, `message`) reporting non-fatal information loss whenever:
    - Country Code (chars 12–13) or Order of Battle (char 14) is non-filler (`--`/`-`) and cannot be represented in a 20-digit **SIDC**.
    - A 2525C Function ID is unmapped or resolved only via hierarchical prefix fallback (`FALLBACK_ENTITY_CODE` / `APPROXIMATE_ENTITY_MAPPING`).
    - A legacy Affiliation, Status, Coding Scheme, or Modifier combination has no exact 1:1 2525D/E counterpart.
- **Tests & tree-shaking verification:**
  - Add comprehensive unit tests in `packages/core/test/legacy.test.ts` covering valid 15-char vectors across all supported battle dimensions, Exercise/Joker/Faker affiliations, Status & HQ/TF/Echelon/Mobility modifiers, hierarchical fallback, Country Code / Order of Battle lossy diagnostics, `normalizeSidc` pass-through for 20-digit SIDCs, and malformed/XSS input resilience.
  - Update `packages/core/test/exports.test.ts` and `packages/core/test/tree-shaking.test.ts` (esbuild virtual-bundle check) to verify that importing `@mil-std-icons/core` or `@mil-std-icons/core/cot` excludes all `@mil-std-icons/core/legacy` 2525C tables, and that importing `@mil-std-icons/core/legacy` does not pull in symbol-set SVG geometry.

## Non-Goals

- Accepting 15-character strings directly inside root `parseSidc()` or `renderSymbol()` (callers explicitly opt in via `@mil-std-icons/core/legacy`).
- Reverse 20-digit → 15-character MIL-STD-2525C conversion.
- Modifying `apps/playground` UI (covered in [Ticket 015](015-playground-v02-and-release-prep.md)).

## Observable Completion Criteria

- `@mil-std-icons/core/legacy` exports `isSidc15`, `sidc15To20`, `normalizeSidc`, and their TypeScript types from `packages/core/package.json` `exports` with zero runtime dependencies.
- Every converted 20-digit output from `sidc15To20` and `normalizeSidc` passes `validateSidc` (`valid: true`) and renders cleanly with `renderSymbol`.
- Structured lossy-field diagnostics are emitted deterministically for dropped Country Code / Order of Battle fields and approximate/fallback Function ID mappings, while exact mappings emit `exact: true` and zero diagnostics.
- Automated esbuild tree-shaking tests prove that bundling `@mil-std-icons/core` or `@mil-std-icons/core/cot` excludes 2525C lookup tables, and bundling `@mil-std-icons/core/legacy` excludes symbol-set SVG tables.
- `pnpm typecheck`, `pnpm lint`, `pnpm build`, and `pnpm test` pass cleanly.
