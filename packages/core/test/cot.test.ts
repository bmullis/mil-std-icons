import { describe, expect, it } from 'vitest';
import {
  COT_AFFILIATION_LABELS,
  COT_AFFILIATIONS,
  COT_ATOM_SIDC_MAPPINGS,
  COT_BATTLE_DIMENSION_LABELS,
  COT_BATTLE_DIMENSIONS,
  COT_MODULE,
  COT_ROOT_CATEGORIES,
  COT_ROOT_LABELS,
  COT_TACTICAL_MARKERS,
  cotToSidc,
  createCotRenderer,
  getCotTacticalMarker,
  isCotAffiliation,
  isCotBattleDimension,
  isCotRootCategory,
  listCotTacticalMarkers,
  parseCotType,
  renderCotSymbol,
  sidcToCot,
} from '../src/cot.js';
import {
  buildSidc,
  CORE_SYMBOL_SETS,
  createSymbolRegistry,
  parseSidc,
  SIDC_AMPLIFIERS,
  SIDC_CONTEXTS,
  SIDC_STANDARD_IDENTITIES,
  SIDC_STATUSES,
  SIDC_SYMBOL_SETS,
  THEME_NAMES,
} from '../src/index.js';
import { computeMapLibreIconOffset } from '../src/maplibre.js';
import { airSymbolSet } from '../src/sets/air.js';
import { landUnitSymbolSet } from '../src/sets/land-unit.js';

/**
 * Strict XML well-formedness & XSS safety check for serialized SVG output.
 */
function assertWellFormedSafeSvgXml(svg: string): void {
  expect(svg.startsWith('<svg ')).toBe(true);
  expect(svg.endsWith('</svg>')).toBe(true);
  expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
  expect(svg).not.toMatch(/<script\b/i);
  expect(svg).not.toMatch(/<foreignObject\b/i);

  const tagStack: string[] = [];
  const tokenRe =
    /<(\/?)([a-zA-Z_][a-zA-Z0-9_.:-]*)((?:\s+[a-zA-Z_][a-zA-Z0-9_.:-]*="[^"]*")*)\s*(\/?)>|([^<]+)/g;
  let lastIndex = 0;

  for (const match of svg.matchAll(tokenRe)) {
    expect(match.index).toBe(lastIndex);
    lastIndex = match.index + match[0].length;

    const textSegment = match[5];
    if (textSegment !== undefined) {
      expect(textSegment).not.toContain('<');
      expect(textSegment).not.toContain('>');
      const withoutEntities = textSegment.replace(
        /&(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);/g,
        '',
      );
      expect(withoutEntities).not.toContain('&');
      continue;
    }

    const isClosing = match[1] === '/';
    const tagName = match[2];
    const attrsChunk = match[3] ?? '';
    const isSelfClosing = match[4] === '/';

    expect(tagName).toBeDefined();
    for (const attrMatch of attrsChunk.matchAll(/\s+([a-zA-Z_][a-zA-Z0-9_.:-]*)="([^"]*)"/g)) {
      const attrName = attrMatch[1] ?? '';
      const value = attrMatch[2] ?? '';
      expect(attrName.toLowerCase()).not.toMatch(/^on/);
      expect(attrName.toLowerCase()).not.toBe('style');
      expect(attrName.toLowerCase()).not.toBe('href');
      expect(value).not.toContain('<');
      const withoutEntities = value.replace(/&(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);/g, '');
      expect(withoutEntities).not.toContain('&');
    }

    if (isClosing) {
      expect(isSelfClosing).toBe(false);
      expect(tagStack.pop()).toBe(tagName);
    } else if (!isSelfClosing && tagName !== undefined) {
      tagStack.push(tagName);
    }
  }

  expect(lastIndex).toBe(svg.length);
  expect(tagStack).toEqual([]);
}

describe('parseCotType', () => {
  it('parses valid CoT Atom types across affiliations, battle dimensions, and function segments', () => {
    const infantry = parseCotType('a-f-G-U-C-I');
    expect(infantry).toEqual({
      ok: true,
      value: {
        kind: 'atom',
        raw: 'a-f-G-U-C-I',
        normalized: 'a-f-G-U-C-I',
        root: 'a',
        affiliation: 'f',
        battleDimension: 'G',
        functionSegments: ['U', 'C', 'I'],
        functionPath: 'U-C-I',
        segments: ['a', 'f', 'G', 'U', 'C', 'I'],
      },
    });

    const bareSea = parseCotType('a-n-S');
    expect(bareSea.ok).toBe(true);
    if (bareSea.ok && bareSea.value.kind === 'atom') {
      expect(bareSea.value.affiliation).toBe('n');
      expect(bareSea.value.battleDimension).toBe('S');
      expect(bareSea.value.functionSegments).toEqual([]);
      expect(bareSea.value.functionPath).toBe('');
    }

    // Preserves case of function segments while normalizing root/affiliation/dimension
    const sofUnit = parseCotType('a-f-G-U-C-I-s');
    expect(sofUnit.ok).toBe(true);
    if (sofUnit.ok && sofUnit.value.kind === 'atom') {
      expect(sofUnit.value.functionSegments).toEqual(['U', 'C', 'I', 's']);
      expect(sofUnit.value.functionPath).toBe('U-C-I-s');
    }

    for (const aff of COT_AFFILIATIONS) {
      expect(isCotAffiliation(aff)).toBe(true);
      expect(COT_AFFILIATION_LABELS[aff]).toBeTruthy();
      const parsed = parseCotType(`a-${aff}-G`);
      expect(parsed.ok).toBe(true);
    }

    for (const dim of COT_BATTLE_DIMENSIONS) {
      expect(isCotBattleDimension(dim)).toBe(true);
      expect(COT_BATTLE_DIMENSION_LABELS[dim]).toBeTruthy();
      const parsed = parseCotType(`a-f-${dim}`);
      expect(parsed.ok).toBe(true);
    }
  });

  it('parses valid non-atom CoT types (b-*, t-*, r-*, y-*, c-*)', () => {
    for (const root of COT_ROOT_CATEGORIES) {
      expect(isCotRootCategory(root)).toBe(true);
      expect(COT_ROOT_LABELS[root]).toBeTruthy();
    }

    const alert = parseCotType('b-a-o-tbl');
    expect(alert).toEqual({
      ok: true,
      value: {
        kind: 'non-atom',
        raw: 'b-a-o-tbl',
        normalized: 'b-a-o-tbl',
        root: 'b',
        segments: ['b', 'a', 'o', 'tbl'],
        subSegments: ['a', 'o', 'tbl'],
      },
    });

    const tasking = parseCotType('t-x-d-d');
    expect(tasking.ok).toBe(true);
    if (tasking.ok) {
      expect(tasking.value.kind).toBe('non-atom');
      expect(tasking.value.root).toBe('t');
    }

    const reply = parseCotType('r-u');
    expect(reply.ok).toBe(true);
    if (reply.ok) {
      expect(reply.value.kind).toBe('non-atom');
      expect(reply.value.root).toBe('r');
    }
  });

  it('rejects malformed, empty, non-string, and XSS inputs without throwing', () => {
    const invalidInputs: unknown[] = [
      '',
      'a',
      'a-f',
      'a-f-G-',
      '-a-f-G',
      'a--G',
      'not-a-cot',
      'z-f-G',
      'a-q-G',
      'a-f-Q',
      'b-a-o-tbl"><script>alert(1)</script>',
      'a-f-G U-C-I',
      null,
      undefined,
      42,
      {},
    ];

    for (const input of invalidInputs) {
      const result = parseCotType(input as string);
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.reason.length).toBeGreaterThan(0);
      }
    }
  });
});

describe('cotToSidc & sidcToCot bidirectional bridge', () => {
  it('maps all CoT affiliations including Exercise Joker (j) and Faker (k)', () => {
    const cases: readonly [string, string, string, string][] = [
      ['a-p-G', SIDC_CONTEXTS.REALITY, SIDC_STANDARD_IDENTITIES.PENDING, 'pending'],
      ['a-u-G', SIDC_CONTEXTS.REALITY, SIDC_STANDARD_IDENTITIES.UNKNOWN, 'unknown'],
      ['a-a-G', SIDC_CONTEXTS.REALITY, SIDC_STANDARD_IDENTITIES.ASSUMED_FRIEND, 'assumed-friend'],
      ['a-f-G', SIDC_CONTEXTS.REALITY, SIDC_STANDARD_IDENTITIES.FRIEND, 'friend'],
      ['a-n-G', SIDC_CONTEXTS.REALITY, SIDC_STANDARD_IDENTITIES.NEUTRAL, 'neutral'],
      ['a-s-G', SIDC_CONTEXTS.REALITY, SIDC_STANDARD_IDENTITIES.SUSPECT, 'suspect'],
      ['a-h-G', SIDC_CONTEXTS.REALITY, SIDC_STANDARD_IDENTITIES.HOSTILE, 'hostile'],
      ['a-j-A', SIDC_CONTEXTS.EXERCISE, SIDC_STANDARD_IDENTITIES.SUSPECT, 'joker'],
      ['a-k-G', SIDC_CONTEXTS.EXERCISE, SIDC_STANDARD_IDENTITIES.HOSTILE, 'faker'],
      ['a-d-G', SIDC_CONTEXTS.EXERCISE, SIDC_STANDARD_IDENTITIES.PENDING, 'pending'],
      ['a-g-G', SIDC_CONTEXTS.EXERCISE, SIDC_STANDARD_IDENTITIES.UNKNOWN, 'unknown'],
      ['a-o-G', SIDC_CONTEXTS.REALITY, SIDC_STANDARD_IDENTITIES.UNKNOWN, 'unknown'],
      ['a-x-G', SIDC_CONTEXTS.REALITY, SIDC_STANDARD_IDENTITIES.UNKNOWN, 'unknown'],
    ];

    for (const [cot, expectedContext, expectedIdentity, expectedEffective] of cases) {
      const res = cotToSidc(cot);
      expect(res.ok, `Expected ${cot} to convert cleanly`).toBe(true);
      if (res.ok) {
        expect(res.parsed.context).toBe(expectedContext);
        expect(res.parsed.standardIdentity).toBe(expectedIdentity);
        expect(res.parsed.effectiveIdentity).toBe(expectedEffective);
        expect(res.sidc).toHaveLength(20);
      }
    }
  });

  it('maps curated TAK/CoT atoms across all 7 Core Tactical Pack symbol sets', () => {
    const vectors: readonly [string, string, string, string?, string?][] = [
      // 01 Air
      ['a-h-A-M-F-Q', CORE_SYMBOL_SETS.AIR, '110300'],
      ['a-f-A-M-F', CORE_SYMBOL_SETS.AIR, '110100'],
      ['a-f-A-M-F-F', CORE_SYMBOL_SETS.AIR, '110104'],
      ['a-f-A-M-F-B', CORE_SYMBOL_SETS.AIR, '110103'],
      ['a-f-A-M-F-A', CORE_SYMBOL_SETS.AIR, '110102'],
      ['a-f-A-M-F-C', CORE_SYMBOL_SETS.AIR, '110107'],
      ['a-f-A-M-F-K', CORE_SYMBOL_SETS.AIR, '110109'],
      ['a-f-A-M-F-R', CORE_SYMBOL_SETS.AIR, '110111'],
      ['a-f-A-M-H', CORE_SYMBOL_SETS.AIR, '110200'],
      ['a-f-A-M-H-A', CORE_SYMBOL_SETS.AIR, '110200', '01'],
      ['a-f-A-M-H-U', CORE_SYMBOL_SETS.AIR, '110200', '07'],
      ['a-f-A-C-F', CORE_SYMBOL_SETS.AIR, '120100'],
      // 02 Air Missile
      ['a-h-A-W-M', CORE_SYMBOL_SETS.AIR_MISSILE, '110000'],
      ['a-h-A-W-M-C', CORE_SYMBOL_SETS.AIR_MISSILE, '110700'],
      // 10 Land Unit
      ['a-u-G', CORE_SYMBOL_SETS.LAND_UNIT, '000000'],
      ['a-f-G-U-C-I', CORE_SYMBOL_SETS.LAND_UNIT, '121100'],
      ['a-f-G-U-C-I-Z', CORE_SYMBOL_SETS.LAND_UNIT, '121102'],
      ['a-f-G-U-C-I-M', CORE_SYMBOL_SETS.LAND_UNIT, '121104'],
      ['a-f-G-U-C-I-A', CORE_SYMBOL_SETS.LAND_UNIT, '121100', undefined, '01'],
      ['a-f-G-U-C-A', CORE_SYMBOL_SETS.LAND_UNIT, '120500'],
      ['a-f-G-U-C-R', CORE_SYMBOL_SETS.LAND_UNIT, '121300'],
      ['a-f-G-U-C-F', CORE_SYMBOL_SETS.LAND_UNIT, '130300'],
      ['a-f-G-U-C-D', CORE_SYMBOL_SETS.LAND_UNIT, '130100'],
      ['a-f-G-U-C-E', CORE_SYMBOL_SETS.LAND_UNIT, '140700'],
      ['a-f-G-U-C-V', CORE_SYMBOL_SETS.LAND_UNIT, '120600'],
      ['a-f-G-U-U-S', CORE_SYMBOL_SETS.LAND_UNIT, '111000'],
      ['a-f-G-U-U-M', CORE_SYMBOL_SETS.LAND_UNIT, '150900'],
      ['a-f-G-U-S-M', CORE_SYMBOL_SETS.LAND_UNIT, '161300'],
      ['a-f-G-U-S-S', CORE_SYMBOL_SETS.LAND_UNIT, '163400'],
      ['a-f-G-U-U-L', CORE_SYMBOL_SETS.LAND_UNIT, '141200'],
      ['a-f-G-U-H', CORE_SYMBOL_SETS.LAND_UNIT, '180000'],
      ['a-f-G-U-C-I-s', CORE_SYMBOL_SETS.LAND_UNIT, '121800'],
      ['a-f-F', CORE_SYMBOL_SETS.LAND_UNIT, '121800'],
      // 15 Land Equipment
      ['a-f-G-E-V-A-T', CORE_SYMBOL_SETS.LAND_EQUIPMENT, '120200'],
      ['a-f-G-E-V-A-A', CORE_SYMBOL_SETS.LAND_EQUIPMENT, '120103'],
      ['a-f-G-E-V-U', CORE_SYMBOL_SETS.LAND_EQUIPMENT, '140100'],
      ['a-f-G-E-W-R', CORE_SYMBOL_SETS.LAND_EQUIPMENT, '110100'],
      ['a-f-G-E-W-H', CORE_SYMBOL_SETS.LAND_EQUIPMENT, '110900'],
      ['a-f-G-E-W-M', CORE_SYMBOL_SETS.LAND_EQUIPMENT, '111400'],
      ['a-f-G-E-S-R', CORE_SYMBOL_SETS.LAND_EQUIPMENT, '220300'],
      // 20 Land Installations
      ['a-f-G-I-M', CORE_SYMBOL_SETS.LAND_INSTALLATIONS, '120802'],
      ['a-f-G-I-A', CORE_SYMBOL_SETS.LAND_INSTALLATIONS, '121301'],
      ['a-f-G-I-H', CORE_SYMBOL_SETS.LAND_INSTALLATIONS, '120702'],
      ['a-f-G-I-C', CORE_SYMBOL_SETS.LAND_INSTALLATIONS, '121203'],
      ['a-f-G-I-P', CORE_SYMBOL_SETS.LAND_INSTALLATIONS, '120502'],
      ['a-f-G-I-B', CORE_SYMBOL_SETS.LAND_INSTALLATIONS, '121304'],
      ['a-f-G-I-U', CORE_SYMBOL_SETS.LAND_INSTALLATIONS, '111800'],
      // 30 Sea Surface
      ['a-n-S', CORE_SYMBOL_SETS.SEA_SURFACE, '000000'],
      ['a-f-S-C-L-C-V', CORE_SYMBOL_SETS.SEA_SURFACE, '120100'],
      ['a-f-S-C-L-D-D', CORE_SYMBOL_SETS.SEA_SURFACE, '120203'],
      ['a-f-S-C-L-F-F', CORE_SYMBOL_SETS.SEA_SURFACE, '120204'],
      ['a-f-S-C-L-B-B', CORE_SYMBOL_SETS.SEA_SURFACE, '120202'],
      ['a-f-S-C-L-C-G', CORE_SYMBOL_SETS.SEA_SURFACE, '120202'],
      ['a-f-S-X-M', CORE_SYMBOL_SETS.SEA_SURFACE, '140101'],
      ['a-f-S-X-F', CORE_SYMBOL_SETS.SEA_SURFACE, '140200'],
      ['a-f-S-P', CORE_SYMBOL_SETS.SEA_SURFACE, '120500'],
      ['a-f-S-A', CORE_SYMBOL_SETS.SEA_SURFACE, '120300'],
      // 35 Sea Subsurface
      ['a-h-U-S', CORE_SYMBOL_SETS.SEA_SUBSURFACE, '110100'],
      ['a-h-U-S-N', CORE_SYMBOL_SETS.SEA_SUBSURFACE, '110100', undefined, '01'],
      ['a-h-U-S-C', CORE_SYMBOL_SETS.SEA_SUBSURFACE, '110100', undefined, '02'],
      ['a-f-U-U', CORE_SYMBOL_SETS.SEA_SUBSURFACE, '110400'],
      ['a-h-U-W-M', CORE_SYMBOL_SETS.SEA_SUBSURFACE, '130200'],
      ['a-h-U-W-T', CORE_SYMBOL_SETS.SEA_SUBSURFACE, '130100'],
      ['a-f-U-N-D', CORE_SYMBOL_SETS.SEA_SUBSURFACE, '110500'],
    ];

    for (const [cot, symbolSet, entityCode, mod1, mod2] of vectors) {
      const res = cotToSidc(cot);
      expect(res.ok, `Expected ${cot} to map`).toBe(true);
      if (res.ok) {
        expect(res.exact, `Expected exact match for ${cot}`).toBe(true);
        expect(res.parsed.symbolSet).toBe(symbolSet);
        expect(res.parsed.entityCode).toBe(entityCode);
        if (mod1 !== undefined) expect(res.parsed.modifier1).toBe(mod1);
        if (mod2 !== undefined) expect(res.parsed.modifier2).toBe(mod2);
      }
    }
  });

  it('walks up the CoT hierarchy for unknown deep subtypes before falling back to root', () => {
    const deepMech = cotToSidc('a-f-G-U-C-I-Z-X-9');
    expect(deepMech.ok).toBe(true);
    if (deepMech.ok) {
      expect(deepMech.exact).toBe(false);
      expect(deepMech.matchedPrefix).toBe('a-f-G-U-C-I-Z');
      expect(deepMech.parsed.symbolSet).toBe(CORE_SYMBOL_SETS.LAND_UNIT);
      expect(deepMech.parsed.entityCode).toBe('121102');
    }

    const deepUnknownGround = cotToSidc('a-h-G-Q-Z-9');
    expect(deepUnknownGround.ok).toBe(true);
    if (deepUnknownGround.ok) {
      expect(deepUnknownGround.exact).toBe(false);
      expect(deepUnknownGround.matchedPrefix).toBe('a-h-G');
      expect(deepUnknownGround.parsed.symbolSet).toBe(CORE_SYMBOL_SETS.LAND_UNIT);
      expect(deepUnknownGround.parsed.entityCode).toBe('000000');
    }

    const deepMissile = cotToSidc('a-h-A-W-M-C-X-2');
    expect(deepMissile.ok).toBe(true);
    if (deepMissile.ok) {
      expect(deepMissile.exact).toBe(false);
      expect(deepMissile.matchedPrefix).toBe('a-h-A-W-M-C');
      expect(deepMissile.parsed.symbolSet).toBe(CORE_SYMBOL_SETS.AIR_MISSILE);
      expect(deepMissile.parsed.entityCode).toBe('110700');
    }
  });

  it('applies optional SIDC field overrides and rejects non-atom CoT strings cleanly', () => {
    const overridden = cotToSidc('a-f-G-U-C-I', {
      status: SIDC_STATUSES.PRESENT_DAMAGED,
      isHeadquarters: true,
      amplifier: SIDC_AMPLIFIERS.BATTALION_SQUADRON,
    });
    expect(overridden.ok).toBe(true);
    if (overridden.ok) {
      expect(overridden.parsed.status).toBe(SIDC_STATUSES.PRESENT_DAMAGED);
      expect(overridden.parsed.isHeadquarters).toBe(true);
      expect(overridden.parsed.amplifier).toBe(SIDC_AMPLIFIERS.BATTALION_SQUADRON);
    }

    const nonAtom = cotToSidc('b-a-o-tbl');
    expect(nonAtom.ok).toBe(false);

    const invalidOverride = cotToSidc('a-f-G-U-C-I', { amplifier: 'bad' });
    expect(invalidOverride.ok).toBe(false);
  });

  it('round-trips canonical CoT Atom types through cotToSidc <-> sidcToCot cleanly', () => {
    const canonicalCotTypes = COT_ATOM_SIDC_MAPPINGS.filter((m) => m.canonical !== false).map(
      (m) => `a-f-${m.path}`,
    );

    expect(canonicalCotTypes.length).toBeGreaterThan(80);

    for (const cot of canonicalCotTypes) {
      const toSidc = cotToSidc(cot);
      expect(toSidc.ok, `Forward conversion failed for ${cot}`).toBe(true);
      if (!toSidc.ok) continue;

      const backToCot = sidcToCot(toSidc.sidc);
      expect(backToCot.ok, `Reverse conversion failed for ${cot} (${toSidc.sidc})`).toBe(true);
      if (!backToCot.ok) continue;

      expect(backToCot.exact).toBe(true);
      expect(backToCot.cotType).toBe(cot);

      // Re-translating back to SIDC must yield the identical 20-digit code
      const reSidc = cotToSidc(backToCot.cotType);
      expect(reSidc.ok).toBe(true);
      if (reSidc.ok) {
        expect(reSidc.sidc).toBe(toSidc.sidc);
      }
    }
  });

  it('preserves Exercise Joker/Faker and degrades unmapped entities cleanly in sidcToCot', () => {
    const jokerSidc = buildSidc({
      context: SIDC_CONTEXTS.EXERCISE,
      standardIdentity: SIDC_STANDARD_IDENTITIES.SUSPECT,
      symbolSet: CORE_SYMBOL_SETS.AIR,
      entityCode: '110104',
    });
    const jokerCot = sidcToCot(jokerSidc);
    expect(jokerCot.ok).toBe(true);
    if (jokerCot.ok) {
      expect(jokerCot.cotType).toBe('a-j-A-M-F-F');
      expect(jokerCot.exact).toBe(true);
    }

    const fakerSidc = buildSidc({
      context: SIDC_CONTEXTS.EXERCISE,
      standardIdentity: SIDC_STANDARD_IDENTITIES.HOSTILE,
      symbolSet: CORE_SYMBOL_SETS.LAND_UNIT,
      entityCode: '121100',
    });
    const parsedFaker = parseSidc(fakerSidc);
    expect(parsedFaker.ok).toBe(true);
    if (parsedFaker.ok) {
      const fakerCot = sidcToCot(parsedFaker.value);
      expect(fakerCot.ok).toBe(true);
      if (fakerCot.ok) {
        expect(fakerCot.cotType).toBe('a-k-G-U-C-I');
        expect(fakerCot.exact).toBe(true);
      }
    }

    // Unmapped entity code falls back cleanly to symbol-set root with exact: false
    const unmappedSidc = buildSidc({
      standardIdentity: SIDC_STANDARD_IDENTITIES.HOSTILE,
      symbolSet: CORE_SYMBOL_SETS.LAND_EQUIPMENT,
      entityCode: '999999',
    });
    const unmappedCot = sidcToCot(unmappedSidc);
    expect(unmappedCot.ok).toBe(true);
    if (unmappedCot.ok) {
      expect(unmappedCot.cotType).toBe('a-h-G-E');
      expect(unmappedCot.exact).toBe(false);
    }

    // Invalid SIDC fails cleanly without throwing
    expect(sidcToCot('invalid').ok).toBe(false);
    expect(sidcToCot(null as unknown as string).ok).toBe(false);
  });
});

describe('CoT non-atom Tactical Markers & renderCotSymbol seam', () => {
  const requiredMarkerCodes = [
    'b-a-o-tbl',
    'b-a-o-can',
    'b-a-o-pan',
    'b-a-o-opn',
    'b-a-g',
    'b-m-p-w',
    'b-m-p-s-p-i',
    'b-m-p-s-m',
    'b-m-p-c',
    'b-m-p-t',
    'b-m-p-s-p-op',
    'b-r-f-h-c',
  ] as const;

  it('exposes typed non-atom tactical marker metadata catalog', () => {
    const listed = listCotTacticalMarkers();
    expect(listed.length).toBeGreaterThanOrEqual(requiredMarkerCodes.length);

    for (const code of requiredMarkerCodes) {
      expect(COT_TACTICAL_MARKERS[code]).toBeDefined();
      const meta = getCotTacticalMarker(code);
      expect(meta?.code).toBe(code);
      expect(meta?.name.length).toBeGreaterThan(0);
      expect(meta?.description.length).toBeGreaterThan(0);
    }

    expect(getCotTacticalMarker('B-A-O-TBL')?.code).toBe('b-a-o-tbl');
    expect(getCotTacticalMarker('b-z-z-z')).toBeUndefined();
  });

  it('renders all curated non-atom tactical markers across all 4 themes in resolved and css-vars modes', () => {
    for (const code of requiredMarkerCodes) {
      for (const theme of THEME_NAMES) {
        const resolved = renderCotSymbol(code, { theme, themeMode: 'resolved' });
        assertWellFormedSafeSvgXml(resolved.svg);
        expect(resolved.fallback).toBe(false);
        expect(resolved.markerCode).toBe(code);
        expect(resolved.cotType).toBe(code);
        expect(resolved.sidc).toBeUndefined();
        expect(resolved.parsed).toBeUndefined();
        expect(resolved.parsedCot?.kind).toBe('non-atom');
        expect(resolved.width).toBeGreaterThan(0);
        expect(resolved.height).toBeGreaterThan(0);
        expect(resolved.ariaLabel.length).toBeGreaterThan(0);
        expect(resolved.svg).not.toContain('var(');

        const cssVars = renderCotSymbol(code, { theme, themeMode: 'css-vars' });
        assertWellFormedSafeSvgXml(cssVars.svg);
        expect(cssVars.fallback).toBe(false);
        expect(cssVars.svg).toContain('--msi-');
        expect(cssVars.svg).toContain('var(--msi-');
      }
    }

    // Pin markers anchor near the bottom tip; centered markers anchor near the vertical midpoint
    const waypointPin = renderCotSymbol('b-m-p-w');
    expect(waypointPin.anchor.y).toBeGreaterThan(waypointPin.height * 0.75);

    const alertBeacon = renderCotSymbol('b-a-o-tbl');
    expect(Math.abs(alertBeacon.anchor.y - alertBeacon.height / 2)).toBeLessThan(2);
  });

  it('renders representative atom CoT types out of the box across all 4 themes and both modes', () => {
    const atomTypes = [
      'a-f-G-U-C-I',
      'a-h-A-M-F-Q',
      'a-n-S',
      'a-u-G',
      'a-f-G-E-V-A-T',
      'a-f-G-I-A',
      'a-h-U-S',
      'a-h-A-W-M',
    ] as const;

    for (const cotType of atomTypes) {
      for (const theme of THEME_NAMES) {
        const resolved = renderCotSymbol(cotType, { theme, themeMode: 'resolved' });
        assertWellFormedSafeSvgXml(resolved.svg);
        expect(resolved.cotType).toBe(cotType);
        expect(resolved.sidc).toHaveLength(20);
        expect(resolved.parsed).toBeDefined();
        expect(resolved.parsedCot?.kind).toBe('atom');
        expect(resolved.markerCode).toBeUndefined();
        expect(resolved.svg).not.toContain('var(');

        const cssVars = renderCotSymbol(cotType, { theme, themeMode: 'css-vars' });
        assertWellFormedSafeSvgXml(cssVars.svg);
        expect(cssVars.svg).toContain('--msi-');
      }
    }

    // Mapped entities render with fallback: false; bare dimension roots render frame-only fallback: true
    expect(renderCotSymbol('a-f-G-U-C-I').fallback).toBe(false);
    expect(renderCotSymbol('a-h-A-M-F-Q').fallback).toBe(false);
    expect(renderCotSymbol('a-f-G-U-C-I-Z-X').fallback).toBe(false);
    expect(renderCotSymbol('a-u-G').fallback).toBe(true);
    expect(renderCotSymbol('a-n-S').fallback).toBe(true);
  });

  it('allows passing custom sets for tree-shaken atom rendering', () => {
    const infantryWithLandOnly = renderCotSymbol('a-f-G-U-C-I', {
      sets: [landUnitSymbolSet],
    });
    expect(infantryWithLandOnly.fallback).toBe(false);
    assertWellFormedSafeSvgXml(infantryWithLandOnly.svg);

    // Air icon degrades to frame-only fallback when only landUnitSymbolSet is provided
    const droneWithLandOnly = renderCotSymbol('a-h-A-M-F-Q', {
      sets: [landUnitSymbolSet],
    });
    expect(droneWithLandOnly.fallback).toBe(true);
    assertWellFormedSafeSvgXml(droneWithLandOnly.svg);
  });

  it('walks up non-atom marker subtypes cleanly and falls back gracefully on unknown/malformed/XSS inputs without throwing', () => {
    // Subtype walks up to b-m-p-w
    const gotoWaypoint = renderCotSymbol('b-m-p-w-GOTO');
    expect(gotoWaypoint.fallback).toBe(false);
    expect(gotoWaypoint.markerCode).toBe('b-m-p-w');
    assertWellFormedSafeSvgXml(gotoWaypoint.svg);

    const maliciousAndUnknownInputs: unknown[] = [
      '',
      'not-a-cot',
      'b-z-z-z',
      't-x-d-d',
      'b-a-o-tbl"><script>alert(1)</script>',
      'a-f-G"><img src=x onerror=alert(1)>',
      null,
      undefined,
    ];

    for (const badInput of maliciousAndUnknownInputs) {
      const rendered = renderCotSymbol(badInput as string);
      assertWellFormedSafeSvgXml(rendered.svg);
      expect(rendered.fallback).toBe(true);
      expect(rendered.width).toBeGreaterThan(0);
      expect(rendered.height).toBeGreaterThan(0);
      expect(rendered.ariaLabel.length).toBeGreaterThan(0);
      expect(rendered.svg).not.toContain('<script');
      expect(rendered.svg).not.toContain('onerror=');
    }

    // Custom ariaLabel with XML special characters is strictly escaped
    const xssLabel = renderCotSymbol('b-a-o-tbl', {
      ariaLabel: 'Alert <script>"&\'</script>',
    });
    assertWellFormedSafeSvgXml(xssLabel.svg);
    expect(xssLabel.svg).toContain('&lt;script&gt;');
    expect(xssLabel.svg).not.toContain('<script>');
  });

  it('supports size, fill, frame, halo, opticalSizing, detail, and sidcOptions overrides on renderCotSymbol', () => {
    // Linear proportional scaling when opticalSizing: false
    const smallLinear = renderCotSymbol('b-a-o-tbl', {
      size: 32,
      halo: true,
      opticalSizing: false,
    });
    const largeLinear = renderCotSymbol('b-a-o-tbl', {
      size: 128,
      halo: true,
      opticalSizing: false,
    });
    assertWellFormedSafeSvgXml(smallLinear.svg);
    assertWellFormedSafeSvgXml(largeLinear.svg);
    expect(largeLinear.width).toBeCloseTo(smallLinear.width * 4, 1);
    expect(largeLinear.height).toBeCloseTo(smallLinear.height * 4, 1);
    expect(smallLinear.svg).toContain('data-layer="marker-halo"');

    // Default opticalSizing: true boosts small non-atom marker strokes & halos cleanly and converges at 64px+
    const alert20Optical = renderCotSymbol('b-a-o-tbl', { size: 20, theme: 'low-light' });
    const alert20Linear = renderCotSymbol('b-a-o-tbl', {
      size: 20,
      theme: 'low-light',
      opticalSizing: false,
    });
    const alert64Optical = renderCotSymbol('b-a-o-tbl', { size: 64, theme: 'low-light' });
    const alert64Linear = renderCotSymbol('b-a-o-tbl', {
      size: 64,
      theme: 'low-light',
      opticalSizing: false,
    });
    assertWellFormedSafeSvgXml(alert20Optical.svg);
    expect(alert20Optical.svg).toContain('stroke-width="10.14"');
    expect(alert20Linear.svg).toContain('stroke-width="4"');
    expect(alert20Optical.viewBox.width).toBeGreaterThan(alert20Linear.viewBox.width);
    expect(alert64Optical.svg).toBe(alert64Linear.svg);

    // Checkpoint 'CP' non-atom marker scales typography optically below 36px
    const cp24Optical = renderCotSymbol('b-m-p-c', { size: 24 });
    const cp24Linear = renderCotSymbol('b-m-p-c', { size: 24, opticalSizing: false });
    expect(cp24Optical.svg).toContain('font-weight="800"');
    expect(cp24Linear.svg).toContain('font-weight="700"');

    const outlineOnly = renderCotSymbol('b-m-p-w', { fill: false, halo: false });
    assertWellFormedSafeSvgXml(outlineOnly.svg);
    expect(outlineOnly.svg).not.toContain('data-layer="marker-halo"');
    expect(outlineOnly.anchor.x).toBeGreaterThanOrEqual(0);
    expect(outlineOnly.anchor.x).toBeLessThanOrEqual(outlineOnly.width);
    expect(outlineOnly.anchor.y).toBeGreaterThanOrEqual(0);
    expect(outlineOnly.anchor.y).toBeLessThanOrEqual(outlineOnly.height);

    // Atom CoT forwards opticalSizing and detail while preserving full ARIA label
    const hqBattalionFull = renderCotSymbol('a-f-G-U-C-I', {
      size: 20,
      detail: 'full',
      sidcOptions: {
        isHeadquarters: true,
        isTaskForce: true,
        amplifier: SIDC_AMPLIFIERS.BATTALION_SQUADRON,
        modifier2: '01',
      },
    });
    const hqBattalionAuto = renderCotSymbol('a-f-G-U-C-I', {
      size: 20,
      detail: 'auto',
      sidcOptions: {
        isHeadquarters: true,
        isTaskForce: true,
        amplifier: SIDC_AMPLIFIERS.BATTALION_SQUADRON,
        modifier2: '01',
      },
    });
    assertWellFormedSafeSvgXml(hqBattalionFull.svg);
    assertWellFormedSafeSvgXml(hqBattalionAuto.svg);
    expect(hqBattalionFull.fallback).toBe(false);
    expect(hqBattalionFull.parsed?.isHeadquarters).toBe(true);
    expect(hqBattalionFull.parsed?.amplifier).toBe(SIDC_AMPLIFIERS.BATTALION_SQUADRON);
    expect(hqBattalionFull.svg).toContain('data-layer="modifier-2"');
    expect(hqBattalionFull.svg).toContain('data-layer="task-force-bracket"');
    expect(hqBattalionAuto.svg).not.toContain('data-layer="modifier-2"');
    expect(hqBattalionAuto.svg).not.toContain('data-layer="task-force-bracket"');
    expect(hqBattalionAuto.svg).toContain('data-layer="hq-staff"');
    expect(hqBattalionAuto.ariaLabel).toBe(hqBattalionFull.ariaLabel);
  });

  it('keeps COT_MODULE export intact', () => {
    expect(COT_MODULE).toBe('@mil-std-icons/core/cot');
  });
});

describe('Extended v0.2 CoT Bridge — Space (05), Control Measures (25), Activities (40), Cyberspace (60) (Ticket 014)', () => {
  it('maps and round-trips Space (a-*-P-*), Control Measures (a-*-G-G-*), Activities (a-*-O-*), and Cyberspace (a-*-C-* & a-*-G-U-C-Y-*)', () => {
    const vectors: readonly [string, string, string, string?][] = [
      // 05 Space
      ['a-f-P-M', SIDC_SYMBOL_SETS.SPACE, '110000'],
      ['a-f-P-V', SIDC_SYMBOL_SETS.SPACE, '110100'],
      ['a-f-P-S', SIDC_SYMBOL_SETS.SPACE, '110200'],
      ['a-f-P-M-S', SIDC_SYMBOL_SETS.SPACE, '110200', 'a-f-P-S'],
      ['a-f-P-T', SIDC_SYMBOL_SETS.SPACE, '110300'],
      ['a-f-P-L', SIDC_SYMBOL_SETS.SPACE, '110400'],
      ['a-f-P-M-C', SIDC_SYMBOL_SETS.SPACE, '110500'],
      ['a-f-P-M-R', SIDC_SYMBOL_SETS.SPACE, '110600'],
      ['a-f-P-M-N', SIDC_SYMBOL_SETS.SPACE, '110700'],
      ['a-f-P-M-W', SIDC_SYMBOL_SETS.SPACE, '110800'],
      ['a-f-P-M-E', SIDC_SYMBOL_SETS.SPACE, '110900'],
      ['a-h-P-M-A', SIDC_SYMBOL_SETS.SPACE, '111000'],
      ['a-h-P-R', SIDC_SYMBOL_SETS.SPACE, '111100'],
      ['a-f-P-O', SIDC_SYMBOL_SETS.SPACE, '111200'],
      ['a-f-P-P', SIDC_SYMBOL_SETS.SPACE, '111300'],
      ['a-n-P-C', SIDC_SYMBOL_SETS.SPACE, '120000'],
      ['a-n-P-C-S', SIDC_SYMBOL_SETS.SPACE, '120200'],
      ['a-u-P-D', SIDC_SYMBOL_SETS.SPACE, '130000'],

      // 25 Point Control Measures
      ['a-f-G-G-G-P-P-K', SIDC_SYMBOL_SETS.CONTROL_MEASURE, '130300'],
      ['a-f-G-G-G-P-P-C', SIDC_SYMBOL_SETS.CONTROL_MEASURE, '130400'],
      ['a-f-G-G-G-P-P-O', SIDC_SYMBOL_SETS.CONTROL_MEASURE, '130500'],
      ['a-f-G-G-G-P-P-D', SIDC_SYMBOL_SETS.CONTROL_MEASURE, '130600'],
      ['a-f-G-G-G-P-P-L', SIDC_SYMBOL_SETS.CONTROL_MEASURE, '131000'],
      ['a-f-G-G-G-P-P-P', SIDC_SYMBOL_SETS.CONTROL_MEASURE, '131100'],
      ['a-f-G-G-G-P-P-R', SIDC_SYMBOL_SETS.CONTROL_MEASURE, '131300'],
      ['a-f-G-G-G-P-P-E', SIDC_SYMBOL_SETS.CONTROL_MEASURE, '131400'],
      ['a-f-G-G-G-P-P-S', SIDC_SYMBOL_SETS.CONTROL_MEASURE, '131500'],
      ['a-f-G-G-G-P-P-W', SIDC_SYMBOL_SETS.CONTROL_MEASURE, '131700'],
      ['a-f-G-G-G-P-D', SIDC_SYMBOL_SETS.CONTROL_MEASURE, '160300'],
      ['a-f-G-G-G-P-O', SIDC_SYMBOL_SETS.CONTROL_MEASURE, '160100'],
      ['a-f-G-G-G-P-O-C', SIDC_SYMBOL_SETS.CONTROL_MEASURE, '160200'],
      ['a-f-G-G-G-P-O-S', SIDC_SYMBOL_SETS.CONTROL_MEASURE, '160203'],
      ['a-f-G-G-G-P-W-A', SIDC_SYMBOL_SETS.CONTROL_MEASURE, '180100'],
      ['a-f-G-G-G-P-W-D', SIDC_SYMBOL_SETS.CONTROL_MEASURE, '180400'],
      ['a-f-G-G-G-P-D-Z', SIDC_SYMBOL_SETS.CONTROL_MEASURE, '200100'],
      ['a-f-G-G-G-P-L-Z', SIDC_SYMBOL_SETS.CONTROL_MEASURE, '200300'],
      ['a-f-G-G-G-P-P-Z', SIDC_SYMBOL_SETS.CONTROL_MEASURE, '200400'],
      ['a-h-G-G-F-P-T-S', SIDC_SYMBOL_SETS.CONTROL_MEASURE, '240600'],
      ['a-h-G-F-P-T-S', SIDC_SYMBOL_SETS.CONTROL_MEASURE, '240600', 'a-h-G-G-F-P-T-S'],
      ['a-h-G-G-F-P-T-N', SIDC_SYMBOL_SETS.CONTROL_MEASURE, '240601'],
      ['a-f-G-G-F-P-T-R', SIDC_SYMBOL_SETS.CONTROL_MEASURE, '240602'],
      ['a-f-G-G-G-P-F', SIDC_SYMBOL_SETS.CONTROL_MEASURE, '240602', 'a-f-G-G-F-P-T-R'],
      ['a-f-G-G-F-P-T-A', SIDC_SYMBOL_SETS.CONTROL_MEASURE, '240603'],
      ['a-h-G-G-M-O-B', SIDC_SYMBOL_SETS.CONTROL_MEASURE, '270100'],
      ['a-h-G-G-M-O-M', SIDC_SYMBOL_SETS.CONTROL_MEASURE, '270500'],
      ['a-h-G-G-M-O-G-B', SIDC_SYMBOL_SETS.CONTROL_MEASURE, '270600'],
      ['a-f-G-G-M-B-C', SIDC_SYMBOL_SETS.CONTROL_MEASURE, '270900'],
      ['a-h-G-G-M-N-E', SIDC_SYMBOL_SETS.CONTROL_MEASURE, '271700'],
      ['a-h-G-G-T-A', SIDC_SYMBOL_SETS.CONTROL_MEASURE, '280100'],
      ['a-f-G-G-S-P-X', SIDC_SYMBOL_SETS.CONTROL_MEASURE, '320100'],
      ['a-f-G-G-S-P-Y', SIDC_SYMBOL_SETS.CONTROL_MEASURE, '320300'],
      ['a-f-G-S-P-Y', SIDC_SYMBOL_SETS.CONTROL_MEASURE, '320300', 'a-f-G-G-S-P-Y'],
      ['a-f-G-G-S-P-D', SIDC_SYMBOL_SETS.CONTROL_MEASURE, '320500'],
      ['a-f-G-G-S-P-S', SIDC_SYMBOL_SETS.CONTROL_MEASURE, '321400'],
      ['a-f-G-G-S-P-S-E', SIDC_SYMBOL_SETS.CONTROL_MEASURE, '321500'],
      ['a-f-G-G-S-P-F', SIDC_SYMBOL_SETS.CONTROL_MEASURE, '321600'],

      // 40 Activities
      ['a-h-O-V', SIDC_SYMBOL_SETS.ACTIVITY, '110000'],
      ['a-n-O-O-R', SIDC_SYMBOL_SETS.ACTIVITY, '110101'],
      ['a-h-O-V-A', SIDC_SYMBOL_SETS.ACTIVITY, '110102'],
      ['a-h-O-V-M', SIDC_SYMBOL_SETS.ACTIVITY, '110103'],
      ['a-h-O-V-B', SIDC_SYMBOL_SETS.ACTIVITY, '110200'],
      ['a-h-O-V-B-I', SIDC_SYMBOL_SETS.ACTIVITY, '110200', 'a-h-O-V-B'],
      ['a-h-O-V-S', SIDC_SYMBOL_SETS.ACTIVITY, '110500'],
      ['a-h-O-V-P', SIDC_SYMBOL_SETS.ACTIVITY, '110600'],
      ['a-h-O-O-K', SIDC_SYMBOL_SETS.ACTIVITY, '110800'],
      ['a-h-O-O-H', SIDC_SYMBOL_SETS.ACTIVITY, '110900'],
      ['a-h-O-O-L', SIDC_SYMBOL_SETS.ACTIVITY, '111000'],
      ['a-h-O-O-P', SIDC_SYMBOL_SETS.ACTIVITY, '111100'],
      ['a-h-O-O-S', SIDC_SYMBOL_SETS.ACTIVITY, '111200'],
      ['a-h-O-O-N', SIDC_SYMBOL_SETS.ACTIVITY, '111300'],
      ['a-h-O-O-B', SIDC_SYMBOL_SETS.ACTIVITY, '111400'],
      ['a-h-O-O', SIDC_SYMBOL_SETS.ACTIVITY, '120000'],
      ['a-h-O-O-D-R', SIDC_SYMBOL_SETS.ACTIVITY, '120100'],
      ['a-n-O-O-D', SIDC_SYMBOL_SETS.ACTIVITY, '120200'],
      ['a-f-O-O-F', SIDC_SYMBOL_SETS.ACTIVITY, '120300'],

      // 60 Cyberspace
      ['a-f-C-O', SIDC_SYMBOL_SETS.CYBERSPACE, '110000'],
      ['a-f-G-U-C-Y', SIDC_SYMBOL_SETS.CYBERSPACE, '110000', 'a-f-C-O'],
      ['a-f-C-O-D', SIDC_SYMBOL_SETS.CYBERSPACE, '110100'],
      ['a-f-G-U-C-Y-D', SIDC_SYMBOL_SETS.CYBERSPACE, '110100', 'a-f-C-O-D'],
      ['a-h-C-O-O', SIDC_SYMBOL_SETS.CYBERSPACE, '110200'],
      ['a-f-C-O-C', SIDC_SYMBOL_SETS.CYBERSPACE, '110300'],
      ['a-h-C-T-A', SIDC_SYMBOL_SETS.CYBERSPACE, '120100'],
      ['a-h-C-T', SIDC_SYMBOL_SETS.CYBERSPACE, '120100', 'a-h-C-T-A'],
      ['a-h-C-T-M', SIDC_SYMBOL_SETS.CYBERSPACE, '120200'],
      ['a-h-C-T-B', SIDC_SYMBOL_SETS.CYBERSPACE, '120300'],
      ['a-h-C-T-P', SIDC_SYMBOL_SETS.CYBERSPACE, '120400'],
      ['a-h-C-T-D', SIDC_SYMBOL_SETS.CYBERSPACE, '120500'],
      ['a-h-C-T-X', SIDC_SYMBOL_SETS.CYBERSPACE, '120600'],
      ['a-h-C-I-S', SIDC_SYMBOL_SETS.CYBERSPACE, '130100'],
      ['a-f-C-I-F', SIDC_SYMBOL_SETS.CYBERSPACE, '130200'],
      ['a-f-C-I-I', SIDC_SYMBOL_SETS.CYBERSPACE, '130300'],
      ['a-f-C-I-W', SIDC_SYMBOL_SETS.CYBERSPACE, '130400'],
    ];

    for (const [cot, symbolSet, entityCode, expectedCanonical] of vectors) {
      const forward = cotToSidc(cot);
      expect(forward.ok, `Expected ${cot} to convert`).toBe(true);
      if (!forward.ok) continue;

      expect(forward.exact, `Expected exact match for ${cot}`).toBe(true);
      expect(forward.parsed.symbolSet).toBe(symbolSet);
      expect(forward.parsed.entityCode).toBe(entityCode);

      const reverse = sidcToCot(forward.sidc);
      expect(reverse.ok, `Expected reverse conversion for ${cot}`).toBe(true);
      if (!reverse.ok) continue;

      expect(reverse.exact).toBe(true);
      expect(reverse.cotType).toBe(expectedCanonical ?? cot);
    }
  });

  it('walks up extended CoT hierarchies and falls back to symbol-set roots cleanly in sidcToCot', () => {
    // Unknown deep Control Measure degrades to Control Measure root G-G (25), not Land Unit (10)
    const unknownCm = cotToSidc('a-f-G-G-G-P-Z-9');
    expect(unknownCm.ok).toBe(true);
    if (unknownCm.ok) {
      expect(unknownCm.exact).toBe(false);
      expect(unknownCm.matchedPrefix).toBe('a-f-G-G');
      expect(unknownCm.parsed.symbolSet).toBe(SIDC_SYMBOL_SETS.CONTROL_MEASURE);
      expect(unknownCm.parsed.entityCode).toBe('000000');
    }

    // Unknown deep Cyber threat degrades to Threat Actor C-T
    const unknownCyberThreat = cotToSidc('a-h-C-T-Z-9');
    expect(unknownCyberThreat.ok).toBe(true);
    if (unknownCyberThreat.ok) {
      expect(unknownCyberThreat.exact).toBe(false);
      expect(unknownCyberThreat.matchedPrefix).toBe('a-h-C-T');
      expect(unknownCyberThreat.parsed.symbolSet).toBe(SIDC_SYMBOL_SETS.CYBERSPACE);
      expect(unknownCyberThreat.parsed.entityCode).toBe('120100');
    }

    // Unmapped entity codes in sets 05, 25, 40, 60 degrade to P, G-G, O, C in sidcToCot
    const unmappedCases: readonly [string, string][] = [
      [SIDC_SYMBOL_SETS.SPACE, 'a-f-P'],
      [SIDC_SYMBOL_SETS.CONTROL_MEASURE, 'a-f-G-G'],
      [SIDC_SYMBOL_SETS.ACTIVITY, 'a-f-O'],
      [SIDC_SYMBOL_SETS.CYBERSPACE, 'a-f-C'],
    ];
    for (const [symbolSet, expectedCot] of unmappedCases) {
      const sidc = buildSidc({
        symbolSet: symbolSet as (typeof SIDC_SYMBOL_SETS)[keyof typeof SIDC_SYMBOL_SETS],
        entityCode: '999999',
      });
      const res = sidcToCot(sidc);
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.cotType).toBe(expectedCot);
        expect(res.exact).toBe(false);
      }
    }
  });

  it('renders Space, Control Measures, Activities, and Cyberspace CoT atoms out of the box via renderCotSymbol without regressing b-m-p-* markers', () => {
    const extendedAtoms = [
      { cot: 'a-f-P-S', expectedLayer: 'space-cap' },
      { cot: 'a-f-G-G-G-P-P-K', unframed: true, anchorKind: 'bottom-tip' as const },
      { cot: 'a-f-G-G-F-P-T-R', unframed: true, anchorKind: 'center' as const },
      { cot: 'a-h-O-V-B', expectedLayer: 'activity-corner' },
      { cot: 'a-f-C-O-D', expectedLayer: 'frame-group' },
    ];

    for (const item of extendedAtoms) {
      for (const theme of THEME_NAMES) {
        const res = renderCotSymbol(item.cot, { theme, size: 64 });
        assertWellFormedSafeSvgXml(res.svg);
        expect(res.fallback, `${item.cot} (${theme})`).toBe(false);
        expect(res.sidc).toHaveLength(20);
        expect(res.parsedCot?.kind).toBe('atom');

        if (item.expectedLayer !== undefined) {
          expect(res.svg, `${item.cot} (${theme})`).toContain(`data-layer="${item.expectedLayer}"`);
        }
        if (item.unframed) {
          expect(res.svg, `${item.cot} (${theme})`).not.toContain('data-layer="frame-group"');
          const [dx, dy] = computeMapLibreIconOffset(res.width, res.height, res.anchor);
          expect(Math.abs(dx)).toBeLessThanOrEqual(0.05);
          if (item.anchorKind === 'bottom-tip') {
            expect(dy).toBeCloseTo(-22, 1);
          } else {
            expect([dx, dy]).toEqual([0, 0]);
          }
        }
      }
    }

    // Bare roots still gracefully degrade with fallback: true
    expect(renderCotSymbol('a-f-P').fallback).toBe(true);
    expect(renderCotSymbol('a-f-G-G').fallback).toBe(true);
    expect(renderCotSymbol('a-h-O').fallback).toBe(true);
    expect(renderCotSymbol('a-f-C').fallback).toBe(true);

    // Existing non-atom b-m-p-* tactical markers stay completely unaffected
    const nonAtomCheckpoint = renderCotSymbol('b-m-p-c');
    expect(nonAtomCheckpoint.fallback).toBe(false);
    expect(nonAtomCheckpoint.markerCode).toBe('b-m-p-c');
    expect(nonAtomCheckpoint.sidc).toBeUndefined();
    const nonAtomWaypoint = renderCotSymbol('b-m-p-w');
    expect(nonAtomWaypoint.fallback).toBe(false);
    expect(nonAtomWaypoint.markerCode).toBe('b-m-p-w');
  });
});

describe('createCotRenderer scoped tree-shakeable factory', () => {
  it('scopes atom rendering to explicit sets while still rendering all curated non-atom markers', () => {
    const landCot = createCotRenderer({
      sets: [landUnitSymbolSet],
      theme: 'low-light',
      size: 48,
    });

    const infantry = landCot.renderCotSymbol('a-f-G-U-C-I');
    assertWellFormedSafeSvgXml(infantry.svg);
    expect(infantry.fallback).toBe(false);
    expect(infantry.sidc).toBe('10031000001211000000');
    expect(infantry.svg).toContain('data-theme="low-light"');
    expect(infantry.svg).toContain('data-entity="121100"');

    // Air atom degrades to frame-only fallback because only landUnitSymbolSet is bound
    const hostileUav = landCot.renderCotSymbol('a-h-A-M-F-Q');
    assertWellFormedSafeSvgXml(hostileUav.svg);
    expect(hostileUav.fallback).toBe(true);
    expect(hostileUav.sidc).toBe('10060100001103000000');

    // Non-atom tactical markers render cleanly with bound default theme/size
    const alert = landCot.renderCotSymbol('b-a-o-tbl');
    assertWellFormedSafeSvgXml(alert.svg);
    expect(alert.fallback).toBe(false);
    expect(alert.markerCode).toBe('b-a-o-tbl');
    expect(alert.svg).toContain('data-theme="low-light"');
  });

  it('supports pre-built IconRegistry and per-call option, set, registry, and sidcOptions overrides', () => {
    const airRegistry = createSymbolRegistry([airSymbolSet]);
    const renderer = createCotRenderer({
      registry: airRegistry,
      theme: 'standard',
      size: 64,
      sidcOptions: {
        status: SIDC_STATUSES.PRESENT_DAMAGED,
        isHeadquarters: true,
      },
    });

    // Bound airRegistry resolves Air atoms but falls back on Land Unit atoms
    const drone = renderer.renderCotSymbol('a-h-A-M-F-Q');
    expect(drone.fallback).toBe(false);
    expect(drone.parsed?.status).toBe(SIDC_STATUSES.PRESENT_DAMAGED);
    expect(drone.parsed?.isHeadquarters).toBe(true);

    const landFallback = renderer.renderCotSymbol('a-f-G-U-C-I');
    expect(landFallback.fallback).toBe(true);

    // Per-call sets overlay composes onto the bound registry and shallow-merges sidcOptions
    const landWithOverlay = renderer.renderCotSymbol('a-f-G-U-C-I', {
      theme: 'high-contrast',
      sets: [landUnitSymbolSet],
      sidcOptions: {
        amplifier: SIDC_AMPLIFIERS.BATTALION_SQUADRON,
      },
    });
    assertWellFormedSafeSvgXml(landWithOverlay.svg);
    expect(landWithOverlay.fallback).toBe(false);
    expect(landWithOverlay.svg).toContain('data-theme="high-contrast"');
    expect(landWithOverlay.parsed?.status).toBe(SIDC_STATUSES.PRESENT_DAMAGED);
    expect(landWithOverlay.parsed?.isHeadquarters).toBe(true);
    expect(landWithOverlay.parsed?.amplifier).toBe(SIDC_AMPLIFIERS.BATTALION_SQUADRON);

    // Per-call registry replaces the bound registry cleanly
    const landOnlyRegistry = createSymbolRegistry([landUnitSymbolSet]);
    const replacedAir = renderer.renderCotSymbol('a-h-A-M-F-Q', {
      registry: landOnlyRegistry,
      sidcOptions: {
        status: SIDC_STATUSES.PRESENT,
      },
    });
    expect(replacedAir.fallback).toBe(true);
    expect(replacedAir.parsed?.status).toBe(SIDC_STATUSES.PRESENT);
    expect(replacedAir.parsed?.isHeadquarters).toBe(true);
  });

  it('renders frame-only atom fallbacks and safe malformed fallbacks when created with no sets or registry', () => {
    const bareCot = createCotRenderer();

    const atom = bareCot.renderCotSymbol('a-f-G-U-C-I');
    assertWellFormedSafeSvgXml(atom.svg);
    expect(atom.fallback).toBe(true);
    expect(atom.sidc).toBe('10031000001211000000');

    const waypoint = bareCot.renderCotSymbol('b-m-p-w');
    assertWellFormedSafeSvgXml(waypoint.svg);
    expect(waypoint.fallback).toBe(false);
    expect(waypoint.markerCode).toBe('b-m-p-w');

    const xss = bareCot.renderCotSymbol('b-a-o-<script>alert(1)</script>');
    assertWellFormedSafeSvgXml(xss.svg);
    expect(xss.fallback).toBe(true);
    expect(xss.svg).not.toContain('<script');
  });

  it('validates idPrefix, size, opticalSizing, and detail consistently on non-atom markers via the shared render envelope', () => {
    expect(() => renderCotSymbol('b-a-o-tbl', { idPrefix: 'bad id' })).toThrow(RangeError);
    expect(() => renderCotSymbol('b-a-o-tbl', { idPrefix: 'a" onclick="alert(1)' })).toThrow(
      RangeError,
    );
    expect(() => renderCotSymbol('b-a-o-tbl', { size: 0 })).toThrow(RangeError);
    expect(() =>
      renderCotSymbol('b-a-o-tbl', { opticalSizing: 'yes' as unknown as boolean }),
    ).toThrow(RangeError);
    expect(() => renderCotSymbol('b-a-o-tbl', { detail: 'minimal' as unknown as 'full' })).toThrow(
      RangeError,
    );

    // Valid idPrefix succeeds cleanly on non-atom tactical markers
    const okMarker = renderCotSymbol('b-a-o-tbl', { idPrefix: 'marker-1' });
    assertWellFormedSafeSvgXml(okMarker.svg);
    expect(okMarker.markerCode).toBe('b-a-o-tbl');
  });
});
