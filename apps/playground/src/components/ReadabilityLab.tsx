import {
  buildSidc,
  type DetailLevel,
  type SidcAmplifier,
  type SidcHqTaskForceDummy,
  type SidcStandardIdentity,
  type SidcStatus,
  type ThemeMode,
  type ThemeName,
} from '@mil-std-icons/core';
import { CotSymbol, TacSymbol } from '@mil-std-icons/react';
import { memo, type ReactElement, useMemo, useState } from 'react';
import {
  ALL_SET_LIST,
  allRegistry,
  type CatalogFilterId,
  DISPLAY_SURFACES,
  type DisplaySurface,
  type PlaygroundSymbolSet,
  SET_SHORT_LABELS,
  SURFACE_BY_ID,
} from '../catalog-data.js';

export interface ReadabilityLabProps {
  readonly theme: ThemeName;
  readonly themeMode: ThemeMode;
  readonly surface: DisplaySurface;
  readonly onSelectMilStd: (sidc: string, label: string) => void;
  readonly onSelectCot: (cotType: string, label: string) => void;
}

export const READABILITY_SCALES = [20, 24, 32, 48, 64] as const;
export type ReadabilityScale = (typeof READABILITY_SCALES)[number];

type LabAffiliationId = 'friend' | 'hostile' | 'neutral' | 'unknown';
type SurfaceCompareMode = 'current' | 'side-by-side';
type InspectionZoom = 1 | 2;
type OpticalCompareMode = 'on' | 'off' | 'compare';

const DETAIL_LOD_OPTIONS: ReadonlyArray<{ readonly id: DetailLevel; readonly label: string }> = [
  { id: 'full', label: 'Full' },
  { id: 'auto', label: 'Auto' },
  { id: 'compact', label: 'Compact' },
];

const OPTICAL_MODE_OPTIONS: ReadonlyArray<{
  readonly id: OpticalCompareMode;
  readonly label: string;
}> = [
  { id: 'on', label: 'On (Default)' },
  { id: 'off', label: 'Off (Raw Linear)' },
  { id: 'compare', label: 'Compare (Off vs On)' },
];

interface LabAffiliationOption {
  readonly id: LabAffiliationId;
  readonly label: string;
  readonly standardIdentity: SidcStandardIdentity;
}

const LAB_AFFILIATIONS: readonly LabAffiliationOption[] = [
  { id: 'friend', label: 'Friend', standardIdentity: '3' },
  { id: 'hostile', label: 'Hostile', standardIdentity: '6' },
  { id: 'neutral', label: 'Neutral', standardIdentity: '4' },
  { id: 'unknown', label: 'Unknown', standardIdentity: '1' },
];

type StressCategory =
  | 'Full-Frame'
  | 'Compound'
  | 'Octagon'
  | 'Capped Arch'
  | 'Unframed'
  | 'Activities'
  | 'Cyberspace'
  | 'Amplified'
  | 'CoT Marker';

interface MilStdStressCase {
  readonly kind: 'mil-std';
  readonly id: string;
  readonly name: string;
  readonly category: StressCategory;
  readonly note: string;
  readonly symbolSet: PlaygroundSymbolSet;
  readonly entityCode: string;
  readonly status?: SidcStatus;
  readonly hqTaskForceDummy?: SidcHqTaskForceDummy;
  readonly amplifier?: SidcAmplifier;
  readonly modifier1?: string;
  readonly modifier2?: string;
}

interface CotStressCase {
  readonly kind: 'cot-marker';
  readonly id: string;
  readonly name: string;
  readonly category: StressCategory;
  readonly note: string;
  readonly cotType: string;
}

type StressCase = MilStdStressCase | CotStressCase;

export const READABILITY_STRESS_CASES: readonly StressCase[] = [
  {
    kind: 'mil-std',
    id: 'amphibious-infantry',
    name: 'Amphibious Infantry',
    category: 'Compound',
    note: '10/121101 · X + wave collision stress test',
    symbolSet: '10',
    entityCode: '121101',
  },
  {
    kind: 'mil-std',
    id: 'infantry',
    name: 'Infantry',
    category: 'Full-Frame',
    note: '10/121100 · Corner-to-corner X benchmark',
    symbolSet: '10',
    entityCode: '121100',
  },
  {
    kind: 'mil-std',
    id: 'mechanized-infantry',
    name: 'Mechanized Infantry',
    category: 'Compound',
    note: '10/121102 · Full-frame X + Armor oval',
    symbolSet: '10',
    entityCode: '121102',
  },
  {
    kind: 'mil-std',
    id: 'airborne-infantry',
    name: 'Airborne Infantry',
    category: 'Compound',
    note: '10/121100 + Mod2 01 · X + Sector 2 wings',
    symbolSet: '10',
    entityCode: '121100',
    modifier2: '01',
  },
  {
    kind: 'mil-std',
    id: 'reconnaissance',
    name: 'Reconnaissance',
    category: 'Full-Frame',
    note: '10/121300 · Diagonal slash across frame',
    symbolSet: '10',
    entityCode: '121300',
  },
  {
    kind: 'mil-std',
    id: 'medical',
    name: 'Medical',
    category: 'Full-Frame',
    note: '10/161300 · Edge-to-edge cross',
    symbolSet: '10',
    entityCode: '161300',
  },
  {
    kind: 'mil-std',
    id: 'supply',
    name: 'Supply',
    category: 'Full-Frame',
    note: '10/163400 · Lower horizontal edge bar',
    symbolSet: '10',
    entityCode: '163400',
  },
  {
    kind: 'mil-std',
    id: 'air-defense',
    name: 'Air Defense',
    category: 'Full-Frame',
    note: '10/130100 · Bottom-anchored dome',
    symbolSet: '10',
    entityCode: '130100',
  },
  {
    kind: 'mil-std',
    id: 'anti-tank',
    name: 'Anti-Tank',
    category: 'Full-Frame',
    note: '10/120400 · Frame-anchored chevron',
    symbolSet: '10',
    entityCode: '120400',
  },
  {
    kind: 'mil-std',
    id: 'signal',
    name: 'Signal',
    category: 'Full-Frame',
    note: '10/111000 · Diagonal lightning bolt',
    symbolSet: '10',
    entityCode: '111000',
  },
  {
    kind: 'mil-std',
    id: 'armor',
    name: 'Armor',
    category: 'Octagon',
    note: '10/120500 · Center-zone stadium oval',
    symbolSet: '10',
    entityCode: '120500',
  },
  {
    kind: 'mil-std',
    id: 'field-artillery',
    name: 'Field Artillery',
    category: 'Octagon',
    note: '10/130300 · Solid center disc silhouette',
    symbolSet: '10',
    entityCode: '130300',
  },
  {
    kind: 'mil-std',
    id: 'rotary-wing',
    name: 'Rotary Wing Aircraft',
    category: 'Octagon',
    note: '01/110200 · Open-bottom Air frame + bow-tie',
    symbolSet: '01',
    entityCode: '110200',
  },
  {
    kind: 'mil-std',
    id: 'uav-uas',
    name: 'UAV / UAS',
    category: 'Octagon',
    note: '01/110300 · Unmanned silhouette in Air frame',
    symbolSet: '01',
    entityCode: '110300',
  },
  {
    kind: 'mil-std',
    id: 'cruise-missile',
    name: 'Cruise Missile',
    category: 'Octagon',
    note: '02/110700 · Air Missile frame + swept wings',
    symbolSet: '02',
    entityCode: '110700',
  },
  {
    kind: 'mil-std',
    id: 'space-satellite',
    name: 'Satellite (Space)',
    category: 'Capped Arch',
    note: '05/110200 · Capped Space arch + solar array',
    symbolSet: '05',
    entityCode: '110200',
  },
  {
    kind: 'mil-std',
    id: 'space-comms-sat',
    name: 'Communication Satellite (LEO)',
    category: 'Capped Arch',
    note: '05/110500 + Mod1 01 · Space arch + COM + LEO clearance',
    symbolSet: '05',
    entityCode: '110500',
    modifier1: '01',
  },
  {
    kind: 'mil-std',
    id: 'surface-combatant',
    name: 'Surface Combatant',
    category: 'Octagon',
    note: '30/120200 · Sea Surface diamond hull',
    symbolSet: '30',
    entityCode: '120200',
  },
  {
    kind: 'mil-std',
    id: 'submarine',
    name: 'Submarine',
    category: 'Octagon',
    note: '35/110100 · Open-top Subsurface frame',
    symbolSet: '35',
    entityCode: '110100',
  },
  {
    kind: 'mil-std',
    id: 'tank',
    name: 'Tank',
    category: 'Octagon',
    note: '15/120200 · Equipment circle + fine turret',
    symbolSet: '15',
    entityCode: '120200',
  },
  {
    kind: 'mil-std',
    id: 'radar-site',
    name: 'Radar Site',
    category: 'Octagon',
    note: '20/111600 · Installation top bar + dish',
    symbolSet: '20',
    entityCode: '111600',
  },
  {
    kind: 'mil-std',
    id: 'cm-checkpoint',
    name: 'Checkpoint (Control Measure)',
    category: 'Unframed',
    note: '25/130300 · Unframed bottom-tip pin + dark-map halo',
    symbolSet: '25',
    entityCode: '130300',
  },
  {
    kind: 'mil-std',
    id: 'cm-landing-zone',
    name: 'Landing Zone (Control Measure)',
    category: 'Unframed',
    note: '25/200300 · Tapered aviation zone pin (bottom-tip)',
    symbolSet: '25',
    entityCode: '200300',
  },
  {
    kind: 'mil-std',
    id: 'cm-trp',
    name: 'Target Reference Point (Control Measure)',
    category: 'Unframed',
    note: '25/240602 · Center-anchored crosshair + TRP badge',
    symbolSet: '25',
    entityCode: '240602',
  },
  {
    kind: 'mil-std',
    id: 'cm-medevac-ccp',
    name: 'Casualty Collection / Medevac Point',
    category: 'Unframed',
    note: '25/320300 · Sustainment bottom-tip pin + medical cross',
    symbolSet: '25',
    entityCode: '320300',
  },
  {
    kind: 'mil-std',
    id: 'act-bombing-ied',
    name: 'Bombing / IED Explosion',
    category: 'Activities',
    note: '40/110200 · Activities top-corner ticks + radial burst',
    symbolSet: '40',
    entityCode: '110200',
  },
  {
    kind: 'mil-std',
    id: 'act-demonstration',
    name: 'Demonstration / Protest',
    category: 'Activities',
    note: '40/120200 · Activities frame + civil placard glyph',
    symbolSet: '40',
    entityCode: '120200',
  },
  {
    kind: 'mil-std',
    id: 'cyber-dco',
    name: 'Defensive Cyber Operations',
    category: 'Cyberspace',
    note: '60/110100 · Cyberspace ground frame + defense shield',
    symbolSet: '60',
    entityCode: '110100',
  },
  {
    kind: 'mil-std',
    id: 'cyber-botnet',
    name: 'Botnet (Cyberspace)',
    category: 'Cyberspace',
    note: '60/120300 · Cyberspace frame + multi-node graph',
    symbolSet: '60',
    entityCode: '120300',
  },
  {
    kind: 'mil-std',
    id: 'hq-tf-bn-damaged',
    name: 'HQ + Task Force + Battalion + Damaged',
    category: 'Amplified',
    note: '10/121100 · Exterior staff, TF, echelon, status bar',
    symbolSet: '10',
    entityCode: '121100',
    status: '3',
    hqTaskForceDummy: '6',
    amplifier: '16',
  },
  {
    kind: 'cot-marker',
    id: 'cot-911-alert',
    name: '911 / Emergency Alert (CoT)',
    category: 'CoT Marker',
    note: 'b-a-o-tbl · Non-atom TAK emergency beacon',
    cotType: 'b-a-o-tbl',
  },
];

const LAB_FILTER_PILLS: readonly {
  readonly id: CatalogFilterId;
  readonly label: string;
  readonly count: number;
}[] = [
  { id: 'all', label: 'All Sets', count: READABILITY_STRESS_CASES.length },
  ...ALL_SET_LIST.map((setDef) => ({
    id: setDef.code as PlaygroundSymbolSet,
    label: SET_SHORT_LABELS[setDef.code as PlaygroundSymbolSet],
    count: READABILITY_STRESS_CASES.filter(
      (item) => item.kind === 'mil-std' && item.symbolSet === setDef.code,
    ).length,
  })),
  {
    id: 'cot',
    label: 'CoT Markers',
    count: READABILITY_STRESS_CASES.filter((item) => item.kind === 'cot-marker').length,
  },
];

const SIDE_BY_SIDE_SURFACE_LABELS: Readonly<Record<DisplaySurface, string>> = {
  light: 'Light',
  dark: 'Dark TOC',
  'low-light-toc': 'Night NVG',
};

export const ReadabilityLab = memo(function ReadabilityLab({
  theme,
  themeMode,
  surface,
  onSelectMilStd,
  onSelectCot,
}: ReadabilityLabProps): ReactElement {
  const [affiliation, setAffiliation] = useState<LabAffiliationId>('friend');
  const [opticalMode, setOpticalMode] = useState<OpticalCompareMode>('on');
  const [detail, setDetail] = useState<DetailLevel>('full');
  const [surfaceCompare, setSurfaceCompare] = useState<SurfaceCompareMode>('current');
  const [zoom, setZoom] = useState<InspectionZoom>(1);
  const [symbolSetFilter, setSymbolSetFilter] = useState<CatalogFilterId>('all');

  const activeAffiliation = useMemo(
    () => LAB_AFFILIATIONS.find((opt) => opt.id === affiliation) ?? LAB_AFFILIATIONS[0],
    [affiliation],
  );

  const surfacesToRender: readonly DisplaySurface[] = useMemo(
    () => (surfaceCompare === 'side-by-side' ? DISPLAY_SURFACES.map((s) => s.id) : [surface]),
    [surfaceCompare, surface],
  );

  const opticalVariantsToRender: readonly boolean[] = useMemo(
    () => (opticalMode === 'compare' ? [false, true] : [opticalMode === 'on']),
    [opticalMode],
  );

  const resolvedRows = useMemo(() => {
    const standardIdentity = activeAffiliation?.standardIdentity ?? '3';
    return READABILITY_STRESS_CASES.filter((item) => {
      if (symbolSetFilter === 'all') return true;
      if (symbolSetFilter === 'cot') return item.kind === 'cot-marker';
      return item.kind === 'mil-std' && item.symbolSet === symbolSetFilter;
    }).map((item) => {
      if (item.kind === 'cot-marker') {
        return { item, sidc: undefined };
      }
      const sidc = buildSidc({
        context: '0',
        standardIdentity,
        symbolSet: item.symbolSet,
        status: item.status ?? '0',
        hqTaskForceDummy: item.hqTaskForceDummy ?? '0',
        amplifier: item.amplifier ?? '00',
        entityCode: item.entityCode,
        modifier1: item.modifier1 ?? '00',
        modifier2: item.modifier2 ?? '00',
      });
      return { item, sidc };
    });
  }, [activeAffiliation, symbolSetFilter]);

  return (
    <section
      id="readability-lab"
      className="panel"
      aria-labelledby="readability-lab-heading"
      data-testid="readability-lab"
      data-lab-affiliation={affiliation}
      data-lab-optical={opticalMode}
      data-lab-detail={detail}
      data-lab-surface-mode={surfaceCompare}
      data-lab-zoom={zoom}
      data-lab-filter={symbolSetFilter}
    >
      <div className="panel-header">
        <div>
          <h2 id="readability-lab-heading">Multi-Scale Readability Lab</h2>
          <p className="panel-subtitle">
            Interactive benchmark across <strong>{READABILITY_STRESS_CASES.length}</strong>{' '}
            specimens spanning all 11 Symbol Sets (including Space, unframed Point Control Measures,
            Activities, and Cyberspace) plus CoT markers at <code>20px</code>, <code>24px</code>,{' '}
            <code>32px</code>, <code>48px</code>, and <code>64px</code>. Compare automatic{' '}
            <code>opticalSizing</code> (On vs. Raw Linear) and opt-in <code>detail</code> LOD (
            <code>full</code> / <code>auto</code> / <code>compact</code>) across the active Theme (
            <code>{theme}</code>) and Mode (<code>{themeMode}</code>).
          </p>
        </div>

        <div className="lab-meta-badges">
          <span className="status-badge">Scale matrix: {READABILITY_SCALES.join(' · ')} px</span>
          <span className="status-badge">
            Optical:{' '}
            {opticalMode === 'compare'
              ? 'Off vs On'
              : opticalMode === 'on'
                ? 'On (Default)'
                : 'Off (Linear)'}
          </span>
          <span className="status-badge">Detail: {detail}</span>
          <span className="status-badge">
            Surface:{' '}
            {surfaceCompare === 'side-by-side'
              ? 'Light / Dark TOC / Night NVG'
              : SURFACE_BY_ID[surface].shortLabel}
          </span>
        </div>
      </div>

      <div className="lab-toolbar" role="toolbar" aria-label="Readability Lab controls">
        <div className="toolbar-group">
          <span className="toolbar-label" id="lab-optical-label">
            Optical Sizing
          </span>
          <fieldset className="segmented" aria-labelledby="lab-optical-label">
            {OPTICAL_MODE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`seg-btn${opticalMode === opt.id ? ' seg-btn--active' : ''}`}
                aria-pressed={opticalMode === opt.id}
                data-testid={`lab-optical-${opt.id}`}
                onClick={() => setOpticalMode(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </fieldset>
        </div>

        <div className="toolbar-group">
          <span className="toolbar-label" id="lab-detail-label">
            Detail LOD
          </span>
          <fieldset className="segmented" aria-labelledby="lab-detail-label">
            {DETAIL_LOD_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`seg-btn${detail === opt.id ? ' seg-btn--active' : ''}`}
                aria-pressed={detail === opt.id}
                data-testid={`lab-detail-${opt.id}`}
                onClick={() => setDetail(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </fieldset>
        </div>

        <div className="toolbar-group">
          <span className="toolbar-label" id="lab-affiliation-label">
            Affiliation
          </span>
          <fieldset className="segmented" aria-labelledby="lab-affiliation-label">
            {LAB_AFFILIATIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`seg-btn${affiliation === opt.id ? ' seg-btn--active' : ''}`}
                aria-pressed={affiliation === opt.id}
                data-testid={`lab-affiliation-${opt.id}`}
                onClick={() => setAffiliation(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </fieldset>
        </div>

        <div className="toolbar-group">
          <span className="toolbar-label" id="lab-surface-mode-label">
            Surfaces
          </span>
          <fieldset className="segmented" aria-labelledby="lab-surface-mode-label">
            <button
              type="button"
              className={`seg-btn${surfaceCompare === 'current' ? ' seg-btn--active' : ''}`}
              aria-pressed={surfaceCompare === 'current'}
              data-testid="lab-surface-current"
              onClick={() => setSurfaceCompare('current')}
            >
              Current Surface
            </button>
            <button
              type="button"
              className={`seg-btn${surfaceCompare === 'side-by-side' ? ' seg-btn--active' : ''}`}
              aria-pressed={surfaceCompare === 'side-by-side'}
              data-testid="lab-surface-side-by-side"
              onClick={() => setSurfaceCompare('side-by-side')}
            >
              Side-by-Side (Light / Dark / NVG)
            </button>
          </fieldset>
        </div>

        <div className="toolbar-group">
          <span className="toolbar-label" id="lab-zoom-label">
            Zoom
          </span>
          <fieldset className="segmented" aria-labelledby="lab-zoom-label">
            <button
              type="button"
              className={`seg-btn${zoom === 1 ? ' seg-btn--active' : ''}`}
              aria-pressed={zoom === 1}
              data-testid="lab-zoom-1x"
              onClick={() => setZoom(1)}
            >
              1× Actual
            </button>
            <button
              type="button"
              className={`seg-btn${zoom === 2 ? ' seg-btn--active' : ''}`}
              aria-pressed={zoom === 2}
              data-testid="lab-zoom-2x"
              onClick={() => setZoom(2)}
            >
              2× Loupe
            </button>
          </fieldset>
        </div>
      </div>

      <fieldset className="filter-pills" aria-label="Readability Lab symbol set filter">
        {LAB_FILTER_PILLS.map((pill) => {
          const isActive = symbolSetFilter === pill.id;
          return (
            <button
              key={pill.id}
              type="button"
              className={`pill-btn${isActive ? ' pill-btn--active' : ''}`}
              aria-pressed={isActive}
              data-testid={`lab-filter-${pill.id}`}
              onClick={() => setSymbolSetFilter(pill.id)}
            >
              <span>{pill.label}</span>
              <span className="pill-count">{pill.count}</span>
            </button>
          );
        })}
      </fieldset>

      {/* Scrollable region following Modern Web Guidance responsive table semantics */}
      <section className="lab-table-wrapper" aria-labelledby="readability-table-caption">
        <table className="lab-table" data-testid="readability-table" data-zoom={zoom}>
          <caption id="readability-table-caption" className="visually-hidden">
            Multi-scale readability comparison matrix across {resolvedRows.length} tactical symbols
            at 20px, 24px, 32px, 48px, and 64px
          </caption>
          <thead>
            <tr>
              <th scope="col" className="lab-col-symbol">
                Stress-Test Symbol
              </th>
              {READABILITY_SCALES.map((scale) => (
                <th key={scale} scope="col" className="lab-col-scale">
                  <span className="lab-scale-heading">{scale}px</span>
                  <span className="lab-scale-ratio">
                    {(scale / 160).toFixed(3)}×{zoom === 2 ? ' (2× view)' : ''}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {resolvedRows.map(({ item, sidc }) => (
              <tr
                key={item.id}
                data-testid="readability-row"
                data-case-id={item.id}
                data-symbol-set={item.kind === 'mil-std' ? item.symbolSet : 'cot'}
              >
                <th scope="row" className="lab-row-header">
                  <div className="lab-symbol-info">
                    <div className="lab-symbol-title-row">
                      <button
                        type="button"
                        className="lab-load-btn"
                        onClick={() => {
                          if (item.kind === 'mil-std' && sidc !== undefined) {
                            onSelectMilStd(sidc, item.name);
                          } else if (item.kind === 'cot-marker') {
                            onSelectCot(item.cotType, item.name);
                          }
                        }}
                        title="Load this symbol into the Composer"
                      >
                        {item.name}
                      </button>
                      <span className="lab-category-pill">{item.category}</span>
                    </div>
                    <span className="lab-symbol-note">{item.note}</span>
                  </div>
                </th>

                {READABILITY_SCALES.map((scale) => (
                  <td
                    key={scale}
                    className="lab-scale-cell"
                    data-testid="readability-cell"
                    data-case-id={item.id}
                    data-scale={scale}
                    data-label={`${scale}px`}
                  >
                    <div
                      className={`lab-swatch-strip${
                        surfaceCompare === 'side-by-side' ? ' lab-swatch-strip--compare' : ''
                      }`}
                    >
                      {surfacesToRender.map((surfId) =>
                        opticalVariantsToRender.map((isOptical) => {
                          const variantKey = `${surfId}-${isOptical ? 'on' : 'off'}`;
                          const idPrefix = `lab-${item.id}-${scale}-${variantKey}`;
                          const swatchLabel =
                            surfaceCompare === 'side-by-side' && opticalMode === 'compare'
                              ? `${SIDE_BY_SIDE_SURFACE_LABELS[surfId]} · ${isOptical ? 'Optical' : 'Linear'}`
                              : surfaceCompare === 'side-by-side'
                                ? SIDE_BY_SIDE_SURFACE_LABELS[surfId]
                                : opticalMode === 'compare'
                                  ? isOptical
                                    ? 'Optical'
                                    : 'Linear'
                                  : undefined;

                          return (
                            <div
                              key={variantKey}
                              className={`lab-swatch${zoom === 2 ? ' lab-swatch--zoom-2x' : ''}`}
                              data-surface={surfId}
                              data-scale={scale}
                              data-optical={String(isOptical)}
                              data-detail={detail}
                              data-testid="readability-swatch"
                              data-swatch-surface={surfId}
                            >
                              <div className="lab-swatch__canvas">
                                <div className="lab-swatch__zoom-box">
                                  {item.kind === 'mil-std' && sidc !== undefined ? (
                                    <TacSymbol
                                      sidc={sidc}
                                      size={scale}
                                      theme={theme}
                                      themeMode={themeMode}
                                      opticalSizing={isOptical}
                                      detail={detail}
                                      idPrefix={idPrefix}
                                      registry={allRegistry}
                                    />
                                  ) : (
                                    <CotSymbol
                                      cotType={
                                        item.kind === 'cot-marker' ? item.cotType : 'b-a-o-tbl'
                                      }
                                      size={scale}
                                      theme={theme}
                                      themeMode={themeMode}
                                      opticalSizing={isOptical}
                                      detail={detail}
                                      idPrefix={idPrefix}
                                      registry={allRegistry}
                                    />
                                  )}
                                </div>
                              </div>
                              {swatchLabel !== undefined ? (
                                <span className="lab-swatch__label">{swatchLabel}</span>
                              ) : null}
                            </div>
                          );
                        }),
                      )}
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </section>
  );
});
