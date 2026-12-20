import type { ThemeName, ThemePalette } from './types.js';

/** Standard MIL-STD-2525D/E & APP-6D/E affiliation palette with crisp black strokes. */
export const STANDARD_THEME: ThemePalette = {
  name: 'standard',
  label: 'Standard MIL-STD',
  affiliations: {
    friend: { fill: '#80E0FF', stroke: '#000000', icon: '#000000' },
    hostile: { fill: '#FF8080', stroke: '#000000', icon: '#000000' },
    neutral: { fill: '#AAFFAA', stroke: '#000000', icon: '#000000' },
    unknown: { fill: '#FFFF80', stroke: '#000000', icon: '#000000' },
  },
  amplifier: '#000000',
  badge: '#000000',
  halo: '#FFFFFF',
  haloWidth: 0,
  fillOpacity: 1,
  strokeWidth: 4,
  status: {
    'fully-capable': '#00C853',
    damaged: '#FFD600',
    destroyed: '#FF1744',
    'full-to-capacity': '#2979FF',
  },
};

/**
 * Low-Light TOC / NVG-friendly desaturated dark-map palette.
 * Eliminates harsh glare on dark topographic maps while preserving crisp icon and halo separation.
 */
export const LOW_LIGHT_THEME: ThemePalette = {
  name: 'low-light',
  label: 'Low-Light TOC',
  affiliations: {
    friend: { fill: '#2B5B70', stroke: '#8ECAE6', icon: '#E6F4FA' },
    hostile: { fill: '#6E2F34', stroke: '#E5989B', icon: '#FCEAEA' },
    neutral: { fill: '#2E5C45', stroke: '#8FD6B0', icon: '#E8F7EE' },
    unknown: { fill: '#635929', stroke: '#E2D38B', icon: '#FAF6E3' },
  },
  amplifier: '#D8E1E8',
  badge: '#E8EEF2',
  halo: '#0B0F14',
  haloWidth: 4,
  fillOpacity: 0.94,
  strokeWidth: 4,
  status: {
    'fully-capable': '#4CAF7A',
    damaged: '#D4B44A',
    destroyed: '#D45B5B',
    'full-to-capacity': '#5B8FD4',
  },
};

/**
 * WCAG-oriented high-contrast palette with strong fill/icon luminance separation
 * and a bold outer halo for cluttered satellite and light/dark map backgrounds.
 */
export const HIGH_CONTRAST_THEME: ThemePalette = {
  name: 'high-contrast',
  label: 'High-Contrast',
  affiliations: {
    friend: { fill: '#004C99', stroke: '#000000', icon: '#FFFFFF' },
    hostile: { fill: '#B30000', stroke: '#000000', icon: '#FFFFFF' },
    neutral: { fill: '#006622', stroke: '#000000', icon: '#FFFFFF' },
    unknown: { fill: '#FFE600', stroke: '#000000', icon: '#000000' },
  },
  amplifier: '#000000',
  badge: '#000000',
  halo: '#FFFFFF',
  haloWidth: 5,
  fillOpacity: 1,
  strokeWidth: 5,
  status: {
    'fully-capable': '#008A2E',
    damaged: '#FFCC00',
    destroyed: '#CC0000',
    'full-to-capacity': '#0055CC',
  },
};

/**
 * Single-ink adaptable palette for print charts, austere displays, and minimal tactical overlays.
 */
export const MONOCHROME_THEME: ThemePalette = {
  name: 'monochrome',
  label: 'Monochrome',
  affiliations: {
    friend: { fill: 'none', stroke: '#111111', icon: '#111111' },
    hostile: { fill: 'none', stroke: '#111111', icon: '#111111' },
    neutral: { fill: 'none', stroke: '#111111', icon: '#111111' },
    unknown: { fill: 'none', stroke: '#111111', icon: '#111111' },
  },
  amplifier: '#111111',
  badge: '#111111',
  halo: '#FFFFFF',
  haloWidth: 2.5,
  fillOpacity: 1,
  strokeWidth: 4.5,
  status: {
    'fully-capable': '#2B2B2B',
    damaged: '#767676',
    destroyed: '#111111',
    'full-to-capacity': '#4A4A4A',
  },
};

/** Built-in themes keyed by canonical `ThemeName`. */
export const THEMES: Readonly<Record<ThemeName, ThemePalette>> = {
  standard: STANDARD_THEME,
  'low-light': LOW_LIGHT_THEME,
  'high-contrast': HIGH_CONTRAST_THEME,
  monochrome: MONOCHROME_THEME,
};
