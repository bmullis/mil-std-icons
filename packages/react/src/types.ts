import type { ParsedSidc, RenderSymbolOptions, ThemeMode } from '@mil-std-icons/core';
import type { CotToSidcOptions } from '@mil-std-icons/core/cot';
import type { SVGProps } from 'react';

/**
 * Shared props accepted by both `<TacSymbol />` and `<CotSymbol />`.
 * Derives tactical rendering options directly from `@mil-std-icons/core`'s `RenderSymbolOptions`
 * while forwarding standard `<svg>` attributes (`className`, `style`, `id`, `data-*`, `aria-*`, etc.).
 */
export interface SymbolComponentBaseProps
  extends Omit<
      SVGProps<SVGSVGElement>,
      'children' | 'mode' | 'includeTitle' | keyof RenderSymbolOptions
    >,
    RenderSymbolOptions {
  /** Shorthand alias for `themeMode` (`'resolved'` or `'css-vars'`). `themeMode` takes precedence if both are provided. */
  readonly mode?: ThemeMode;
  /** Whether to include an accessible `<title>` element inside `<svg>` (default: `true`). */
  readonly includeTitle?: boolean;
  /** Allows forwarding arbitrary `data-*` attributes to the root `<svg>` element. */
  readonly [dataAttr: `data-${string}`]: string | number | boolean | undefined;
}

/** Props for `<TacSymbol />`. */
export interface TacSymbolProps extends SymbolComponentBaseProps {
  /** 20-digit MIL-STD-2525D/E & APP-6D/E SIDC string or pre-parsed `ParsedSidc`. */
  readonly sidc: string | ParsedSidc;
}

/** Props for `<CotSymbol />`. */
export interface CotSymbolProps extends SymbolComponentBaseProps {
  /** Cursor on Target (`CoT Type`) classification string (e.g. `'a-f-G-U-C-I'`, `'b-a-o-tbl'`). */
  readonly cotType: string;
  /** Optional SIDC field overrides applied when rendering an atom CoT Type (`a-*`). */
  readonly sidcOptions?: CotToSidcOptions;
}
