# Ticket 001: Workspace, Tooling, and CI Foundation

- **Triage Label:** `ready-for-agent` (see [triage labels](../agents/triage-labels.md))
- **Dependencies:** [ADR-0001](../adr/0001-architecture.md)

## Goal

Establish the pnpm workspace monorepo, strict TypeScript build pipeline, Vitest and Playwright test harnesses, dual-license package metadata, and minimal buildable skeletons for `@mil-std-icons/core`, `@mil-std-icons/react`, and private `apps/playground` with GitHub Actions CI.

## Scope

- Root `package.json`, `pnpm-workspace.yaml`, and base `tsconfig.base.json` enforcing `"strict": true`, `"noUncheckedIndexedAccess": true`, pure ESM (`"type": "module"`), and modern Node/browser targets.
- Package manifests and minimal entrypoints:
  - `packages/core` (`@mil-std-icons/core`): zero runtime `dependencies`, `"sideEffects": false`, `license: "MIT OR Apache-2.0"`, and subpath `exports` map stubs for `.`, `./sets/*`, `./cot`, and `./maplibre`.
  - `packages/react` (`@mil-std-icons/react`): `react` as `peerDependency`, `@mil-std-icons/core` as workspace dependency, `"sideEffects": false`, `license: "MIT OR Apache-2.0"`.
  - `apps/playground` (`"private": true`): minimal Vite + React + TypeScript scaffold ready for Ticket 007.
- Dual-license files (`LICENSE-MIT`, `LICENSE-APACHE`) referenced cleanly in package metadata and included in package `files` lists.
- Vitest workspace configuration for unit tests across `packages/core` and `packages/react`, plus Playwright configuration stub for browser verification.
- Formatting and linting setup (consistent across workspace packages) and root convenience scripts (`build`, `typecheck`, `test`, `lint`).
- `.github/workflows/ci.yml` running install, typecheck, lint, build, and unit tests on pull requests and pushes to `main`.

## Non-Goals

- Implementing SIDC parsing, SVG rendering, symbol sets, CoT translation, or UI components (covered by Tickets 002–007).
- Publishing to npm or configuring automated release workflows.
- Adding Vue, Svelte, or Solid packages.

## Observable Completion Criteria

- `pnpm install` succeeds cleanly with a committed `pnpm-lock.yaml`.
- `pnpm typecheck`, `pnpm build`, `pnpm test`, and `pnpm lint` all exit `0` locally on the skeleton workspace.
- `packages/core/package.json` has zero runtime `dependencies`, `"type": "module"`, `"sideEffects": false`, and `"license": "MIT OR Apache-2.0"`.
- `packages/react/package.json` declares `react` under `peerDependencies` (not `dependencies`) and `"license": "MIT OR Apache-2.0"`.
- `packages/core` build output emits `.js` and `.d.ts` files matching every declared subpath in `exports`.
- `.github/workflows/ci.yml` is valid YAML and runs typecheck, lint, build, and Vitest checks.
