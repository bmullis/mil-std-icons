import { readdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  COT_MODULE,
  COT_TACTICAL_MARKERS,
  cotToSidc,
  listCotTacticalMarkers,
  parseCotType,
  renderCotSymbol,
  sidcToCot,
} from '../src/cot.js';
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
import { airSymbolSet } from '../src/sets/air.js';
import { airMissileSymbolSet } from '../src/sets/air-missile.js';
import { coreSymbolSets } from '../src/sets/core.js';
import { landEquipmentSymbolSet } from '../src/sets/land-equipment.js';
import { landInstallationsSymbolSet } from '../src/sets/land-installations.js';
import { landUnitSymbolSet } from '../src/sets/land-unit.js';
import { seaSubsurfaceSymbolSet } from '../src/sets/sea-subsurface.js';
import { seaSurfaceSymbolSet } from '../src/sets/sea-surface.js';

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
    expect(typeof listCotTacticalMarkers).toBe('function');
    expect(Object.keys(COT_TACTICAL_MARKERS).length).toBeGreaterThanOrEqual(12);

    expect(typeof svgToDataUri).toBe('function');
    expect(typeof computeMapLibreIconOffset).toBe('function');
    expect(typeof renderSymbolToImage).toBe('function');
    expect(typeof renderSymbolToImageData).toBe('function');
    expect(typeof addMilStdImage).toBe('function');
    expect(registerSymbolImage).toBe(addMilStdImage);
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
        './sets/air',
        './sets/air-missile',
        './sets/land-unit',
        './sets/land-equipment',
        './sets/land-installations',
        './sets/sea-surface',
        './sets/sea-subsurface',
        './sets/*',
      ]),
    );

    // Ensure only the 8 public symbol-set subpaths live under src/sets/ (no internal helpers reachable via ./sets/*)
    const setFiles = readdirSync(resolve(packageDir, 'src/sets')).sort();
    expect(setFiles).toEqual([
      'air-missile.ts',
      'air.ts',
      'core.ts',
      'land-equipment.ts',
      'land-installations.ts',
      'land-unit.ts',
      'sea-subsurface.ts',
      'sea-surface.ts',
    ]);
  });
});
