import type { ThemeMode, ThemeName } from '@mil-std-icons/core';
import { CotSymbol, TacSymbol } from '@mil-std-icons/react';
import { memo, type ReactElement, useMemo, useState } from 'react';
import {
  AFFILIATION_PRESETS,
  type AffiliationPresetId,
  ALL_CATALOG_ITEMS,
  ALL_SET_LIST,
  allRegistry,
  buildCatalogSidc,
  CATALOG_FILTER_PILLS,
  type CatalogFilterId,
  type CatalogItem,
  COT_MARKER_CATALOG_ITEMS,
  type DisplaySurface,
  getCanonicalCotForSidc,
  MIL_STD_CATALOG_ITEMS,
} from '../catalog-data.js';

export interface SymbolCatalogProps {
  readonly theme: ThemeName;
  readonly themeMode: ThemeMode;
  readonly surface: DisplaySurface;
  readonly selectedKey: string | null;
  readonly onSelectMilStd: (sidc: string, label: string) => void;
  readonly onSelectCot: (cotType: string, label: string) => void;
}

interface ResolvedCatalogEntry {
  readonly item: CatalogItem;
  readonly sidc?: string;
  readonly cotType?: string;
  readonly searchText: string;
  readonly badgeLabel: string;
}

export const SymbolCatalog = memo(function SymbolCatalog({
  theme,
  themeMode,
  surface,
  selectedKey,
  onSelectMilStd,
  onSelectCot,
}: SymbolCatalogProps): ReactElement {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<CatalogFilterId>('all');
  const [affiliation, setAffiliation] = useState<AffiliationPresetId>('friend');

  const resolvedEntries = useMemo<readonly ResolvedCatalogEntry[]>(() => {
    return ALL_CATALOG_ITEMS.map((item) => {
      if (item.kind === 'mil-std') {
        const sidc = buildCatalogSidc(item.symbolSet, item.entityCode, affiliation);
        const cotType = getCanonicalCotForSidc(sidc);
        const searchText = [
          item.name,
          item.entityCode,
          item.symbolSet,
          item.symbolSetName,
          sidc,
          cotType ?? '',
        ]
          .join(' ')
          .toLowerCase();
        return {
          item,
          sidc,
          cotType,
          searchText,
          badgeLabel: `${item.symbolSet} ${item.symbolSetName}`,
        };
      }
      const searchText = [item.name, item.cotType, item.category, item.description, 'cot marker']
        .join(' ')
        .toLowerCase();
      return {
        item,
        cotType: item.cotType,
        searchText,
        badgeLabel: `CoT · ${item.category}`,
      };
    });
  }, [affiliation]);

  const filteredEntries = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return resolvedEntries.filter((entry) => {
      if (activeFilter === 'cot') {
        if (entry.item.kind !== 'cot-marker') return false;
      } else if (activeFilter !== 'all') {
        if (entry.item.kind !== 'mil-std' || entry.item.symbolSet !== activeFilter) {
          return false;
        }
      }
      if (query.length > 0 && !entry.searchText.includes(query)) {
        return false;
      }
      return true;
    });
  }, [resolvedEntries, activeFilter, searchQuery]);

  return (
    <section id="catalog" className="panel" aria-labelledby="catalog-heading">
      <div className="panel-header">
        <div>
          <h2 id="catalog-heading">Symbol Catalog</h2>
          <p className="panel-subtitle">
            All {ALL_SET_LIST.length} MIL-STD-2525D/E Symbol Sets ({MIL_STD_CATALOG_ITEMS.length}{' '}
            curated entities across Core Tactical Pack + Space, Control Measures, Activities, and
            Cyberspace) and {COT_MARKER_CATALOG_ITEMS.length} CoT non-atom Tactical Markers. Click
            any card to load it into the Composer.
          </p>
        </div>
        <div className="catalog-summary" data-testid="catalog-count" aria-live="polite">
          Showing <strong>{filteredEntries.length}</strong> of{' '}
          <strong>{ALL_CATALOG_ITEMS.length}</strong> symbols
        </div>
      </div>

      <div className="catalog-controls">
        <div className="control-field control-field--search">
          <label htmlFor="catalog-search">Search catalog</label>
          <input
            id="catalog-search"
            data-testid="catalog-search"
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Name, entity code (121100), set (05, 25, 40, 60), or CoT (b-a-o-tbl)…"
            autoComplete="off"
          />
        </div>

        <div className="control-field control-field--affiliation">
          <label htmlFor="catalog-affiliation">Affiliation</label>
          <select
            id="catalog-affiliation"
            data-testid="catalog-affiliation"
            value={affiliation}
            onChange={(event) => setAffiliation(event.target.value as AffiliationPresetId)}
          >
            {AFFILIATION_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <fieldset className="filter-pills" aria-label="Symbol set filter">
        {CATALOG_FILTER_PILLS.map((pill) => {
          const isActive = activeFilter === pill.id;
          return (
            <button
              key={pill.id}
              type="button"
              className={`pill-btn${isActive ? ' pill-btn--active' : ''}`}
              aria-pressed={isActive}
              data-testid={`filter-pill-${pill.id}`}
              onClick={() => setActiveFilter(pill.id)}
            >
              <span>{pill.label}</span>
              <span className="pill-count">{pill.count}</span>
            </button>
          );
        })}
      </fieldset>

      {filteredEntries.length === 0 ? (
        <div className="empty-state" data-testid="catalog-empty">
          <p>No tactical symbols match &ldquo;{searchQuery}&rdquo; in the selected filter.</p>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              setSearchQuery('');
              setActiveFilter('all');
            }}
          >
            Reset search &amp; filter
          </button>
        </div>
      ) : (
        <div className="catalog-grid" data-testid="catalog-grid">
          {filteredEntries.map((entry) => {
            const { item, sidc, cotType, badgeLabel } = entry;
            const isSelected = selectedKey === item.id;
            const idPrefix = `cat-${item.id.replace(/[^a-zA-Z0-9_-]/g, '-')}`;
            return (
              <button
                key={item.id}
                type="button"
                className={`symbol-card${isSelected ? ' symbol-card--selected' : ''}`}
                data-testid="catalog-card"
                data-item-id={item.id}
                data-kind={item.kind}
                data-symbol-set={item.kind === 'mil-std' ? item.symbolSet : undefined}
                data-cot-type={cotType}
                data-surface={surface}
                onClick={() => {
                  if (item.kind === 'mil-std' && sidc !== undefined) {
                    onSelectMilStd(sidc, item.name);
                  } else if (item.kind === 'cot-marker') {
                    onSelectCot(item.cotType, item.name);
                  }
                }}
              >
                <span className="symbol-card__stage" data-surface={surface}>
                  {item.kind === 'mil-std' && sidc !== undefined ? (
                    <TacSymbol
                      sidc={sidc}
                      size={56}
                      theme={theme}
                      themeMode={themeMode}
                      idPrefix={idPrefix}
                      registry={allRegistry}
                    />
                  ) : (
                    <CotSymbol
                      cotType={item.kind === 'cot-marker' ? item.cotType : 'b-m-p-w'}
                      size={56}
                      theme={theme}
                      themeMode={themeMode}
                      idPrefix={idPrefix}
                      registry={allRegistry}
                    />
                  )}
                </span>

                <span className="symbol-card__meta">
                  <span className="symbol-card__badge">{badgeLabel}</span>
                  <span className="symbol-card__name">{item.name}</span>
                  {sidc !== undefined ? (
                    <span className="symbol-card__code" title="20-digit SIDC">
                      <span className="code-tag">SIDC</span>
                      <code>{sidc}</code>
                    </span>
                  ) : null}
                  {cotType !== undefined ? (
                    <span className="symbol-card__code" title="CoT Type">
                      <span className="code-tag">CoT</span>
                      <code>{cotType}</code>
                    </span>
                  ) : null}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
});
