import { readdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  COT_MODULE,
  COT_TACTICAL_MARKERS,
  cotToSidc,
  createCotRenderer,
  listCotTacticalMarkers,
  parseCotType,
  renderCotSymbol,
  sidcToCot,
} from '../src/cot.js';
import * as coreRoot from '../src/index.js';
import { PACKAGE_NAME } from '../src/index.js';
import { isSidc15, LEGACY_MODULE, normalizeSidc, sidc15To20 } from '../src/legacy.js';
import {
  addMilStdImage,
  computeMapLibreIconOffset,
  MAPLIBRE_MODULE,
  registerSymbolImage,
  renderSymbolToImage,
  renderSymbolToImageData,
  svgToDataUri,
} from '../src/maplibre.js';
import { activitiesSymbolSet } from '../src/sets/activities.js';
import { airSymbolSet } from '../src/sets/air.js';
import { airMissileSymbolSet } from '../src/sets/air-missile.js';
import {
  activitiesSymbolSet as allActivitiesSymbolSet,
  airMissileSymbolSet as allAirMissileSymbolSet,
  airSymbolSet as allAirSymbolSet,
  controlMeasuresSymbolSet as allControlMeasuresSymbolSet,
  cyberspaceSymbolSet as allCyberspaceSymbolSet,
  landEquipmentSymbolSet as allLandEquipmentSymbolSet,
  landInstallationsSymbolSet as allLandInstallationsSymbolSet,
  landUnitSymbolSet as allLandUnitSymbolSet,
  seaSubsurfaceSymbolSet as allSeaSubsurfaceSymbolSet,
  seaSurfaceSymbolSet as allSeaSurfaceSymbolSet,
  spaceSymbolSet as allSpaceSymbolSet,
  allSymbolSets,
} from '../src/sets/all.js';
import { controlMeasuresSymbolSet } from '../src/sets/control-measures.js';
import { coreSymbolSets } from '../src/sets/core.js';
import { cyberspaceSymbolSet } from '../src/sets/cyberspace.js';
import { landEquipmentSymbolSet } from '../src/sets/land-equipment.js';
import { landInstallationsSymbolSet } from '../src/sets/land-installations.js';
import { landUnitSymbolSet } from '../src/sets/land-unit.js';
import { seaSubsurfaceSymbolSet } from '../src/sets/sea-subsurface.js';
import { seaSurfaceSymbolSet } from '../src/sets/sea-surface.js';
import { spaceSymbolSet } from '../src/sets/space.js';

interface PackageManifest {
  name: string;
  type: string;
  sideEffects: boolean;
  license: string;
  dependencies?: Record<string, string>;
  files: string[];
  exports: Record<string, { types: string; import: string }>;
}

const packageDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(
  readFileSync(resolve(packageDir, 'package.json'), 'utf8'),
) as PackageManifest;

describe('@mil-std-icons/core entrypoints', () => {
  it('exports typed placeholders and public CoT bridge APIs across subpaths', () => {
    expect(PACKAGE_NAME).toBe('@mil-std-icons/core');
    expect(COT_MODULE).toBe('@mil-std-icons/core/cot');
    expect(LEGACY_MODULE).toBe('@mil-std-icons/core/legacy');
    expect(MAPLIBRE_MODULE).toBe('@mil-std-icons/core/maplibre');

    expect(typeof isSidc15).toBe('function');
    expect(typeof sidc15To20).toBe('function');
    expect(typeof normalizeSidc).toBe('function');

    expect(typeof parseCotType).toBe('function');
    expect(typeof cotToSidc).toBe('function');
    expect(typeof sidcToCot).toBe('function');
    expect(typeof renderCotSymbol).toBe('function');
    expect(typeof createCotRenderer).toBe('function');
    expect(typeof listCotTacticalMarkers).toBe('function');
    expect(Object.keys(COT_TACTICAL_MARKERS).length).toBeGreaterThanOrEqual(12);

    expect(typeof svgToDataUri).toBe('function');
    expect(typeof computeMapLibreIconOffset).toBe('function');
    expect(typeof renderSymbolToImage).toBe('function');
    expect(typeof renderSymbolToImageData).toBe('function');
    expect(typeof addMilStdImage).toBe('function');
    expect(registerSymbolImage).toBe(addMilStdImage);
  });

  it('keeps high-level public renderer exports while pruning internal renderer helpers from root', () => {
    const keptRendererExports = [
      'renderSymbol',
      'createRenderer',
      'computeOpticalSizing',
      'buildFrameGeometry',
      'CONSTRUCTION_OCTAGON',
      'FRAME_SAFE_ZONE',
    ] as const;

    for (const name of keptRendererExports) {
      expect(name in coreRoot, `Expected root export "${name}" to be present`).toBe(true);
    }

    const prunedInternalExports = [
      'applyOpticalSizingToTokens',
      'assertValidDetailLevel',
      'assertValidOpticalSizing',
      'resolveOpticalIconStrokeWidth',
      'resolveOpticalFineStrokeWidth',
      'resolveOpticalFontSize',
      'resolveOpticalFontWeight',
      'resolveDetailVisibility',
      'DETAIL_AUTO_THRESHOLDS',
      'DETAIL_LEVELS',
      'isDetailLevel',
      'OPTICAL_REFERENCE_SIZE',
      'OPTICAL_MIN_SIZE',
      'OPTICAL_BOLD_WEIGHT_THRESHOLD',
      'OPTICAL_MAX_FRAME_MULTIPLIER',
      'OPTICAL_MAX_ICON_MULTIPLIER',
      'OPTICAL_MAX_FINE_MULTIPLIER',
      'OPTICAL_MAX_HALO_MULTIPLIER',
      'OPTICAL_MAX_FONT_MULTIPLIER',
      'OPTICAL_MAX_FRAME_STROKE',
      'OPTICAL_MAX_ICON_STROKE',
      'OPTICAL_MAX_FINE_STROKE',
      'OPTICAL_MAX_HALO_WIDTH',
      'composeExteriorFeatures',
      'resolveContextBadge',
      'resolveFrameContour',
      'SPACE_CAP_Y',
      'buildFrameClipPathId',
      'FRAME_DASH_ARRAY',
      'renderControlMeasureFallbackNodes',
      'renderFrameNodes',
      'resolveBattleDimension',
      'resolveIdentityPresentation',
      'BASE_CENTER_X',
      'BASE_CENTER_Y',
      'BASE_NOMINAL_SIZE',
      'cloneBBox',
      'createConstructionOctagon',
      'createSafeZoneRegion',
      'expandBBox',
      'expandBBoxPoint',
      'measureSvgNodesBounds',
      'padBBox',
      'SECTOR1_FALLBACK_BOUNDS',
      'SECTOR2_FALLBACK_BOUNDS',
      'renderSvgEnvelope',
      'resolveSidcInput',
    ] as const;

    for (const name of prunedInternalExports) {
      expect(name in coreRoot, `Expected internal helper "${name}" to be pruned from root`).toBe(
        false,
      );
    }
  });

  it('exports all 7 v0.1 Core Tactical Pack symbol sets individually and via sets/core', () => {
    const sets = [
      airSymbolSet,
      airMissileSymbolSet,
      landUnitSymbolSet,
      landEquipmentSymbolSet,
      landInstallationsSymbolSet,
      seaSurfaceSymbolSet,
      seaSubsurfaceSymbolSet,
    ];

    expect(sets.map((set) => `${set.code}:${set.id}`)).toEqual([
      '01:air',
      '02:air-missile',
      '10:land-unit',
      '15:land-equipment',
      '20:land-installations',
      '30:sea-surface',
      '35:sea-subsurface',
    ]);
    expect(coreSymbolSets).toEqual(sets);
    for (const set of coreSymbolSets) {
      expect(Object.keys(set.entities ?? {}).length).toBeGreaterThan(0);
    }
  });

  it('exports extended v0.2 Space (05), Control Measures (25), Activities (40), and Cyberspace (60) symbol sets independently and via sets/all without mutating sets/core', () => {
    const extended = [
      spaceSymbolSet,
      controlMeasuresSymbolSet,
      activitiesSymbolSet,
      cyberspaceSymbolSet,
    ];

    expect(extended.map((set) => `${set.code}:${set.id}`)).toEqual([
      '05:space',
      '25:control-measures',
      '40:activities',
      '60:cyberspace',
    ]);
    for (const set of extended) {
      expect(Object.keys(set.entities ?? {}).length).toBeGreaterThan(0);
    }
    for (const set of [spaceSymbolSet, activitiesSymbolSet, cyberspaceSymbolSet]) {
      expect(Object.keys(set.modifiers1 ?? {}).length).toBeGreaterThan(0);
      expect(Object.keys(set.modifiers2 ?? {}).length).toBeGreaterThan(0);
    }

    // sets/all exports all 11 sets + individual re-exports
    expect(allSymbolSets).toHaveLength(11);
    expect(allSymbolSets).toEqual([...coreSymbolSets, ...extended]);
    expect(allAirSymbolSet).toBe(airSymbolSet);
    expect(allAirMissileSymbolSet).toBe(airMissileSymbolSet);
    expect(allSpaceSymbolSet).toBe(spaceSymbolSet);
    expect(allLandUnitSymbolSet).toBe(landUnitSymbolSet);
    expect(allLandEquipmentSymbolSet).toBe(landEquipmentSymbolSet);
    expect(allLandInstallationsSymbolSet).toBe(landInstallationsSymbolSet);
    expect(allControlMeasuresSymbolSet).toBe(controlMeasuresSymbolSet);
    expect(allSeaSurfaceSymbolSet).toBe(seaSurfaceSymbolSet);
    expect(allSeaSubsurfaceSymbolSet).toBe(seaSubsurfaceSymbolSet);
    expect(allActivitiesSymbolSet).toBe(activitiesSymbolSet);
    expect(allCyberspaceSymbolSet).toBe(cyberspaceSymbolSet);

    // sets/core remains strictly frozen at the 7 v0.1 sets
    expect(coreSymbolSets).toHaveLength(7);
    expect(coreSymbolSets.map((set) => set.code)).toEqual([
      '01',
      '02',
      '10',
      '15',
      '20',
      '30',
      '35',
    ]);
  });

  it('enforces zero runtime dependencies and dual-license ESM package invariants', () => {
    expect(manifest.name).toBe('@mil-std-icons/core');
    expect(manifest.type).toBe('module');
    expect(manifest.sideEffects).toBe(false);
    expect(manifest.license).toBe('MIT OR Apache-2.0');
    expect(manifest.dependencies).toBeUndefined();
    expect(manifest.files).toEqual(
      expect.arrayContaining(['dist', 'LICENSE-MIT', 'LICENSE-APACHE']),
    );
    expect(Object.keys(manifest.exports)).toEqual(
      expect.arrayContaining([
        '.',
        './cot',
        './legacy',
        './maplibre',
        './sets/core',
        './sets/all',
        './sets/air',
        './sets/air-missile',
        './sets/space',
        './sets/land-unit',
        './sets/land-equipment',
        './sets/land-installations',
        './sets/control-measures',
        './sets/sea-surface',
        './sets/sea-subsurface',
        './sets/activities',
        './sets/cyberspace',
        './sets/*',
      ]),
    );

    // Ensure only public symbol-set subpaths live under src/sets/ (no internal helpers reachable via ./sets/*)
    const setFiles = readdirSync(resolve(packageDir, 'src/sets')).sort();
    expect(setFiles).toEqual([
      'activities.ts',
      'air-missile.ts',
      'air.ts',
      'all.ts',
      'control-measures.ts',
      'core.ts',
      'cyberspace.ts',
      'land-equipment.ts',
      'land-installations.ts',
      'land-unit.ts',
      'sea-subsurface.ts',
      'sea-surface.ts',
      'space.ts',
    ]);
  });
});
