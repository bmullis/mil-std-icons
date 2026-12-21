import { createSymbolRegistry, type IconRegistry } from '../registry/index.js';
import { type RenderSymbolOptions, renderSymbol } from '../renderer/render.js';
import { allSymbolSets } from '../sets/all.js';
import { cotToSidc } from './bridge.js';
import { renderTacticalMarker } from './markers.js';
import { parseCotType } from './parser.js';
import type { RenderCotSymbolOptions, RenderCotSymbolResult } from './types.js';

let defaultAllRegistry: IconRegistry | undefined;

function getDefaultAllRegistry(): IconRegistry {
  if (defaultAllRegistry === undefined) {
    defaultAllRegistry = createSymbolRegistry(allSymbolSets);
  }
  return defaultAllRegistry;
}

/**
 * First-class Rusty TAK integration seam for rendering any Cursor on Target (**CoT Type**) string —
 * both military Atom entities (`a-*`) and non-atom **Tactical Markers** (`b-*`, `t-*`, `r-*`, etc.).
 *
 * Defaults to all 11 MIL-STD-2525D/E symbol sets (`allSymbolSets`) when neither `options.sets` nor
 * `options.registry` is explicitly provided, while allowing callers to pass a custom subset
 * (`sets: [landUnitSymbolSet]` or `sets: coreSymbolSets`) for strict bundle-size optimization.
 *
 * Never throws on empty, unknown, or malformed CoT strings (including XSS payloads): always
 * returns a valid, XSS-safe, non-empty SVG symbol with `fallback: true`.
 */
export function renderCotSymbol(
  cotType: string,
  options: RenderCotSymbolOptions = {},
): RenderCotSymbolResult {
  const safeCotType = typeof cotType === 'string' ? cotType : '';
  const parsedResult = parseCotType(safeCotType);

  if (!parsedResult.ok) {
    return renderTacticalMarker(safeCotType, undefined, options, true);
  }

  if (parsedResult.value.kind === 'non-atom') {
    return renderTacticalMarker(safeCotType, parsedResult.value, options, false);
  }

  const bridge = cotToSidc(safeCotType, options.sidcOptions);
  if (!bridge.ok) {
    return renderTacticalMarker(safeCotType, undefined, options, true);
  }

  const { sidcOptions: _sidcOptions, ...baseRenderOptions } = options;
  const renderOptions: RenderSymbolOptions =
    baseRenderOptions.registry === undefined && baseRenderOptions.sets === undefined
      ? {
          ...baseRenderOptions,
          registry: getDefaultAllRegistry(),
        }
      : baseRenderOptions;

  const rendered = renderSymbol(bridge.parsed, renderOptions);

  return {
    svg: rendered.svg,
    ast: rendered.ast,
    width: rendered.width,
    height: rendered.height,
    anchor: rendered.anchor,
    viewBox: rendered.viewBox,
    ariaLabel: rendered.ariaLabel,
    fallback: rendered.fallback,
    cotType: safeCotType,
    sidc: bridge.sidc,
    parsed: rendered.parsed,
    parsedCot: bridge.parsedCot,
  };
}
