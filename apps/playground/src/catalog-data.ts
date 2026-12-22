import {
  buildSidc,
  createSymbolRegistry,
  type IconRegistry,
  SIDC_AMPLIFIER_LABELS,
  SIDC_CONTEXT_LABELS,
  SIDC_HQ_TASK_FORCE_DUMMY_LABELS,
  SIDC_STANDARD_IDENTITY_LABELS,
  SIDC_STATUS_LABELS,
  type SidcAmplifier,
  type SidcContext,
  type SidcHqTaskForceDummy,
  type SidcKnownAmplifier,
  type SidcStandardIdentity,
  type SidcStatus,
  type SidcSymbolSet,
  type SymbolSetDefinition,
  THEME_NAMES,
  THEMES,
  type ThemeMode,
  type ThemeName,
} from '@mil-std-icons/core';
import {
  type CotTacticalMarkerMetadata,
  listCotTacticalMarkers,
  sidcToCot,
} from '@mil-std-icons/core/cot';
import { allSymbolSets } from '@mil-std-icons/core/sets/all';

export const ALL_SET_LIST: readonly SymbolSetDefinition[] = [...allSymbolSets].sort((a, b) =>
  a.code.localeCompare(b.code),
);

export type PlaygroundSymbolSet = SidcSymbolSet;

export const PLAYGROUND_SYMBOL_SET_CODES: readonly PlaygroundSymbolSet[] = ALL_SET_LIST.map(
  (setDef) => setDef.code,
);

const PLAYGROUND_SYMBOL_SET_CODE_SET = new Set<string>(PLAYGROUND_SYMBOL_SET_CODES);

export function isPlaygroundSymbolSet(code: string): code is PlaygroundSymbolSet {
  return PLAYGROUND_SYMBOL_SET_CODE_SET.has(code);
}

export type DisplaySurface = 'light' | 'dark' | 'low-light-toc';

export interface SurfaceConfig {
  readonly id: DisplaySurface;
  readonly label: string;
  readonly shortLabel: string;
  readonly background: string;
  readonly gridColor: string;
  readonly aoStroke: string;
  readonly aoFill: string;
  readonly colorScheme: 'light' | 'dark';
}

export const DISPLAY_SURFACES: readonly SurfaceConfig[] = [
  {
    id: 'light',
    label: 'Light (Daylight Map)',
    shortLabel: 'Light',
    background: '#f4f6f8',
    gridColor: '#cbd5e1',
    aoStroke: '#334155',
    aoFill: 'rgba(15, 23, 42, 0.04)',
    colorScheme: 'light',
  },
  {
    id: 'dark',
    label: 'Dark (Charcoal TOC)',
    shortLabel: 'Dark TOC',
    background: '#11161c',
    gridColor: '#24303e',
    aoStroke: '#64748b',
    aoFill: 'rgba(148, 163, 184, 0.06)',
    colorScheme: 'dark',
  },
  {
    id: 'low-light-toc',
    label: 'Low-Light TOC (NVG)',
    shortLabel: 'Low-Light TOC',
    background: '#080c10',
    gridColor: '#1a2632',
    aoStroke: '#4c657c',
    aoFill: 'rgba(100, 140, 175, 0.06)',
    colorScheme: 'dark',
  },
] as const;

export const SURFACE_BY_ID: Readonly<Record<DisplaySurface, SurfaceConfig>> = {
  light: DISPLAY_SURFACES[0] as SurfaceConfig,
  dark: DISPLAY_SURFACES[1] as SurfaceConfig,
  'low-light-toc': DISPLAY_SURFACES[2] as SurfaceConfig,
};

export interface AffiliationPreset {
  readonly id:
    | 'friend'
    | 'hostile'
    | 'neutral'
    | 'unknown'
    | 'assumed-friend'
    | 'suspect'
    | 'pending'
    | 'joker'
    | 'faker';
  readonly label: string;
  readonly context: SidcContext;
  readonly standardIdentity: SidcStandardIdentity;
}

export const AFFILIATION_PRESETS: readonly AffiliationPreset[] = [
  { id: 'friend', label: 'Friend', context: '0', standardIdentity: '3' },
  { id: 'hostile', label: 'Hostile', context: '0', standardIdentity: '6' },
  { id: 'neutral', label: 'Neutral', context: '0', standardIdentity: '4' },
  { id: 'unknown', label: 'Unknown', context: '0', standardIdentity: '1' },
  { id: 'assumed-friend', label: 'Assumed Friend', context: '0', standardIdentity: '2' },
  { id: 'suspect', label: 'Suspect', context: '0', standardIdentity: '5' },
  { id: 'pending', label: 'Pending', context: '0', standardIdentity: '0' },
  { id: 'joker', label: 'Joker (Exercise Suspect)', context: '1', standardIdentity: '5' },
  { id: 'faker', label: 'Faker (Exercise Hostile)', context: '1', standardIdentity: '6' },
] as const;

export type AffiliationPresetId = AffiliationPreset['id'];

export const AFFILIATION_PRESET_BY_ID: Readonly<Record<AffiliationPresetId, AffiliationPreset>> =
  Object.fromEntries(AFFILIATION_PRESETS.map((preset) => [preset.id, preset])) as Readonly<
    Record<AffiliationPresetId, AffiliationPreset>
  >;

export const THEME_OPTIONS: readonly { readonly id: ThemeName; readonly label: string }[] =
  THEME_NAMES.map((id) => ({ id, label: THEMES[id].label }));

export const THEME_MODE_OPTIONS: readonly { readonly id: ThemeMode; readonly label: string }[] = [
  { id: 'resolved', label: 'Resolved' },
  { id: 'css-vars', label: 'CSS Vars' },
];

export const allRegistry: IconRegistry = createSymbolRegistry(allSymbolSets);

export interface MilStdCatalogItem {
  readonly kind: 'mil-std';
  readonly id: string;
  readonly symbolSet: PlaygroundSymbolSet;
  readonly symbolSetName: string;
  readonly entityCode: string;
  readonly name: string;
}

export interface CotMarkerCatalogItem {
  readonly kind: 'cot-marker';
  readonly id: string;
  readonly cotType: string;
  readonly name: string;
  readonly description: string;
  readonly category: CotTacticalMarkerMetadata['category'];
  readonly anchorMode: CotTacticalMarkerMetadata['anchorMode'];
}

export type CatalogItem = MilStdCatalogItem | CotMarkerCatalogItem;

export type CatalogFilterId = 'all' | PlaygroundSymbolSet | 'cot';

export interface CatalogFilterPill {
  readonly id: CatalogFilterId;
  readonly label: string;
  readonly count: number;
}

const milStdItems: MilStdCatalogItem[] = [];

for (const setDef of ALL_SET_LIST) {
  const entities = setDef.entities ?? {};
  for (const entity of Object.values(entities)) {
    milStdItems.push({
      kind: 'mil-std',
      id: `${setDef.code}:${entity.code}`,
      symbolSet: setDef.code as PlaygroundSymbolSet,
      symbolSetName: setDef.name,
      entityCode: entity.code,
      name: entity.name,
    });
  }
}

export const MIL_STD_CATALOG_ITEMS: readonly MilStdCatalogItem[] = milStdItems;

export const COT_MARKER_CATALOG_ITEMS: readonly CotMarkerCatalogItem[] =
  listCotTacticalMarkers().map((marker) => ({
    kind: 'cot-marker',
    id: `cot:${marker.code}`,
    cotType: marker.code,
    name: marker.name,
    description: marker.description,
    category: marker.category,
    anchorMode: marker.anchorMode,
  }));

export const ALL_CATALOG_ITEMS: readonly CatalogItem[] = [
  ...MIL_STD_CATALOG_ITEMS,
  ...COT_MARKER_CATALOG_ITEMS,
];

const SET_SHORT_LABEL_OVERRIDES: Readonly<Partial<Record<SidcSymbolSet, string>>> = {
  '20': '20 Installations',
  '35': '35 Subsurface',
};

export const SET_SHORT_LABELS: Readonly<Partial<Record<PlaygroundSymbolSet, string>>> =
  Object.fromEntries(
    ALL_SET_LIST.map((setDef) => [
      setDef.code,
      SET_SHORT_LABEL_OVERRIDES[setDef.code] ?? `${setDef.code} ${setDef.name}`,
    ]),
  );

export function getSetShortLabel(setDef: Pick<SymbolSetDefinition, 'code' | 'name'>): string {
  return SET_SHORT_LABELS[setDef.code] ?? `${setDef.code} ${setDef.name}`;
}

export const CATALOG_FILTER_PILLS: readonly CatalogFilterPill[] = [
  { id: 'all', label: 'All', count: ALL_CATALOG_ITEMS.length },
  ...ALL_SET_LIST.map((setDef) => ({
    id: setDef.code,
    label: getSetShortLabel(setDef),
    count: Object.keys(setDef.entities ?? {}).length,
  })),
  { id: 'cot', label: 'CoT Markers', count: COT_MARKER_CATALOG_ITEMS.length },
];

export function buildCatalogSidc(
  symbolSet: PlaygroundSymbolSet,
  entityCode: string,
  affiliationId: AffiliationPresetId,
): string {
  const preset = AFFILIATION_PRESET_BY_ID[affiliationId];
  return buildSidc({
    context: preset.context,
    standardIdentity: preset.standardIdentity,
    symbolSet,
    entityCode,
  });
}

export function getCanonicalCotForSidc(sidc: string): string | undefined {
  const res = sidcToCot(sidc);
  return res.ok ? res.cotType : undefined;
}

export function getEntitiesForSet(
  symbolSet: PlaygroundSymbolSet,
): readonly { readonly code: string; readonly name: string }[] {
  const setDef = ALL_SET_LIST.find((s) => s.code === symbolSet);
  if (!setDef?.entities) {
    return [];
  }
  return Object.values(setDef.entities).map((e) => ({ code: e.code, name: e.name }));
}

export const CONTEXT_OPTIONS: readonly { readonly value: SidcContext; readonly label: string }[] = (
  ['0', '1', '2'] as const
).map((value) => ({ value, label: `${value} — ${SIDC_CONTEXT_LABELS[value]}` }));

export const STANDARD_IDENTITY_OPTIONS: readonly {
  readonly value: SidcStandardIdentity;
  readonly label: string;
}[] = (['0', '1', '2', '3', '4', '5', '6'] as const).map((value) => ({
  value,
  label: `${value} — ${SIDC_STANDARD_IDENTITY_LABELS[value]}`,
}));

export const SYMBOL_SET_OPTIONS: readonly {
  readonly value: PlaygroundSymbolSet;
  readonly label: string;
}[] = ALL_SET_LIST.map((setDef) => ({
  value: setDef.code as PlaygroundSymbolSet,
  label: `${setDef.code} — ${setDef.name}`,
}));

export const STATUS_OPTIONS: readonly { readonly value: SidcStatus; readonly label: string }[] = (
  ['0', '1', '2', '3', '4', '5'] as const
).map((value) => ({ value, label: `${value} — ${SIDC_STATUS_LABELS[value]}` }));

export const HQ_TF_DUMMY_OPTIONS: readonly {
  readonly value: SidcHqTaskForceDummy;
  readonly label: string;
}[] = (['0', '1', '2', '3', '4', '5', '6', '7'] as const).map((value) => ({
  value,
  label: `${value} — ${SIDC_HQ_TASK_FORCE_DUMMY_LABELS[value]}`,
}));

export interface AmplifierOptionGroup {
  readonly label: string;
  readonly options: readonly { readonly value: SidcAmplifier; readonly label: string }[];
}

function ampOption(code: SidcKnownAmplifier): {
  readonly value: SidcAmplifier;
  readonly label: string;
} {
  return { value: code, label: `${code} — ${SIDC_AMPLIFIER_LABELS[code]}` };
}

export const AMPLIFIER_OPTION_GROUPS: readonly AmplifierOptionGroup[] = [
  {
    label: 'None',
    options: [ampOption('00')],
  },
  {
    label: 'Echelon (11–26)',
    options: [
      ampOption('11'),
      ampOption('12'),
      ampOption('13'),
      ampOption('14'),
      ampOption('15'),
      ampOption('16'),
      ampOption('17'),
      ampOption('18'),
      ampOption('21'),
      ampOption('22'),
      ampOption('23'),
      ampOption('24'),
      ampOption('25'),
      ampOption('26'),
    ],
  },
  {
    label: 'Mobility (31–54)',
    options: [
      ampOption('31'),
      ampOption('32'),
      ampOption('33'),
      ampOption('34'),
      ampOption('35'),
      ampOption('36'),
      ampOption('37'),
      ampOption('41'),
      ampOption('42'),
      ampOption('51'),
      ampOption('52'),
      { value: '53', label: '53 — Mobility Extension (53)' },
      { value: '54', label: '54 — Mobility Extension (54)' },
    ],
  },
  {
    label: 'Towed Array (61–62)',
    options: [ampOption('61'), ampOption('62')],
  },
  {
    label: 'Leadership (71)',
    options: [ampOption('71')],
  },
];

export const SIDC20_QUICK_EXAMPLES: readonly { readonly code: string; readonly label: string }[] = [
  { code: '10031000001211000000', label: 'Friendly Infantry (10)' },
  { code: '10030500001102000000', label: 'Friendly Satellite (05)' },
  { code: '10032500001303000000', label: 'Checkpoint Pin (25)' },
  { code: '10064000001102000000', label: 'Hostile IED Activity (40)' },
  { code: '10036000001101000000', label: 'Defensive Cyber (60)' },
];

export const SIDC15_QUICK_EXAMPLES: readonly { readonly code: string; readonly label: string }[] = [
  { code: 'SFGPUCI---E-USG', label: 'Friendly Infantry TF (US / OB diagnostics)' },
  { code: 'SFPPS----------', label: 'Friendly Satellite (05 Space)' },
  { code: 'GFGPGPPK-------', label: 'Friendly Checkpoint (25 Control Measure)' },
  { code: 'OFVPB----------', label: 'Bombing / IED Incident (40 Activities)' },
  { code: 'SHAPMHA--------', label: 'Hostile Attack Helo (01 Air + Mod1)' },
];

export const COT_QUICK_EXAMPLES: readonly { readonly code: string; readonly label: string }[] = [
  { code: 'a-f-G-U-C-I', label: 'Friendly Infantry' },
  { code: 'a-h-A-M-F-Q', label: 'Hostile UAV/Drone' },
  { code: 'a-f-P-S', label: 'Friendly Satellite' },
  { code: 'a-f-G-G-G-P-L-Z', label: 'Landing Zone (25)' },
  { code: 'a-h-C-T-A', label: 'Hostile Threat Actor (60)' },
  { code: 'b-a-o-tbl', label: '911 Emergency Alert' },
  { code: 'b-m-p-w', label: 'Waypoint Pin' },
  { code: 'b-r-f-h-c', label: 'MEDEVAC Request' },
];
