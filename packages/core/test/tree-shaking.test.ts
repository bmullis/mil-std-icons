import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

interface EsbuildOutputFile {
  readonly text: string;
}

interface EsbuildBuildResult {
  readonly outputFiles?: readonly EsbuildOutputFile[];
}

interface EsbuildApi {
  build(options: {
    readonly stdin: {
      readonly contents: string;
      readonly resolveDir: string;
      readonly loader: 'ts' | 'js';
    };
    readonly bundle: true;
    readonly write: false;
    readonly format: 'esm';
    readonly platform: 'neutral';
    readonly target: 'es2022';
    readonly treeShaking: true;
    readonly minify: true;
    readonly mainFields: readonly string[];
  }): Promise<EsbuildBuildResult>;
}

/**
 * Resolves the workspace's existing esbuild binary via vitest -> vite so the test
 * requires zero additional runtime or dev dependencies on `@mil-std-icons/core`.
 */
function loadWorkspaceEsbuild(): EsbuildApi {
  const localRequire = createRequire(import.meta.url);
  const vitestPath = localRequire.resolve('vitest');
  const vitestRequire = createRequire(vitestPath);
  const vitePath = vitestRequire.resolve('vite');
  const viteRequire = createRequire(vitePath);
  return viteRequire('esbuild') as EsbuildApi;
}

const packageDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const esbuild = loadWorkspaceEsbuild();

async function bundleVirtualEntry(contents: string): Promise<string> {
  const result = await esbuild.build({
    stdin: {
      contents,
      resolveDir: packageDir,
      loader: 'ts',
    },
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'neutral',
    target: 'es2022',
    treeShaking: true,
    minify: true,
    mainFields: ['module', 'main'],
  });
  const output = result.outputFiles?.[0]?.text;
  if (output === undefined) {
    throw new Error('esbuild produced no output bundle.');
  }
  return output;
}

describe('Symbol Set Tree-Shaking Isolation', () => {
  it('excludes all 6 unused symbol sets when importing only renderSymbol and landUnitSymbolSet', async () => {
    const landOnlyBundle = await bundleVirtualEntry(`
      import { renderSymbol } from './src/index.ts';
      import { landUnitSymbolSet } from './src/sets/land-unit.ts';

      export function renderInfantry() {
        return renderSymbol('10031000001211000000', { sets: [landUnitSymbolSet] });
      }
    `);

    // Includes Land Unit identifiers & curated entities
    expect(landOnlyBundle).toContain('land-unit');
    expect(landOnlyBundle).toContain('Infantry');
    expect(landOnlyBundle).toContain('Mechanized Infantry');
    expect(landOnlyBundle).toContain('Field Artillery');

    // Excludes unique entity & modifier names from the other 6 symbol sets
    // (Note: BattleDimension strings like 'land-equipment'/'sea-surface' live in frames.ts for frame shapes.)
    const forbiddenFromOtherSets = [
      // 01 Air
      'Fixed Wing Aircraft',
      'Lighter Than Air Craft',
      'MEDEVAC Aircraft',
      'Airship',
      // 02 Air Missile
      'air-missile',
      'Anti-Ballistic Missile',
      'Cruise Missile',
      'Anti-Ship Missile',
      // 15 Land Equipment
      'Cross-Country Truck',
      'Mine Clearing Equipment',
      'Armored Personnel Carrier',
      'Multiple Rocket Launcher',
      // 20 Land Installations
      'land-installations',
      'Petroleum Facility',
      'Helicopter Landing Site',
      'Power Generation Station',
      // 30 Sea Surface
      'Aircraft Carrier',
      'Replenishment Oiler',
      'Littoral Combat Ship',
      'Amphibious Warfare Ship',
      // 35 Sea Subsurface
      'Snorkeling Submarine',
      'Autonomous Underwater Vehicle',
      'Underwater Improvised Explosive Device',
      'Bottomed Submarine',
      // 05 Space
      'Crewed Space Vehicle',
      'Deep Space Probe',
      'Orbital Transfer Vehicle',
      'Anti-Satellite Weapon',
      // 25 Control Measures
      'Target Reference Point',
      'Forward Arming and Refueling Point',
      'Downed Aircrew Pickup Point',
      'Ambulance Exchange Point',
      // 40 Activities
      'Bombing/IED Explosion',
      'Civil Disturbance/Riot',
      'Looting/Pillaging',
      'Narcotics/Drug Operation',
      // 60 Cyberspace
      'Defensive Cyber Operations',
      'Phishing/Social Engineering',
      'Critical Infrastructure/SCADA Node',
      'Data Exfiltration/Breach',
      // Standalone sidc/entities.ts fallback-only names (must NOT be pulled in by renderSymbol)
      'Airborne Early Warning Aircraft',
      'Target Acquisition Field Artillery',
      'Armored Anti-Tank',
    ];

    for (const marker of forbiddenFromOtherSets) {
      expect(landOnlyBundle, `Expected tree-shaken bundle to exclude "${marker}"`).not.toContain(
        marker,
      );
    }

    // Also verify bundle size is materially smaller than importing all 7 sets via sets/core
    const fullCoreBundle = await bundleVirtualEntry(`
      import { renderSymbol } from './src/index.ts';
      import { coreSymbolSets } from './src/sets/core.ts';

      export function renderAny(sidc: string) {
        return renderSymbol(sidc, { sets: coreSymbolSets });
      }
    `);

    expect(fullCoreBundle).toContain('Aircraft Carrier');
    expect(fullCoreBundle).toContain('Snorkeling Submarine');
    expect(fullCoreBundle).toContain('Fixed Wing Aircraft');
    // coreSymbolSets must remain pinned to the 7 v0.1 sets (excluding Space, Control Measures, Activities, Cyberspace)
    expect(fullCoreBundle).not.toContain('Crewed Space Vehicle');
    expect(fullCoreBundle).not.toContain('Deep Space Probe');
    expect(fullCoreBundle).not.toContain('Target Reference Point');
    expect(fullCoreBundle).not.toContain('Forward Arming and Refueling Point');
    expect(fullCoreBundle).not.toContain('Bombing/IED Explosion');
    expect(fullCoreBundle).not.toContain('Civil Disturbance/Riot');
    expect(fullCoreBundle).not.toContain('Defensive Cyber Operations');
    expect(fullCoreBundle).not.toContain('Phishing/Social Engineering');
    expect(landOnlyBundle.length).toBeLessThan(fullCoreBundle.length);
  });

  it('isolates each extended v0.2 symbol set (space, control-measures, activities, cyberspace) from all other 10 symbol sets', async () => {
    const setMarkers = {
      air: ['Fixed Wing Aircraft', 'Lighter Than Air Craft', 'MEDEVAC Aircraft'],
      'air-missile': ['Anti-Ballistic Missile', 'Cruise Missile', 'Anti-Ship Missile'],
      'land-unit': [
        'Mechanized Infantry',
        'Self-Propelled Field Artillery',
        'Explosive Ordnance Disposal',
      ],
      'land-equipment': [
        'Cross-Country Truck',
        'Mine Clearing Equipment',
        'Multiple Rocket Launcher',
      ],
      'land-installations': [
        'Petroleum Facility',
        'Helicopter Landing Site',
        'Power Generation Station',
      ],
      'sea-surface': ['Aircraft Carrier', 'Replenishment Oiler', 'Littoral Combat Ship'],
      'sea-subsurface': [
        'Snorkeling Submarine',
        'Autonomous Underwater Vehicle',
        'Bottomed Submarine',
      ],
      space: ['Crewed Space Vehicle', 'Orbital Transfer Vehicle', 'Deep Space Probe'],
      'control-measures': [
        'Target Reference Point',
        'Forward Arming and Refueling Point',
        'Downed Aircrew Pickup Point',
      ],
      activities: ['Bombing/IED Explosion', 'Civil Disturbance/Riot', 'Narcotics/Drug Operation'],
      cyberspace: [
        'Defensive Cyber Operations',
        'Phishing/Social Engineering',
        'Critical Infrastructure/SCADA Node',
      ],
    } as const;

    const targets = [
      {
        id: 'space' as const,
        exportName: 'spaceSymbolSet',
        srcPath: './src/sets/space.ts',
        subpath: '@mil-std-icons/core/sets/space',
        sidc: '10030500001102000000',
      },
      {
        id: 'control-measures' as const,
        exportName: 'controlMeasuresSymbolSet',
        srcPath: './src/sets/control-measures.ts',
        subpath: '@mil-std-icons/core/sets/control-measures',
        sidc: '10032500002406020000',
      },
      {
        id: 'activities' as const,
        exportName: 'activitiesSymbolSet',
        srcPath: './src/sets/activities.ts',
        subpath: '@mil-std-icons/core/sets/activities',
        sidc: '10064000001102000000',
      },
      {
        id: 'cyberspace' as const,
        exportName: 'cyberspaceSymbolSet',
        srcPath: './src/sets/cyberspace.ts',
        subpath: '@mil-std-icons/core/sets/cyberspace',
        sidc: '10036000001101000000',
      },
    ];

    for (const target of targets) {
      const bundle = await bundleVirtualEntry(`
        import { renderSymbol } from './src/index.ts';
        import { ${target.exportName} } from '${target.srcPath}';

        export function renderOne() {
          return renderSymbol('${target.sidc}', { sets: [${target.exportName}] });
        }
      `);

      for (const expectedMarker of setMarkers[target.id]) {
        expect(bundle, `${target.id} bundle should contain "${expectedMarker}"`).toContain(
          expectedMarker,
        );
      }

      for (const [otherId, markers] of Object.entries(setMarkers)) {
        if (otherId === target.id) continue;
        for (const forbidden of markers) {
          expect(
            bundle,
            `${target.id} bundle should exclude "${forbidden}" from ${otherId}`,
          ).not.toContain(forbidden);
        }
      }

      // Also verify built package.json subpath isolation when dist/ is present
      if (existsSync(resolve(packageDir, 'dist/index.js'))) {
        const builtBundle = await bundleVirtualEntry(`
          import { renderSymbol } from '@mil-std-icons/core';
          import { ${target.exportName} } from '${target.subpath}';

          export function renderOne() {
            return renderSymbol('${target.sidc}', { sets: [${target.exportName}] });
          }
        `);

        for (const expectedMarker of setMarkers[target.id]) {
          expect(
            builtBundle,
            `built ${target.id} bundle should contain "${expectedMarker}"`,
          ).toContain(expectedMarker);
        }

        for (const [otherId, markers] of Object.entries(setMarkers)) {
          if (otherId === target.id) continue;
          for (const forbidden of markers) {
            expect(
              builtBundle,
              `built ${target.id} bundle should exclude "${forbidden}" from ${otherId}`,
            ).not.toContain(forbidden);
          }
        }
      }
    }
  });

  it('excludes land, missile, and sea sets when importing only renderSymbol and airSymbolSet', async () => {
    const airOnlyBundle = await bundleVirtualEntry(`
      import { renderSymbol } from './src/index.ts';
      import { airSymbolSet } from './src/sets/air.ts';

      export function renderFighter() {
        return renderSymbol('10030100001101040000', { sets: [airSymbolSet] });
      }
    `);

    expect(airOnlyBundle).toContain('Fixed Wing Aircraft');
    expect(airOnlyBundle).toContain('Rotary Wing Aircraft');
    expect(airOnlyBundle).not.toContain('Mechanized Infantry');
    expect(airOnlyBundle).not.toContain('Aircraft Carrier');
    expect(airOnlyBundle).not.toContain('Snorkeling Submarine');
    expect(airOnlyBundle).not.toContain('Petroleum Facility');
  });

  it('tree-shakes cleanly through package.json subpath exports when dist/ is built', async () => {
    if (!existsSync(resolve(packageDir, 'dist/index.js'))) {
      return;
    }

    const builtLandOnly = await bundleVirtualEntry(`
      import { renderSymbol } from '@mil-std-icons/core';
      import { landUnitSymbolSet } from '@mil-std-icons/core/sets/land-unit';

      export function renderInfantry() {
        return renderSymbol('10031000001211000000', { sets: [landUnitSymbolSet] });
      }
    `);

    const builtFullCore = await bundleVirtualEntry(`
      import { renderSymbol } from '@mil-std-icons/core';
      import { coreSymbolSets } from '@mil-std-icons/core/sets/core';

      export function renderAny(sidc: string) {
        return renderSymbol(sidc, { sets: coreSymbolSets });
      }
    `);

    expect(builtLandOnly).toContain('Infantry');
    expect(builtLandOnly).toContain('Field Artillery');
    expect(builtLandOnly).not.toContain('Fixed Wing Aircraft');
    expect(builtLandOnly).not.toContain('Cruise Missile');
    expect(builtLandOnly).not.toContain('Cross-Country Truck');
    expect(builtLandOnly).not.toContain('Petroleum Facility');
    expect(builtLandOnly).not.toContain('Aircraft Carrier');
    expect(builtLandOnly).not.toContain('Snorkeling Submarine');
    expect(builtLandOnly).not.toContain('Crewed Space Vehicle');
    expect(builtLandOnly).not.toContain('Target Reference Point');
    expect(builtLandOnly).not.toContain('Bombing/IED Explosion');
    expect(builtLandOnly).not.toContain('Defensive Cyber Operations');
    expect(builtFullCore).not.toContain('Crewed Space Vehicle');
    expect(builtFullCore).not.toContain('Target Reference Point');
    expect(builtFullCore).not.toContain('Bombing/IED Explosion');
    expect(builtFullCore).not.toContain('Defensive Cyber Operations');
    expect(builtLandOnly.length).toBeLessThan(builtFullCore.length);

    const builtAllSets = await bundleVirtualEntry(`
      import { renderSymbol } from '@mil-std-icons/core';
      import { allSymbolSets } from '@mil-std-icons/core/sets/all';

      export function renderAny(sidc: string) {
        return renderSymbol(sidc, { sets: allSymbolSets });
      }
    `);

    expect(builtAllSets).toContain('Crewed Space Vehicle');
    expect(builtAllSets).toContain('Target Reference Point');
    expect(builtAllSets).toContain('Bombing/IED Explosion');
    expect(builtAllSets).toContain('Defensive Cyber Operations');
    expect(builtFullCore.length).toBeLessThan(builtAllSets.length);
  });

  it('tree-shakes all 11 symbol-set SVG bundles out when importing only cotToSidc and sidcToCot from core/cot', async () => {
    const cotBridgeOnly = await bundleVirtualEntry(`
      import { cotToSidc, sidcToCot } from './src/cot.ts';

      export function roundTrip(cot: string) {
        const res = cotToSidc(cot);
        return res.ok ? sidcToCot(res.sidc) : null;
      }
    `);

    expect(cotBridgeOnly).toContain('G-U-C-I');
    expect(cotBridgeOnly).toContain('G-G-F-P-T-R');
    const forbiddenSymbolSetMarkers = [
      'Fixed Wing Aircraft',
      'Anti-Ballistic Missile',
      'Mechanized Infantry',
      'Cross-Country Truck',
      'Petroleum Facility',
      'Aircraft Carrier',
      'Snorkeling Submarine',
      'Crewed Space Vehicle',
      'Target Reference Point',
      'Forward Arming and Refueling Point',
      'Bombing/IED Explosion',
      'Defensive Cyber Operations',
      '911 / Emergency Alert',
      'http://www.w3.org/2000/svg',
      'DROPPED_COUNTRY_CODE',
      'DROPPED_ORDER_OF_BATTLE',
      'SIDC15',
    ];
    for (const marker of forbiddenSymbolSetMarkers) {
      expect(
        cotBridgeOnly,
        `Expected cotToSidc/sidcToCot bundle to exclude "${marker}"`,
      ).not.toContain(marker);
    }

    if (existsSync(resolve(packageDir, 'dist/cot.js'))) {
      const builtCotBridgeOnly = await bundleVirtualEntry(`
        import { cotToSidc, sidcToCot } from '@mil-std-icons/core/cot';

        export function roundTrip(cot: string) {
          const res = cotToSidc(cot);
          return res.ok ? sidcToCot(res.sidc) : null;
        }
      `);
      expect(builtCotBridgeOnly).toContain('G-U-C-I');
      for (const marker of forbiddenSymbolSetMarkers) {
        expect(builtCotBridgeOnly).not.toContain(marker);
      }
    }
  });

  it('excludes legacy 2525C lookup tables from root @mil-std-icons/core and @mil-std-icons/core/cot bundles', async () => {
    const coreBundle = await bundleVirtualEntry(`
      import { parseSidc, renderSymbol } from './src/index.ts';
      import { landUnitSymbolSet } from './src/sets/land-unit.ts';

      export function render(sidc: string) {
        const parsed = parseSidc(sidc);
        return parsed.ok ? renderSymbol(parsed.value, { sets: [landUnitSymbolSet] }) : null;
      }
    `);

    const cotBundle = await bundleVirtualEntry(`
      import { cotToSidc, renderCotSymbol, sidcToCot } from './src/cot.ts';

      export function handle(cot: string) {
        const res = cotToSidc(cot);
        return { res, reverse: res.ok ? sidcToCot(res.sidc) : null, rendered: renderCotSymbol(cot) };
      }
    `);

    const legacyMarkers = [
      'DROPPED_COUNTRY_CODE',
      'DROPPED_ORDER_OF_BATTLE',
      'APPROXIMATE_ENTITY_MAPPING',
      'FALLBACK_ENTITY_CODE',
      'CLCV',
      'UCIZ',
      'GPPK',
    ];

    for (const marker of legacyMarkers) {
      expect(
        coreBundle,
        `Expected root core bundle to exclude legacy marker "${marker}"`,
      ).not.toContain(marker);
      expect(
        cotBundle,
        `Expected core/cot bundle to exclude legacy marker "${marker}"`,
      ).not.toContain(marker);
    }
  });

  it('excludes symbol-set SVG geometry and renderer code when importing @mil-std-icons/core/legacy', async () => {
    const legacyOnlyBundle = await bundleVirtualEntry(`
      import { isSidc15, normalizeSidc, sidc15To20 } from './src/legacy.ts';

      export function convert(input: string) {
        return isSidc15(input) ? sidc15To20(input) : normalizeSidc(input);
      }
    `);

    expect(legacyOnlyBundle).toContain('DROPPED_COUNTRY_CODE');
    expect(legacyOnlyBundle).toContain('UCIZ');
    expect(legacyOnlyBundle).toContain('CLCV');

    const forbiddenSvgAndSetMarkers = [
      'Aircraft Carrier',
      'Mechanized Infantry',
      'Fixed Wing Aircraft',
      'Snorkeling Submarine',
      'Petroleum Facility',
      'Cross-Country Truck',
      'Cruise Missile',
      'Crewed Space Vehicle',
      'Target Reference Point',
      'Bombing/IED Explosion',
      'Defensive Cyber Operations',
      'http://www.w3.org/2000/svg',
      'data-layer',
      'frame-halo',
    ];

    for (const marker of forbiddenSvgAndSetMarkers) {
      expect(
        legacyOnlyBundle,
        `Expected legacy-only bundle to exclude renderer/SVG marker "${marker}"`,
      ).not.toContain(marker);
    }

    if (existsSync(resolve(packageDir, 'dist/legacy.js'))) {
      const builtLegacyBundle = await bundleVirtualEntry(`
        import { isSidc15, normalizeSidc, sidc15To20 } from '@mil-std-icons/core/legacy';

        export function convert(input: string) {
          return isSidc15(input) ? sidc15To20(input) : normalizeSidc(input);
        }
      `);

      expect(builtLegacyBundle).toContain('DROPPED_COUNTRY_CODE');
      for (const marker of forbiddenSvgAndSetMarkers) {
        expect(builtLegacyBundle).not.toContain(marker);
      }
    }
  });

  it('excludes CoT mapping/marker tables and all 10 unused symbol sets when importing addMilStdImage / renderSymbolToImage with landUnitSymbolSet', async () => {
    const forbiddenFromOtherSetsAndCot = [
      // Other 10 symbol sets
      'Fixed Wing Aircraft',
      'Lighter Than Air Craft',
      'Anti-Ballistic Missile',
      'Cruise Missile',
      'Cross-Country Truck',
      'Mine Clearing Equipment',
      'Petroleum Facility',
      'Power Generation Station',
      'Aircraft Carrier',
      'Replenishment Oiler',
      'Snorkeling Submarine',
      'Autonomous Underwater Vehicle',
      'Crewed Space Vehicle',
      'Deep Space Probe',
      'Target Reference Point',
      'Forward Arming and Refueling Point',
      'Bombing/IED Explosion',
      'Civil Disturbance/Riot',
      'Defensive Cyber Operations',
      'Phishing/Social Engineering',
      // CoT mapping & tactical marker tables
      'G-U-C-I',
      'G-G-F-P-T-R',
      'A-M-F-Q',
      'b-a-o-tbl',
      '911 / Emergency Alert',
      'Sensor Point of Interest',
      'Ring the Bell / Panic Alert',
      'MEDEVAC / CASEVAC Request',
      // Legacy 2525C tables
      'DROPPED_COUNTRY_CODE',
    ];

    const maplibreSrcBundle = await bundleVirtualEntry(`
      import { addMilStdImage, renderSymbolToImage } from './src/maplibre.ts';
      import { landUnitSymbolSet } from './src/sets/land-unit.ts';

      export function registerUnit(map: any) {
        return {
          add: addMilStdImage(map, 'infantry', '10031000001211000000', { sets: [landUnitSymbolSet] }),
          img: renderSymbolToImage('10031000001211000000', { sets: [landUnitSymbolSet] }),
        };
      }
    `);

    expect(maplibreSrcBundle).toContain('Infantry');
    expect(maplibreSrcBundle).toContain('Mechanized Infantry');
    for (const marker of forbiddenFromOtherSetsAndCot) {
      expect(
        maplibreSrcBundle,
        `Expected maplibre + land-unit bundle to exclude "${marker}"`,
      ).not.toContain(marker);
    }

    if (existsSync(resolve(packageDir, 'dist/maplibre.js'))) {
      const maplibreBuiltBundle = await bundleVirtualEntry(`
        import { addMilStdImage, renderSymbolToImage } from '@mil-std-icons/core/maplibre';
        import { landUnitSymbolSet } from '@mil-std-icons/core/sets/land-unit';

        export function registerUnit(map: any) {
          return {
            add: addMilStdImage(map, 'infantry', '10031000001211000000', { sets: [landUnitSymbolSet] }),
            img: renderSymbolToImage('10031000001211000000', { sets: [landUnitSymbolSet] }),
          };
        }
      `);

      expect(maplibreBuiltBundle).toContain('Infantry');
      for (const marker of forbiddenFromOtherSetsAndCot) {
        expect(
          maplibreBuiltBundle,
          `Expected built maplibre + land-unit bundle to exclude "${marker}"`,
        ).not.toContain(marker);
      }
    }
  });

  it('excludes sets/all and all 10 unused symbol sets when importing createCotRenderer from @mil-std-icons/core/cot with landUnitSymbolSet', async () => {
    const forbiddenFromOtherTenSets = [
      // 01 Air
      'Fixed Wing Aircraft',
      'Lighter Than Air Craft',
      // 02 Air Missile
      'Anti-Ballistic Missile',
      'Cruise Missile',
      // 05 Space
      'Crewed Space Vehicle',
      'Deep Space Probe',
      // 15 Land Equipment
      'Cross-Country Truck',
      'Mine Clearing Equipment',
      // 20 Land Installations
      'Petroleum Facility',
      'Power Generation Station',
      // 25 Control Measures
      'Target Reference Point',
      'Forward Arming and Refueling Point',
      // 30 Sea Surface
      'Aircraft Carrier',
      'Replenishment Oiler',
      // 35 Sea Subsurface
      'Snorkeling Submarine',
      'Autonomous Underwater Vehicle',
      // 40 Activities
      'Bombing/IED Explosion',
      'Civil Disturbance/Riot',
      // 60 Cyberspace
      'Defensive Cyber Operations',
      'Phishing/Social Engineering',
      // Legacy 2525C
      'DROPPED_COUNTRY_CODE',
    ];

    const scopedCotSrcBundle = await bundleVirtualEntry(`
      import { createCotRenderer } from './src/cot.ts';
      import { landUnitSymbolSet } from './src/sets/land-unit.ts';

      const cot = createCotRenderer({ sets: [landUnitSymbolSet] });

      export function renderCot(cotType: string) {
        return cot.renderCotSymbol(cotType);
      }
    `);

    expect(scopedCotSrcBundle).toContain('Infantry');
    expect(scopedCotSrcBundle).toContain('Mechanized Infantry');
    expect(scopedCotSrcBundle).toContain('911 / Emergency Alert');
    for (const marker of forbiddenFromOtherTenSets) {
      expect(
        scopedCotSrcBundle,
        `Expected createCotRenderer + land-unit bundle to exclude "${marker}"`,
      ).not.toContain(marker);
    }

    const zeroConfigCotSrcBundle = await bundleVirtualEntry(`
      import { renderCotSymbol } from './src/cot.ts';

      export function renderCot(cotType: string) {
        return renderCotSymbol(cotType);
      }
    `);
    expect(zeroConfigCotSrcBundle).toContain('Aircraft Carrier');
    expect(scopedCotSrcBundle.length).toBeLessThan(zeroConfigCotSrcBundle.length);

    if (existsSync(resolve(packageDir, 'dist/cot.js'))) {
      const scopedCotBuiltBundle = await bundleVirtualEntry(`
        import { createCotRenderer } from '@mil-std-icons/core/cot';
        import { landUnitSymbolSet } from '@mil-std-icons/core/sets/land-unit';

        const cot = createCotRenderer({ sets: [landUnitSymbolSet] });

        export function renderCot(cotType: string) {
          return cot.renderCotSymbol(cotType);
        }
      `);

      expect(scopedCotBuiltBundle).toContain('Infantry');
      expect(scopedCotBuiltBundle).toContain('911 / Emergency Alert');
      for (const marker of forbiddenFromOtherTenSets) {
        expect(
          scopedCotBuiltBundle,
          `Expected built createCotRenderer + land-unit bundle to exclude "${marker}"`,
        ).not.toContain(marker);
      }
    }
  });
});
