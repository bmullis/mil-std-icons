import { describe, expect, it } from 'vitest';
import {
  buildSidc,
  CORE_SYMBOL_SETS,
  createSymbolRegistry,
  decodeHqTaskForceDummy,
  describeSidc,
  encodeHqTaskForceDummy,
  getAmplifierCategory,
  getCoreEntityName,
  getEntityName,
  isCoreSymbolSet,
  isValidSymbolSet,
  type ParsedSidc,
  parseSidc,
  renderSymbol,
  resolveEffectiveIdentity,
  SIDC_AMPLIFIERS,
  SIDC_CONTEXTS,
  SIDC_FIELD_SPANS,
  SIDC_HQ_TASK_FORCE_DUMMY,
  SIDC_LENGTH,
  SIDC_STANDARD_IDENTITIES,
  SIDC_STATUSES,
  SIDC_SYMBOL_SETS,
  SIDC_VERSIONS,
  type SidcContext,
  type SidcHqTaskForceDummy,
  type SidcStandardIdentity,
  type SidcStatus,
  type SidcSymbolSet,
  type SidcVersion,
  type SymbolSetDefinition,
  validateSidc,
} from '../src/index.js';
import { landUnitSymbolSet } from '../src/sets/land-unit.js';

describe('20-digit SIDC parser, validator, builder, and ARIA descriptions', () => {
  describe('valid parsing and round-trip across all 7 Core Tactical Pack symbol sets', () => {
    const coreSamples: ReadonlyArray<{
      readonly label: string;
      readonly sidc: string;
      readonly symbolSet: SidcSymbolSet;
      readonly entityCode: string;
    }> = [
      {
        label: '01 Air — Hostile Rotary Wing Aircraft',
        sidc: '10060100001102000000',
        symbolSet: '01',
        entityCode: '110200',
      },
      {
        label: '02 Air Missile — Hostile Cruise Missile',
        sidc: '10060200001107000000',
        symbolSet: '02',
        entityCode: '110700',
      },
      {
        label: '10 Land Unit — Friendly Infantry Battalion HQ',
        sidc: '10031002161211000102',
        symbolSet: '10',
        entityCode: '121100',
      },
      {
        label: '15 Land Equipment — Friendly Tracked Tank',
        sidc: '11031500331202000000',
        symbolSet: '15',
        entityCode: '120200',
      },
      {
        label: '20 Land Installations — Neutral Hospital',
        sidc: '13042000001207020000',
        symbolSet: '20',
        entityCode: '120702',
      },
      {
        label: '30 Sea Surface — Neutral Damaged Surface Combatant',
        sidc: '10043030001202000000',
        symbolSet: '30',
        entityCode: '120200',
      },
      {
        label: '35 Sea Subsurface — Unknown Submarine with Long Towed Array',
        sidc: '13213500621101000304',
        symbolSet: '35',
        entityCode: '110100',
      },
    ];

    it.each(coreSamples)('round-trips $label ($sidc)', ({ sidc, symbolSet, entityCode }) => {
      const validation = validateSidc(sidc);
      expect(validation).toEqual({ valid: true, errors: [] });

      const parsed = parseSidc(sidc);
      expect(parsed.ok).toBe(true);
      if (!parsed.ok) {
        return;
      }

      expect(parsed.value.raw).toBe(sidc);
      expect(parsed.value.symbolSet).toBe(symbolSet);
      expect(parsed.value.isCoreSymbolSet).toBe(true);
      expect(parsed.value.entityCode).toBe(entityCode);
      expect(parsed.value.entity).toBe(entityCode.slice(0, 2));
      expect(parsed.value.entityType).toBe(entityCode.slice(2, 4));
      expect(parsed.value.entitySubtype).toBe(entityCode.slice(4, 6));
      expect(buildSidc(parsed.value)).toBe(sidc);
    });

    it('supports all three spec versions (10, 11, 13)', () => {
      const versions: readonly SidcVersion[] = [
        SIDC_VERSIONS.MIL_STD_2525D,
        SIDC_VERSIONS.MIL_STD_2525D_CH1,
        SIDC_VERSIONS.MIL_STD_2525E,
      ];

      for (const version of versions) {
        const sidc = buildSidc({ version, symbolSet: CORE_SYMBOL_SETS.LAND_UNIT });
        const parsed = parseSidc(sidc);
        expect(parsed.ok).toBe(true);
        if (parsed.ok) {
          expect(parsed.value.version).toBe(version);
          expect(buildSidc(parsed.value)).toBe(sidc);
        }
      }
    });

    it('recognizes all non-core MIL-STD-2525D/E & APP-6D/E symbol sets for graceful fallback', () => {
      const nonCoreSets: readonly SidcSymbolSet[] = [
        '00',
        '05',
        '06',
        '11',
        '25',
        '27',
        '36',
        '40',
        '45',
        '46',
        '47',
        '50',
        '51',
        '52',
        '53',
        '54',
        '60',
      ];

      for (const symbolSet of nonCoreSets) {
        expect(isValidSymbolSet(symbolSet)).toBe(true);
        expect(isCoreSymbolSet(symbolSet)).toBe(false);

        const sidc = buildSidc({ symbolSet, entityCode: '110000' });
        const parsed = parseSidc(sidc);
        expect(parsed.ok).toBe(true);
        if (parsed.ok) {
          expect(parsed.value.symbolSet).toBe(symbolSet);
          expect(parsed.value.isCoreSymbolSet).toBe(false);
          expect(buildSidc(parsed.value)).toBe(sidc);
        }
      }
    });
  });

  describe('Contexts and Standard Identities (including Exercise Joker/Faker)', () => {
    it('parses all 21 Context x Standard Identity combinations with accurate effectiveIdentity', () => {
      const contexts: readonly SidcContext[] = ['0', '1', '2'];
      const identities: readonly SidcStandardIdentity[] = ['0', '1', '2', '3', '4', '5', '6'];

      for (const context of contexts) {
        for (const standardIdentity of identities) {
          const sidc = buildSidc({ context, standardIdentity, symbolSet: '10' });
          const parsed = parseSidc(sidc);
          expect(parsed.ok).toBe(true);
          if (!parsed.ok) {
            continue;
          }

          expect(parsed.value.context).toBe(context);
          expect(parsed.value.standardIdentity).toBe(standardIdentity);
          expect(parsed.value.effectiveIdentity).toBe(
            resolveEffectiveIdentity(context, standardIdentity),
          );
          expect(buildSidc(parsed.value)).toBe(sidc);
        }
      }

      expect(resolveEffectiveIdentity('0', '5')).toBe('suspect');
      expect(resolveEffectiveIdentity('0', '6')).toBe('hostile');
      expect(resolveEffectiveIdentity('1', '5')).toBe('joker');
      expect(resolveEffectiveIdentity('1', '6')).toBe('faker');
      expect(resolveEffectiveIdentity('2', '5')).toBe('suspect');
      expect(resolveEffectiveIdentity('2', '6')).toBe('hostile');
    });
  });

  describe('Status, HQ/Task Force/Dummy bitmask, and Amplifiers', () => {
    it('parses and round-trips all Status codes (0–5)', () => {
      const statuses: readonly SidcStatus[] = ['0', '1', '2', '3', '4', '5'];
      for (const status of statuses) {
        const sidc = buildSidc({ status });
        const parsed = parseSidc(sidc);
        expect(parsed.ok).toBe(true);
        if (parsed.ok) {
          expect(parsed.value.status).toBe(status);
          expect(buildSidc(parsed.value)).toBe(sidc);
        }
      }
    });

    it('decodes and encodes all 8 HQ / Task Force / Feint-Dummy combinations (0–7)', () => {
      const expected: ReadonlyArray<{
        code: SidcHqTaskForceDummy;
        isFeintDummy: boolean;
        isHeadquarters: boolean;
        isTaskForce: boolean;
      }> = [
        { code: '0', isFeintDummy: false, isHeadquarters: false, isTaskForce: false },
        { code: '1', isFeintDummy: true, isHeadquarters: false, isTaskForce: false },
        { code: '2', isFeintDummy: false, isHeadquarters: true, isTaskForce: false },
        { code: '3', isFeintDummy: true, isHeadquarters: true, isTaskForce: false },
        { code: '4', isFeintDummy: false, isHeadquarters: false, isTaskForce: true },
        { code: '5', isFeintDummy: true, isHeadquarters: false, isTaskForce: true },
        { code: '6', isFeintDummy: false, isHeadquarters: true, isTaskForce: true },
        { code: '7', isFeintDummy: true, isHeadquarters: true, isTaskForce: true },
      ];

      for (const entry of expected) {
        expect(decodeHqTaskForceDummy(entry.code)).toEqual({
          isFeintDummy: entry.isFeintDummy,
          isHeadquarters: entry.isHeadquarters,
          isTaskForce: entry.isTaskForce,
        });
        expect(
          encodeHqTaskForceDummy({
            isFeintDummy: entry.isFeintDummy,
            isHeadquarters: entry.isHeadquarters,
            isTaskForce: entry.isTaskForce,
          }),
        ).toBe(entry.code);

        const sidcFromCode = buildSidc({ hqTaskForceDummy: entry.code });
        const sidcFromFlags = buildSidc({
          isFeintDummy: entry.isFeintDummy,
          isHeadquarters: entry.isHeadquarters,
          isTaskForce: entry.isTaskForce,
        });
        expect(sidcFromFlags).toBe(sidcFromCode);

        const parsed = parseSidc(sidcFromCode);
        expect(parsed.ok).toBe(true);
        if (parsed.ok) {
          expect(parsed.value.hqTaskForceDummy).toBe(entry.code);
          expect(parsed.value.isFeintDummy).toBe(entry.isFeintDummy);
          expect(parsed.value.isHeadquarters).toBe(entry.isHeadquarters);
          expect(parsed.value.isTaskForce).toBe(entry.isTaskForce);
          expect(buildSidc(parsed.value)).toBe(sidcFromCode);
        }
      }
    });

    it('classifies Echelon, Mobility, Naval Towed Array, Leadership, None, and other spec amplifiers', () => {
      const cases: ReadonlyArray<{
        code: string;
        category: ReturnType<typeof getAmplifierCategory>;
      }> = [
        { code: '00', category: 'none' },
        { code: '11', category: 'echelon' },
        { code: '12', category: 'echelon' },
        { code: '15', category: 'echelon' },
        { code: '16', category: 'echelon' },
        { code: '18', category: 'echelon' },
        { code: '21', category: 'echelon' },
        { code: '26', category: 'echelon' },
        { code: '31', category: 'mobility' },
        { code: '33', category: 'mobility' },
        { code: '35', category: 'mobility' },
        { code: '41', category: 'mobility' },
        { code: '52', category: 'mobility' },
        { code: '54', category: 'mobility' },
        { code: '61', category: 'towed-array' },
        { code: '62', category: 'towed-array' },
        { code: '71', category: 'leadership' },
        { code: '99', category: 'other' },
      ];

      for (const { code, category } of cases) {
        expect(getAmplifierCategory(code)).toBe(category);
        const sidc = buildSidc({ amplifier: code });
        const parsed = parseSidc(sidc);
        expect(parsed.ok).toBe(true);
        if (parsed.ok) {
          expect(parsed.value.amplifier).toBe(code);
          expect(parsed.value.amplifierCategory).toBe(category);
          expect(buildSidc(parsed.value)).toBe(sidc);
        }
      }
    });
  });

  describe('buildSidc defaults, segment inputs, and RangeError validation', () => {
    it('uses documented sensible defaults when called with empty input', () => {
      const sidc = buildSidc();
      expect(sidc).toBe('10031000000000000000');
      expect(sidc).toHaveLength(SIDC_LENGTH);
      expect(buildSidc({})).toBe('10031000000000000000');
    });

    it('supports decomposed entity/entityType/entitySubtype and modifiers', () => {
      const sidc = buildSidc({
        version: '13',
        context: SIDC_CONTEXTS.SIMULATION,
        standardIdentity: SIDC_STANDARD_IDENTITIES.HOSTILE,
        symbolSet: SIDC_SYMBOL_SETS.LAND_UNIT,
        status: SIDC_STATUSES.PRESENT_DAMAGED,
        hqTaskForceDummy: SIDC_HQ_TASK_FORCE_DUMMY.TASK_FORCE_HEADQUARTERS,
        amplifier: SIDC_AMPLIFIERS.BRIGADE,
        entity: '12',
        entityType: '11',
        entitySubtype: '02',
        modifier1: '05',
        modifier2: '12',
      });

      expect(sidc).toBe('13261036181211020512');
      const parsed = parseSidc(sidc);
      expect(parsed.ok).toBe(true);
      if (parsed.ok) {
        expect(parsed.value.entityCode).toBe('121102');
        expect(parsed.value.entity).toBe('12');
        expect(parsed.value.entityType).toBe('11');
        expect(parsed.value.entitySubtype).toBe('02');
        expect(parsed.value.modifier1).toBe('05');
        expect(parsed.value.modifier2).toBe('12');
      }
    });

    it('defaults omitted decomposed entity segments to 00', () => {
      expect(buildSidc({ entity: '12' })).toBe('10031000001200000000');
      expect(buildSidc({ entity: '12', entityType: '11' })).toBe('10031000001211000000');
    });

    it('throws descriptive RangeError on invalid field values or conflicting arguments', () => {
      expect(() => buildSidc(null as unknown as Record<string, never>)).toThrow(RangeError);
      expect(() => buildSidc({ version: '99' as SidcVersion })).toThrow(RangeError);
      expect(() => buildSidc({ context: '9' as SidcContext })).toThrow(RangeError);
      expect(() => buildSidc({ standardIdentity: '7' as SidcStandardIdentity })).toThrow(
        RangeError,
      );
      expect(() => buildSidc({ symbolSet: '99' as SidcSymbolSet })).toThrow(RangeError);
      expect(() => buildSidc({ status: '6' as SidcStatus })).toThrow(RangeError);
      expect(() => buildSidc({ hqTaskForceDummy: '8' as SidcHqTaskForceDummy })).toThrow(
        RangeError,
      );
      expect(() => buildSidc({ hqTaskForceDummy: '0', isHeadquarters: true })).toThrow(RangeError);
      expect(() => buildSidc({ amplifier: '1A' })).toThrow(RangeError);
      expect(() => buildSidc({ amplifier: '123' })).toThrow(RangeError);
      expect(() => buildSidc({ entityCode: '12110' })).toThrow(RangeError);
      expect(() => buildSidc({ entityCode: '12١100' })).toThrow(RangeError);
      expect(() => buildSidc({ entityCode: '121100', entity: '13' })).toThrow(RangeError);
      expect(() => buildSidc({ entityCode: '121100', entityType: '99' })).toThrow(RangeError);
      expect(() => buildSidc({ entityCode: '121100', entitySubtype: '01' })).toThrow(RangeError);
      expect(() => buildSidc({ entity: '1' })).toThrow(RangeError);
      expect(() => buildSidc({ modifier1: 'XX' })).toThrow(RangeError);
      expect(() => buildSidc({ modifier2: '1' })).toThrow(RangeError);
    });
  });

  describe('malformed input validation (never throws, exact spans)', () => {
    it('handles wrong lengths (0, 15, 19, 21) without throwing', () => {
      const inputs = ['', 'SFGPUCI----K---', '1003100000121100000', '100310000012110000000'];
      for (const input of inputs) {
        const validation = validateSidc(input);
        expect(validation.valid).toBe(false);
        expect(validation.errors[0]).toMatchObject({
          field: 'sidc',
          start: 0,
          end: input.length,
          code: 'INVALID_LENGTH',
        });

        const parsed = parseSidc(input);
        expect(parsed.ok).toBe(false);
        if (!parsed.ok) {
          expect(parsed.errors).toEqual(validation.errors);
        }
      }
    });

    it('rejects non-string runtime inputs safely', () => {
      for (const input of [null, undefined, 10031000001211000000, {}]) {
        const result = parseSidc(input as unknown as string);
        expect(result.ok).toBe(false);
        if (!result.ok) {
          expect(result.errors[0]?.code).toBe('INVALID_TYPE');
          expect(result.errors[0]?.field).toBe('sidc');
        }
      }
    });

    it('rejects non-ASCII digits, letters, hyphens, and whitespace with exact character spans', () => {
      // Arabic-Indic digits in modifier1/modifier2 (length 20)
      const arabicDigits = '10031000001211000١٢٣';
      const arabicRes = validateSidc(arabicDigits);
      expect(arabicRes.valid).toBe(false);
      expect(arabicRes.errors).toEqual([
        expect.objectContaining({
          field: 'modifier1',
          start: 17,
          end: 18,
          code: 'NON_DIGIT_CHARACTER',
        }),
        expect.objectContaining({
          field: 'modifier2',
          start: 18,
          end: 20,
          code: 'NON_DIGIT_CHARACTER',
        }),
      ]);

      // Letters and hyphens in a 20-char string
      const letters = '100310000012-10000ab';
      const letterRes = validateSidc(letters);
      expect(letterRes.valid).toBe(false);
      expect(letterRes.errors).toEqual([
        expect.objectContaining({
          field: 'entityCode',
          start: 12,
          end: 13,
          code: 'NON_DIGIT_CHARACTER',
        }),
        expect.objectContaining({
          field: 'modifier2',
          start: 18,
          end: 20,
          code: 'NON_DIGIT_CHARACTER',
        }),
      ]);

      // Interior whitespace at context index 2
      const spaceInside = '10 31000001211000000';
      const spaceRes = validateSidc(spaceInside);
      expect(spaceRes.valid).toBe(false);
      expect(spaceRes.errors).toEqual([
        expect.objectContaining({
          field: 'context',
          start: 2,
          end: 3,
          code: 'NON_DIGIT_CHARACTER',
        }),
      ]);

      // Leading/trailing whitespace (wrong length + non-digit span)
      const padded = ' 10031000001211000000 ';
      const paddedRes = validateSidc(padded);
      expect(paddedRes.valid).toBe(false);
      expect(paddedRes.errors.map((e) => e.code)).toEqual([
        'INVALID_LENGTH',
        'NON_DIGIT_CHARACTER',
        'NON_DIGIT_CHARACTER',
      ]);
    });

    it('reports out-of-range version, context, identity, symbol set, status, and HQ/TF/Dummy with exact spans', () => {
      // version=99, context=9, standardIdentity=9, symbolSet=99, status=9, hq=9
      const badFields = '99999999001211000000';
      const result = validateSidc(badFields);
      expect(result.valid).toBe(false);
      expect(result.errors).toEqual([
        expect.objectContaining({
          field: 'version',
          start: SIDC_FIELD_SPANS.version[0],
          end: SIDC_FIELD_SPANS.version[1],
          code: 'INVALID_VERSION',
        }),
        expect.objectContaining({
          field: 'context',
          start: SIDC_FIELD_SPANS.context[0],
          end: SIDC_FIELD_SPANS.context[1],
          code: 'INVALID_CONTEXT',
        }),
        expect.objectContaining({
          field: 'standardIdentity',
          start: SIDC_FIELD_SPANS.standardIdentity[0],
          end: SIDC_FIELD_SPANS.standardIdentity[1],
          code: 'INVALID_STANDARD_IDENTITY',
        }),
        expect.objectContaining({
          field: 'symbolSet',
          start: SIDC_FIELD_SPANS.symbolSet[0],
          end: SIDC_FIELD_SPANS.symbolSet[1],
          code: 'INVALID_SYMBOL_SET',
        }),
        expect.objectContaining({
          field: 'status',
          start: SIDC_FIELD_SPANS.status[0],
          end: SIDC_FIELD_SPANS.status[1],
          code: 'INVALID_STATUS',
        }),
        expect.objectContaining({
          field: 'hqTaskForceDummy',
          start: SIDC_FIELD_SPANS.hqTaskForceDummy[0],
          end: SIDC_FIELD_SPANS.hqTaskForceDummy[1],
          code: 'INVALID_HQ_TASK_FORCE_DUMMY',
        }),
      ]);
    });
  });

  describe('describeSidc accessible ARIA labels', () => {
    it('produces concise labels for known Core Tactical Pack entities', () => {
      expect(
        describeSidc(
          buildSidc({
            standardIdentity: '3',
            symbolSet: '10',
            entityCode: '121100',
          }),
        ),
      ).toBe('Friendly Infantry Unit');

      expect(
        describeSidc(
          buildSidc({
            standardIdentity: '6',
            symbolSet: '01',
            entityCode: '110200',
          }),
        ),
      ).toBe('Hostile Rotary Wing Aircraft');

      expect(
        describeSidc(
          buildSidc({
            context: '1',
            standardIdentity: '3',
            symbolSet: '01',
            entityCode: '110200',
          }),
        ),
      ).toBe('Friendly Rotary Wing Aircraft (Exercise)');

      expect(
        describeSidc(
          buildSidc({
            standardIdentity: '4',
            symbolSet: '30',
            status: '3',
            entityCode: '120200',
          }),
        ),
      ).toBe('Neutral Surface Combatant (Damaged)');

      expect(
        describeSidc(
          buildSidc({
            standardIdentity: '3',
            symbolSet: '10',
            hqTaskForceDummy: '2',
            amplifier: '16',
            entityCode: '120500',
          }),
        ),
      ).toBe('Friendly Armor Battalion HQ');

      expect(
        describeSidc(
          buildSidc({
            standardIdentity: '6',
            symbolSet: '02',
            entityCode: '110700',
          }),
        ),
      ).toBe('Hostile Cruise Missile');

      expect(
        describeSidc(
          buildSidc({
            standardIdentity: '3',
            symbolSet: '15',
            amplifier: '33',
            entityCode: '120200',
          }),
        ),
      ).toBe('Friendly Tank (Tracked)');

      expect(
        describeSidc(
          buildSidc({
            standardIdentity: '4',
            symbolSet: '20',
            entityCode: '120702',
          }),
        ),
      ).toBe('Neutral Hospital');

      expect(
        describeSidc(
          buildSidc({
            standardIdentity: '1',
            symbolSet: '35',
            amplifier: '62',
            entityCode: '110100',
          }),
        ),
      ).toBe('Unknown Submarine (Long Towed Array)');
    });

    it('handles Exercise Joker/Faker and Simulation contexts accurately', () => {
      expect(
        describeSidc(
          buildSidc({
            context: '1',
            standardIdentity: '5',
            symbolSet: '01',
            entityCode: '000000',
          }),
        ),
      ).toBe('Joker Air Track (Exercise)');

      expect(
        describeSidc(
          buildSidc({
            context: '1',
            standardIdentity: '6',
            symbolSet: '10',
            entityCode: '000000',
          }),
        ),
      ).toBe('Faker Land Unit (Exercise)');

      expect(
        describeSidc(
          buildSidc({
            context: '2',
            standardIdentity: '6',
            symbolSet: '01',
            entityCode: '110200',
          }),
        ),
      ).toBe('Hostile Rotary Wing Aircraft (Simulation)');
    });

    it('includes Status, HQ/Task Force/Feint-Dummy, and Echelon/Mobility qualifiers cleanly', () => {
      expect(
        describeSidc(
          buildSidc({
            standardIdentity: '3',
            symbolSet: '10',
            status: '1',
            hqTaskForceDummy: '7',
            amplifier: '18',
            entityCode: '121102',
          }),
        ),
      ).toBe(
        'Friendly Mechanized Infantry Brigade Feint/Dummy Task Force HQ (Planned/Anticipated)',
      );

      expect(
        describeSidc(
          buildSidc({
            context: '2',
            standardIdentity: '6',
            symbolSet: '15',
            status: '4',
            amplifier: '35',
            entityCode: '110900',
          }),
        ),
      ).toBe('Hostile Howitzer (Towed, Destroyed, Simulation)');

      expect(
        describeSidc(
          buildSidc({
            standardIdentity: '3',
            symbolSet: '10',
            status: '2',
            entityCode: '180000',
          }),
        ),
      ).toBe('Friendly Named Headquarters (Fully Capable)');

      expect(
        describeSidc(
          buildSidc({
            standardIdentity: '3',
            symbolSet: '10',
            status: '5',
            entityCode: '163400',
          }),
        ),
      ).toBe('Friendly Supply Unit (Full to Capacity)');
    });

    it('falls back cleanly to "<Identity> <Symbol Set>" for unrecognized entity codes', () => {
      expect(
        describeSidc(
          buildSidc({
            standardIdentity: '2',
            symbolSet: '10',
            entityCode: '999999',
          }),
        ),
      ).toBe('Assumed Friendly Land Unit');

      expect(
        describeSidc(
          buildSidc({
            standardIdentity: '0',
            symbolSet: '30',
            entityCode: '888888',
          }),
        ),
      ).toBe('Pending Sea Surface Track');

      expect(
        describeSidc(
          buildSidc({
            standardIdentity: '3',
            symbolSet: '05',
            entityCode: '999999',
          }),
        ),
      ).toBe('Friendly Space Track');

      expect(
        describeSidc(
          buildSidc({
            standardIdentity: '3',
            symbolSet: '45',
            entityCode: '110100',
          }),
        ),
      ).toBe('Friendly Atmospheric Symbol');

      expect(getCoreEntityName('10', '999999')).toBeUndefined();
      expect(getCoreEntityName('05', '110100')).toBeUndefined();
      expect(getEntityName('05', '999999')).toBeUndefined();
    });

    it('produces concise canonical ARIA labels for extended Space (05), Activities (40), and Cyberspace (60) entities', () => {
      expect(
        describeSidc(
          buildSidc({
            standardIdentity: '3',
            symbolSet: '05',
            entityCode: '110100',
          }),
        ),
      ).toBe('Friendly Crewed Space Vehicle');

      expect(
        describeSidc(
          buildSidc({
            standardIdentity: '6',
            symbolSet: '40',
            entityCode: '110200',
          }),
        ),
      ).toBe('Hostile Bombing/IED Explosion');

      expect(
        describeSidc(
          buildSidc({
            standardIdentity: '3',
            symbolSet: '60',
            entityCode: '110100',
          }),
        ),
      ).toBe('Friendly Defensive Cyber Operations');

      expect(getEntityName('05', '110500')).toBe('Communication Satellite');
      expect(getEntityName('40', '120100')).toBe('Civil Disturbance/Riot');
      expect(getEntityName('60', '130300')).toBe('Critical Infrastructure/SCADA Node');
    });

    it('accepts a ParsedSidc directly and supports custom entityNameResolver', () => {
      const parsed = parseSidc('10031000009999990000');
      expect(parsed.ok).toBe(true);
      if (!parsed.ok) {
        return;
      }

      expect(describeSidc(parsed.value)).toBe('Friendly Land Unit');
      expect(
        describeSidc(parsed.value, {
          entityNameResolver: (set, code) =>
            set === '10' && code === '999999' ? 'Custom Recon' : undefined,
        }),
      ).toBe('Friendly Custom Recon Unit');

      // Empty or whitespace-only custom resolver strings fall back cleanly
      expect(
        describeSidc(parsed.value, {
          entityNameResolver: () => '',
        }),
      ).toBe('Friendly Land Unit');
      expect(
        describeSidc(parsed.value, {
          entityNameResolver: () => '   ',
        }),
      ).toBe('Friendly Land Unit');
      expect(
        describeSidc(buildSidc({ symbolSet: '10', entityCode: '121100' }), {
          entityNameResolver: () => '',
        }),
      ).toBe('Friendly Infantry Unit');
    });

    it('returns a safe fallback label for invalid strings or malformed objects without throwing', () => {
      expect(describeSidc('')).toBe('Unknown Tactical Symbol');
      expect(describeSidc('not-a-valid-sidc')).toBe('Unknown Tactical Symbol');
      expect(describeSidc('99999999999999999999')).toBe('Unknown Tactical Symbol');
      expect(describeSidc(null as unknown as string)).toBe('Unknown Tactical Symbol');
      expect(describeSidc({} as unknown as ParsedSidc)).toBe('Unknown Tactical Symbol');

      // Malformed ParsedSidc without valid `raw` is rejected consistently with renderSymbol
      const bogusParsed = {
        raw: 'not-a-valid-20-digit',
        context: '0',
        standardIdentity: '3',
        symbolSet: '10',
        status: '0',
        hqTaskForceDummy: '0',
        amplifier: '00',
        entityCode: '121100',
      } as unknown as ParsedSidc;
      expect(describeSidc(bogusParsed)).toBe('Unknown Tactical Symbol');
      expect(() => renderSymbol(bogusParsed)).toThrow(RangeError);
    });

    it('supports { sets, registry } options matching renderSymbol without falling back to unrelated sets', () => {
      const infantrySidc = buildSidc({
        standardIdentity: '3',
        symbolSet: '10',
        entityCode: '121100',
      });
      const airRotarySidc = buildSidc({
        standardIdentity: '6',
        symbolSet: '01',
        entityCode: '110200',
      });
      const customSidc = buildSidc({
        standardIdentity: '3',
        symbolSet: '10',
        entityCode: '999001',
      });

      const customSet: SymbolSetDefinition = {
        code: '10',
        id: 'custom-land',
        name: 'Custom Land',
        entities: {
          '999001': {
            code: '999001',
            name: 'Autonomous Recon',
            render: [],
          },
        },
      };

      // Scoped { sets: [landUnitSymbolSet] } resolves Land Unit and aligns with renderSymbol
      expect(describeSidc(infantrySidc, { sets: [landUnitSymbolSet] })).toBe(
        'Friendly Infantry Unit',
      );
      expect(describeSidc(infantrySidc, { sets: [landUnitSymbolSet] })).toBe(
        renderSymbol(infantrySidc, { sets: [landUnitSymbolSet] }).ariaLabel,
      );

      // Unregistered symbol set under scoped { sets } degrades to fallback noun (matching renderSymbol)
      expect(describeSidc(airRotarySidc, { sets: [landUnitSymbolSet] })).toBe('Hostile Air Track');
      expect(describeSidc(airRotarySidc, { sets: [landUnitSymbolSet] })).toBe(
        renderSymbol(airRotarySidc, { sets: [landUnitSymbolSet] }).ariaLabel,
      );

      // Pre-built registry and overlaid sets work identically to renderSymbol
      const registry = createSymbolRegistry([landUnitSymbolSet]);
      expect(describeSidc(infantrySidc, { registry })).toBe('Friendly Infantry Unit');
      expect(describeSidc(customSidc, { registry, sets: [customSet] })).toBe(
        'Friendly Autonomous Recon Unit',
      );
      expect(describeSidc(customSidc, { registry, sets: [customSet] })).toBe(
        renderSymbol(customSidc, { registry, sets: [customSet] }).ariaLabel,
      );

      // Explicit entityNameResolver takes precedence over registry/sets
      expect(
        describeSidc(infantrySidc, {
          sets: [landUnitSymbolSet],
          entityNameResolver: () => 'Override Recon',
        }),
      ).toBe('Friendly Override Recon Unit');

      // Empty sets array scopes strictly to empty registry (matching renderSymbol(..., { sets: [] }))
      expect(describeSidc(infantrySidc, { sets: [] })).toBe('Friendly Land Unit');
    });
  });
});
