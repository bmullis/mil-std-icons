import type { ResolvedThemeTokens } from '../themes/types.js';

/** Supported opt-in level-of-detail modes for Tactical Symbols (`'full'` is the default). */
export const DETAIL_LEVELS = ['full', 'auto', 'compact'] as const;

/** Opt-in level-of-detail simplification mode for Tactical Symbols. */
export type DetailLevel = (typeof DETAIL_LEVELS)[number];

const DETAIL_LEVEL_SET = new Set<string>(DETAIL_LEVELS);

/** Reference pixel size at and above which optical sizing converges identically to `1.0x`. */
export const OPTICAL_REFERENCE_SIZE = 64 as const;

/** Lower clamp bound (CSS px) for optical sizing compensation curves. */
export const OPTICAL_MIN_SIZE = 16 as const;

/** Size threshold (CSS px) below which optical typography promotes font weight to `800`. */
export const OPTICAL_BOLD_WEIGHT_THRESHOLD = 36 as const;

/** Maximum frame stroke multiplier under automatic optical sizing. */
export const OPTICAL_MAX_FRAME_MULTIPLIER = 2.65 as const;

/** Maximum main icon stroke multiplier under automatic optical sizing. */
export const OPTICAL_MAX_ICON_MULTIPLIER = 2.45 as const;

/** Maximum fine stroke multiplier under automatic optical sizing. */
export const OPTICAL_MAX_FINE_MULTIPLIER = 2.65 as const;

/** Maximum adaptive halo multiplier under automatic optical sizing. */
export const OPTICAL_MAX_HALO_MULTIPLIER = 2.2 as const;

/** Maximum optical typography multiplier under automatic optical sizing. */
export const OPTICAL_MAX_FONT_MULTIPLIER = 1.25 as const;

/** Base-unit cap for optically compensated frame strokes. */
export const OPTICAL_MAX_FRAME_STROKE = 11.5 as const;

/** Base-unit cap for optically compensated main icon strokes. */
export const OPTICAL_MAX_ICON_STROKE = 8.8 as const;

/** Base-unit cap for optically compensated fine strokes. */
export const OPTICAL_MAX_FINE_STROKE = 7.0 as const;

/** Base-unit cap for optically compensated outer contrast halos. */
export const OPTICAL_MAX_HALO_WIDTH = 9.5 as const;

/** Auto-LOD size thresholds (CSS px) per ADR-0002 / Study Section 5.4. */
export const DETAIL_AUTO_THRESHOLDS = {
  /** Sector 1 & Sector 2 interior modifiers are omitted below this size when `detail === 'auto'`. */
  modifiers: 32,
  /** Lower mobility (`31–54`) & towed-array (`61–62`) amplifiers are omitted below this size. */
  lowerAmplifier: 28,
  /** Upper echelon (`11–26`), leadership (`71`), & Task Force brackets are omitted below this size. */
  upperAmplifier: 24,
} as const;

/** Computed optical compensation multipliers and effective base-space metrics for a render pass. */
export interface OpticalSizingMetrics {
  /** Whether optical sizing compensation was requested (`true` by default). */
  readonly enabled: boolean;
  /** Whether active compensation was applied (`enabled && size < 64`). */
  readonly active: boolean;
  /** Target rendered nominal symbol size in CSS pixels. */
  readonly size: number;
  /** Clamped reference size `clamp(size, 16, 64)`. */
  readonly clampedSize: number;
  /** Uncompensated base frame stroke width (`w_0`) in base units. */
  readonly baseStrokeWidth: number;
  /** Uncompensated base halo width (`h_0`) in base units. */
  readonly baseHaloWidth: number;
  /** Frame stroke compensation multiplier `m_frame(s)`. */
  readonly frameMultiplier: number;
  /** Main icon stroke compensation multiplier `m_icon(s)`. */
  readonly iconMultiplier: number;
  /** Fine stroke compensation multiplier `m_fine(s)`. */
  readonly fineMultiplier: number;
  /** Adaptive outer halo compensation multiplier `m_halo(s)`. */
  readonly haloMultiplier: number;
  /** Typography optical scale multiplier `m_font(s)`. */
  readonly fontMultiplier: number;
  /** Whether typography should use bold (`800`) weight (`enabled && size < 36`). */
  readonly boldWeight: boolean;
  /** Effective frame stroke width in base coordinate units. */
  readonly frameStrokeWidth: number;
  /** Effective outer halo width in base coordinate units (`0` when `baseHaloWidth === 0`). */
  readonly haloWidth: number;
}

/** Resolved layer visibility flags for a given `detail` mode and target `size`. */
export interface DetailVisibility {
  readonly detail: DetailLevel;
  /** Whether Sector 1 & Sector 2 interior modifiers are emitted. */
  readonly showModifiers: boolean;
  /** Whether lower mobility (`31–54`) and towed-array (`61–62`) amplifiers are emitted. */
  readonly showLowerAmplifier: boolean;
  /** Whether upper echelon (`11–26`), leadership (`71`), and Task Force brackets are emitted. */
  readonly showUpperAmplifier: boolean;
  /** Whether HQ staff renders with compact shortened proportions (`detail === 'compact'`). */
  readonly compactHqStaff: boolean;
}

function roundOptical(value: number): number {
  const rounded = Math.round(value * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Type guard checking whether `value` is a recognized `DetailLevel`. */
export function isDetailLevel(value: unknown): value is DetailLevel {
  return typeof value === 'string' && DETAIL_LEVEL_SET.has(value);
}

/** Validates an optional `detail` option, throwing `RangeError` for unrecognized values. */
export function assertValidDetailLevel(detail: unknown): asserts detail is DetailLevel | undefined {
  if (detail === undefined) {
    return;
  }
  if (!isDetailLevel(detail)) {
    throw new RangeError(
      `Invalid detail ${JSON.stringify(detail)}: expected one of ${DETAIL_LEVELS.join(', ')}.`,
    );
  }
}

/** Validates an optional `opticalSizing` option, throwing `RangeError` for non-boolean values. */
export function assertValidOpticalSizing(
  opticalSizing: unknown,
): asserts opticalSizing is boolean | undefined {
  if (opticalSizing === undefined || typeof opticalSizing === 'boolean') {
    return;
  }
  throw new RangeError(
    `Invalid opticalSizing ${JSON.stringify(opticalSizing)}: expected a boolean.`,
  );
}

/**
 * Computes smooth non-linear optical compensation curves for a given target `size`,
 * theme `baseStrokeWidth`, and `baseHaloWidth` (ADR-0002 / Study Section 5).
 *
 * - When `enabled === false` or `size >= 64`, all multipliers equal `1` and base widths pass
 *   through untouched for strict linear MIL-STD proportional scaling.
 * - Below `64px` with `enabled === true`, strokes, halos, and typography scale smoothly while
 *   respecting base-space caps so thick themes never over-fill small frames.
 */
export function computeOpticalSizing(
  size: number,
  baseStrokeWidth: number,
  baseHaloWidth: number,
  enabled = true,
): OpticalSizingMetrics {
  const clampedSize = clamp(size, OPTICAL_MIN_SIZE, OPTICAL_REFERENCE_SIZE);
  const active = enabled && size < OPTICAL_REFERENCE_SIZE;

  if (!active) {
    return {
      enabled,
      active: false,
      size,
      clampedSize,
      baseStrokeWidth,
      baseHaloWidth,
      frameMultiplier: 1,
      iconMultiplier: 1,
      fineMultiplier: 1,
      haloMultiplier: 1,
      fontMultiplier: 1,
      boldWeight: false,
      frameStrokeWidth: baseStrokeWidth,
      haloWidth: baseHaloWidth,
    };
  }

  const ratio = OPTICAL_REFERENCE_SIZE / clampedSize;
  const frameMultiplier = Math.min(OPTICAL_MAX_FRAME_MULTIPLIER, ratio ** 0.8);
  const iconMultiplier = Math.min(OPTICAL_MAX_ICON_MULTIPLIER, ratio ** 0.78);
  const fineMultiplier = Math.min(OPTICAL_MAX_FINE_MULTIPLIER, ratio ** 0.85);
  const haloMultiplier = Math.min(OPTICAL_MAX_HALO_MULTIPLIER, ratio ** 0.65);
  const fontMultiplier = Math.min(OPTICAL_MAX_FONT_MULTIPLIER, ratio ** 0.2);

  const frameStrokeWidth = roundOptical(
    Math.min(OPTICAL_MAX_FRAME_STROKE, baseStrokeWidth * frameMultiplier),
  );
  const haloWidth =
    baseHaloWidth > 0
      ? roundOptical(Math.min(OPTICAL_MAX_HALO_WIDTH, baseHaloWidth * haloMultiplier))
      : 0;

  return {
    enabled,
    active: true,
    size,
    clampedSize,
    baseStrokeWidth,
    baseHaloWidth,
    frameMultiplier,
    iconMultiplier,
    fineMultiplier,
    haloMultiplier,
    fontMultiplier,
    boldWeight: size < OPTICAL_BOLD_WEIGHT_THRESHOLD,
    frameStrokeWidth,
    haloWidth,
  };
}

/**
 * Applies optical stroke and halo compensation onto resolved theme tokens.
 * When `optical.active` is `false`, returns the base tokens with `optical` metadata attached
 * and identical `strokeWidth` / `haloWidth`.
 */
export function applyOpticalSizingToTokens(
  tokens: ResolvedThemeTokens,
  optical: OpticalSizingMetrics,
): ResolvedThemeTokens {
  if (!optical.active) {
    return {
      ...tokens,
      optical,
    };
  }

  return {
    ...tokens,
    strokeWidth: optical.frameStrokeWidth,
    haloWidth: optical.haloWidth,
    optical,
  };
}

/**
 * Resolves an interior Main Icon stroke width (or explicit stroke width) with optical sizing
 * applied and capped at `OPTICAL_MAX_ICON_STROKE` (`8.8u`).
 */
export function resolveOpticalIconStrokeWidth(
  tokens: ResolvedThemeTokens,
  scale: number,
  explicitStrokeWidth?: number,
): number {
  const optical = tokens.optical;
  if (optical?.active) {
    const base = explicitStrokeWidth ?? optical.baseStrokeWidth * scale;
    return roundOptical(Math.min(OPTICAL_MAX_ICON_STROKE, base * optical.iconMultiplier));
  }
  return roundOptical(explicitStrokeWidth ?? tokens.strokeWidth * scale);
}

/**
 * Resolves a fine interior or modifier stroke width with optical sizing applied
 * and capped at `OPTICAL_MAX_FINE_STROKE` (`7.0u`).
 */
export function resolveOpticalFineStrokeWidth(
  tokens: ResolvedThemeTokens,
  scale: number,
  explicitBaseWidth?: number,
): number {
  const optical = tokens.optical;
  if (optical?.active) {
    const base = explicitBaseWidth ?? optical.baseStrokeWidth * scale;
    return roundOptical(Math.min(OPTICAL_MAX_FINE_STROKE, base * optical.fineMultiplier));
  }
  return roundOptical(explicitBaseWidth ?? tokens.strokeWidth * scale);
}

/** Resolves an optically scaled SVG `font-size` in base coordinate units. */
export function resolveOpticalFontSize(baseFontSize: number, tokens: ResolvedThemeTokens): number {
  const optical = tokens.optical;
  if (optical?.active) {
    return roundOptical(baseFontSize * optical.fontMultiplier);
  }
  return baseFontSize;
}

/** Resolves font weight, promoting to `800` below `36px` when optical sizing is active. */
export function resolveOpticalFontWeight(
  baseFontWeight: number,
  tokens: ResolvedThemeTokens,
): number {
  if (tokens.optical?.boldWeight) {
    return Math.max(baseFontWeight, 800);
  }
  return baseFontWeight;
}

/**
 * Resolves which secondary tactical layers are visible for a given `detail` mode and `size`
 * (ADR-0002 / Study Section 5.4). Default `detail: 'full'` always renders every layer.
 */
export function resolveDetailVisibility(detail: DetailLevel, size: number): DetailVisibility {
  switch (detail) {
    case 'full':
      return {
        detail,
        showModifiers: true,
        showLowerAmplifier: true,
        showUpperAmplifier: true,
        compactHqStaff: false,
      };
    case 'auto':
      return {
        detail,
        showModifiers: size >= DETAIL_AUTO_THRESHOLDS.modifiers,
        showLowerAmplifier: size >= DETAIL_AUTO_THRESHOLDS.lowerAmplifier,
        showUpperAmplifier: size >= DETAIL_AUTO_THRESHOLDS.upperAmplifier,
        compactHqStaff: false,
      };
    case 'compact':
      return {
        detail,
        showModifiers: false,
        showLowerAmplifier: false,
        showUpperAmplifier: false,
        compactHqStaff: true,
      };
  }
}
