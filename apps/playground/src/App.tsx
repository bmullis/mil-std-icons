import {
  PACKAGE_NAME as CORE_PACKAGE_NAME,
  type ThemeMode,
  type ThemeName,
} from '@mil-std-icons/core';
import { cotToSidc, sidcToCot } from '@mil-std-icons/core/cot';
import { normalizeSidc } from '@mil-std-icons/core/legacy';
import { PACKAGE_NAME as REACT_PACKAGE_NAME } from '@mil-std-icons/react';
import { type ReactElement, useCallback, useMemo, useState } from 'react';
import {
  ALL_SET_LIST,
  COT_MARKER_CATALOG_ITEMS,
  DISPLAY_SURFACES,
  type DisplaySurface,
  MIL_STD_CATALOG_ITEMS,
  THEME_MODE_OPTIONS,
  THEME_OPTIONS,
} from './catalog-data.js';
import { MapLibreDemo } from './components/MapLibreDemo.js';
import { ReadabilityLab } from './components/ReadabilityLab.js';
import { SymbolCatalog } from './components/SymbolCatalog.js';
import { type ComposerState, SymbolComposer } from './components/SymbolComposer.js';

const INITIAL_SIDC = '10031000001211000000';

export function App(): ReactElement {
  const [theme, setTheme] = useState<ThemeName>('standard');
  const [themeMode, setThemeMode] = useState<ThemeMode>('resolved');
  const [surface, setSurface] = useState<DisplaySurface>('dark');
  const [announcement, setAnnouncement] = useState<string>('');

  const [composerState, setComposerState] = useState<ComposerState>(() => {
    const cotRes = sidcToCot(INITIAL_SIDC);
    return {
      mode: 'sidc',
      rawSidc: INITIAL_SIDC,
      cotType: cotRes.ok ? cotRes.cotType : 'a-f-G-U-C-I',
    };
  });

  const selectedCatalogKey = useMemo<string | null>(() => {
    if (composerState.mode === 'cot') {
      return `cot:${composerState.cotType.toLowerCase()}`;
    }
    const normalized = normalizeSidc(composerState.rawSidc);
    if (!normalized.ok) return null;
    return `${normalized.parsed.symbolSet}:${normalized.parsed.entityCode}`;
  }, [composerState]);

  const handleSelectMilStd = useCallback((sidc: string, label: string) => {
    const cotRes = sidcToCot(sidc);
    setComposerState((prev) => ({
      mode: 'sidc',
      rawSidc: sidc,
      cotType: cotRes.ok ? cotRes.cotType : prev.cotType,
    }));
    setAnnouncement(`Loaded ${label} (${sidc}) into Composer.`);
  }, []);

  const handleSelectCot = useCallback((cotType: string, label: string) => {
    const bridge = cotToSidc(cotType);
    setComposerState((prev) => ({
      mode: 'cot',
      cotType,
      rawSidc: bridge.ok ? bridge.sidc : prev.rawSidc,
    }));
    setAnnouncement(`Loaded CoT ${label} (${cotType}) into Composer.`);
  }, []);

  return (
    <div
      className="app-shell"
      data-active-theme={theme}
      data-active-mode={themeMode}
      data-active-surface={surface}
    >
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>

      <header className="top-bar">
        <div className="top-bar__brand">
          <div className="brand-title-row">
            <span className="brand-mark" aria-hidden="true">
              ◆
            </span>
            <h1>MIL-STD Icons Playground</h1>
          </div>
          <p className="brand-meta">
            <code>{CORE_PACKAGE_NAME}</code> · <code>{REACT_PACKAGE_NAME}</code> · MIL-STD-2525D/E,
            APP-6D/E &amp; Legacy 2525C · {ALL_SET_LIST.length} Symbol Sets
          </p>
        </div>

        <nav className="top-bar__nav" aria-label="Playground sections">
          <a href="#composer">Composer</a>
          <a href="#readability-lab">Readability Lab</a>
          <a href="#catalog">Catalog</a>
          <a href="#maplibre-demo">MapLibre GL</a>
        </nav>

        <div className="toolbar" role="toolbar" aria-label="Theme and surface controls">
          <div className="toolbar-group">
            <span className="toolbar-label" id="theme-group-label">
              Theme
            </span>
            <fieldset className="segmented" aria-labelledby="theme-group-label">
              {THEME_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`seg-btn${theme === opt.id ? ' seg-btn--active' : ''}`}
                  aria-pressed={theme === opt.id}
                  data-testid={`theme-btn-${opt.id}`}
                  onClick={() => setTheme(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </fieldset>
          </div>

          <div className="toolbar-group">
            <span className="toolbar-label" id="mode-group-label">
              Mode
            </span>
            <fieldset className="segmented" aria-labelledby="mode-group-label">
              {THEME_MODE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`seg-btn${themeMode === opt.id ? ' seg-btn--active' : ''}`}
                  aria-pressed={themeMode === opt.id}
                  data-testid={`mode-btn-${opt.id}`}
                  onClick={() => setThemeMode(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </fieldset>
          </div>

          <div className="toolbar-group">
            <span className="toolbar-label" id="surface-group-label">
              Surface
            </span>
            <fieldset className="segmented" aria-labelledby="surface-group-label">
              {DISPLAY_SURFACES.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`seg-btn${surface === opt.id ? ' seg-btn--active' : ''}`}
                  aria-pressed={surface === opt.id}
                  data-testid={`surface-btn-${opt.id}`}
                  onClick={() => setSurface(opt.id)}
                >
                  <span
                    className="surface-swatch"
                    style={{ backgroundColor: opt.background }}
                    aria-hidden="true"
                  />
                  <span>{opt.shortLabel}</span>
                </button>
              ))}
            </fieldset>
          </div>
        </div>
      </header>

      <div className="visually-hidden" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      <main id="main-content" className="main-content" tabIndex={-1}>
        <SymbolComposer
          theme={theme}
          themeMode={themeMode}
          surface={surface}
          value={composerState}
          onChange={setComposerState}
        />

        <ReadabilityLab
          theme={theme}
          themeMode={themeMode}
          surface={surface}
          onSelectMilStd={handleSelectMilStd}
          onSelectCot={handleSelectCot}
        />

        <SymbolCatalog
          theme={theme}
          themeMode={themeMode}
          surface={surface}
          selectedKey={selectedCatalogKey}
          onSelectMilStd={handleSelectMilStd}
          onSelectCot={handleSelectCot}
        />

        <MapLibreDemo
          theme={theme}
          themeMode={themeMode}
          surface={surface}
          onSelectMilStd={handleSelectMilStd}
          onSelectCot={handleSelectCot}
        />
      </main>

      <footer className="app-footer">
        <p>
          MIL-STD Icons v0.2 · {ALL_SET_LIST.length} Symbol Sets ({MIL_STD_CATALOG_ITEMS.length}{' '}
          curated entities + {COT_MARKER_CATALOG_ITEMS.length} CoT Tactical Markers) &amp; Legacy
          2525C Converter · Dual-licensed <code>MIT OR Apache-2.0</code> · 100% offline-capable
          local playground.
        </p>
      </footer>
    </div>
  );
}
