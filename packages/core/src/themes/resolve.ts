import { THEMES } from './palettes.js';
import {
  type AffiliationPaletteKey,
  type ResolvedThemeTokens,
  THEME_NAMES,
  type ThemeMode,
  type ThemeName,
  type ThemePalette,
} from './types.js';

const THEME_NAME_SET = new Set<string>(THEME_NAMES);
const DEFAULT_EXPLICIT_HALO_WIDTH = 4;

/** Type guard checking whether a string is a built-in `ThemeName`. */
export function isThemeName(value: string): value is ThemeName {
  return THEME_NAME_SET.has(value);
}

/** Resolves a built-in theme name or custom palette into a validated `ThemePalette`. */
export function getThemePalette(theme: ThemeName | ThemePalette = 'standard'): ThemePalette {
  if (typeof theme === 'string') {
    if (!isThemeName(theme)) {
      throw new RangeError(
        `Unknown theme ${JSON.stringify(theme)}: expected one of ${THEME_NAMES.join(', ')}.`,
      );
    }
    return THEMES[theme];
  }
  if (typeof theme !== 'object' || theme === null || theme.affiliations === undefined) {
    throw new RangeError('Custom theme must be a valid ThemePalette object.');
  }
  return theme;
}

function cssVar(tokenName: string, fallback: string): string {
  return `var(--msi-${tokenName}, ${fallback})`;
}

export interface ResolveThemeOverrides {
  readonly halo?: boolean | number;
  readonly strokeWidth?: number;
}

/**
 * Resolves a ThemePalette into concrete inline colors (`resolved`) or CSS custom properties (`css-vars`)
 * for a given affiliation bucket.
 */
export function resolveThemeTokens(
  theme: ThemeName | ThemePalette,
  mode: ThemeMode,
  affiliation: AffiliationPaletteKey,
  overrides?: ResolveThemeOverrides,
): ResolvedThemeTokens {
  if (mode !== 'resolved' && mode !== 'css-vars') {
    throw new RangeError(
      `Invalid themeMode ${JSON.stringify(mode)}: expected "resolved" or "css-vars".`,
    );
  }

  const palette = getThemePalette(theme);
  const affiliationColors = palette.affiliations[affiliation];

  let haloWidth = palette.haloWidth;
  if (overrides?.halo === false) {
    haloWidth = 0;
  } else if (overrides?.halo === true) {
    haloWidth = palette.haloWidth > 0 ? palette.haloWidth : DEFAULT_EXPLICIT_HALO_WIDTH;
  } else if (typeof overrides?.halo === 'number') {
    if (!Number.isFinite(overrides.halo) || overrides.halo < 0) {
      throw new RangeError(
        `Invalid halo width ${String(overrides.halo)}: expected a finite number >= 0.`,
      );
    }
    haloWidth = overrides.halo;
  }

  let strokeWidth = palette.strokeWidth;
  if (overrides?.strokeWidth !== undefined) {
    if (!Number.isFinite(overrides.strokeWidth) || overrides.strokeWidth <= 0) {
      throw new RangeError(
        `Invalid strokeWidth ${String(overrides.strokeWidth)}: expected a finite number > 0.`,
      );
    }
    strokeWidth = overrides.strokeWidth;
  }

  if (mode === 'resolved') {
    return {
      themeName: palette.name,
      mode,
      affiliation,
      frameFill: affiliationColors.fill,
      frameStroke: affiliationColors.stroke,
      iconColor: affiliationColors.icon,
      amplifierColor: palette.amplifier,
      badgeColor: palette.badge,
      haloColor: palette.halo,
      haloWidth,
      fillOpacity: palette.fillOpacity,
      strokeWidth,
      statusColors: {
        'fully-capable': palette.status['fully-capable'],
        damaged: palette.status.damaged,
        destroyed: palette.status.destroyed,
        'full-to-capacity': palette.status['full-to-capacity'],
      },
    };
  }

  return {
    themeName: palette.name,
    mode,
    affiliation,
    frameFill: cssVar(`frame-fill-${affiliation}`, affiliationColors.fill),
    frameStroke: cssVar(`frame-stroke-${affiliation}`, affiliationColors.stroke),
    iconColor: cssVar(`icon-color-${affiliation}`, affiliationColors.icon),
    amplifierColor: cssVar('amplifier-color', palette.amplifier),
    badgeColor: cssVar('badge-color', palette.badge),
    haloColor: cssVar('halo-color', palette.halo),
    haloWidth,
    fillOpacity: palette.fillOpacity,
    strokeWidth,
    statusColors: {
      'fully-capable': cssVar('status-fully-capable', palette.status['fully-capable']),
      damaged: cssVar('status-damaged', palette.status.damaged),
      destroyed: cssVar('status-destroyed', palette.status.destroyed),
      'full-to-capacity': cssVar('status-full-to-capacity', palette.status['full-to-capacity']),
    },
  };
}
