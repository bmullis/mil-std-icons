import { describe, expect, it } from 'vitest';
import {
  type AffiliationPaletteKey,
  getThemePalette,
  isThemeName,
  resolveThemeTokens,
  STANDARD_THEME,
  THEME_NAMES,
  THEMES,
  type ThemePalette,
} from '../src/index.js';

const AFFILIATIONS: readonly AffiliationPaletteKey[] = ['friend', 'hostile', 'neutral', 'unknown'];

describe('Built-in dual-mode themes', () => {
  it('exposes all 4 built-in themes and validates theme names', () => {
    expect(THEME_NAMES).toEqual(['standard', 'low-light', 'high-contrast', 'monochrome']);
    for (const name of THEME_NAMES) {
      expect(isThemeName(name)).toBe(true);
      expect(THEMES[name].name).toBe(name);
      expect(getThemePalette(name)).toBe(THEMES[name]);
    }
    expect(isThemeName('neon-night')).toBe(false);
    expect(() => getThemePalette('neon-night' as 'standard')).toThrow(RangeError);
  });

  it('emits concrete inline colors with zero var() tokens in resolved mode across all 4 themes', () => {
    for (const themeName of THEME_NAMES) {
      for (const affiliation of AFFILIATIONS) {
        const tokens = resolveThemeTokens(themeName, 'resolved', affiliation);
        expect(tokens.mode).toBe('resolved');
        expect(tokens.themeName).toBe(themeName);
        expect(tokens.affiliation).toBe(affiliation);

        const colorValues = [
          tokens.frameFill,
          tokens.frameStroke,
          tokens.iconColor,
          tokens.amplifierColor,
          tokens.badgeColor,
          tokens.haloColor,
          ...Object.values(tokens.statusColors),
        ];

        for (const color of colorValues) {
          expect(color).not.toContain('var(');
          expect(color.length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('emits var(--msi-*, <fallback>) tokens in css-vars mode across all 4 themes', () => {
    for (const themeName of THEME_NAMES) {
      const palette = THEMES[themeName];
      for (const affiliation of AFFILIATIONS) {
        const tokens = resolveThemeTokens(themeName, 'css-vars', affiliation);
        expect(tokens.mode).toBe('css-vars');
        expect(tokens.frameFill).toBe(
          `var(--msi-frame-fill-${affiliation}, ${palette.affiliations[affiliation].fill})`,
        );
        expect(tokens.frameStroke).toBe(
          `var(--msi-frame-stroke-${affiliation}, ${palette.affiliations[affiliation].stroke})`,
        );
        expect(tokens.iconColor).toBe(
          `var(--msi-icon-color-${affiliation}, ${palette.affiliations[affiliation].icon})`,
        );
        expect(tokens.amplifierColor).toBe(`var(--msi-amplifier-color, ${palette.amplifier})`);
        expect(tokens.badgeColor).toBe(`var(--msi-badge-color, ${palette.badge})`);
        expect(tokens.haloColor).toBe(`var(--msi-halo-color, ${palette.halo})`);
        expect(tokens.statusColors['fully-capable']).toBe(
          `var(--msi-status-fully-capable, ${palette.status['fully-capable']})`,
        );
        expect(tokens.statusColors.damaged).toBe(
          `var(--msi-status-damaged, ${palette.status.damaged})`,
        );
        expect(tokens.statusColors.destroyed).toBe(
          `var(--msi-status-destroyed, ${palette.status.destroyed})`,
        );
        expect(tokens.statusColors['full-to-capacity']).toBe(
          `var(--msi-status-full-to-capacity, ${palette.status['full-to-capacity']})`,
        );
      }
    }
  });

  it('supports halo and strokeWidth overrides and rejects invalid options', () => {
    expect(resolveThemeTokens('standard', 'resolved', 'friend').haloWidth).toBe(0);
    expect(resolveThemeTokens('standard', 'resolved', 'friend', { halo: true }).haloWidth).toBe(4);
    expect(resolveThemeTokens('low-light', 'resolved', 'friend', { halo: false }).haloWidth).toBe(
      0,
    );
    expect(resolveThemeTokens('low-light', 'resolved', 'friend', { halo: 7 }).haloWidth).toBe(7);
    expect(
      resolveThemeTokens('standard', 'resolved', 'friend', { strokeWidth: 6 }).strokeWidth,
    ).toBe(6);

    expect(() => resolveThemeTokens('standard', 'resolved', 'friend', { halo: -1 })).toThrow(
      RangeError,
    );
    expect(() => resolveThemeTokens('standard', 'resolved', 'friend', { strokeWidth: 0 })).toThrow(
      RangeError,
    );
    expect(() => resolveThemeTokens('standard', 'invalid' as 'resolved', 'friend')).toThrow(
      RangeError,
    );
  });

  it('accepts a custom ThemePalette object', () => {
    const custom: ThemePalette = {
      ...STANDARD_THEME,
      name: 'custom-desert',
      label: 'Desert',
      amplifier: '#221100',
    };
    const tokens = resolveThemeTokens(custom, 'resolved', 'friend');
    expect(tokens.themeName).toBe('custom-desert');
    expect(tokens.amplifierColor).toBe('#221100');
  });
});
