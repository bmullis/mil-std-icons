import type { OpticalSizingMetrics } from '../renderer/optical.js';

/** Built-in operational display theme names. */
export const THEME_NAMES = ['standard', 'low-light', 'high-contrast', 'monochrome'] as const;

/** Name of a built-in operational display Theme. */
export type ThemeName = (typeof THEME_NAMES)[number];

/** Theme emission mode: concrete inline colors (`resolved`) or CSS custom properties (`css-vars`). */
export type ThemeMode = 'resolved' | 'css-vars';

/** Primary color bucket for Standard Identity fills and strokes. */
export type AffiliationPaletteKey = 'friend' | 'hostile' | 'neutral' | 'unknown';

/** Color bucket for MIL-STD-2525D/E operational condition bars. */
export type StatusColorKey = 'fully-capable' | 'damaged' | 'destroyed' | 'full-to-capacity';

/** Fill, stroke, and interior icon colors for a single affiliation bucket. */
export interface AffiliationColors {
  readonly fill: string;
  readonly stroke: string;
  readonly icon: string;
}

/** Complete color and stroke definition for a tactical display Theme. */
export interface ThemePalette {
  readonly name: ThemeName | (string & {});
  readonly label: string;
  readonly affiliations: Readonly<Record<AffiliationPaletteKey, AffiliationColors>>;
  readonly amplifier: string;
  readonly badge: string;
  readonly halo: string;
  readonly haloWidth: number;
  readonly fillOpacity: number;
  readonly strokeWidth: number;
  readonly status: Readonly<Record<StatusColorKey, string>>;
}

/**
 * Resolved color and stroke tokens emitted during a single render pass.
 * Contains concrete color values in `'resolved'` mode and `var(--msi-*, <fallback>)` in `'css-vars'` mode.
 */
export interface ResolvedThemeTokens {
  readonly themeName: string;
  readonly mode: ThemeMode;
  readonly affiliation: AffiliationPaletteKey;
  readonly frameFill: string;
  readonly frameStroke: string;
  readonly iconColor: string;
  readonly amplifierColor: string;
  readonly badgeColor: string;
  readonly haloColor: string;
  readonly haloWidth: number;
  readonly fillOpacity: number;
  readonly strokeWidth: number;
  readonly statusColors: Readonly<Record<StatusColorKey, string>>;
  /** Active optical sizing metrics attached by the renderer when rendering at a target size. */
  readonly optical?: OpticalSizingMetrics;
}
