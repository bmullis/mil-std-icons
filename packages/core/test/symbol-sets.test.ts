import { describe, expect, it } from 'vitest';
import {
  buildSidc,
  createRenderer,
  describeSidc,
  FRAME_SAFE_ZONE,
  getCoreEntityName,
  renderSymbol,
  type SafeZoneRegion,
  SIDC_STANDARD_IDENTITIES,
  type SvgChildNode,
  type SvgElementNode,
  THEME_NAMES,
} from '../src/index.js';
import {
  airMissileSymbolSet,
  airSymbolSet,
  coreSymbolSets,
  landEquipmentSymbolSet,
  landInstallationsSymbolSet,
  landUnitSymbolSet,
  seaSubsurfaceSymbolSet,
  seaSurfaceSymbolSet,
} from '../src/sets/core.js';

function assertSafeXml(svg: string): void {
  expect(svg.startsWith('<svg ')).toBe(true);
  expect(svg.endsWith('</svg>')).toBe(true);
  expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
  expect(svg).not.toMatch(/<script\b/i);
  expect(svg).not.toMatch(/<foreignObject\b/i);

  const stack: string[] = [];
  const tokenRe =
    /<(\/?)([a-zA-Z_][a-zA-Z0-9_.:-]*)((?:\s+[a-zA-Z_][a-zA-Z0-9_.:-]*="[^"]*")*)\s*(\/?)>|([^<]+)/g;
  let lastIndex = 0;

  for (const match of svg.matchAll(tokenRe)) {
    expect(match.index).toBe(lastIndex);
    lastIndex = match.index + match[0].length;
    if (match[5] !== undefined) {
      expect(match[5]).not.toContain('<');
      continue;
    }
    const isClosing = match[1] === '/';
    const tag = match[2];
    const isSelfClosing = match[4] === '/';
    if (isClosing) {
      expect(stack.pop()).toBe(tag);
    } else if (!isSelfClosing && tag !== undefined) {
      stack.push(tag);
    }
  }

  expect(lastIndex).toBe(svg.length);
  expect(stack).toEqual([]);
}

function findElementsByAttr(
  node: SvgChildNode,
  attrName: string,
  attrValue: string,
): SvgElementNode[] {
  const found: SvgElementNode[] = [];
  function visit(current: SvgChildNode): void {
    if (current.kind !== 'element') return;
    if (current.attrs?.[attrName] === attrValue) {
      found.push(current);
    }
    for (const child of current.children ?? []) {
      visit(child);
    }
  }
  visit(node);
  return found;
}

/**
 * Verifies that every coordinate in an SVG AST subtree (`rect`, `circle`, `ellipse`, `line`,
 * `polygon`, `polyline`, `text`, and `path` endpoints + Bezier control points) stays strictly
 * within the target `SafeZoneRegion`.
 */
function assertSubtreeInsideSafeZone(
  root: SvgChildNode,
  zone: SafeZoneRegion,
  label: string,
): void {
  function checkPoint(x: number, y: number): void {
    expect(x, `${label}: x=${x} < minX=${zone.minX}`).toBeGreaterThanOrEqual(zone.minX);
    expect(x, `${label}: x=${x} > maxX=${zone.maxX}`).toBeLessThanOrEqual(zone.maxX);
    expect(y, `${label}: y=${y} < minY=${zone.minY}`).toBeGreaterThanOrEqual(zone.minY);
    expect(y, `${label}: y=${y} > maxY=${zone.maxY}`).toBeLessThanOrEqual(zone.maxY);
  }

  function checkPointsAttr(points: string): void {
    const nums = points.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [];
    expect(nums.length % 2, `${label}: odd number of polygon/polyline coordinates`).toBe(0);
    for (let i = 0; i < nums.length; i += 2) {
      checkPoint(nums[i] ?? Number.NaN, nums[i + 1] ?? Number.NaN);
    }
  }

  function checkPath(d: string): void {
    const tokens = d.match(/[a-zA-Z]|-?\d+(?:\.\d+)?/g) ?? [];
    let i = 0;
    let cx = 0;
    let cy = 0;
    let startX = 0;
    let startY = 0;
    let activeCmd = '';

    const readNum = (): number => {
      const val = Number(tokens[i]);
      i += 1;
      return val;
    };

    while (i < tokens.length) {
      const token = tokens[i];
      if (token === undefined) break;
      if (/^[a-zA-Z]$/.test(token)) {
        activeCmd = token;
        i += 1;
        if (activeCmd === 'Z' || activeCmd === 'z') {
          cx = startX;
          cy = startY;
          continue;
        }
      }

      switch (activeCmd) {
        case 'M': {
          cx = readNum();
          cy = readNum();
          startX = cx;
          startY = cy;
          checkPoint(cx, cy);
          activeCmd = 'L';
          break;
        }
        case 'm': {
          cx += readNum();
          cy += readNum();
          startX = cx;
          startY = cy;
          checkPoint(cx, cy);
          activeCmd = 'l';
          break;
        }
        case 'L':
        case 'T': {
          cx = readNum();
          cy = readNum();
          checkPoint(cx, cy);
          break;
        }
        case 'l':
        case 't': {
          cx += readNum();
          cy += readNum();
          checkPoint(cx, cy);
          break;
        }
        case 'H': {
          cx = readNum();
          checkPoint(cx, cy);
          break;
        }
        case 'h': {
          cx += readNum();
          checkPoint(cx, cy);
          break;
        }
        case 'V': {
          cy = readNum();
          checkPoint(cx, cy);
          break;
        }
        case 'v': {
          cy += readNum();
          checkPoint(cx, cy);
          break;
        }
        case 'Q':
        case 'S': {
          const x1 = readNum();
          const y1 = readNum();
          checkPoint(x1, y1);
          cx = readNum();
          cy = readNum();
          checkPoint(cx, cy);
          break;
        }
        case 'q':
        case 's': {
          const x1 = cx + readNum();
          const y1 = cy + readNum();
          checkPoint(x1, y1);
          cx += readNum();
          cy += readNum();
          checkPoint(cx, cy);
          break;
        }
        case 'C': {
          checkPoint(readNum(), readNum());
          checkPoint(readNum(), readNum());
          cx = readNum();
          cy = readNum();
          checkPoint(cx, cy);
          break;
        }
        case 'c': {
          checkPoint(cx + readNum(), cy + readNum());
          checkPoint(cx + readNum(), cy + readNum());
          cx += readNum();
          cy += readNum();
          checkPoint(cx, cy);
          break;
        }
        case 'A': {
          readNum();
          readNum();
          readNum();
          readNum();
          readNum();
          cx = readNum();
          cy = readNum();
          checkPoint(cx, cy);
          break;
        }
        case 'a': {
          readNum();
          readNum();
          readNum();
          readNum();
          readNum();
          cx += readNum();
          cy += readNum();
          checkPoint(cx, cy);
          break;
        }
        default:
          throw new Error(`Unsupported path command "${activeCmd}" in ${label}`);
      }
    }
  }

  function visit(node: SvgChildNode): void {
    if (node.kind !== 'element') return;
    const attrs = node.attrs ?? {};
    if (node.tag === 'rect') {
      const x = Number(attrs.x);
      const y = Number(attrs.y);
      const w = Number(attrs.width);
      const h = Number(attrs.height);
      checkPoint(x, y);
      checkPoint(x + w, y + h);
    } else if (node.tag === 'circle') {
      const cx = Number(attrs.cx);
      const cy = Number(attrs.cy);
      const r = Number(attrs.r);
      checkPoint(cx - r, cy - r);
      checkPoint(cx + r, cy + r);
    } else if (node.tag === 'ellipse') {
      const cx = Number(attrs.cx);
      const cy = Number(attrs.cy);
      const rx = Number(attrs.rx);
      const ry = Number(attrs.ry);
      checkPoint(cx - rx, cy - ry);
      checkPoint(cx + rx, cy + ry);
    } else if (node.tag === 'line') {
      checkPoint(Number(attrs.x1), Number(attrs.y1));
      checkPoint(Number(attrs.x2), Number(attrs.y2));
    } else if (node.tag === 'polygon' || node.tag === 'polyline') {
      checkPointsAttr(String(attrs.points ?? ''));
    } else if (node.tag === 'path' && typeof attrs.d === 'string') {
      checkPath(attrs.d);
    } else if (node.tag === 'text') {
      const x = Number(attrs.x);
      const y = Number(attrs.y);
      const fontSize = Number(attrs['font-size'] ?? 10);
      checkPoint(x, y);
      expect(
        fontSize,
        `${label}: font-size ${fontSize} exceeds safe zone height`,
      ).toBeLessThanOrEqual(zone.height);
    }
    for (const child of node.children ?? []) {
      visit(child);
    }
  }

  visit(root);
}

describe('Core Tactical Pack Symbol Sets (Ticket 004)', () => {
  it('provides 100–150 curated entities across all 7 symbol sets with consistent catalog metadata', () => {
    expect(coreSymbolSets).toHaveLength(7);

    const expectedRanges: ReadonlyArray<{
      readonly set: (typeof coreSymbolSets)[number];
      readonly min: number;
      readonly max: number;
    }> = [
      { set: airSymbolSet, min: 16, max: 22 },
      { set: airMissileSymbolSet, min: 8, max: 12 },
      { set: landUnitSymbolSet, min: 30, max: 40 },
      { set: landEquipmentSymbolSet, min: 16, max: 22 },
      { set: landInstallationsSymbolSet, min: 14, max: 18 },
      { set: seaSurfaceSymbolSet, min: 16, max: 20 },
      { set: seaSubsurfaceSymbolSet, min: 8, max: 12 },
    ];

    let totalEntities = 0;
    for (const { set, min, max } of expectedRanges) {
      const entries = Object.entries(set.entities ?? {});
      expect(entries.length, `${set.id} count`).toBeGreaterThanOrEqual(min);
      expect(entries.length, `${set.id} count`).toBeLessThanOrEqual(max);
      totalEntities += entries.length;

      // Single source of truth: every curated entity code & canonical name matches CORE_ENTITY_NAMES
      for (const [key, def] of entries) {
        expect(def.code).toBe(key);
        expect(def.code).toMatch(/^[0-9]{6}$/);
        expect(def.name.trim().length).toBeGreaterThan(0);
        expect(getCoreEntityName(set.code, def.code)).toBe(def.name);
      }

      // Modifiers have valid 2-digit codes and non-empty names
      expect(Object.keys(set.modifiers1 ?? {}).length).toBeGreaterThan(0);
      expect(Object.keys(set.modifiers2 ?? {}).length).toBeGreaterThan(0);
      for (const [key, mod] of Object.entries(set.modifiers1 ?? {})) {
        expect(mod.code).toBe(key);
        expect(mod.code).toMatch(/^[0-9]{2}$/);
        expect(mod.name.trim().length).toBeGreaterThan(0);
      }
      for (const [key, mod] of Object.entries(set.modifiers2 ?? {})) {
        expect(mod.code).toBe(key);
        expect(mod.code).toMatch(/^[0-9]{2}$/);
        expect(mod.name.trim().length).toBeGreaterThan(0);
      }
    }

    expect(totalEntities).toBeGreaterThanOrEqual(100);
    expect(totalEntities).toBeLessThanOrEqual(150);
  });

  it('renders every curated entity across all 4 primary affiliations with fallback=false, valid SVG, canonical ariaLabel, and safe-zone containment', () => {
    const primaryAffiliations = [
      SIDC_STANDARD_IDENTITIES.FRIEND,
      SIDC_STANDARD_IDENTITIES.HOSTILE,
      SIDC_STANDARD_IDENTITIES.NEUTRAL,
      SIDC_STANDARD_IDENTITIES.UNKNOWN,
    ] as const;

    for (const set of coreSymbolSets) {
      for (const entityDef of Object.values(set.entities ?? {})) {
        for (const standardIdentity of primaryAffiliations) {
          const sidc = buildSidc({
            standardIdentity,
            symbolSet: set.code,
            entityCode: entityDef.code,
          });
          const result = renderSymbol(sidc, { sets: [set] });

          expect(result.fallback, `${set.id}:${entityDef.code}`).toBe(false);
          expect(result.ariaLabel.trim().length).toBeGreaterThan(0);
          expect(result.ariaLabel).toBe(describeSidc(sidc));
          assertSafeXml(result.svg);

          const mainIconGroups = findElementsByAttr(result.ast, 'data-layer', 'main-icon');
          expect(mainIconGroups).toHaveLength(1);
          const mainIconGroup = mainIconGroups[0];
          expect(mainIconGroup).toBeDefined();
          if (mainIconGroup !== undefined) {
            assertSubtreeInsideSafeZone(
              mainIconGroup,
              FRAME_SAFE_ZONE.mainIcon,
              `${set.id}:${entityDef.code}:id=${standardIdentity}`,
            );
          }
        }
      }
    }
  });

  it('renders every Sector 1 and Sector 2 modifier across all 7 sets strictly within modifier safe zones', () => {
    for (const set of coreSymbolSets) {
      const sampleEntityCode = Object.keys(set.entities ?? {})[0];
      expect(sampleEntityCode).toBeDefined();
      if (sampleEntityCode === undefined) continue;

      for (const mod1 of Object.values(set.modifiers1 ?? {})) {
        const sidc = buildSidc({
          standardIdentity: SIDC_STANDARD_IDENTITIES.HOSTILE,
          symbolSet: set.code,
          entityCode: sampleEntityCode,
          modifier1: mod1.code,
        });
        const result = renderSymbol(sidc, { sets: [set] });
        expect(result.fallback).toBe(false);
        assertSafeXml(result.svg);

        const mod1Groups = findElementsByAttr(result.ast, 'data-layer', 'modifier-1');
        expect(mod1Groups).toHaveLength(1);
        const group = mod1Groups[0];
        if (group !== undefined) {
          assertSubtreeInsideSafeZone(
            group,
            FRAME_SAFE_ZONE.modifier1,
            `${set.id}:mod1=${mod1.code}`,
          );
        }
      }

      for (const mod2 of Object.values(set.modifiers2 ?? {})) {
        const sidc = buildSidc({
          standardIdentity: SIDC_STANDARD_IDENTITIES.HOSTILE,
          symbolSet: set.code,
          entityCode: sampleEntityCode,
          modifier2: mod2.code,
        });
        const result = renderSymbol(sidc, { sets: [set] });
        expect(result.fallback).toBe(false);
        assertSafeXml(result.svg);

        const mod2Groups = findElementsByAttr(result.ast, 'data-layer', 'modifier-2');
        expect(mod2Groups).toHaveLength(1);
        const group = mod2Groups[0];
        if (group !== undefined) {
          assertSubtreeInsideSafeZone(
            group,
            FRAME_SAFE_ZONE.modifier2,
            `${set.id}:mod2=${mod2.code}`,
          );
        }
      }
    }
  });

  it('composes Main Icon + Sector 1 + Sector 2 modifiers cleanly across all 4 built-in themes and both theme modes', () => {
    const renderer = createRenderer({ sets: coreSymbolSets });
    const samples = [
      buildSidc({ symbolSet: '01', entityCode: '110104', modifier1: '04', modifier2: '01' }),
      buildSidc({ symbolSet: '02', entityCode: '110000', modifier1: '02', modifier2: '01' }),
      buildSidc({ symbolSet: '10', entityCode: '121100', modifier1: '35', modifier2: '01' }),
      buildSidc({ symbolSet: '15', entityCode: '120200', modifier1: '03', modifier2: '02' }),
      buildSidc({ symbolSet: '20', entityCode: '120702', modifier1: '06', modifier2: '01' }),
      buildSidc({ symbolSet: '30', entityCode: '120203', modifier1: '02', modifier2: '01' }),
      buildSidc({ symbolSet: '35', entityCode: '110100', modifier1: '08', modifier2: '01' }),
    ];

    for (const sidc of samples) {
      for (const theme of THEME_NAMES) {
        for (const themeMode of ['resolved', 'css-vars'] as const) {
          const result = renderer.renderSymbol(sidc, { theme, themeMode });
          expect(result.fallback).toBe(false);
          assertSafeXml(result.svg);
          expect(findElementsByAttr(result.ast, 'data-layer', 'main-icon')).toHaveLength(1);
          expect(findElementsByAttr(result.ast, 'data-layer', 'modifier-1')).toHaveLength(1);
          expect(findElementsByAttr(result.ast, 'data-layer', 'modifier-2')).toHaveLength(1);
          if (themeMode === 'css-vars') {
            expect(result.svg).toContain('var(--msi-icon-color-');
          } else {
            expect(result.svg).not.toContain('var(');
          }
        }
      }
    }
  });

  it('renders Air Rotary Wing (01/110200) as two separate bow-tie triangle polygons matching Land Unit Aviation (10/120600)', () => {
    const airRotary = renderSymbol(buildSidc({ symbolSet: '01', entityCode: '110200' }), {
      sets: [airSymbolSet],
    });
    const landRotary = renderSymbol(buildSidc({ symbolSet: '10', entityCode: '120600' }), {
      sets: [landUnitSymbolSet],
    });

    const airMainIcon = findElementsByAttr(airRotary.ast, 'data-layer', 'main-icon')[0];
    const landMainIcon = findElementsByAttr(landRotary.ast, 'data-layer', 'main-icon')[0];
    expect(airMainIcon).toBeDefined();
    expect(landMainIcon).toBeDefined();

    const airPolygons = (airMainIcon?.children ?? []).filter(
      (node): node is SvgElementNode => node.kind === 'element' && node.tag === 'polygon',
    );
    const landPolygons = (landMainIcon?.children ?? []).filter(
      (node): node is SvgElementNode => node.kind === 'element' && node.tag === 'polygon',
    );

    expect(airPolygons).toHaveLength(2);
    expect(airPolygons.map((node) => node.attrs?.points)).toEqual([
      '74,88 100,100 74,112',
      '126,88 100,100 126,112',
    ]);
    expect(airPolygons.map((node) => node.attrs?.points)).toEqual(
      landPolygons.map((node) => node.attrs?.points),
    );
  });
});
