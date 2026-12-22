import {
  composeIconRegistry,
  type IconRegistry,
  type SymbolSetDefinition,
} from '../registry/index.js';
import { type RenderSymbolOptions, renderSymbol } from '../renderer/render.js';
import { cotToSidc } from './bridge.js';
import { renderTacticalMarker } from './markers.js';
import { parseCotType } from './parser.js';
import type { CotSymbolRenderer, RenderCotSymbolOptions, RenderCotSymbolResult } from './types.js';

/**
 * Internal scoped CoT renderer that does not statically reference `allSymbolSets` or any default
 * symbol-set registry so consumers using `createCotRenderer` with explicit `sets` or `registry`
 * completely tree-shake out unused symbol sets.
 */
export function renderCotSymbolScoped(
  cotType: string,
  options: RenderCotSymbolOptions = {},
  getFallbackRegistry?: () => IconRegistry,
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
    baseRenderOptions.registry === undefined &&
    baseRenderOptions.sets === undefined &&
    getFallbackRegistry !== undefined
      ? {
          ...baseRenderOptions,
          registry: getFallbackRegistry(),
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

function createEmptySets(): readonly SymbolSetDefinition[] {
  return [];
}

/**
 * Creates a reusable, tree-shakeable CoT renderer pre-bound with default options and an optional
 * compiled `IconRegistry` (no global state and no static `allSymbolSets` reference).
 *
 * Pass explicit `sets` (e.g. `[landUnitSymbolSet]`) or a pre-built `registry` so bundlers
 * tree-shake out unused MIL-STD symbol sets. Atom CoT types whose symbol set is not registered
 * render a graceful frame-only Fallback Symbol (`fallback: true`), while curated non-atom
 * Tactical Markers (`b-a-o-tbl`, `b-m-p-*`, etc.) always render in full.
 */
export function createCotRenderer(defaultOptions: RenderCotSymbolOptions = {}): CotSymbolRenderer {
  const prebuiltRegistry =
    defaultOptions.registry !== undefined || defaultOptions.sets !== undefined
      ? composeIconRegistry(defaultOptions.registry, defaultOptions.sets ?? createEmptySets())
      : undefined;

  return {
    renderCotSymbol(cotType: string, overrides?: RenderCotSymbolOptions): RenderCotSymbolResult {
      if (overrides === undefined) {
        return renderCotSymbolScoped(cotType, {
          ...defaultOptions,
          registry: prebuiltRegistry,
          sets: undefined,
        });
      }

      const registry = composeIconRegistry(overrides.registry ?? prebuiltRegistry, overrides.sets);
      const sidcOptions =
        defaultOptions.sidcOptions !== undefined && overrides.sidcOptions !== undefined
          ? { ...defaultOptions.sidcOptions, ...overrides.sidcOptions }
          : (overrides.sidcOptions ?? defaultOptions.sidcOptions);

      return renderCotSymbolScoped(cotType, {
        ...defaultOptions,
        ...overrides,
        sidcOptions,
        registry,
        sets: undefined,
      });
    },
  };
}
