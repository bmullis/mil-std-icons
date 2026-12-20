import type {
  DetailLevel,
  IconRegistry,
  ParsedSidc,
  SymbolSetDefinition,
  ThemeMode,
  ThemeName,
  ThemePalette,
} from '@mil-std-icons/core';
import type { CotToSidcOptions } from '@mil-std-icons/core/cot';
import type { SVGProps } from 'react';

/**
 * Shared props accepted by both `<TacSymbol />` and `<CotSymbol />`.
 * Forwards standard `<svg>` attributes (`className`, `style`, `id`, `data-*`, `aria-*`, etc.)
 * while exposing core tactical rendering and accessibility options.
 */
export interface SymbolComponentBaseProps
  extends Omit<SVGProps<SVGSVGElement>, 'children' | 'fill' | 'strokeWidth'> {
  /** Target pixel size for the nominal symbol frame (default: `64`). */
  readonly size?: number;
  /** Built-in theme name or custom `ThemePalette` (default: `'standard'`). */
  readonly theme?: ThemeName | ThemePalette;
  /** Color emission mode: `'resolved'` concrete inline colors (default) or `'css-vars'`. */
  readonly themeMode?: ThemeMode;
  /** Shorthand alias for `themeMode` (`'resolved'` or `'css-vars'`). `themeMode` takes precedence if both are provided. */
  readonly mode?: ThemeMode;
  /** Explicit accessible label override emitted in root `aria-label` and `<title>`. */
  readonly ariaLabel?: string;
  /** Whether to include an accessible `<title>` element inside `<svg>` (default: `true`). */
  readonly includeTitle?: boolean;
  /** Whether to fill the affiliation frame interior (default: `true`). */
  readonly fill?: boolean;
  /** Whether to render the outer affiliation frame border (default: `true`). */
  readonly frame?: boolean;
  /** Controls the outer contrast halo (`true`, `false`, or explicit halo width in base units). */
  readonly halo?: boolean | number;
  /** Overrides the base frame stroke width in base coordinate units (`> 0`). */
  readonly strokeWidth?: number;
  /**
   * Enables smooth non-linear optical stroke, halo, and typography compensation below `64px`
   * (default: `true`). Pass `false` for strictly linear proportional vector scaling.
   */
  readonly opticalSizing?: boolean;
  /**
   * Opt-in level-of-detail simplification mode (`'full'` default, `'auto'`, or `'compact'`).
   * Generated `aria-label` and `<title>` always preserve the complete SIDC description.
   */
  readonly detail?: DetailLevel;
  /**
   * Optional ASCII prefix (`[a-zA-Z0-9_-]+`) scoped into generated `<clipPath>` IDs when
   * rendering full-frame clipped icons, preventing duplicate DOM IDs across multiple instances.
   */
  readonly idPrefix?: string;
  /** Whether to draw the diagonal X cross-out on Destroyed (`status === '4'`) symbols (default: `true`). */
  readonly destroyedCrossOut?: boolean;
  /** Anchor convention when an HQ staff is present (`'staff-tip'` default, or `'center'`). */
  readonly hqAnchor?: 'staff-tip' | 'center';
  /** Pre-built `IconRegistry` for Main Icon and Sector 1/2 Modifier lookup. */
  readonly registry?: IconRegistry;
  /** Tree-shakeable `SymbolSetDefinition` list to resolve Main Icons and Modifiers from. */
  readonly sets?: readonly SymbolSetDefinition[];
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
