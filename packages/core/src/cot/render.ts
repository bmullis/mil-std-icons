import { createSymbolRegistry, type IconRegistry } from '../registry/index.js';
import { allSymbolSets } from '../sets/all.js';
import { renderCotSymbolScoped } from './renderer.js';
import type { RenderCotSymbolOptions, RenderCotSymbolResult } from './types.js';

let defaultAllRegistry: IconRegistry | undefined;

function getDefaultAllRegistry(): IconRegistry {
  if (defaultAllRegistry === undefined) {
    defaultAllRegistry = createSymbolRegistry(allSymbolSets);
  }
  return defaultAllRegistry;
}

/**
 * Zero-config convenience seam for rendering any Cursor on Target (**CoT Type**) string —
 * both military Atom entities (`a-*`) and non-atom **Tactical Markers** (`b-*`, `t-*`, `r-*`, etc.).
 *
 * Defaults to all 11 MIL-STD-2525D/E symbol sets (`allSymbolSets`) when neither `options.sets` nor
 * `options.registry` is explicitly provided. For strict bundle-size tree-shaking when bundling a
 * subset of symbol sets, use `createCotRenderer({ sets: [...] })` instead so `allSymbolSets` is
 * never statically referenced.
 *
 * Never throws on empty, unknown, or malformed CoT strings (including XSS payloads): always
 * returns a valid, XSS-safe, non-empty SVG symbol with `fallback: true`.
 */
export function renderCotSymbol(
  cotType: string,
  options: RenderCotSymbolOptions = {},
): RenderCotSymbolResult {
  return renderCotSymbolScoped(cotType, options, getDefaultAllRegistry);
}
