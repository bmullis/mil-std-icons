import { describe, expect, it } from 'vitest';
import {
  buildFrameGeometry,
  buildSidc,
  CONSTRUCTION_OCTAGON,
  CORE_ENTITY_NAMES,
  createRenderer,
  describeSidc,
  EXTENDED_ENTITY_NAMES,
  getCoreEntityName,
  getEntityName,
  renderSymbol,
  type SafeZoneRegion,
  SIDC_STANDARD_IDENTITIES,
  SIDC_STATUSES,
  type SvgChildNode,
  type SvgElementNode,
  THEME_NAMES,
} from '../src/index.js';
import { sidc15To20 } from '../src/legacy.js';
import { computeMapLibreIconOffset } from '../src/maplibre.js';
import { activitiesSymbolSet } from '../src/sets/activities.js';
import { allSymbolSets } from '../src/sets/all.js';
import { controlMeasuresSymbolSet } from '../src/sets/control-measures.js';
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
import { cyberspaceSymbolSet } from '../src/sets/cyberspace.js';
import { spaceSymbolSet } from '../src/sets/space.js';

const SPACE_CAP_Y = 53;

interface SampledPoint {
  readonly x: number;
  readonly y: number;
}

const PRIMARY_AFFILIATIONS = [
  SIDC_STANDARD_IDENTITIES.FRIEND,
  SIDC_STANDARD_IDENTITIES.HOSTILE,
  SIDC_STANDARD_IDENTITIES.NEUTRAL,
  SIDC_STANDARD_IDENTITIES.UNKNOWN,
] as const;

const EXPECTED_FULL_FRAME_ENTITIES = new Set<string>([
  '10:111000',
  '10:120300',
  '10:120400',
  '10:121000',
  '10:121100',
  '10:121101',
  '10:121102',
  '10:121104',
  '10:121300',
  '10:130100',
  '10:130102',
  '10:161300',
  '10:161301',
  '10:163400',
  '20:120702',
]);

const EXPECTED_CLIPPED_FULL_FRAME_ENTITIES = new Set<string>([
  '10:120300',
  '10:121101',
  '10:130100',
  '10:130102',
]);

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

function findElementsByTag(node: SvgChildNode, tag: string): SvgElementNode[] {
  const found: SvgElementNode[] = [];
  function visit(current: SvgChildNode): void {
    if (current.kind !== 'element') return;
    if (current.tag === tag) {
      found.push(current);
    }
    for (const child of current.children ?? []) {
      visit(child);
    }
  }
  visit(node);
  return found;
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

function extractTextContent(node: SvgElementNode): string {
  return (node.children ?? [])
    .map((child) => (child.kind === 'text' ? child.text : extractTextContent(child)))
    .join('');
}

/**
 * Samples points along an SVG elliptical arc segment using the exact W3C SVG 1.1
 * Appendix F.6.5 endpoint-to-center parameterization.
 */
function sampleSvgArc(
  x1: number,
  y1: number,
  rawRx: number,
  rawRy: number,
  angleDeg: number,
  largeArcFlag: number,
  sweepFlag: number,
  x2: number,
  y2: number,
  steps = 16,
): SampledPoint[] {
  let rx = Math.abs(rawRx);
  let ry = Math.abs(rawRy);
  if (rx === 0 || ry === 0 || (x1 === x2 && y1 === y2)) {
    return [{ x: x2, y: y2 }];
  }

  const phi = (angleDeg * Math.PI) / 180;
  const cosPhi = Math.cos(phi);
  const sinPhi = Math.sin(phi);

  const dx2 = (x1 - x2) * 0.5;
  const dy2 = (y1 - y2) * 0.5;
  const x1p = cosPhi * dx2 + sinPhi * dy2;
  const y1p = -sinPhi * dx2 + cosPhi * dy2;

  const rxSq = rx * rx;
  const rySq = ry * ry;
  const x1pSq = x1p * x1p;
  const y1pSq = y1p * y1p;

  const lambda = x1pSq / rxSq + y1pSq / rySq;
  if (lambda > 1) {
    const scale = Math.sqrt(lambda);
    rx *= scale;
    ry *= scale;
  }

  const rx2 = rx * rx;
  const ry2 = ry * ry;
  const num = Math.max(0, rx2 * ry2 - rx2 * y1pSq - ry2 * x1pSq);
  const den = rx2 * y1pSq + ry2 * x1pSq;
  const factor = (largeArcFlag === sweepFlag ? -1 : 1) * Math.sqrt(den === 0 ? 0 : num / den);
  const cxp = factor * ((rx * y1p) / ry);
  const cyp = factor * (-(ry * x1p) / rx);

  const cx = cosPhi * cxp - sinPhi * cyp + (x1 + x2) * 0.5;
  const cy = sinPhi * cxp + cosPhi * cyp + (y1 + y2) * 0.5;

  const vecAngle = (ux: number, uy: number, vx: number, vy: number): number => {
    const dot = ux * vx + uy * vy;
    const len = Math.hypot(ux, uy) * Math.hypot(vx, vy);
    const ratio = len === 0 ? 1 : Math.max(-1, Math.min(1, dot / len));
    const sign = ux * vy - uy * vx < 0 ? -1 : 1;
    return sign * Math.acos(ratio);
  };

  const ux = (x1p - cxp) / rx;
  const uy = (y1p - cyp) / ry;
  const vx = (-x1p - cxp) / rx;
  const vy = (-y1p - cyp) / ry;

  const theta1 = vecAngle(1, 0, ux, uy);
  let deltaTheta = vecAngle(ux, uy, vx, vy);
  if (sweepFlag === 0 && deltaTheta > 0) {
    deltaTheta -= Math.PI * 2;
  } else if (sweepFlag === 1 && deltaTheta < 0) {
    deltaTheta += Math.PI * 2;
  }

  const pts: SampledPoint[] = [];
  for (let i = 1; i <= steps; i += 1) {
    const theta = theta1 + (deltaTheta * i) / steps;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    pts.push({
      x: cx + cosPhi * rx * cosT - sinPhi * ry * sinT,
      y: cy + sinPhi * rx * cosT + cosPhi * ry * sinT,
    });
  }
  return pts;
}

/**
 * Samples rendered geometric points from an SVG AST subtree (`rect` incl. rounded corners,
 * `circle`, `ellipse`, `line`, `polygon`, `polyline`, `path` incl. Bezier & arc curves, and `text`).
 */
function sampleSubtreePoints(root: SvgChildNode, label: string): SampledPoint[] {
  const points: SampledPoint[] = [];

  const pushSegment = (x0: number, y0: number, x1: number, y1: number, steps = 4): void => {
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      points.push({ x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t });
    }
  };

  const pushQuad = (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    steps = 12,
  ): void => {
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      const mt = 1 - t;
      points.push({
        x: mt * mt * x0 + 2 * mt * t * x1 + t * t * x2,
        y: mt * mt * y0 + 2 * mt * t * y1 + t * t * y2,
      });
    }
  };

  const pushCubic = (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    x3: number,
    y3: number,
    steps = 12,
  ): void => {
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      const mt = 1 - t;
      points.push({
        x: mt * mt * mt * x0 + 3 * mt * mt * t * x1 + 3 * mt * t * t * x2 + t * t * t * x3,
        y: mt * mt * mt * y0 + 3 * mt * mt * t * y1 + 3 * mt * t * t * y2 + t * t * t * y3,
      });
    }
  };

  const samplePath = (d: string): void => {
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
          pushSegment(cx, cy, startX, startY);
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
          points.push({ x: cx, y: cy });
          activeCmd = 'L';
          break;
        }
        case 'm': {
          cx += readNum();
          cy += readNum();
          startX = cx;
          startY = cy;
          points.push({ x: cx, y: cy });
          activeCmd = 'l';
          break;
        }
        case 'L': {
          const nx = readNum();
          const ny = readNum();
          pushSegment(cx, cy, nx, ny);
          cx = nx;
          cy = ny;
          break;
        }
        case 'l': {
          const nx = cx + readNum();
          const ny = cy + readNum();
          pushSegment(cx, cy, nx, ny);
          cx = nx;
          cy = ny;
          break;
        }
        case 'H': {
          const nx = readNum();
          pushSegment(cx, cy, nx, cy);
          cx = nx;
          break;
        }
        case 'h': {
          const nx = cx + readNum();
          pushSegment(cx, cy, nx, cy);
          cx = nx;
          break;
        }
        case 'V': {
          const ny = readNum();
          pushSegment(cx, cy, cx, ny);
          cy = ny;
          break;
        }
        case 'v': {
          const ny = cy + readNum();
          pushSegment(cx, cy, cx, ny);
          cy = ny;
          break;
        }
        case 'Q': {
          const x1 = readNum();
          const y1 = readNum();
          const nx = readNum();
          const ny = readNum();
          pushQuad(cx, cy, x1, y1, nx, ny);
          cx = nx;
          cy = ny;
          break;
        }
        case 'q': {
          const x1 = cx + readNum();
          const y1 = cy + readNum();
          const nx = cx + readNum();
          const ny = cy + readNum();
          pushQuad(cx, cy, x1, y1, nx, ny);
          cx = nx;
          cy = ny;
          break;
        }
        case 'C': {
          const x1 = readNum();
          const y1 = readNum();
          const x2 = readNum();
          const y2 = readNum();
          const nx = readNum();
          const ny = readNum();
          pushCubic(cx, cy, x1, y1, x2, y2, nx, ny);
          cx = nx;
          cy = ny;
          break;
        }
        case 'c': {
          const x1 = cx + readNum();
          const y1 = cy + readNum();
          const x2 = cx + readNum();
          const y2 = cy + readNum();
          const nx = cx + readNum();
          const ny = cy + readNum();
          pushCubic(cx, cy, x1, y1, x2, y2, nx, ny);
          cx = nx;
          cy = ny;
          break;
        }
        case 'A': {
          const rx = readNum();
          const ry = readNum();
          const rot = readNum();
          const largeArc = readNum();
          const sweep = readNum();
          const nx = readNum();
          const ny = readNum();
          points.push(...sampleSvgArc(cx, cy, rx, ry, rot, largeArc, sweep, nx, ny));
          cx = nx;
          cy = ny;
          break;
        }
        case 'a': {
          const rx = readNum();
          const ry = readNum();
          const rot = readNum();
          const largeArc = readNum();
          const sweep = readNum();
          const nx = cx + readNum();
          const ny = cy + readNum();
          points.push(...sampleSvgArc(cx, cy, rx, ry, rot, largeArc, sweep, nx, ny));
          cx = nx;
          cy = ny;
          break;
        }
        default:
          throw new Error(`Unsupported path command "${activeCmd}" in ${label}`);
      }
    }
  };

  function visit(node: SvgChildNode): void {
    if (node.kind !== 'element') return;
    const attrs = node.attrs ?? {};
    if (node.tag === 'rect') {
      const x = Number(attrs.x);
      const y = Number(attrs.y);
      const w = Number(attrs.width);
      const h = Number(attrs.height);
      const rawRx = attrs.rx !== undefined ? Number(attrs.rx) : 0;
      const rawRy = attrs.ry !== undefined ? Number(attrs.ry) : rawRx;
      const rx = Math.min(Math.max(0, rawRx), w * 0.5);
      const ry = Math.min(Math.max(0, rawRy), h * 0.5);
      if (rx > 0 || ry > 0) {
        const corners: ReadonlyArray<{
          readonly cx: number;
          readonly cy: number;
          readonly a0: number;
          readonly a1: number;
        }> = [
          { cx: x + rx, cy: y + ry, a0: Math.PI, a1: Math.PI * 1.5 },
          { cx: x + w - rx, cy: y + ry, a0: Math.PI * 1.5, a1: Math.PI * 2 },
          { cx: x + w - rx, cy: y + h - ry, a0: 0, a1: Math.PI * 0.5 },
          { cx: x + rx, cy: y + h - ry, a0: Math.PI * 0.5, a1: Math.PI },
        ];
        for (const corner of corners) {
          for (let s = 0; s <= 8; s += 1) {
            const angle = corner.a0 + ((corner.a1 - corner.a0) * s) / 8;
            points.push({
              x: corner.cx + rx * Math.cos(angle),
              y: corner.cy + ry * Math.sin(angle),
            });
          }
        }
      } else {
        pushSegment(x, y, x + w, y);
        pushSegment(x + w, y, x + w, y + h);
        pushSegment(x + w, y + h, x, y + h);
        pushSegment(x, y + h, x, y);
      }
    } else if (node.tag === 'circle') {
      const cx = Number(attrs.cx);
      const cy = Number(attrs.cy);
      const r = Number(attrs.r);
      for (let s = 0; s < 24; s += 1) {
        const angle = (Math.PI * 2 * s) / 24;
        points.push({ x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) });
      }
    } else if (node.tag === 'ellipse') {
      const cx = Number(attrs.cx);
      const cy = Number(attrs.cy);
      const rx = Number(attrs.rx);
      const ry = Number(attrs.ry);
      for (let s = 0; s < 24; s += 1) {
        const angle = (Math.PI * 2 * s) / 24;
        points.push({ x: cx + rx * Math.cos(angle), y: cy + ry * Math.sin(angle) });
      }
    } else if (node.tag === 'line') {
      pushSegment(Number(attrs.x1), Number(attrs.y1), Number(attrs.x2), Number(attrs.y2));
    } else if (node.tag === 'polygon' || node.tag === 'polyline') {
      const nums =
        String(attrs.points ?? '')
          .match(/-?\d+(?:\.\d+)?/g)
          ?.map(Number) ?? [];
      expect(nums.length % 2, `${label}: odd number of polygon/polyline coordinates`).toBe(0);
      const verts: SampledPoint[] = [];
      for (let i = 0; i < nums.length; i += 2) {
        verts.push({ x: nums[i] ?? Number.NaN, y: nums[i + 1] ?? Number.NaN });
      }
      for (let i = 0; i < verts.length - 1; i += 1) {
        const a = verts[i];
        const b = verts[i + 1];
        if (a && b) pushSegment(a.x, a.y, b.x, b.y);
      }
      if (node.tag === 'polygon' && verts.length > 2) {
        const first = verts[0];
        const last = verts[verts.length - 1];
        if (first && last) pushSegment(last.x, last.y, first.x, first.y);
      }
    } else if (node.tag === 'path' && typeof attrs.d === 'string') {
      samplePath(attrs.d);
    } else if (node.tag === 'text') {
      const x = Number(attrs.x);
      const y = Number(attrs.y);
      const fontSize = Number(attrs['font-size'] ?? 10);
      const letterSpacing = Number(attrs['letter-spacing'] ?? 0);
      const text = extractTextContent(node);
      const capHalfH = fontSize * 0.36;
      const charAdvance = Math.max(fontSize * 0.45, fontSize * 0.58 + letterSpacing);
      const halfW = text.length * charAdvance * 0.5;
      points.push(
        { x, y },
        { x: x - halfW, y: y - capHalfH },
        { x: x + halfW, y: y - capHalfH },
        { x: x - halfW, y: y + capHalfH },
        { x: x + halfW, y: y + capHalfH },
      );
    }
    for (const child of node.children ?? []) {
      visit(child);
    }
  }

  visit(root);
  return points;
}

function assertPointInRegion(pt: SampledPoint, region: SafeZoneRegion, label: string): void {
  const tol = 0.05;
  expect(
    pt.x,
    `${label}: x=${pt.x.toFixed(2)} < minX=${region.minX.toFixed(2)}`,
  ).toBeGreaterThanOrEqual(region.minX - tol);
  expect(
    pt.x,
    `${label}: x=${pt.x.toFixed(2)} > maxX=${region.maxX.toFixed(2)}`,
  ).toBeLessThanOrEqual(region.maxX + tol);
  expect(
    pt.y,
    `${label}: y=${pt.y.toFixed(2)} < minY=${region.minY.toFixed(2)}`,
  ).toBeGreaterThanOrEqual(region.minY - tol);
  expect(
    pt.y,
    `${label}: y=${pt.y.toFixed(2)} > maxY=${region.maxY.toFixed(2)}`,
  ).toBeLessThanOrEqual(region.maxY + tol);
}

describe('Core Tactical Pack Symbol Sets (Ticket 004 + Ticket 009 Dual-Contract Craft)', () => {
  it('provides exactly 140 curated entities (15 full-frame + 125 octagon) and 103 modifiers across all 7 symbol sets', () => {
    expect(coreSymbolSets).toHaveLength(7);

    const expectedCounts: ReadonlyArray<{
      readonly set: (typeof coreSymbolSets)[number];
      readonly entities: number;
    }> = [
      { set: airSymbolSet, entities: 21 },
      { set: airMissileSymbolSet, entities: 10 },
      { set: landUnitSymbolSet, entities: 40 },
      { set: landEquipmentSymbolSet, entities: 19 },
      { set: landInstallationsSymbolSet, entities: 18 },
      { set: seaSurfaceSymbolSet, entities: 20 },
      { set: seaSubsurfaceSymbolSet, entities: 12 },
    ];

    let totalEntities = 0;
    let totalModifiers = 0;
    const foundFullFrame = new Set<string>();
    const foundClipped = new Set<string>();

    for (const { set, entities } of expectedCounts) {
      const entries = Object.entries(set.entities ?? {});
      expect(entries.length, `${set.id} entity count`).toBe(entities);
      totalEntities += entries.length;

      for (const [key, def] of entries) {
        expect(def.code).toBe(key);
        expect(def.code).toMatch(/^[0-9]{6}$/);
        expect(def.name.trim().length).toBeGreaterThan(0);
        expect(getCoreEntityName(set.code, def.code)).toBe(def.name);
        if (def.layout === 'full-frame') {
          foundFullFrame.add(`${set.code}:${def.code}`);
        }
        if (def.clipToFrame) {
          foundClipped.add(`${set.code}:${def.code}`);
        }
      }

      const mod1Entries = Object.entries(set.modifiers1 ?? {});
      const mod2Entries = Object.entries(set.modifiers2 ?? {});
      expect(mod1Entries.length).toBeGreaterThan(0);
      expect(mod2Entries.length).toBeGreaterThan(0);
      totalModifiers += mod1Entries.length + mod2Entries.length;

      for (const [key, mod] of [...mod1Entries, ...mod2Entries]) {
        expect(mod.code).toBe(key);
        expect(mod.code).toMatch(/^[0-9]{2}$/);
        expect(mod.name.trim().length).toBeGreaterThan(0);
      }
    }

    expect(totalEntities).toBe(140);
    expect(totalModifiers).toBe(103);
    expect(foundFullFrame).toEqual(EXPECTED_FULL_FRAME_ENTITIES);
    expect(foundClipped).toEqual(EXPECTED_CLIPPED_FULL_FRAME_ENTITIES);
  });

  it('enforces the dual geometry contract across all 140 entities × 4 primary affiliations (560 combinations)', () => {
    let checkedFullFrame = 0;
    let checkedOctagon = 0;

    for (const set of coreSymbolSets) {
      for (const entityDef of Object.values(set.entities ?? {})) {
        for (const standardIdentity of PRIMARY_AFFILIATIONS) {
          const sidc = buildSidc({
            standardIdentity,
            symbolSet: set.code,
            entityCode: entityDef.code,
          });
          const result = renderSymbol(sidc, { sets: [set] });
          const label = `${set.id}:${entityDef.code}:id=${standardIdentity}`;

          expect(result.fallback, label).toBe(false);
          expect(result.ariaLabel.trim().length, label).toBeGreaterThan(0);
          expect(result.ariaLabel, label).toBe(describeSidc(sidc));
          assertSafeXml(result.svg);

          const frame = buildFrameGeometry(result.parsed);
          const mainIconGroups = findElementsByAttr(result.ast, 'data-layer', 'main-icon');
          expect(mainIconGroups, label).toHaveLength(1);
          const mainIconGroup = mainIconGroups[0];
          expect(mainIconGroup, label).toBeDefined();
          if (mainIconGroup === undefined) continue;

          const points = sampleSubtreePoints(mainIconGroup, label);
          expect(points.length, `${label}: empty icon geometry`).toBeGreaterThan(0);

          if (entityDef.layout === 'full-frame') {
            checkedFullFrame += 1;
            let boundaryAttachments = 0;

            for (const pt of points) {
              // Allow 0.02u tolerance for 2-decimal SVG coordinate rounding on exact contour points
              const insideContour =
                frame.contour.containsPoint(pt.x, pt.y, 0) ||
                frame.contour.containsPoint(
                  pt.x + (pt.x < 100 ? 0.02 : -0.02),
                  pt.y + (pt.y < 100 ? 0.02 : -0.02),
                  0,
                );
              expect(
                insideContour,
                `${label}: full-frame point (${pt.x.toFixed(2)}, ${pt.y.toFixed(2)}) extruded outside frame contour`,
              ).toBe(true);

              if (!frame.contour.containsPoint(pt.x, pt.y, 0.25)) {
                boundaryAttachments += 1;
              }
            }

            // Full-frame entities must physically attach edge-to-edge on the inner frame contour
            expect(
              boundaryAttachments,
              `${label}: expected edge-to-edge contour attachment points`,
            ).toBeGreaterThanOrEqual(2);

            if (entityDef.clipToFrame) {
              const clipPaths = findElementsByTag(result.ast, 'clipPath');
              expect(clipPaths, `${label}: missing <clipPath>`).toHaveLength(1);
              const clipId = String(clipPaths[0]?.attrs?.id ?? '');
              expect(mainIconGroup.attrs?.['clip-path'], label).toBe(`url(#${clipId})`);
            }
          } else {
            checkedOctagon += 1;
            for (const pt of points) {
              expect(
                CONSTRUCTION_OCTAGON.containsPoint(pt.x, pt.y, 0),
                `${label}: octagon point (${pt.x.toFixed(2)}, ${pt.y.toFixed(2)}) exceeded CONSTRUCTION_OCTAGON`,
              ).toBe(true);
              expect(
                frame.contour.containsPoint(pt.x, pt.y, 5.5),
                `${label}: octagon point (${pt.x.toFixed(2)}, ${pt.y.toFixed(2)}) violated >= 5.5u frame clearance`,
              ).toBe(true);
            }
          }
        }
      }
    }

    expect(checkedFullFrame).toBe(15 * 4);
    expect(checkedOctagon).toBe(125 * 4);
  });

  it('validates all 103 Sector 1 and Sector 2 modifiers across all 4 primary affiliations against contour-aware sector bounds', () => {
    let checkedModifiers = 0;

    for (const set of coreSymbolSets) {
      const sampleEntityCode = Object.keys(set.entities ?? {})[0];
      expect(sampleEntityCode).toBeDefined();
      if (sampleEntityCode === undefined) continue;

      for (const standardIdentity of PRIMARY_AFFILIATIONS) {
        for (const mod1 of Object.values(set.modifiers1 ?? {})) {
          const sidc = buildSidc({
            standardIdentity,
            symbolSet: set.code,
            entityCode: sampleEntityCode,
            modifier1: mod1.code,
          });
          const result = renderSymbol(sidc, { sets: [set] });
          const frame = buildFrameGeometry(result.parsed);
          const label = `${set.id}:mod1=${mod1.code}:id=${standardIdentity}`;

          expect(result.fallback, label).toBe(false);
          assertSafeXml(result.svg);

          const mod1Groups = findElementsByAttr(result.ast, 'data-layer', 'modifier-1');
          expect(mod1Groups, label).toHaveLength(1);
          const group = mod1Groups[0];
          if (group !== undefined) {
            const pts = sampleSubtreePoints(group, label);
            expect(pts.length, label).toBeGreaterThan(0);
            for (const pt of pts) {
              assertPointInRegion(pt, frame.contour.sector1Bounds, label);
              expect(
                frame.contour.containsPoint(pt.x, pt.y, 4.9),
                `${label}: point (${pt.x.toFixed(2)}, ${pt.y.toFixed(2)}) too close to frame`,
              ).toBe(true);
            }
            for (const textNode of findElementsByTag(group, 'text')) {
              const fs = Number(textNode.attrs?.['font-size'] ?? 0);
              expect(fs, `${label}: Sector 1 font-size`).toBeGreaterThanOrEqual(10.5);
              expect(fs, `${label}: Sector 1 font-size`).toBeLessThanOrEqual(12);
            }
          }
          checkedModifiers += 1;
        }

        for (const mod2 of Object.values(set.modifiers2 ?? {})) {
          const sidc = buildSidc({
            standardIdentity,
            symbolSet: set.code,
            entityCode: sampleEntityCode,
            modifier2: mod2.code,
          });
          const result = renderSymbol(sidc, { sets: [set] });
          const frame = buildFrameGeometry(result.parsed);
          const label = `${set.id}:mod2=${mod2.code}:id=${standardIdentity}`;

          expect(result.fallback, label).toBe(false);
          assertSafeXml(result.svg);

          const mod2Groups = findElementsByAttr(result.ast, 'data-layer', 'modifier-2');
          expect(mod2Groups, label).toHaveLength(1);
          const group = mod2Groups[0];
          if (group !== undefined) {
            const pts = sampleSubtreePoints(group, label);
            expect(pts.length, label).toBeGreaterThan(0);
            for (const pt of pts) {
              assertPointInRegion(pt, frame.contour.sector2Bounds, label);
              expect(
                frame.contour.containsPoint(pt.x, pt.y, 4.9),
                `${label}: point (${pt.x.toFixed(2)}, ${pt.y.toFixed(2)}) too close to frame`,
              ).toBe(true);
            }
            for (const textNode of findElementsByTag(group, 'text')) {
              const fs = Number(textNode.attrs?.['font-size'] ?? 0);
              expect(fs, `${label}: Sector 2 font-size`).toBeGreaterThanOrEqual(10.5);
              expect(fs, `${label}: Sector 2 font-size`).toBeLessThanOrEqual(12);
            }
          }
          checkedModifiers += 1;
        }
      }
    }

    expect(checkedModifiers).toBe(103 * 4);
  });

  it('verifies key Ticket 009 craft upgrades: PSYOP loudspeaker, collision-free Amphibious Infantry & Air Defense Missile, and enlarged typography', () => {
    // 1. PSYOP (10/110600) is now a graphical broadcast loudspeaker with zero text elements
    const psyop = renderSymbol(buildSidc({ symbolSet: '10', entityCode: '110600' }), {
      sets: [landUnitSymbolSet],
    });
    const psyopMain = findElementsByAttr(psyop.ast, 'data-layer', 'main-icon')[0];
    expect(psyopMain).toBeDefined();
    if (psyopMain) {
      expect(findElementsByTag(psyopMain, 'text')).toHaveLength(0);
      expect(findElementsByTag(psyopMain, 'path').length).toBeGreaterThanOrEqual(3);
    }

    // 2. Amphibious Infantry (10/121101): full-frame X + edge-to-edge center wave with clipPath
    const amphibInfFriend = renderSymbol(
      buildSidc({ symbolSet: '10', standardIdentity: '3', entityCode: '121101' }),
      { sets: [landUnitSymbolSet] },
    );
    expect(amphibInfFriend.svg).toContain('x1="28" y1="52" x2="172" y2="148"');
    expect(amphibInfFriend.svg).toContain('M 28 100 Q 46 86 64 100 Q 82 114 100 100');
    expect(amphibInfFriend.svg).toContain('clip-path="url(#msi-fc-land-unit-friend-');

    // 3. Air Defense Missile (10/130102): upper missile cleanly separated from full-frame dome apex
    const adMissile = renderSymbol(
      buildSidc({ symbolSet: '10', standardIdentity: '3', entityCode: '130102' }),
      { sets: [landUnitSymbolSet] },
    );
    expect(adMissile.svg).toContain('M 28 148 A 72 35 0 0 1 172 148'); // dome apex at y=113
    expect(adMissile.svg).toContain('M 94 106 V 82 L 100 72 L 106 82 V 106'); // missile base at y=106 (7u gap)

    // 4. Text-primary Main Icons use 28–30u (2-char) / 22–24u (3-char) lettering
    const twoCharCases: ReadonlyArray<readonly ['10', string]> = [
      ['10', '110000'], // C2
      ['10', '110200'], // CA
      ['10', '121700'], // SF
      ['10', '141200'], // MP
      ['10', '150500'], // EW
      ['10', '150900'], // MI
      ['10', '180000'], // HQ
    ];
    for (const [symbolSet, entityCode] of twoCharCases) {
      const rendered = renderSymbol(buildSidc({ symbolSet, entityCode }), {
        sets: coreSymbolSets,
      });
      const main = findElementsByAttr(rendered.ast, 'data-layer', 'main-icon')[0];
      const texts = main ? findElementsByTag(main, 'text') : [];
      expect(texts).toHaveLength(1);
      const fs = Number(texts[0]?.attrs?.['font-size'] ?? 0);
      expect(fs, `${symbolSet}:${entityCode}`).toBeGreaterThanOrEqual(28);
      expect(fs, `${symbolSet}:${entityCode}`).toBeLessThanOrEqual(30);
    }

    const threeCharCases: ReadonlyArray<readonly ['01' | '10', string]> = [
      ['01', '110000'], // MIL
      ['10', '121800'], // SOF
      ['10', '140800'], // EOD
      ['10', '141700'], // SEC
    ];
    for (const [symbolSet, entityCode] of threeCharCases) {
      const rendered = renderSymbol(buildSidc({ symbolSet, entityCode }), {
        sets: coreSymbolSets,
      });
      const main = findElementsByAttr(rendered.ast, 'data-layer', 'main-icon')[0];
      const texts = main ? findElementsByTag(main, 'text') : [];
      expect(texts).toHaveLength(1);
      const fs = Number(texts[0]?.attrs?.['font-size'] ?? 0);
      expect(fs, `${symbolSet}:${entityCode}`).toBeGreaterThanOrEqual(22);
      expect(fs, `${symbolSet}:${entityCode}`).toBeLessThanOrEqual(24);
    }

    // 5. Compound role labels across Sets 01, 02, 15, 20, 30, 35 are >= 16u
    const compoundRoleCases: ReadonlyArray<
      readonly ['01' | '02' | '15' | '20' | '30' | '35', string]
    > = [
      ['01', '110104'], // F
      ['01', '110105'], // F/B
      ['01', '120100'], // CIV
      ['02', '110100'], // A/A
      ['02', '110500'], // ABM
      ['15', '220300'], // R
      ['20', '111800'], // TOC
      ['20', '121305'], // H
      ['30', '120100'], // CV
      ['30', '120206'], // LCS
      ['30', '130100'], // AUX
      ['35', '110300'], // NS
      ['35', '110400'], // UUV
    ];
    for (const [symbolSet, entityCode] of compoundRoleCases) {
      const rendered = renderSymbol(buildSidc({ symbolSet, entityCode }), {
        sets: coreSymbolSets,
      });
      const main = findElementsByAttr(rendered.ast, 'data-layer', 'main-icon')[0];
      const texts = main ? findElementsByTag(main, 'text') : [];
      expect(texts).toHaveLength(1);
      const fs = Number(texts[0]?.attrs?.['font-size'] ?? 0);
      expect(fs, `${symbolSet}:${entityCode}`).toBeGreaterThanOrEqual(15);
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
      '60,86 100,100 60,114',
      '140,86 100,100 140,114',
    ]);
    expect(airPolygons.map((node) => node.attrs?.points)).toEqual(
      landPolygons.map((node) => node.attrs?.points),
    );
  });
});

describe('Extended v0.2 Symbol Sets — Space (05), Activities (40), and Cyberspace (60) (Ticket 013)', () => {
  const extendedSets = [spaceSymbolSet, activitiesSymbolSet, cyberspaceSymbolSet] as const;

  it('provides curated entity and modifier catalogs within spec counts while keeping coreSymbolSets pinned at 7 sets', () => {
    expect(coreSymbolSets).toHaveLength(7);
    expect(coreSymbolSets.map((set) => set.code)).not.toContain('05');
    expect(coreSymbolSets.map((set) => set.code)).not.toContain('40');
    expect(coreSymbolSets.map((set) => set.code)).not.toContain('60');

    const expected: ReadonlyArray<{
      readonly set: (typeof extendedSets)[number];
      readonly code: string;
      readonly id: string;
      readonly entities: number;
      readonly minEntities: number;
      readonly maxEntities: number;
      readonly modifiers1: number;
      readonly modifiers2: number;
    }> = [
      {
        set: spaceSymbolSet,
        code: '05',
        id: 'space',
        entities: 17,
        minEntities: 15,
        maxEntities: 20,
        modifiers1: 6,
        modifiers2: 7,
      },
      {
        set: activitiesSymbolSet,
        code: '40',
        id: 'activities',
        entities: 18,
        minEntities: 15,
        maxEntities: 20,
        modifiers1: 6,
        modifiers2: 6,
      },
      {
        set: cyberspaceSymbolSet,
        code: '60',
        id: 'cyberspace',
        entities: 14,
        minEntities: 12,
        maxEntities: 16,
        modifiers1: 5,
        modifiers2: 5,
      },
    ];

    for (const item of expected) {
      expect(item.set.code).toBe(item.code);
      expect(item.set.id).toBe(item.id);
      const entries = Object.entries(item.set.entities ?? {});
      expect(entries.length, `${item.id} entity count`).toBe(item.entities);
      expect(entries.length).toBeGreaterThanOrEqual(item.minEntities);
      expect(entries.length).toBeLessThanOrEqual(item.maxEntities);

      for (const [key, def] of entries) {
        expect(def.code).toBe(key);
        expect(def.code).toMatch(/^[0-9]{6}$/);
        expect(def.name.trim().length).toBeGreaterThan(0);
        expect(getEntityName(item.set.code, def.code)).toBe(def.name);
        expect(getCoreEntityName(item.set.code, def.code)).toBeUndefined();
      }

      const mod1Entries = Object.entries(item.set.modifiers1 ?? {});
      const mod2Entries = Object.entries(item.set.modifiers2 ?? {});
      expect(mod1Entries.length, `${item.id} modifiers1 count`).toBe(item.modifiers1);
      expect(mod2Entries.length, `${item.id} modifiers2 count`).toBe(item.modifiers2);

      for (const [key, mod] of [...mod1Entries, ...mod2Entries]) {
        expect(mod.code).toBe(key);
        expect(mod.code).toMatch(/^[0-9]{2}$/);
        expect(mod.name.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('enforces dual-contract geometry containment, Space cap clearance, and ARIA parity across all 49 entities × 4 primary affiliations (196 combinations)', () => {
    let checked = 0;

    for (const set of extendedSets) {
      for (const entityDef of Object.values(set.entities ?? {})) {
        for (const standardIdentity of PRIMARY_AFFILIATIONS) {
          const sidc = buildSidc({
            standardIdentity,
            symbolSet: set.code,
            entityCode: entityDef.code,
          });
          const result = renderSymbol(sidc, { sets: [set] });
          const label = `${set.id}:${entityDef.code}:id=${standardIdentity}`;

          expect(result.fallback, label).toBe(false);
          expect(result.ariaLabel.trim().length, label).toBeGreaterThan(0);
          expect(result.ariaLabel, label).toBe(describeSidc(sidc));
          assertSafeXml(result.svg);

          const frame = buildFrameGeometry(result.parsed);
          if (set.code === '05') {
            expect(findElementsByAttr(result.ast, 'data-layer', 'space-cap'), label).toHaveLength(
              1,
            );
          } else if (set.code === '40') {
            expect(
              findElementsByAttr(result.ast, 'data-layer', 'activity-corner'),
              label,
            ).toHaveLength(2);
          }

          const mainIconGroups = findElementsByAttr(result.ast, 'data-layer', 'main-icon');
          expect(mainIconGroups, label).toHaveLength(1);
          const mainIconGroup = mainIconGroups[0];
          expect(mainIconGroup, label).toBeDefined();
          if (mainIconGroup === undefined) continue;

          const points = sampleSubtreePoints(mainIconGroup, label);
          expect(points.length, `${label}: empty icon geometry`).toBeGreaterThan(0);

          for (const pt of points) {
            expect(
              CONSTRUCTION_OCTAGON.containsPoint(pt.x, pt.y, 0),
              `${label}: octagon point (${pt.x.toFixed(2)}, ${pt.y.toFixed(2)}) exceeded CONSTRUCTION_OCTAGON`,
            ).toBe(true);
            expect(
              frame.contour.containsPoint(pt.x, pt.y, 5.5),
              `${label}: octagon point (${pt.x.toFixed(2)}, ${pt.y.toFixed(2)}) violated >= 5.5u frame clearance`,
            ).toBe(true);
            if (set.code === '05') {
              expect(
                pt.y,
                `${label}: Space icon point y=${pt.y.toFixed(2)} must stay clear below Space cap y=${SPACE_CAP_Y}`,
              ).toBeGreaterThanOrEqual(SPACE_CAP_Y + 17);
            }
          }

          // Ensure legible typography (no micro-text smudges in main icons)
          for (const textNode of findElementsByTag(mainIconGroup, 'text')) {
            const fs = Number(textNode.attrs?.['font-size'] ?? 0);
            expect(fs, `${label}: main-icon font-size`).toBeGreaterThanOrEqual(16);
          }

          checked += 1;
        }
      }
    }

    expect(checked).toBe((17 + 18 + 14) * 4);
  });

  it('validates all 35 Sector 1 and Sector 2 modifiers across Space, Activities, and Cyberspace × 4 affiliations', () => {
    let checkedModifiers = 0;

    for (const set of extendedSets) {
      const sampleEntityCode = Object.keys(set.entities ?? {})[0];
      expect(sampleEntityCode).toBeDefined();
      if (sampleEntityCode === undefined) continue;

      for (const standardIdentity of PRIMARY_AFFILIATIONS) {
        for (const mod1 of Object.values(set.modifiers1 ?? {})) {
          const sidc = buildSidc({
            standardIdentity,
            symbolSet: set.code,
            entityCode: sampleEntityCode,
            modifier1: mod1.code,
          });
          const result = renderSymbol(sidc, { sets: [set] });
          const frame = buildFrameGeometry(result.parsed);
          const label = `${set.id}:mod1=${mod1.code}:id=${standardIdentity}`;

          expect(result.fallback, label).toBe(false);
          assertSafeXml(result.svg);

          const mod1Groups = findElementsByAttr(result.ast, 'data-layer', 'modifier-1');
          expect(mod1Groups, label).toHaveLength(1);
          const group = mod1Groups[0];
          if (group !== undefined) {
            const pts = sampleSubtreePoints(group, label);
            expect(pts.length, label).toBeGreaterThan(0);
            for (const pt of pts) {
              assertPointInRegion(pt, frame.contour.sector1Bounds, label);
              expect(
                frame.contour.containsPoint(pt.x, pt.y, 4.9),
                `${label}: point (${pt.x.toFixed(2)}, ${pt.y.toFixed(2)}) too close to frame`,
              ).toBe(true);
              if (set.code === '05') {
                expect(
                  pt.y,
                  `${label}: Space Sector 1 point y=${pt.y.toFixed(2)} must stay clear below Space cap y=${SPACE_CAP_Y}`,
                ).toBeGreaterThanOrEqual(SPACE_CAP_Y + 5);
              }
            }
            for (const textNode of findElementsByTag(group, 'text')) {
              const fs = Number(textNode.attrs?.['font-size'] ?? 0);
              expect(fs, `${label}: Sector 1 font-size`).toBeGreaterThanOrEqual(10.5);
              expect(fs, `${label}: Sector 1 font-size`).toBeLessThanOrEqual(12);
            }
          }
          checkedModifiers += 1;
        }

        for (const mod2 of Object.values(set.modifiers2 ?? {})) {
          const sidc = buildSidc({
            standardIdentity,
            symbolSet: set.code,
            entityCode: sampleEntityCode,
            modifier2: mod2.code,
          });
          const result = renderSymbol(sidc, { sets: [set] });
          const frame = buildFrameGeometry(result.parsed);
          const label = `${set.id}:mod2=${mod2.code}:id=${standardIdentity}`;

          expect(result.fallback, label).toBe(false);
          assertSafeXml(result.svg);

          const mod2Groups = findElementsByAttr(result.ast, 'data-layer', 'modifier-2');
          expect(mod2Groups, label).toHaveLength(1);
          const group = mod2Groups[0];
          if (group !== undefined) {
            const pts = sampleSubtreePoints(group, label);
            expect(pts.length, label).toBeGreaterThan(0);
            for (const pt of pts) {
              assertPointInRegion(pt, frame.contour.sector2Bounds, label);
              expect(
                frame.contour.containsPoint(pt.x, pt.y, 4.9),
                `${label}: point (${pt.x.toFixed(2)}, ${pt.y.toFixed(2)}) too close to frame`,
              ).toBe(true);
            }
            for (const textNode of findElementsByTag(group, 'text')) {
              const fs = Number(textNode.attrs?.['font-size'] ?? 0);
              expect(fs, `${label}: Sector 2 font-size`).toBeGreaterThanOrEqual(10.5);
              expect(fs, `${label}: Sector 2 font-size`).toBeLessThanOrEqual(12);
            }
          }
          checkedModifiers += 1;
        }
      }
    }

    expect(checkedModifiers).toBe(35 * 4);
  });

  it('composes Main Icon + Sector 1 + Sector 2 modifiers cleanly across all 4 themes, both theme modes, optical sizes, and legacy 2525C conversions', () => {
    const renderer = createRenderer({ sets: extendedSets });
    const samples = [
      buildSidc({ symbolSet: '05', entityCode: '110500', modifier1: '03', modifier2: '05' }),
      buildSidc({ symbolSet: '40', entityCode: '110200', modifier1: '03', modifier2: '01' }),
      buildSidc({ symbolSet: '60', entityCode: '110100', modifier1: '01', modifier2: '02' }),
    ];

    for (const sidc of samples) {
      for (const theme of THEME_NAMES) {
        for (const themeMode of ['resolved', 'css-vars'] as const) {
          for (const size of [20, 32, 64]) {
            const result = renderer.renderSymbol(sidc, { theme, themeMode, size });
            expect(result.fallback).toBe(false);
            assertSafeXml(result.svg);
            expect(findElementsByAttr(result.ast, 'data-layer', 'main-icon')).toHaveLength(1);
            expect(findElementsByAttr(result.ast, 'data-layer', 'modifier-1')).toHaveLength(1);
            expect(findElementsByAttr(result.ast, 'data-layer', 'modifier-2')).toHaveLength(1);
          }
        }
      }
    }

    // Legacy 15-char 2525C Space, Activities, and Cyberspace codes resolve to curated non-fallback icons
    const legacyVectors = [
      { sidc15: 'SFPPS----------', expectedAria: 'Friendly Satellite' },
      { sidc15: 'SFPPMR---------', expectedAria: 'Friendly Reconnaissance Satellite' },
      { sidc15: 'OHVPB----------', expectedAria: 'Hostile Bombing/IED Explosion' },
      { sidc15: 'OHOPDR---------', expectedAria: 'Hostile Civil Disturbance/Riot' },
      { sidc15: 'SFGPUCYD-------', expectedAria: 'Friendly Defensive Cyber Operations' },
      { sidc15: 'SHCPO----------', expectedAria: 'Hostile Offensive Cyber Operations' },
      { sidc15: 'SHCPX----------', expectedAria: 'Hostile Data Exfiltration/Breach' },
    ] as const;

    for (const { sidc15, expectedAria } of legacyVectors) {
      const converted = sidc15To20(sidc15);
      expect(converted.ok, sidc15).toBe(true);
      if (!converted.ok) continue;

      const rendered = renderer.renderSymbol(converted.sidc);
      expect(rendered.fallback, sidc15).toBe(false);
      expect(rendered.ariaLabel, sidc15).toBe(expectedAria);
      expect(describeSidc(converted.sidc), sidc15).toBe(expectedAria);
      assertSafeXml(rendered.svg);
    }
  });

  it('enforces strict entity metadata parity across all 11 shipped symbol sets and sidc/entities.ts', () => {
    const coreSetKeys = new Set(Object.keys(CORE_ENTITY_NAMES));
    const extendedSetKeys = new Set(Object.keys(EXTENDED_ENTITY_NAMES));

    // Zero Symbol Set key overlap between CORE_ENTITY_NAMES and EXTENDED_ENTITY_NAMES
    for (const key of coreSetKeys) {
      expect(extendedSetKeys.has(key), `Symbol Set "${key}" overlapped core/extended tables`).toBe(
        false,
      );
    }

    // Every one of the 224 shipped entities across all 11 sets matches sidc/entities.ts key + name 100%
    let shippedCount = 0;
    for (const set of allSymbolSets) {
      for (const [code, entityDef] of Object.entries(set.entities ?? {})) {
        shippedCount += 1;
        const label = `${set.code}:${code}`;
        expect(entityDef.code, label).toBe(code);
        expect(getEntityName(set.code, code), `${label} entity name parity`).toBe(entityDef.name);

        const sidc = buildSidc({ symbolSet: set.code, entityCode: code });
        const fromStandalone = describeSidc(sidc);
        const fromSets = describeSidc(sidc, { sets: allSymbolSets });
        const fromRender = renderSymbol(sidc, { sets: allSymbolSets }).ariaLabel;
        expect(fromSets, `${label} describeSidc({ sets }) vs standalone`).toBe(fromStandalone);
        expect(fromRender, `${label} renderSymbol vs describeSidc({ sets })`).toBe(fromSets);
      }
    }
    expect(shippedCount).toBe(224);

    // Exact 1-to-1 parity between EXTENDED_ENTITY_NAMES and the 4 extended symbol sets (05, 25, 40, 60)
    const extendedShippedSets = [
      spaceSymbolSet,
      controlMeasuresSymbolSet,
      activitiesSymbolSet,
      cyberspaceSymbolSet,
    ] as const;
    expect(Object.keys(EXTENDED_ENTITY_NAMES).sort()).toEqual(
      extendedShippedSets.map((set) => set.code).sort(),
    );

    let extendedCount = 0;
    for (const set of extendedShippedSets) {
      const table = EXTENDED_ENTITY_NAMES[set.code];
      expect(table, `Missing EXTENDED_ENTITY_NAMES table for ${set.code}`).toBeDefined();
      const setEntries = Object.fromEntries(
        Object.entries(set.entities ?? {}).map(([code, def]) => [code, def.name]),
      );
      expect(table, `Exact 1-to-1 parity for extended set ${set.code}`).toEqual(setEntries);
      extendedCount += Object.keys(setEntries).length;
    }
    expect(extendedCount).toBe(84);
  });
});

describe('Point Control Measures (25) & allSymbolSets barrel (Ticket 014)', () => {
  it('exports 35 curated unframed Point Control Measures and an 11-set allSymbolSets barrel while keeping coreSymbolSets at 7 sets', () => {
    expect(controlMeasuresSymbolSet.code).toBe('25');
    expect(controlMeasuresSymbolSet.id).toBe('control-measures');
    expect(controlMeasuresSymbolSet.name).toBe('Control Measures');

    const entries = Object.entries(controlMeasuresSymbolSet.entities ?? {});
    expect(entries.length).toBe(35);
    expect(entries.length).toBeGreaterThanOrEqual(25);
    expect(entries.length).toBeLessThanOrEqual(35);

    let bottomTipCount = 0;
    let centerCount = 0;

    for (const [key, def] of entries) {
      expect(def.code).toBe(key);
      expect(def.code).toMatch(/^[0-9]{6}$/);
      expect(def.name.trim().length).toBeGreaterThan(0);
      expect(def.layout, `${def.code} layout`).toBe('unframed');
      expect(
        def.anchor === 'bottom-tip' || def.anchor === 'center',
        `${def.code} explicit geospatial anchor`,
      ).toBe(true);
      expect(getEntityName('25', def.code)).toBe(def.name);
      expect(getCoreEntityName('25', def.code)).toBeUndefined();
      if (def.anchor === 'bottom-tip') bottomTipCount += 1;
      if (def.anchor === 'center') centerCount += 1;
    }

    expect(bottomTipCount).toBe(25);
    expect(centerCount).toBe(10);

    // sets/all has all 11 sets; sets/core remains strictly frozen at 7 v0.1 sets
    expect(allSymbolSets).toHaveLength(11);
    expect(allSymbolSets.slice(0, 7)).toEqual(coreSymbolSets);
    expect(allSymbolSets.map((set) => set.code)).toEqual([
      '01',
      '02',
      '10',
      '15',
      '20',
      '30',
      '35',
      '05',
      '25',
      '40',
      '60',
    ]);
    expect(coreSymbolSets).toHaveLength(7);
    expect(coreSymbolSets.map((set) => set.code)).not.toContain('25');
  });

  it('validates all 35 Control Measure entities across all 4 primary affiliations and all 4 built-in themes (unframed, halos, anchors, MapLibre offsets)', () => {
    const entries = Object.values(controlMeasuresSymbolSet.entities ?? {});

    for (const entityDef of entries) {
      for (const standardIdentity of PRIMARY_AFFILIATIONS) {
        const sidc = buildSidc({
          standardIdentity,
          symbolSet: '25',
          entityCode: entityDef.code,
        });

        for (const theme of THEME_NAMES) {
          const result = renderSymbol(sidc, {
            size: 64,
            theme,
            sets: [controlMeasuresSymbolSet],
          });
          const label = `25:${entityDef.code}:id=${standardIdentity}:theme=${theme}`;

          expect(result.fallback, label).toBe(false);
          expect(result.ariaLabel, label).toBe(describeSidc(sidc));
          assertSafeXml(result.svg);

          // Unframed contract: no enclosing affiliation frame-group
          expect(findElementsByAttr(result.ast, 'data-layer', 'frame-group'), label).toHaveLength(
            0,
          );
          const mainIconGroups = findElementsByAttr(result.ast, 'data-layer', 'main-icon');
          expect(mainIconGroups, label).toHaveLength(1);

          // Halo emission: present on low-light / high-contrast / monochrome, absent on default standard
          const halos = findElementsByAttr(result.ast, 'data-layer', 'control-measure-halo');
          if (theme === 'standard') {
            expect(halos.length, label).toBe(0);
          } else {
            expect(halos.length, label).toBeGreaterThanOrEqual(1);
          }

          // Exact geospatial anchor and MapLibre offset contract
          const [dx, dy] = computeMapLibreIconOffset(result.width, result.height, result.anchor);
          expect(
            Math.abs(dx),
            `${label}: horizontal offset should be centered`,
          ).toBeLessThanOrEqual(0.05);
          if (entityDef.anchor === 'bottom-tip') {
            // Tip sits at y=155 (55 base units below center 100); at 64px scale = 0.4 => dy = -22
            expect(dy, `${label}: bottom-tip vertical offset`).toBeCloseTo(-22, 1);
            expect(result.anchor.y, `${label}: anchor near bottom`).toBeGreaterThan(
              result.height * 0.75,
            );
          } else {
            expect(Math.abs(dy), `${label}: center vertical offset`).toBeLessThanOrEqual(0.05);
            expect([dx, dy], `${label}: exact zero MapLibre offset`).toEqual([0, 0]);
          }

          // Legible typography in main icon
          const mainIconGroup = mainIconGroups[0];
          if (mainIconGroup !== undefined) {
            for (const textNode of findElementsByTag(mainIconGroup, 'text')) {
              const fs = Number(textNode.attrs?.['font-size'] ?? 0);
              expect(fs, `${label}: main-icon font-size`).toBeGreaterThanOrEqual(18);
            }
          }
        }
      }
    }
  });

  it('supports Planned/Anticipated dashes, fill:false, halo overrides, css-vars, optical sizing (20px–64px), and legacy 2525C Set 25 conversion', () => {
    const checkpointSidc = buildSidc({
      symbolSet: '25',
      entityCode: '130300',
      status: SIDC_STATUSES.PLANNED_ANTICIPATED_SUSPECT,
    });
    const trpSidc = buildSidc({
      symbolSet: '25',
      entityCode: '240602',
    });

    // Planned/Anticipated dashed state & css-vars mode
    const planned = renderSymbol(checkpointSidc, {
      theme: 'low-light',
      themeMode: 'css-vars',
      sets: [controlMeasuresSymbolSet],
    });
    expect(planned.fallback).toBe(false);
    expect(planned.svg).toContain('stroke-dasharray="10 6"');
    expect(planned.svg).toContain('var(--msi-frame-stroke-');
    expect(planned.svg).toContain('data-layer="control-measure-halo"');
    assertSafeXml(planned.svg);

    // Explicit halo: true on standard theme emits halo; halo: false suppresses halo on low-light
    const standardWithHalo = renderSymbol(trpSidc, {
      theme: 'standard',
      halo: true,
      sets: [controlMeasuresSymbolSet],
    });
    expect(standardWithHalo.svg).toContain('data-layer="control-measure-halo"');

    const lowLightNoHalo = renderSymbol(trpSidc, {
      theme: 'low-light',
      halo: false,
      sets: [controlMeasuresSymbolSet],
    });
    expect(lowLightNoHalo.svg).not.toContain('data-layer="control-measure-halo"');

    // fill: false strips affiliation fill cleanly
    const noFill = renderSymbol(trpSidc, {
      theme: 'standard',
      fill: false,
      sets: [controlMeasuresSymbolSet],
    });
    expect(noFill.svg).not.toContain('#80E0FF');

    // Automatic opticalSizing across 20px–64px preserves exact MapLibre offsets and converges at 64px
    for (const size of [20, 24, 32, 48, 64] as const) {
      const scale = size / 160;
      const optCkp = renderSymbol(checkpointSidc, {
        size,
        theme: 'low-light',
        sets: [controlMeasuresSymbolSet],
      });
      const linCkp = renderSymbol(checkpointSidc, {
        size,
        theme: 'low-light',
        opticalSizing: false,
        sets: [controlMeasuresSymbolSet],
      });

      const [dx, dy] = computeMapLibreIconOffset(optCkp.width, optCkp.height, optCkp.anchor);
      expect(Math.abs(dx)).toBeLessThanOrEqual(0.05);
      expect(dy).toBeCloseTo(-55 * scale, 1);

      if (size < 64) {
        expect(optCkp.viewBox.width).toBeGreaterThan(linCkp.viewBox.width);
      } else {
        expect(optCkp.svg).toBe(linCkp.svg);
      }
    }

    // Legacy 15-char 2525C Control Measure vectors resolve to curated non-fallback graphics
    const renderer = createRenderer({ sets: allSymbolSets });
    const legacyVectors = [
      { sidc15: 'GFGPGPPK-------', expectedAria: 'Friendly Checkpoint' },
      { sidc15: 'GFGPGPPW-------', expectedAria: 'Friendly Waypoint' },
      { sidc15: 'GFGPGPLZ-------', expectedAria: 'Friendly Landing Zone' },
      { sidc15: 'GFGPGPO--------', expectedAria: 'Friendly Observation Post/Outpost' },
      { sidc15: 'GHFPPTS--------', expectedAria: 'Hostile Point/Single Target' },
      { sidc15: 'GHFPPTN--------', expectedAria: 'Hostile Nuclear Target' },
      { sidc15: 'GFFPPTR--------', expectedAria: 'Friendly Target Reference Point' },
      { sidc15: 'GHMPOM---------', expectedAria: 'Hostile Minefield Point' },
      { sidc15: 'GFSPPY---------', expectedAria: 'Friendly Casualty Collection Point' },
      { sidc15: 'GFSPPF---------', expectedAria: 'Friendly Forward Arming and Refueling Point' },
    ] as const;

    for (const { sidc15, expectedAria } of legacyVectors) {
      const converted = sidc15To20(sidc15);
      expect(converted.ok, sidc15).toBe(true);
      if (!converted.ok) continue;

      const rendered = renderer.renderSymbol(converted.sidc);
      expect(rendered.fallback, sidc15).toBe(false);
      expect(rendered.ariaLabel, sidc15).toBe(expectedAria);
      expect(describeSidc(converted.sidc), sidc15).toBe(expectedAria);
      assertSafeXml(rendered.svg);
    }
  });

  it('enforces strict entity metadata parity across all 11 shipped symbol sets and sidc/entities.ts', () => {
    const coreSetKeys = new Set(Object.keys(CORE_ENTITY_NAMES));
    const extendedSetKeys = new Set(Object.keys(EXTENDED_ENTITY_NAMES));

    // Zero Symbol Set key overlap between CORE_ENTITY_NAMES and EXTENDED_ENTITY_NAMES
    for (const key of coreSetKeys) {
      expect(extendedSetKeys.has(key), `Symbol Set "${key}" overlapped core/extended tables`).toBe(
        false,
      );
    }

    // Every one of the 224 shipped entities across all 11 sets matches sidc/entities.ts key + name 100%
    let shippedCount = 0;
    for (const set of allSymbolSets) {
      for (const [code, entityDef] of Object.entries(set.entities ?? {})) {
        shippedCount += 1;
        const label = `${set.code}:${code}`;
        expect(entityDef.code, label).toBe(code);
        expect(getEntityName(set.code, code), `${label} entity name parity`).toBe(entityDef.name);

        const sidc = buildSidc({ symbolSet: set.code, entityCode: code });
        const fromStandalone = describeSidc(sidc);
        const fromSets = describeSidc(sidc, { sets: allSymbolSets });
        const fromRender = renderSymbol(sidc, { sets: allSymbolSets }).ariaLabel;
        expect(fromSets, `${label} describeSidc({ sets }) vs standalone`).toBe(fromStandalone);
        expect(fromRender, `${label} renderSymbol vs describeSidc({ sets })`).toBe(fromSets);
      }
    }
    expect(shippedCount).toBe(224);

    // Exact 1-to-1 parity between EXTENDED_ENTITY_NAMES and the 4 extended symbol sets (05, 25, 40, 60)
    const extendedShippedSets = [
      spaceSymbolSet,
      controlMeasuresSymbolSet,
      activitiesSymbolSet,
      cyberspaceSymbolSet,
    ] as const;
    expect(Object.keys(EXTENDED_ENTITY_NAMES).sort()).toEqual(
      extendedShippedSets.map((set) => set.code).sort(),
    );

    let extendedCount = 0;
    for (const set of extendedShippedSets) {
      const table = EXTENDED_ENTITY_NAMES[set.code];
      expect(table, `Missing EXTENDED_ENTITY_NAMES table for ${set.code}`).toBeDefined();
      const setEntries = Object.fromEntries(
        Object.entries(set.entities ?? {}).map(([code, def]) => [code, def.name]),
      );
      expect(table, `Exact 1-to-1 parity for extended set ${set.code}`).toEqual(setEntries);
      extendedCount += Object.keys(setEntries).length;
    }
    expect(extendedCount).toBe(84);
  });
});
