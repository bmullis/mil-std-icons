# Project Brief: Modern MIL-STD-2525D/E & APP-6 Tactical Icon Library

## Vision

Build a modern, open-source, **zero-dependency TypeScript + SVG tactical symbology library** for modern web browsers and UI frameworks (React, Vue, Svelte, Solid, Vanilla DOM, and WebGL map engines like MapLibre GL JS).

Existing military symbology libraries were built for pre-ESM eras (monolithic bundles, imperative canvas APIs, poor dark-mode/low-light ergonomics, awkward framework integration). This project fills that gap with a clean, tree-shakeable, spec-grounded, first-class TypeScript architecture.

## Core Goals

1. **Standards-grounded SIDC engine (MIL-STD-2525D/E & APP-6D/E):**
   - Strictly typed 20-digit SIDC parser, validator, and builder (standard identity / affiliation, symbol set, status, HQ/TF/dummy, amplifier/echelon, entity/type/subtype, sector 1 & 2 modifiers).
   - Clean **CoT Type ↔ SIDC bridge** (e.g., `a-f-G-U-C-I`, `a-h-A-M-F-Q`, `a-n-S`, `a-u-G`, `b-a-o-tbl`) designed to plug directly into sibling projects like **Rusty TAK**'s `renderCotSymbol(cotType, options)` seam.
2. **Modern, tree-shakeable SVG architecture:**
   - Pure ESM, zero runtime dependencies, strict TypeScript (`strict: true`).
   - Crisp vector SVG output (DOM node, SVG string, or `data:` / `ImageData` / `HTMLImageElement` helper for MapLibre GL `map.addImage()` and Canvas).
   - Modular symbol-set entrypoints so apps that only need Land/Air/Sea/Space/Control-Measures don't ship the entire spec.
3. **First-class dark-mode, low-light TOC & high-contrast theming:**
   - Built-in theme tokens (Standard MIL-STD, Low-Light TOC / NVG-friendly, High-Contrast, Monochrome) with CSS custom property hooks so symbols stay legible on dark charcoal topographic maps as well as daylight maps.
4. **Modern framework adapters (workspace packages or subpath exports):**
   - Core package (`@mil-std-icons/core` or root package): pure TS parser + SVG generator + CoT bridge + MapLibre helper.
   - Thin idiomatic React wrapper (`<TacSymbol sidc="..." />` / `<CotSymbol cotType="..." />`) with SSR support, ARIA accessibility (`role="img"`, generated accessible labels like `"Friendly Infantry Unit"`), and zero layout shift.
   - Clean path for future Vue/Svelte/Solid adapters.
5. **Interactive playground, visual regression & spec conformance:**
   - Local Vite playground/catalog for browsing, searching, composing SIDCs, toggling Standard vs Low-Light themes, and testing MapLibre GL marker rendering.
   - Automated unit tests (SIDC parsing, CoT mapping, SVG escaping/XSS safety, accessibility labels) and Playwright visual snapshot checks.

## Suggested First Steps for the Agent

1. Read `AGENTS.md`, `docs/backlog.md`, and `docs/agents/` to align with the repository workflow.
2. Run a focused discovery/grilling pass (one question at a time with clickable options and a recommended choice) with the user to lock down:
   - Final project/package name & npm scope
   - Monorepo vs single-package with subpath exports
   - Initial symbol-set scope for v0.1 (e.g., Affiliation frames + Land Units + Air + Sea + Subsurface + Equipment + Installations + CoT bridge + React adapter + MapLibre helper)
   - License (`MIT OR Apache-2.0` recommended, matching Rusty TAK)
3. Record the agreed architecture in `docs/adr/0001-architecture.md` and populate `docs/backlog.md` with staged tickets before starting implementation in top-level Orca worktrees.
