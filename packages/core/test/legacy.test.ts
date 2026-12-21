import { describe, expect, it } from 'vitest';
import { parseSidc, renderSymbol, validateSidc } from '../src/index.js';
import {
  isSidc15,
  LEGACY_MODULE,
  normalizeSidc,
  SIDC15_FUNCTION_MAPPINGS,
  sidc15To20,
} from '../src/legacy.js';
import { coreSymbolSets } from '../src/sets/core.js';

describe('@mil-std-icons/core/legacy', () => {
  it('exports the module identifier constant', () => {
    expect(LEGACY_MODULE).toBe('@mil-std-icons/core/legacy');
  });

  describe('isSidc15', () => {
    it('accepts valid 15-character MIL-STD-2525C codes across all 6 coding schemes and case variants', () => {
      const validCodes = [
        'SFGPUCI--------', // Warfighting Land Unit (hyphens)
        'SFGPUCI---*****', // Warfighting Land Unit (asterisks)
        'sfgpuci----e---', // Lowercase case-insensitive
        'SfGpUcIz--EfUsG', // Mixed case with modifiers, country code, OB
        'GFGPGPPK-------', // Tactical Graphics (Control Measure)
        'WAS-WS---------', // Weather (Atmospheric)
        'IFGP-----------', // SIGINT
        'OFVPB----------', // Stability Operations (Activities)
        'EFIP-----------', // Emergency Management
      ];

      for (const code of validCodes) {
        expect(isSidc15(code), `Expected isSidc15(${JSON.stringify(code)}) to be true`).toBe(true);
      }
    });

    it('rejects 20-digit SIDCs, wrong lengths, invalid schemes, non-ASCII, XSS, and non-strings', () => {
      const invalidInputs: unknown[] = [
        '10031000001211000000', // 20-digit SIDC
        '100310000012110', // 15 digits (not 2525C)
        'S12345678901234', // numeric affiliation
        'XFGPUCI--------', // invalid coding scheme X
        'SFGPUCI-------', // 14 chars
        'SFGPUCI---------', // 16 chars
        ' SFGPUCI-------', // leading space
        'SFGPUCI------  ', // trailing spaces
        'SFGPUCI---EF123', // digits in country/OB
        'SFGP<script>---', // XSS characters
        '<svg/onload=1>-', // XSS payload of length 15
        'SFGPUCI---EFÜS-', // non-ASCII character
        '',
        null,
        undefined,
        123456789012345,
        { sidc: 'SFGPUCI--------' },
        ['SFGPUCI--------'],
      ];

      for (const input of invalidInputs) {
        expect(isSidc15(input), `Expected isSidc15(${JSON.stringify(input)}) to be false`).toBe(
          false,
        );
      }
    });
  });

  describe('sidc15To20 — Battle Dimensions & Symbol Sets', () => {
    it('translates curated 2525C vectors across all 11 primary Symbol Sets with exact mappings and valid SVG rendering', () => {
      const vectors: readonly {
        readonly sidc15: string;
        readonly expectedSidc: string;
        readonly symbolSet: string;
        readonly entityCode: string;
        readonly expectCoreIcon?: boolean;
      }[] = [
        // 01 Air
        {
          sidc15: 'SFAPMFF--------',
          expectedSidc: '10030100001101040000',
          symbolSet: '01',
          entityCode: '110104',
          expectCoreIcon: true,
        },
        {
          sidc15: 'SHAPMHA--------',
          expectedSidc: '10060100001102000100',
          symbolSet: '01',
          entityCode: '110200',
          expectCoreIcon: true,
        },
        // 02 Air Missile
        {
          sidc15: 'SHAPWMCM-------',
          expectedSidc: '10060200001107000000',
          symbolSet: '02',
          entityCode: '110700',
          expectCoreIcon: true,
        },
        // 05 Space
        {
          sidc15: 'SFPPS----------',
          expectedSidc: '10030500001102000000',
          symbolSet: '05',
          entityCode: '110200',
        },
        // 10 Land Unit
        {
          sidc15: 'SFGPUCI--------',
          expectedSidc: '10031000001211000000',
          symbolSet: '10',
          entityCode: '121100',
          expectCoreIcon: true,
        },
        {
          sidc15: 'SFGPUCIZ-------',
          expectedSidc: '10031000001211020000',
          symbolSet: '10',
          entityCode: '121102',
          expectCoreIcon: true,
        },
        // 10 SOF
        {
          sidc15: 'SFFPGSF--------',
          expectedSidc: '10031000001217000000',
          symbolSet: '10',
          entityCode: '121700',
          expectCoreIcon: true,
        },
        // 15 Land Equipment
        {
          sidc15: 'SFGPEVAT-------',
          expectedSidc: '10031500001202000000',
          symbolSet: '15',
          entityCode: '120200',
          expectCoreIcon: true,
        },
        // 20 Land Installations
        {
          sidc15: 'SFGPIH---------',
          expectedSidc: '10032000001207020000',
          symbolSet: '20',
          entityCode: '120702',
          expectCoreIcon: true,
        },
        // 25 Control Measures (point graphics)
        {
          sidc15: 'GFGPGPPK-------',
          expectedSidc: '10032500001303000000',
          symbolSet: '25',
          entityCode: '130300',
        },
        {
          sidc15: 'GHFPPTS--------',
          expectedSidc: '10062500002406000000',
          symbolSet: '25',
          entityCode: '240600',
        },
        // 30 Sea Surface
        {
          sidc15: 'SFSPCLDD-------',
          expectedSidc: '10033000001202030000',
          symbolSet: '30',
          entityCode: '120203',
          expectCoreIcon: true,
        },
        // 35 Sea Subsurface
        {
          sidc15: 'SHUPSN---------',
          expectedSidc: '10063500001101000001',
          symbolSet: '35',
          entityCode: '110100',
          expectCoreIcon: true,
        },
        // 40 Activities (Stability Operations)
        {
          sidc15: 'OHVPB----------',
          expectedSidc: '10064000001102000000',
          symbolSet: '40',
          entityCode: '110200',
        },
        // 60 Cyberspace
        {
          sidc15: 'SFGPUCYD-------',
          expectedSidc: '10036000001101000000',
          symbolSet: '60',
          entityCode: '110100',
        },
        {
          sidc15: 'SHCPO----------',
          expectedSidc: '10066000001102000000',
          symbolSet: '60',
          entityCode: '110200',
        },
      ];

      for (const vector of vectors) {
        const res = sidc15To20(vector.sidc15);
        expect(res.ok, `Expected ${vector.sidc15} to convert cleanly`).toBe(true);
        if (!res.ok) continue;

        expect(res.sidc).toBe(vector.expectedSidc);
        expect(res.exact).toBe(true);
        expect(res.diagnostics).toEqual([]);
        expect(res.parsed.symbolSet).toBe(vector.symbolSet);
        expect(res.parsed.entityCode).toBe(vector.entityCode);
        expect(validateSidc(res.sidc).valid).toBe(true);

        const rendered = renderSymbol(res.sidc, { sets: coreSymbolSets });
        expect(rendered.svg).toContain('<svg');
        expect(rendered.svg).toContain(`data-sidc="${res.sidc}"`);
        if (vector.expectCoreIcon) {
          expect(rendered.fallback).toBe(false);
        }
      }
    });

    it('validates and renders every curated entry in SIDC15_FUNCTION_MAPPINGS', () => {
      expect(SIDC15_FUNCTION_MAPPINGS.length).toBeGreaterThanOrEqual(200);

      for (const entry of SIDC15_FUNCTION_MAPPINGS) {
        const paddedFn = entry.functionPrefix.padEnd(6, '-');
        const sidc15 = `${entry.codingScheme}F${entry.dimension}P${paddedFn}-----`;
        expect(isSidc15(sidc15), `Invalid generated 2525C code ${sidc15}`).toBe(true);

        const result = sidc15To20(sidc15);
        expect(result.ok, `Failed to convert ${sidc15}`).toBe(true);
        if (!result.ok) continue;

        expect(result.exact).toBe(true);
        expect(result.diagnostics).toEqual([]);
        expect(result.parsed.symbolSet).toBe(entry.symbolSet);
        expect(result.parsed.entityCode).toBe(entry.entityCode);
        expect(result.parsed.modifier1).toBe(entry.modifier1 ?? '00');
        expect(result.parsed.modifier2).toBe(entry.modifier2 ?? '00');
        expect(validateSidc(result.sidc).valid).toBe(true);

        const rendered = renderSymbol(result.sidc, { sets: coreSymbolSets });
        expect(rendered.svg.startsWith('<svg')).toBe(true);
      }
    });

    it('supports SIGINT (I), Weather (W), and Emergency Management (E) coding schemes', () => {
      const sigint = sidc15To20('IFGP-----------');
      expect(sigint.ok).toBe(true);
      if (sigint.ok) {
        expect(sigint.parsed.symbolSet).toBe('52');
        expect(sigint.exact).toBe(true);
        expect(validateSidc(sigint.sidc).valid).toBe(true);
        expect(renderSymbol(sigint.sidc).svg).toContain('<svg');
      }

      const weather = sidc15To20('WASP-----------');
      expect(weather.ok).toBe(true);
      if (weather.ok) {
        expect(weather.parsed.symbolSet).toBe('45');
        expect(weather.exact).toBe(false);
        expect(weather.diagnostics.some((d) => d.code === 'APPROXIMATE_CODING_SCHEME')).toBe(true);
        expect(validateSidc(weather.sidc).valid).toBe(true);
        expect(renderSymbol(weather.sidc).svg).toContain('<svg');
      }

      const emergency = sidc15To20('EFIP-----------');
      expect(emergency.ok).toBe(true);
      if (emergency.ok) {
        expect(emergency.parsed.symbolSet).toBe('40');
        expect(emergency.exact).toBe(false);
        expect(emergency.diagnostics.some((d) => d.code === 'APPROXIMATE_CODING_SCHEME')).toBe(
          true,
        );
        expect(validateSidc(emergency.sidc).valid).toBe(true);
        expect(renderSymbol(emergency.sidc).svg).toContain('<svg');
      }

      const emergencyInfra = sidc15To20('EFFP-----------');
      expect(emergencyInfra.ok).toBe(true);
      if (emergencyInfra.ok) {
        expect(emergencyInfra.parsed.symbolSet).toBe('20');
        expect(validateSidc(emergencyInfra.sidc).valid).toBe(true);
      }
    });
  });

  describe('sidc15To20 — Affiliations, Statuses, and Modifiers', () => {
    it('maps all 7 Reality and all 7 Exercise affiliations (including Joker and Faker)', () => {
      const affiliationCases = [
        ['P', '0', '0', 'pending'],
        ['U', '0', '1', 'unknown'],
        ['A', '0', '2', 'assumed-friend'],
        ['F', '0', '3', 'friend'],
        ['N', '0', '4', 'neutral'],
        ['S', '0', '5', 'suspect'],
        ['H', '0', '6', 'hostile'],
        ['G', '1', '0', 'pending'],
        ['W', '1', '1', 'unknown'],
        ['M', '1', '2', 'assumed-friend'],
        ['D', '1', '3', 'friend'],
        ['L', '1', '4', 'neutral'],
        ['J', '1', '5', 'joker'],
        ['K', '1', '6', 'faker'],
      ] as const;

      for (const [char, expectedContext, expectedIdentity, expectedEffective] of affiliationCases) {
        const res = sidc15To20(`S${char}GPUCI--------`);
        expect(res.ok).toBe(true);
        if (!res.ok) continue;

        expect(res.exact).toBe(true);
        expect(res.diagnostics).toEqual([]);
        expect(res.parsed.context).toBe(expectedContext);
        expect(res.parsed.standardIdentity).toBe(expectedIdentity);
        expect(res.parsed.effectiveIdentity).toBe(expectedEffective);
        expect(validateSidc(res.sidc).valid).toBe(true);
        expect(renderSymbol(res.sidc, { sets: coreSymbolSets }).svg).toContain('<svg');
      }

      // Legacy 'O' (None Specified) and filler '-' emit APPROXIMATE_AFFILIATION_MAPPING
      for (const legacyAff of ['O', '-', '*']) {
        const res = sidc15To20(`S${legacyAff}GPUCI--------`);
        expect(res.ok).toBe(true);
        if (!res.ok) continue;

        expect(res.exact).toBe(false);
        expect(res.parsed.context).toBe('0');
        expect(res.parsed.standardIdentity).toBe('1');
        expect(res.diagnostics).toEqual([
          expect.objectContaining({
            field: 'affiliation',
            code: 'APPROXIMATE_AFFILIATION_MAPPING',
            legacyValue: legacyAff,
            mappedValue: '01',
          }),
        ]);
      }
    });

    it('maps all 6 MIL-STD-2525C Status values and diagnoses unspecified/non-standard status', () => {
      const statusCases = [
        ['P', '0'],
        ['A', '1'],
        ['C', '2'],
        ['D', '3'],
        ['X', '4'],
        ['F', '5'],
      ] as const;

      for (const [char, expectedStatus] of statusCases) {
        const res = sidc15To20(`SFG${char}UCI--------`);
        expect(res.ok).toBe(true);
        if (!res.ok) continue;

        expect(res.exact).toBe(true);
        expect(res.parsed.status).toBe(expectedStatus);
        expect(validateSidc(res.sidc).valid).toBe(true);
        expect(renderSymbol(res.sidc, { sets: coreSymbolSets }).svg).toContain('<svg');
      }

      const unspecified = sidc15To20('SFG-UCI--------');
      expect(unspecified.ok).toBe(true);
      if (unspecified.ok) {
        expect(unspecified.exact).toBe(false);
        expect(unspecified.parsed.status).toBe('0');
        expect(unspecified.diagnostics).toEqual([
          expect.objectContaining({
            field: 'status',
            code: 'APPROXIMATE_STATUS_MAPPING',
            legacyValue: '-',
            mappedValue: '0',
          }),
        ]);
      }
    });

    it('maps all HQ/Task Force/Dummy codes, Echelons (A–N), Mobility (MO–MY), Towed Arrays (NS/NL), and Installation modifiers', () => {
      // HQ / Task Force / Feint-Dummy (index 10)
      const hqCases = [
        ['-', '0'],
        ['A', '2'],
        ['B', '6'],
        ['C', '3'],
        ['D', '7'],
        ['E', '4'],
        ['F', '1'],
        ['G', '5'],
      ] as const;
      for (const [char, expectedHq] of hqCases) {
        const res = sidc15To20(`SFGPUCI---${char}----`);
        expect(res.ok).toBe(true);
        if (!res.ok) continue;
        expect(res.exact).toBe(true);
        expect(res.parsed.hqTaskForceDummy).toBe(expectedHq);
        expect(res.parsed.amplifier).toBe('00');
      }

      // Echelons A–N (index 11)
      const echelonCases = [
        ['A', '11'],
        ['B', '12'],
        ['C', '13'],
        ['D', '14'],
        ['E', '15'],
        ['F', '16'],
        ['G', '17'],
        ['H', '18'],
        ['I', '21'],
        ['J', '22'],
        ['K', '23'],
        ['L', '24'],
        ['M', '25'],
        ['N', '26'],
      ] as const;
      for (const [char, expectedAmp] of echelonCases) {
        const res = sidc15To20(`SFGPUCI----${char}---`);
        expect(res.ok).toBe(true);
        if (!res.ok) continue;
        expect(res.exact).toBe(true);
        expect(res.parsed.hqTaskForceDummy).toBe('0');
        expect(res.parsed.amplifier).toBe(expectedAmp);
        expect(renderSymbol(res.sidc, { sets: coreSymbolSets }).svg).toContain('<svg');
      }

      // Combined Task Force HQ Battalion ('BF') & Feint/Dummy TF HQ Brigade ('DH')
      const tfHqBn = sidc15To20('SFGPUCI---BF---');
      expect(tfHqBn.ok).toBe(true);
      if (tfHqBn.ok) {
        expect(tfHqBn.exact).toBe(true);
        expect(tfHqBn.parsed.hqTaskForceDummy).toBe('6');
        expect(tfHqBn.parsed.isHeadquarters).toBe(true);
        expect(tfHqBn.parsed.isTaskForce).toBe(true);
        expect(tfHqBn.parsed.amplifier).toBe('16');
      }

      // Equipment Mobility MO–MY & Towed Arrays NS/NL
      const mobilityCases = [
        ['MO', '31'],
        ['MP', '32'],
        ['MQ', '33'],
        ['MR', '34'],
        ['MS', '35'],
        ['MT', '36'],
        ['MU', '41'],
        ['MV', '42'],
        ['MW', '37'],
        ['MX', '51'],
        ['MY', '52'],
        ['NS', '61'],
        ['NL', '62'],
      ] as const;
      for (const [mod, expectedAmp] of mobilityCases) {
        const res = sidc15To20(`SFGPEVAT--${mod}---`);
        expect(res.ok).toBe(true);
        if (!res.ok) continue;
        expect(res.exact).toBe(true);
        expect(res.parsed.hqTaskForceDummy).toBe('0');
        expect(res.parsed.amplifier).toBe(expectedAmp);
        expect(renderSymbol(res.sidc, { sets: coreSymbolSets }).svg).toContain('<svg');
      }

      // Installation modifier on Symbol Set 20 is exact; outside Set 20 emits diagnostic
      const installExact = sidc15To20('SFGPIM----H----');
      expect(installExact.ok).toBe(true);
      if (installExact.ok) {
        expect(installExact.exact).toBe(true);
        expect(installExact.parsed.symbolSet).toBe('20');
      }

      const installDummy = sidc15To20('SFGPIM----HB---');
      expect(installDummy.ok).toBe(true);
      if (installDummy.ok) {
        expect(installDummy.exact).toBe(true);
        expect(installDummy.parsed.isFeintDummy).toBe(true);
      }

      const installOnUnit = sidc15To20('SFGPUCI---H----');
      expect(installOnUnit.ok).toBe(true);
      if (installOnUnit.ok) {
        expect(installOnUnit.exact).toBe(false);
        expect(installOnUnit.diagnostics).toEqual([
          expect.objectContaining({
            field: 'symbolModifier',
            code: 'APPROXIMATE_MODIFIER_MAPPING',
            legacyValue: 'H-',
          }),
        ]);
      }

      // Unknown symbol modifier emits diagnostic without throwing
      const unknownMod = sidc15To20('SFGPUCI---ZZ---');
      expect(unknownMod.ok).toBe(true);
      if (unknownMod.ok) {
        expect(unknownMod.exact).toBe(false);
        expect(unknownMod.parsed.hqTaskForceDummy).toBe('0');
        expect(unknownMod.parsed.amplifier).toBe('00');
        expect(unknownMod.diagnostics).toEqual([
          expect.objectContaining({
            field: 'symbolModifier',
            code: 'APPROXIMATE_MODIFIER_MAPPING',
            legacyValue: 'ZZ',
            mappedValue: '0/00',
          }),
        ]);
      }
    });
  });

  describe('sidc15To20 — Lossy-Field Diagnostics & Hierarchical Fallback', () => {
    it('emits deterministic diagnostics for dropped Country Code and Order of Battle', () => {
      const res = sidc15To20('sfgpuci----eusg');
      expect(res.ok).toBe(true);
      if (!res.ok) return;

      expect(res.sidc).toBe('10031000151211000000');
      expect(res.exact).toBe(false);
      expect(res.diagnostics).toHaveLength(2);
      expect(res.diagnostics[0]).toMatchObject({
        field: 'countryCode',
        code: 'DROPPED_COUNTRY_CODE',
        legacyValue: 'US',
        mappedValue: '',
      });
      expect(res.diagnostics[1]).toMatchObject({
        field: 'orderOfBattle',
        code: 'DROPPED_ORDER_OF_BATTLE',
        legacyValue: 'G',
        mappedValue: '',
      });
      expect(validateSidc(res.sidc).valid).toBe(true);
    });

    it('resolves unknown deeper Function IDs via hierarchical parent prefix fallback with APPROXIMATE_ENTITY_MAPPING', () => {
      // UCIQ-- → parent UCI (Infantry 121100)
      const infFallback = sidc15To20('SFGPUCIQ-------');
      expect(infFallback.ok).toBe(true);
      if (infFallback.ok) {
        expect(infFallback.exact).toBe(false);
        expect(infFallback.parsed.symbolSet).toBe('10');
        expect(infFallback.parsed.entityCode).toBe('121100');
        expect(infFallback.diagnostics).toEqual([
          expect.objectContaining({
            field: 'functionId',
            code: 'APPROXIMATE_ENTITY_MAPPING',
            legacyValue: 'UCIQ--',
            mappedValue: '10:121100',
          }),
        ]);
      }

      // WMZZ-- → parent WM (Air Missile 02 / 110000)
      const missileFallback = sidc15To20('SHAPWMZZ-------');
      expect(missileFallback.ok).toBe(true);
      if (missileFallback.ok) {
        expect(missileFallback.exact).toBe(false);
        expect(missileFallback.parsed.symbolSet).toBe('02');
        expect(missileFallback.parsed.entityCode).toBe('110000');
        expect(missileFallback.diagnostics[0]?.code).toBe('APPROXIMATE_ENTITY_MAPPING');
      }

      // EVZZ-- → parent EV (Land Equipment Vehicle 15 / 120000)
      const equipFallback = sidc15To20('SFGPEVZZ-------');
      expect(equipFallback.ok).toBe(true);
      if (equipFallback.ok) {
        expect(equipFallback.exact).toBe(false);
        expect(equipFallback.parsed.symbolSet).toBe('15');
        expect(equipFallback.parsed.entityCode).toBe('120000');
        expect(equipFallback.diagnostics[0]?.code).toBe('APPROXIMATE_ENTITY_MAPPING');
      }
    });

    it('falls back to 000000 with FALLBACK_ENTITY_CODE when no curated entity matches', () => {
      const unitUnknown = sidc15To20('SFGPUZZZ-------');
      expect(unitUnknown.ok).toBe(true);
      if (unitUnknown.ok) {
        expect(unitUnknown.exact).toBe(false);
        expect(unitUnknown.parsed.symbolSet).toBe('10');
        expect(unitUnknown.parsed.entityCode).toBe('000000');
        expect(unitUnknown.diagnostics).toEqual([
          expect.objectContaining({
            field: 'functionId',
            code: 'FALLBACK_ENTITY_CODE',
            legacyValue: 'UZZZ--',
            mappedValue: '10:000000',
          }),
        ]);
        expect(renderSymbol(unitUnknown.sidc, { sets: coreSymbolSets }).fallback).toBe(true);
      }

      const equipUnknown = sidc15To20('SFGPEZZZ-------');
      expect(equipUnknown.ok).toBe(true);
      if (equipUnknown.ok) {
        expect(equipUnknown.parsed.symbolSet).toBe('15');
        expect(equipUnknown.parsed.entityCode).toBe('000000');
        expect(equipUnknown.diagnostics[0]?.code).toBe('FALLBACK_ENTITY_CODE');
      }

      const installUnknown = sidc15To20('SFGPIZZZ-------');
      expect(installUnknown.ok).toBe(true);
      if (installUnknown.ok) {
        expect(installUnknown.parsed.symbolSet).toBe('20');
        expect(installUnknown.parsed.entityCode).toBe('000000');
        expect(installUnknown.diagnostics[0]?.code).toBe('FALLBACK_ENTITY_CODE');
      }
    });

    it('supports target 20-digit SIDC version option and rejects invalid options without throwing', () => {
      const v13 = sidc15To20('SFGPUCI--------', { version: '13' });
      expect(v13.ok).toBe(true);
      if (v13.ok) {
        expect(v13.sidc).toBe('13031000001211000000');
        expect(v13.parsed.version).toBe('13');
      }

      const invalidVersion = sidc15To20('SFGPUCI--------', {
        version: '99' as unknown as '10',
      });
      expect(invalidVersion.ok).toBe(false);
      if (!invalidVersion.ok) {
        expect(invalidVersion.errors[0]?.code).toBe('INVALID_OPTIONS');
      }
    });

    it('returns structured errors without throwing on malformed, XSS, or non-string inputs and leaves root parseSidc 20-digit only', () => {
      expect(parseSidc('SFGPUCI--------').ok).toBe(false);

      const badCases: readonly [unknown, string][] = [
        [null, 'INVALID_TYPE'],
        [undefined, 'INVALID_TYPE'],
        [12345, 'INVALID_TYPE'],
        ['SHORT', 'INVALID_LENGTH'],
        ['10031000001211000000', 'INVALID_LENGTH'],
        ['XFGPUCI--------', 'INVALID_CODING_SCHEME'],
        ['S1GPUCI--------', 'INVALID_AFFILIATION'],
        ['SF1PUCI--------', 'INVALID_BATTLE_DIMENSION'],
        ['SFG1UCI--------', 'INVALID_CHARACTER'],
        ['SFGP<script>---', 'INVALID_CHARACTER'],
      ];

      for (const [input, expectedCode] of badCases) {
        expect(() => sidc15To20(input as string)).not.toThrow();
        const res = sidc15To20(input as string);
        expect(res.ok).toBe(false);
        if (!res.ok) {
          expect(res.errors.some((e) => e.code === expectedCode)).toBe(true);
        }
      }
    });
  });

  describe('normalizeSidc', () => {
    it('passes valid 20-digit SIDCs through unchanged with sourceFormat "20-digit"', () => {
      const sidc20 = '13163500001101000001';
      const res = normalizeSidc(sidc20);
      expect(res.ok).toBe(true);
      if (!res.ok) return;

      expect(res.sourceFormat).toBe('20-digit');
      expect(res.sidc).toBe(sidc20);
      expect(res.exact).toBe(true);
      expect(res.diagnostics).toEqual([]);
      expect(res.parsed.raw).toBe(sidc20);
      expect(res.parsed.effectiveIdentity).toBe('faker');
    });

    it('converts valid 15-character 2525C SIDCs with sourceFormat "15-char" and forwards options', () => {
      const exactRes = normalizeSidc('SFGPUCI----E---', { version: '13' });
      expect(exactRes.ok).toBe(true);
      if (exactRes.ok) {
        expect(exactRes.sourceFormat).toBe('15-char');
        expect(exactRes.sidc).toBe('13031000151211000000');
        expect(exactRes.exact).toBe(true);
        expect(exactRes.diagnostics).toEqual([]);
      }

      const lossyRes = normalizeSidc('SFGPUCI----EUSG');
      expect(lossyRes.ok).toBe(true);
      if (lossyRes.ok) {
        expect(lossyRes.sourceFormat).toBe('15-char');
        expect(lossyRes.exact).toBe(false);
        expect(lossyRes.diagnostics).toHaveLength(2);
      }
    });

    it('never throws on malformed, XSS, or non-string inputs and returns structured errors', () => {
      const badInputs: unknown[] = [
        '',
        'not-a-sidc',
        '99031000001211000000', // invalid 20-digit version
        'XFGPUCI--------', // invalid 15-char coding scheme
        'SF<script>-----', // 15-char XSS attempt
        '<script>alert(1)</script>',
        '"><img src=x onerror=alert(1)>',
        null,
        undefined,
        42,
        {},
      ];

      for (const bad of badInputs) {
        expect(() => normalizeSidc(bad as string)).not.toThrow();
        const res = normalizeSidc(bad as string);
        expect(res.ok).toBe(false);
        if (!res.ok) {
          expect(res.errors.length).toBeGreaterThan(0);
        }
      }
    });
  });
});
