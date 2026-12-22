import type { RenderSymbolOptions } from '@mil-std-icons/core';
import type { SVGProps } from 'react';
import type { SymbolComponentBaseProps } from './types.js';

/**
 * Compile-time exhaustive key map matching every option on `@mil-std-icons/core`'s
 * `RenderSymbolOptions`. Adding a new core render option triggers a type error here until
 * registered so both `<TacSymbol />` and `<CotSymbol />` forward it automatically without
 * leaking non-SVG attributes onto the rendered `<svg>` DOM element.
 */
const RENDER_OPTION_KEY_MAP = {
  size: true,
  theme: true,
  themeMode: true,
  ariaLabel: true,
  fill: true,
  frame: true,
  halo: true,
  strokeWidth: true,
  opticalSizing: true,
  detail: true,
  destroyedCrossOut: true,
  hqAnchor: true,
  idPrefix: true,
  registry: true,
  sets: true,
} as const satisfies Record<keyof Required<RenderSymbolOptions>, true>;

const RENDER_OPTION_KEYS = new Set<string>(Object.keys(RENDER_OPTION_KEY_MAP));

export interface SplitSymbolPropsResult {
  readonly renderOptions: RenderSymbolOptions;
  readonly includeTitle: boolean;
  readonly svgProps: Omit<SVGProps<SVGSVGElement>, 'children'>;
}

/**
 * Internal helper splitting shared `<TacSymbol />` / `<CotSymbol />` props into core
 * `RenderSymbolOptions`, `includeTitle`, and pass-through `<svg>` attributes.
 */
export function splitSymbolComponentProps(props: SymbolComponentBaseProps): SplitSymbolPropsResult {
  const { mode, includeTitle = true, 'aria-label': ariaLabelAttr, ...rest } = props;

  const renderOptions: Record<string, unknown> = {};
  const svgProps: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(rest)) {
    if (RENDER_OPTION_KEYS.has(key)) {
      renderOptions[key] = value;
    } else {
      svgProps[key] = value;
    }
  }

  if (renderOptions.themeMode === undefined && mode !== undefined) {
    renderOptions.themeMode = mode;
  }

  if (renderOptions.ariaLabel === undefined && ariaLabelAttr !== undefined) {
    renderOptions.ariaLabel = ariaLabelAttr;
  }

  return {
    renderOptions: renderOptions as RenderSymbolOptions,
    includeTitle,
    svgProps: svgProps as Omit<SVGProps<SVGSVGElement>, 'children'>,
  };
}
