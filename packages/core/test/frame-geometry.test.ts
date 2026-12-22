import { describe, expect, it } from 'vitest';
import {
  type AffiliationPaletteKey,
  type BattleDimension,
  buildFrameGeometry,
  buildSidc,
  CONSTRUCTION_OCTAGON,
  FRAME_SAFE_ZONE,
  type FrameGeometry,
  type IconRenderContext,
  parseSidc,
  renderSymbol,
  SIDC_STANDARD_IDENTITIES,
  SIDC_SYMBOL_SETS,
  type SvgChildNode,
  type SvgElementNode,
  type SymbolSetDefinition,
  svgCircle,
  svgLine,
  svgPath,
  svgPolygon,
  svgRect,
} from '../src/index.js';
import { measureSvgNodesBounds } from '../src/renderer/geometry.js';
import {
  entity,
  fullFrameBottomDome,
  fullFrameChevron,
  fullFrameCross,
  fullFrameDiagonal,
  fullFrameHorizontalBar,
  fullFrameVerticalBar,
  fullFrameWave,
} from '../src/sets-helpers.js';

const SPACE_CAP_Y = 53;

function getFrameFor(dimension: BattleDimension, shape: AffiliationPaletteKey): FrameGeometry {
  const parsed = parseSidc(
    buildSidc({
      symbolSet: DIMENSION_TO_SYMBOL_SET[dimension],
      standardIdentity: SHAPE_TO_IDENTITY[shape],
    }),
  );
  if (!parsed.ok) {
    throw new Error(`Invalid test SIDC for ${dimension}/${shape}`);
  }
  return buildFrameGeometry(parsed.value);
}

function getFrameForSymbolSet(
  symbolSet: (typeof SIDC_SYMBOL_SETS)[keyof typeof SIDC_SYMBOL_SETS],
  shape: AffiliationPaletteKey = 'friend',
): FrameGeometry {
  const parsed = parseSidc(
    buildSidc({
      symbolSet,
      standardIdentity: SHAPE_TO_IDENTITY[shape],
    }),
  );
  if (!parsed.ok) {
    throw new Error(`Invalid test SIDC for symbolSet=${symbolSet}`);
  }
  return buildFrameGeometry(parsed.value);
}

function extractPathControlPoints(pathD: string): Array<readonly [number, number]> {
  const tokens = pathD.match(/[a-zA-Z]|-?\d+(?:\.\d+)?/g) ?? [];
  const pts: Array<readonly [number, number]> = [];
  let i = 0;
  let cmd = '';
  let cx = 0;
  let cy = 0;

  const readNum = (): number => {
    const val = Number(tokens[i]);
    i += 1;
    return val;
  };

  while (i < tokens.length) {
    const tok = tokens[i];
    if (tok !== undefined && /^[a-zA-Z]$/.test(tok)) {
      cmd = tok;
      i += 1;
      if (cmd === 'Z' || cmd === 'z') continue;
    }
    switch (cmd) {
      case 'M':
      case 'L': {
        cx = readNum();
        cy = readNum();
        pts.push([cx, cy]);
        break;
      }
      case 'H': {
        cx = readNum();
        pts.push([cx, cy]);
        break;
      }
      case 'V': {
        cy = readNum();
        pts.push([cx, cy]);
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
        pts.push([cx, cy]);
        break;
      }
      default:
        break;
    }
  }

  return pts;
}

const ALL_DIMENSIONS: readonly BattleDimension[] = [
  'air',
  'space',
  'land-unit',
  'land-equipment',
  'land-installation',
  'sea-surface',
  'sea-subsurface',
  'activity',
  'cyberspace',
  'control-measure',
];

const ALL_SHAPES: readonly AffiliationPaletteKey[] = ['friend', 'hostile', 'neutral', 'unknown'];

const DIMENSION_TO_SYMBOL_SET: Readonly<
  Record<BattleDimension, (typeof SIDC_SYMBOL_SETS)[keyof typeof SIDC_SYMBOL_SETS]>
> = {
  air: SIDC_SYMBOL_SETS.AIR,
  space: SIDC_SYMBOL_SETS.SPACE,
  'land-unit': SIDC_SYMBOL_SETS.LAND_UNIT,
  'land-equipment': SIDC_SYMBOL_SETS.LAND_EQUIPMENT,
  'land-installation': SIDC_SYMBOL_SETS.LAND_INSTALLATIONS,
  'sea-surface': SIDC_SYMBOL_SETS.SEA_SURFACE,
  'sea-subsurface': SIDC_SYMBOL_SETS.SEA_SUBSURFACE,
  activity: SIDC_SYMBOL_SETS.ACTIVITY,
  cyberspace: SIDC_SYMBOL_SETS.CYBERSPACE,
  'control-measure': SIDC_SYMBOL_SETS.CONTROL_MEASURE,
};

const SHAPE_TO_IDENTITY: Readonly<
  Record<
    AffiliationPaletteKey,
    (typeof SIDC_STANDARD_IDENTITIES)[keyof typeof SIDC_STANDARD_IDENTITIES]
  >
> = {
  friend: SIDC_STANDARD_IDENTITIES.FRIEND,
  hostile: SIDC_STANDARD_IDENTITIES.HOSTILE,
  neutral: SIDC_STANDARD_IDENTITIES.NEUTRAL,
  unknown: SIDC_STANDARD_IDENTITIES.UNKNOWN,
};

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

describe('FrameContour — Exact Anchors, Chords, and Containment Across All 16 Frame Variants', () => {
  it('matches exact Section 3.1 analytical anchor coordinates on closed Land & Sea frames', () => {
    const friendRect = getFrameFor('land-unit', 'friend').contour;
    expect(friendRect.nw).toEqual({ x: 28, y: 52 });
    expect(friendRect.ne).toEqual({ x: 172, y: 52 });
    expect(friendRect.se).toEqual({ x: 172, y: 148 });
    expect(friendRect.sw).toEqual({ x: 28, y: 148 });
    expect(friendRect.top).toEqual({ x: 100, y: 52 });
    expect(friendRect.bottom).toEqual({ x: 100, y: 148 });
    expect(friendRect.left).toEqual({ x: 28, y: 100 });
    expect(friendRect.right).toEqual({ x: 172, y: 100 });

    const hostileDiamond = getFrameFor('land-unit', 'hostile').contour;
    expect(hostileDiamond.nw).toEqual({ x: 66, y: 66 });
    expect(hostileDiamond.ne).toEqual({ x: 134, y: 66 });
    expect(hostileDiamond.se).toEqual({ x: 134, y: 134 });
    expect(hostileDiamond.sw).toEqual({ x: 66, y: 134 });
    expect(hostileDiamond.top).toEqual({ x: 100, y: 32 });
    expect(hostileDiamond.bottom).toEqual({ x: 100, y: 168 });
    expect(hostileDiamond.left).toEqual({ x: 32, y: 100 });
    expect(hostileDiamond.right).toEqual({ x: 168, y: 100 });

    const neutralSquare = getFrameFor('land-unit', 'neutral').contour;
    expect(neutralSquare.nw).toEqual({ x: 45, y: 45 });
    expect(neutralSquare.ne).toEqual({ x: 155, y: 45 });
    expect(neutralSquare.se).toEqual({ x: 155, y: 155 });
    expect(neutralSquare.sw).toEqual({ x: 45, y: 155 });
    expect(neutralSquare.top).toEqual({ x: 100, y: 45 });
    expect(neutralSquare.bottom).toEqual({ x: 100, y: 155 });
    expect(neutralSquare.left).toEqual({ x: 45, y: 100 });
    expect(neutralSquare.right).toEqual({ x: 155, y: 100 });

    const unknownQuatrefoil = getFrameFor('land-unit', 'unknown').contour;
    expect(unknownQuatrefoil.nw).toEqual({ x: 64, y: 64 });
    expect(unknownQuatrefoil.ne).toEqual({ x: 136, y: 64 });
    expect(unknownQuatrefoil.se).toEqual({ x: 136, y: 136 });
    expect(unknownQuatrefoil.sw).toEqual({ x: 64, y: 136 });
    expect(unknownQuatrefoil.top).toEqual({ x: 100, y: 34 });
    expect(unknownQuatrefoil.bottom).toEqual({ x: 100, y: 166 });
    expect(unknownQuatrefoil.left).toEqual({ x: 34, y: 100 });
    expect(unknownQuatrefoil.right).toEqual({ x: 166, y: 100 });

    const friendCircle = getFrameFor('land-equipment', 'friend').contour;
    const circleDiag = 56 / Math.SQRT2;
    expect(friendCircle.nw.x).toBeCloseTo(100 - circleDiag, 6);
    expect(friendCircle.nw.y).toBeCloseTo(100 - circleDiag, 6);
    expect(friendCircle.ne.x).toBeCloseTo(100 + circleDiag, 6);
    expect(friendCircle.se.y).toBeCloseTo(100 + circleDiag, 6);
    expect(friendCircle.sw.x).toBeCloseTo(100 - circleDiag, 6);
    expect(friendCircle.top).toEqual({ x: 100, y: 44 });
    expect(friendCircle.bottom).toEqual({ x: 100, y: 156 });
    expect(friendCircle.left).toEqual({ x: 44, y: 100 });
    expect(friendCircle.right).toEqual({ x: 156, y: 100 });
  });

  it('matches exact analytical chord intersections (xSpan/ySpan) including lower Supply bar and open arches', () => {
    const friendRect = getFrameFor('land-unit', 'friend').contour;
    expect(friendRect.xSpan(126)).toEqual([28, 172]);
    expect(friendRect.xSpan(126, 5)).toEqual([33, 167]);
    expect(friendRect.ySpan(100)).toEqual([52, 148]);
    expect(friendRect.ySpan(100, 5)).toEqual([57, 143]);
    expect(friendRect.xSpan(51.9)).toBeNull();
    expect(friendRect.ySpan(27.9)).toBeNull();

    const hostileDiamond = getFrameFor('land-unit', 'hostile').contour;
    expect(hostileDiamond.xSpan(132)).toEqual([64, 136]);
    const diamondS1 = hostileDiamond.xSpan(58, 5);
    expect(diamondS1).not.toBeNull();
    expect(diamondS1?.[0]).toBeCloseTo(100 - (26 - 5 * Math.SQRT2), 6);
    expect(diamondS1?.[1]).toBeCloseTo(100 + (26 - 5 * Math.SQRT2), 6);

    const quatrefoil = getFrameFor('land-unit', 'unknown').contour;
    const qSupply = quatrefoil.xSpan(130);
    expect(qSupply).not.toBeNull();
    expect(qSupply?.[0]).toBeCloseTo(47.416876, 4);
    expect(qSupply?.[1]).toBeCloseTo(152.583124, 4);
    expect(quatrefoil.ySpan(130)?.[0]).toBeCloseTo(47.416876, 4);
    expect(quatrefoil.xSpan(64)).toEqual([64, 136]);
    expect(quatrefoil.xSpan(34)).toEqual([100, 100]);
    expect(quatrefoil.xSpan(33.9)).toBeNull();

    const circle = getFrameFor('sea-surface', 'friend').contour;
    const cSupply = circle.xSpan(128);
    expect(cSupply).not.toBeNull();
    expect(cSupply?.[0]).toBeCloseTo(100 - Math.sqrt(56 * 56 - 28 * 28), 6);
    expect(cSupply?.[1]).toBeCloseTo(100 + Math.sqrt(56 * 56 - 28 * 28), 6);

    const airHostile = getFrameFor('air', 'hostile').contour;
    const airHostileS1 = airHostile.xSpan(58, 5);
    expect(airHostileS1).not.toBeNull();
    expect(airHostileS1?.[0]).toBeCloseTo(100 - (11 * 18 - 5 * Math.hypot(10, 11)) / 10, 6);
    expect(airHostileS1?.[1]).toBeCloseTo(100 + (11 * 18 - 5 * Math.hypot(10, 11)) / 10, 6);
    expect(airHostile.ySpan(100)).toEqual([40, 155]);

    const airUnknown = getFrameFor('air', 'unknown').contour;
    expect(airUnknown.top).toEqual({ x: 100, y: 42.5 });
    expect(airUnknown.bottom).toEqual({ x: 100, y: 155 });
    expect(airUnknown.nw).toEqual({ x: 58, y: 68 });
    expect(airUnknown.ne).toEqual({ x: 142, y: 68 });
    expect(airUnknown.sw).toEqual({ x: 52, y: 155 });
    expect(airUnknown.se).toEqual({ x: 148, y: 155 });
    expect(airUnknown.xSpan(140)).toEqual([52, 148]);
    expect(airUnknown.left.x).toBeCloseTo(31.76, 1);
    expect(airUnknown.right.x).toBeCloseTo(168.24, 1);
  });

  it('maintains exact anchor boundary membership, chord consistency, and Air/Subsurface mirror symmetry across all 6×4 frame combinations', () => {
    for (const dimension of ALL_DIMENSIONS) {
      for (const shape of ALL_SHAPES) {
        const sidc = buildSidc({
          symbolSet: DIMENSION_TO_SYMBOL_SET[dimension],
          standardIdentity: SHAPE_TO_IDENTITY[shape],
        });
        const parsed = parseSidc(sidc);
        expect(parsed.ok).toBe(true);
        if (!parsed.ok) continue;

        const frame = buildFrameGeometry(parsed.value);
        const { contour } = frame;
        const label = `${dimension}/${shape}`;

        // All 8 anchors lie on the exact contour boundary (contained at inset=0, excluded at inset=0.5)
        const anchors = [
          contour.nw,
          contour.ne,
          contour.se,
          contour.sw,
          contour.top,
          contour.bottom,
          contour.left,
          contour.right,
        ];
        for (const anchor of anchors) {
          expect(contour.containsPoint(anchor.x, anchor.y, 0), `${label} anchor on contour`).toBe(
            true,
          );
          expect(
            contour.containsPoint(anchor.x, anchor.y, 0.5),
            `${label} anchor not strictly inset`,
          ).toBe(false);
        }

        // Horizontal symmetry of anchors around x = 100
        expect(contour.nw.x + contour.ne.x, `${label} nw/ne x symmetry`).toBeCloseTo(200, 6);
        expect(contour.nw.y, `${label} nw/ne y symmetry`).toBeCloseTo(contour.ne.y, 6);
        expect(contour.sw.x + contour.se.x, `${label} sw/se x symmetry`).toBeCloseTo(200, 6);
        expect(contour.sw.y, `${label} sw/se y symmetry`).toBeCloseTo(contour.se.y, 6);
        expect(contour.left.x + contour.right.x, `${label} left/right symmetry`).toBeCloseTo(
          200,
          6,
        );

        // Chord boundary precision across sample y and x slices at inset=0 and inset=5
        for (const inset of [0, 5]) {
          for (const y of [60, 75, 100, 125, 140]) {
            const xSpan = contour.xSpan(y, inset);
            if (xSpan !== null) {
              expect(xSpan[0] + xSpan[1], `${label} xSpan(${y}, ${inset}) sym`).toBeCloseTo(200, 5);
              expect(contour.containsPoint(xSpan[0], y, inset), `${label} xSpan left inside`).toBe(
                true,
              );
              expect(contour.containsPoint(xSpan[1], y, inset), `${label} xSpan right inside`).toBe(
                true,
              );
              expect(
                contour.containsPoint(xSpan[0] - 0.05, y, inset),
                `${label} xSpan left outside`,
              ).toBe(false);
              expect(
                contour.containsPoint(xSpan[1] + 0.05, y, inset),
                `${label} xSpan right outside`,
              ).toBe(false);
            }
          }

          for (const x of [60, 80, 100, 120, 140]) {
            const ySpan = contour.ySpan(x, inset);
            if (ySpan !== null) {
              expect(contour.containsPoint(x, ySpan[0], inset), `${label} ySpan top inside`).toBe(
                true,
              );
              expect(
                contour.containsPoint(x, ySpan[1], inset),
                `${label} ySpan bottom inside`,
              ).toBe(true);
              expect(
                contour.containsPoint(x, ySpan[0] - 0.05, inset),
                `${label} ySpan top outside`,
              ).toBe(false);
              expect(
                contour.containsPoint(x, ySpan[1] + 0.05, inset),
                `${label} ySpan bottom outside`,
              ).toBe(false);
            }
          }
        }

        // Excessive inset returns null and false; invalid negative inset throws RangeError
        expect(contour.xSpan(100, 100)).toBeNull();
        expect(contour.ySpan(100, 100)).toBeNull();
        expect(contour.containsPoint(100, 100, 100)).toBe(false);
        expect(() => contour.xSpan(100, -1)).toThrow(RangeError);
        expect(() => contour.ySpan(100, -1)).toThrow(RangeError);
        expect(() => contour.containsPoint(100, 100, Number.NaN)).toThrow(RangeError);
      }
    }

    // Exact vertical mirror symmetry between Air and Sea Subsurface frames across y = 100
    for (const shape of ALL_SHAPES) {
      const air = getFrameFor('air', shape).contour;
      const sub = getFrameFor('sea-subsurface', shape).contour;
      expect(sub.top.y).toBeCloseTo(200 - air.bottom.y, 6);
      expect(sub.bottom.y).toBeCloseTo(200 - air.top.y, 6);
      expect(sub.xSpan(142, 5)?.[0]).toBeCloseTo(air.xSpan(58, 5)?.[0] ?? Number.NaN, 6);
      expect(sub.sector2Bounds.width).toBeCloseTo(air.sector1Bounds.width, 6);
      expect(sub.sector1Bounds.width).toBeCloseTo(air.sector2Bounds.width, 6);
    }
  });
});

describe('CONSTRUCTION_OCTAGON & Frame-Contour-Aware Sector 1/2 Bounds', () => {
  it('exports the exact 8-vertex Construction Octagon while preserving FRAME_SAFE_ZONE', () => {
    expect(CONSTRUCTION_OCTAGON.vertices).toEqual([
      { x: 76, y: 70 },
      { x: 124, y: 70 },
      { x: 144, y: 88 },
      { x: 144, y: 112 },
      { x: 124, y: 130 },
      { x: 76, y: 130 },
      { x: 56, y: 112 },
      { x: 56, y: 88 },
    ]);
    expect(CONSTRUCTION_OCTAGON.bounds).toEqual({
      minX: 56,
      minY: 70,
      maxX: 144,
      maxY: 130,
      centerX: 100,
      centerY: 100,
      width: 88,
      height: 60,
    });

    // Octagon containment and chord queries
    for (const v of CONSTRUCTION_OCTAGON.vertices) {
      expect(CONSTRUCTION_OCTAGON.containsPoint(v.x, v.y)).toBe(true);
    }
    expect(CONSTRUCTION_OCTAGON.containsPoint(56, 70)).toBe(false); // chamfered corner excluded
    expect(CONSTRUCTION_OCTAGON.containsPoint(144, 130)).toBe(false);
    expect(CONSTRUCTION_OCTAGON.xSpan(100)).toEqual([56, 144]);
    expect(CONSTRUCTION_OCTAGON.xSpan(70)).toEqual([76, 124]);
    expect(CONSTRUCTION_OCTAGON.xSpan(69.9)).toBeNull();

    // Backward-compatible FRAME_SAFE_ZONE stays untouched
    expect(FRAME_SAFE_ZONE.mainIcon.width).toBe(64);
    expect(FRAME_SAFE_ZONE.mainIcon.height).toBe(52);
  });

  it('guarantees >= 5.5u perpendicular clearance for all 8 Construction Octagon vertices and >= 5.0u clearance for Sector 1/2 & fallback bounds across all 6×4 frames', () => {
    for (const dimension of ALL_DIMENSIONS) {
      for (const shape of ALL_SHAPES) {
        const contour = getFrameFor(dimension, shape).contour;
        const label = `${dimension}/${shape}`;

        // All 8 Construction Octagon vertices maintain >= 5.5u (and >= 5.9u) perpendicular clearance
        for (const vertex of CONSTRUCTION_OCTAGON.vertices) {
          expect(
            contour.containsPoint(vertex.x, vertex.y, 5.5),
            `${label}: octagon vertex (${vertex.x},${vertex.y}) clearance >= 5.5u`,
          ).toBe(true);
          expect(
            contour.containsPoint(vertex.x, vertex.y, 5.9),
            `${label}: octagon vertex (${vertex.x},${vertex.y}) clearance >= 5.9u`,
          ).toBe(true);
        }

        // Frame-contour-aware Sector 1 & Sector 2 bounds maintain >= 5.0u clearance and cap at [64, 136]
        const sectors = [
          { name: 'sector1Bounds', region: contour.sector1Bounds, minY: 58, maxY: 68 },
          { name: 'sector2Bounds', region: contour.sector2Bounds, minY: 132, maxY: 142 },
          {
            name: 'sector1Fallback',
            region: CONSTRUCTION_OCTAGON.sector1Fallback,
            minY: 58,
            maxY: 68,
          },
          {
            name: 'sector2Fallback',
            region: CONSTRUCTION_OCTAGON.sector2Fallback,
            minY: 132,
            maxY: 142,
          },
        ];

        for (const { name, region, minY, maxY } of sectors) {
          expect(region.minY, `${label} ${name}.minY`).toBe(minY);
          expect(region.maxY, `${label} ${name}.maxY`).toBe(maxY);
          expect(region.minX, `${label} ${name}.minX >= 64`).toBeGreaterThanOrEqual(64);
          expect(region.maxX, `${label} ${name}.maxX <= 136`).toBeLessThanOrEqual(136);
          expect(region.minX, `${label} ${name} contains fallback minX`).toBeLessThanOrEqual(88);
          expect(region.maxX, `${label} ${name} contains fallback maxX`).toBeGreaterThanOrEqual(
            112,
          );

          const corners: ReadonlyArray<readonly [number, number]> = [
            [region.minX, region.minY],
            [region.maxX, region.minY],
            [region.minX, region.maxY],
            [region.maxX, region.maxY],
          ];
          for (const [cx, cy] of corners) {
            expect(
              contour.containsPoint(cx, cy, 5.0),
              `${label} ${name} corner (${cx.toFixed(2)},${cy.toFixed(2)}) clearance >= 5.0u`,
            ).toBe(true);
          }
        }
      }
    }

    // Spot-check frame-aware Sector 1 widths matching ADR-0002 & study Section 3.2
    expect(getFrameFor('land-unit', 'friend').contour.sector1Bounds.width).toBe(72);
    expect(getFrameFor('land-unit', 'hostile').contour.sector1Bounds.width).toBeCloseTo(37.86, 1);
    expect(getFrameFor('air', 'hostile').contour.sector1Bounds.width).toBeCloseTo(24.73, 1);
    expect(getFrameFor('sea-subsurface', 'hostile').contour.sector2Bounds.width).toBeCloseTo(
      24.73,
      1,
    );
  });
});

describe('Deterministic XSS-Safe <clipPath> & IconRenderContext Integration', () => {
  const fullFrameTestSet: SymbolSetDefinition = {
    code: '10',
    id: 'land-unit-test',
    name: 'Land Unit Test',
    entities: {
      '120300': entity('120300', 'Amphibious', (ctx) => [fullFrameWave(ctx, 100, 7, 2)], {
        layout: 'full-frame',
        clipToFrame: true,
      }),
      '121100': entity('121100', 'Infantry', (ctx) => fullFrameCross(ctx), {
        layout: 'full-frame',
      }),
    },
  };

  it('passes contour and frame-aware octagon inside IconRenderContext alongside frame', () => {
    let capturedCtx: IconRenderContext | undefined;
    const spySet: SymbolSetDefinition = {
      code: '10',
      id: 'spy-set',
      name: 'Spy Set',
      entities: {
        '121100': entity('121100', 'Spy', (ctx) => {
          capturedCtx = ctx;
          return fullFrameCross(ctx);
        }),
      },
    };

    const result = renderSymbol(
      buildSidc({ symbolSet: '10', standardIdentity: '6', entityCode: '121100' }),
      { sets: [spySet] },
    );

    expect(result.fallback).toBe(false);
    expect(capturedCtx).toBeDefined();
    expect(capturedCtx?.contour).toBe(capturedCtx?.frame.contour);
    expect(capturedCtx?.octagon).toBe(capturedCtx?.frame.octagon);
    expect(capturedCtx?.octagon.sector1).toEqual(capturedCtx?.contour.sector1Bounds);
    expect(capturedCtx?.octagon.sector2).toEqual(capturedCtx?.contour.sector2Bounds);
  });

  it('emits deterministic, collision-free <defs><clipPath> only when clipToFrame is enabled and supports idPrefix scoping', () => {
    const sidcClippedFriend = buildSidc({
      symbolSet: '10',
      standardIdentity: '3',
      entityCode: '120300',
    });
    const sidcClippedHostile = buildSidc({
      symbolSet: '10',
      standardIdentity: '6',
      entityCode: '120300',
    });
    const sidcUnclipped = buildSidc({
      symbolSet: '10',
      standardIdentity: '3',
      entityCode: '121100',
    });

    // Unclipped icon emits no <defs> or clip-path
    const unclipped = renderSymbol(sidcUnclipped, { sets: [fullFrameTestSet] });
    expect(findElementsByTag(unclipped.ast, 'defs')).toHaveLength(0);
    expect(findElementsByTag(unclipped.ast, 'clipPath')).toHaveLength(0);
    expect(unclipped.svg).not.toContain('clip-path=');

    // Clipped icon emits deterministic <defs><clipPath id="msi-fc-..."> and <g clip-path="url(#...)">
    const first = renderSymbol(sidcClippedFriend, { sets: [fullFrameTestSet] });
    const second = renderSymbol(sidcClippedFriend, { sets: [fullFrameTestSet] });
    expect(first.svg).toBe(second.svg);

    const defs = findElementsByTag(first.ast, 'defs');
    const clipPaths = findElementsByTag(first.ast, 'clipPath');
    expect(defs).toHaveLength(1);
    expect(clipPaths).toHaveLength(1);

    const clipId = String(clipPaths[0]?.attrs?.id ?? '');
    expect(clipId).toMatch(/^msi-fc-land-unit-friend-[0-9a-f]{8}$/);
    const clipPathChild = clipPaths[0]?.children?.[0];
    expect(clipPathChild?.kind).toBe('element');
    if (clipPathChild?.kind === 'element') {
      expect(clipPathChild.tag).toBe('path');
      expect(clipPathChild.attrs?.d).toBe('M 28 52 H 172 V 148 H 28 Z');
    }

    const mainIcon = findElementsByAttr(first.ast, 'data-layer', 'main-icon')[0];
    expect(mainIcon?.attrs?.['clip-path']).toBe(`url(#${clipId})`);
    expect(first.svg).toContain(`<defs><clipPath id="${clipId}">`);
    expect(first.svg).toContain(`clip-path="url(#${clipId})"`);

    // Different frame shapes produce distinct collision-free clipPath IDs
    const hostile = renderSymbol(sidcClippedHostile, { sets: [fullFrameTestSet] });
    const hostileClipId = String(findElementsByTag(hostile.ast, 'clipPath')[0]?.attrs?.id ?? '');
    expect(hostileClipId).toMatch(/^msi-fc-land-unit-hostile-[0-9a-f]{8}$/);
    expect(hostileClipId).not.toBe(clipId);

    // Optional idPrefix enables per-instance scoping without breaking determinism
    const scopedA = renderSymbol(sidcClippedFriend, {
      sets: [fullFrameTestSet],
      idPrefix: 'unit-alpha',
    });
    const scopedB = renderSymbol(sidcClippedFriend, {
      sets: [fullFrameTestSet],
      idPrefix: 'unit-bravo',
    });
    const scopedIdA = String(findElementsByTag(scopedA.ast, 'clipPath')[0]?.attrs?.id ?? '');
    const scopedIdB = String(findElementsByTag(scopedB.ast, 'clipPath')[0]?.attrs?.id ?? '');
    expect(scopedIdA).toMatch(/^msi-fc-unit-alpha-land-unit-friend-[0-9a-f]{8}$/);
    expect(scopedIdB).toMatch(/^msi-fc-unit-bravo-land-unit-friend-[0-9a-f]{8}$/);
    expect(scopedIdA).not.toBe(scopedIdB);

    // Unsafe idPrefix payloads are rejected cleanly
    const badPrefixes = ['bad id', 'a" onclick="alert(1)', 'javascript:alert(1)', '../evil', 'a#b'];
    for (const bad of badPrefixes) {
      expect(() =>
        renderSymbol(sidcClippedFriend, { sets: [fullFrameTestSet], idPrefix: bad }),
      ).toThrow(RangeError);
    }

    // All distinct framed dimensions × shapes produce unique default clipPath IDs via renderSymbol
    const uniqueIds = new Set<string>();
    const framedDimensions = ALL_DIMENSIONS.filter((dim) => dim !== 'control-measure');
    for (const dimension of framedDimensions) {
      const symbolSet = DIMENSION_TO_SYMBOL_SET[dimension];
      const clippedSet: SymbolSetDefinition = {
        code: symbolSet,
        id: `clip-${dimension}`,
        name: `Clip ${dimension}`,
        entities: {
          '120300': entity('120300', 'Clipped', (ctx) => [fullFrameWave(ctx, 100, 7, 2)], {
            layout: 'full-frame',
            clipToFrame: true,
          }),
        },
      };
      for (const shape of ALL_SHAPES) {
        const rendered = renderSymbol(
          buildSidc({
            symbolSet,
            standardIdentity: SHAPE_TO_IDENTITY[shape],
            entityCode: '120300',
          }),
          { sets: [clippedSet] },
        );
        const emittedId = String(findElementsByTag(rendered.ast, 'clipPath')[0]?.attrs?.id ?? '');
        expect(emittedId).toMatch(/^msi-fc-/);
        uniqueIds.add(emittedId);
      }
    }
    expect(uniqueIds.size).toBe(framedDimensions.length * ALL_SHAPES.length);
  });
});

describe('Extended Frame Geometry — Space (05), Activities (40), Cyberspace (60), and Control Measures (25)', () => {
  it('resolves distinct battle dimensions for Space (05/06/50), Activities (40), Cyberspace (60), and Control Measures (25)', () => {
    expect(getFrameForSymbolSet(SIDC_SYMBOL_SETS.AIR).dimension).toBe('air');
    expect(getFrameForSymbolSet(SIDC_SYMBOL_SETS.AIR_MISSILE).dimension).toBe('air');
    expect(getFrameForSymbolSet(SIDC_SYMBOL_SETS.SIGINT_AIR).dimension).toBe('air');
    expect(getFrameForSymbolSet(SIDC_SYMBOL_SETS.SPACE).dimension).toBe('space');
    expect(getFrameForSymbolSet(SIDC_SYMBOL_SETS.SPACE_MISSILE).dimension).toBe('space');
    expect(getFrameForSymbolSet(SIDC_SYMBOL_SETS.SIGINT_SPACE).dimension).toBe('space');
    expect(getFrameForSymbolSet(SIDC_SYMBOL_SETS.ACTIVITY).dimension).toBe('activity');
    expect(getFrameForSymbolSet(SIDC_SYMBOL_SETS.CYBERSPACE).dimension).toBe('cyberspace');
    expect(getFrameForSymbolSet(SIDC_SYMBOL_SETS.CONTROL_MEASURE).dimension).toBe(
      'control-measure',
    );
  });

  it('produces exact top-cap-aware analytical contours for all 4 Space (05) affiliation shapes', () => {
    for (const shape of ALL_SHAPES) {
      const parsed = parseSidc(
        buildSidc({
          symbolSet: SIDC_SYMBOL_SETS.SPACE,
          standardIdentity: SHAPE_TO_IDENTITY[shape],
        }),
      );
      expect(parsed.ok).toBe(true);
      if (!parsed.ok) continue;

      const frame = buildFrameGeometry(parsed.value);
      expect(frame.dimension).toBe('space');
      expect(frame.isOpenFrame).toBe(true);
      expect(frame.isUnframed).toBe(false);
      expect(frame.spaceCapPath).toBeDefined();

      // Interior contour starts cleanly at the bottom of the Space top cap (y = SPACE_CAP_Y = 53)
      const { contour } = frame;
      expect(contour.top).toEqual({ x: 100, y: SPACE_CAP_Y });
      expect(contour.xSpan(SPACE_CAP_Y - 0.1)).toBeNull();
      expect(contour.containsPoint(100, SPACE_CAP_Y - 0.1)).toBe(false);
      expect(contour.containsPoint(100, SPACE_CAP_Y)).toBe(true);
      expect(contour.ySpan(100)?.[0]).toBeCloseTo(SPACE_CAP_Y, 6);
      expect(contour.ySpan(100, 5)?.[0]).toBeCloseTo(SPACE_CAP_Y + 5, 6);

      // Sector 1 band (y in [58, 68]) and Construction Octagon (y >= 70) maintain >= 5.0u / >= 17u clearance from the cap
      expect(contour.sector1Bounds.minY).toBe(58);
      expect(contour.sector1Bounds.minY - SPACE_CAP_Y).toBeGreaterThanOrEqual(5);
      for (const vertex of CONSTRUCTION_OCTAGON.vertices) {
        expect(vertex.y - SPACE_CAP_Y).toBeGreaterThanOrEqual(17);
        expect(contour.containsPoint(vertex.x, vertex.y, 5.9)).toBe(true);
      }
    }

    // Spot-check Space Neutral contour corners align with cap bottom y = 53
    const spaceNeutral = getFrameFor('space', 'neutral').contour;
    expect(spaceNeutral.nw).toEqual({ x: 45, y: SPACE_CAP_Y });
    expect(spaceNeutral.ne).toEqual({ x: 155, y: SPACE_CAP_Y });
    expect(spaceNeutral.xSpan(SPACE_CAP_Y)).toEqual([45, 155]);

    // Spot-check Space Hostile cap chord at y = 53 matches roof intersection [85.7, 114.3]
    const spaceHostile = getFrameFor('space', 'hostile').contour;
    const hostileCapSpan = spaceHostile.xSpan(SPACE_CAP_Y);
    expect(hostileCapSpan?.[0]).toBeCloseTo(85.7, 2);
    expect(hostileCapSpan?.[1]).toBeCloseTo(114.3, 2);

    // Spot-check Space Friend cap chord at y = 53 matches dome intersection [71.43, 128.57]
    const spaceFriend = getFrameFor('space', 'friend').contour;
    const friendCapSpan = spaceFriend.xSpan(SPACE_CAP_Y);
    expect(friendCapSpan?.[0]).toBeCloseTo(71.43, 2);
    expect(friendCapSpan?.[1]).toBeCloseTo(128.57, 2);

    // Spot-check Space Unknown cap chord at y = 53 matches top-lobe intersection [66.82, 133.18]
    const spaceUnknown = getFrameFor('space', 'unknown').contour;
    const unknownCapSpan = spaceUnknown.xSpan(SPACE_CAP_Y);
    expect(unknownCapSpan?.[0]).toBeCloseTo(66.82, 2);
    expect(unknownCapSpan?.[1]).toBeCloseTo(133.18, 2);
  });

  it('keeps Activities (40) corner markers strictly inside the frame and >= 5.0u clear of Sector 1/2 and Construction Octagon', () => {
    const distToRect = (
      x: number,
      y: number,
      rect: { minX: number; minY: number; maxX: number; maxY: number },
    ): number => {
      const dx = Math.max(0, rect.minX - x, x - rect.maxX);
      const dy = Math.max(0, rect.minY - y, y - rect.maxY);
      return Math.hypot(dx, dy);
    };

    for (const shape of ALL_SHAPES) {
      const frame = getFrameFor('activity', shape);
      expect(frame.dimension).toBe('activity');
      expect(frame.isOpenFrame).toBe(false);
      expect(frame.isUnframed).toBe(false);
      expect(frame.activityCornerPaths).toHaveLength(2);

      for (const pathD of frame.activityCornerPaths ?? []) {
        const points = extractPathControlPoints(pathD);
        expect(points.length).toBeGreaterThan(0);

        const xs = points.map(([x]) => x);
        const ys = points.map(([, y]) => y);
        const minX = Math.min(...xs);
        const maxX = Math.max(...xs);
        const minY = Math.min(...ys);
        const maxY = Math.max(...ys);

        expect(minX).toBeGreaterThanOrEqual(frame.frameBBox.minX - 0.05);
        expect(maxX).toBeLessThanOrEqual(frame.frameBBox.maxX + 0.05);
        expect(minY).toBeGreaterThanOrEqual(frame.frameBBox.minY - 0.05);
        expect(maxY).toBeLessThanOrEqual(frame.frameBBox.maxY + 0.05);

        const samplePoints: Array<readonly [number, number]> = [
          [minX, minY],
          [maxX, minY],
          [minX, maxY],
          [maxX, maxY],
        ];
        for (const [px, py] of samplePoints) {
          expect(
            distToRect(px, py, frame.contour.sector1Bounds),
            `activity/${shape} corner clearance to sector1`,
          ).toBeGreaterThanOrEqual(4.95);
          expect(
            distToRect(px, py, frame.contour.sector2Bounds),
            `activity/${shape} corner clearance to sector2`,
          ).toBeGreaterThanOrEqual(60);
          expect(
            CONSTRUCTION_OCTAGON.containsPoint(px, py),
            `activity/${shape} corner outside octagon`,
          ).toBe(false);
        }
      }
    }
  });

  it('produces closed ground contours for Cyberspace (60) and unframed square contours for Control Measures (25)', () => {
    for (const shape of ALL_SHAPES) {
      const cyber = getFrameFor('cyberspace', shape);
      expect(cyber.dimension).toBe('cyberspace');
      expect(cyber.isOpenFrame).toBe(false);
      expect(cyber.isUnframed).toBe(false);
      expect(cyber.spaceCapPath).toBeUndefined();
      expect(cyber.activityCornerPaths).toBeUndefined();
      expect(cyber.contour).toBe(getFrameFor('land-unit', shape).contour);

      const cm = getFrameFor('control-measure', shape);
      expect(cm.dimension).toBe('control-measure');
      expect(cm.isOpenFrame).toBe(false);
      expect(cm.isUnframed).toBe(true);
      expect(cm.contour.nw).toEqual({ x: 45, y: 45 });
      expect(cm.contour.se).toEqual({ x: 155, y: 155 });
      expect(cm.contour.bottom).toEqual({ x: 100, y: 155 });
      expect(cm.octagon.sector1).toEqual(cm.contour.sector1Bounds);
    }
  });

  it('produces consistent fillPath, strokePath, frameBBox, anchors, auxiliary marks, and contour bounds across every (BattleDimension, AffiliationPaletteKey) pair', () => {
    for (const dimension of ALL_DIMENSIONS) {
      for (const shape of ALL_SHAPES) {
        const frame = getFrameFor(dimension, shape);
        const label = `${dimension}/${shape}`;

        // 1. Open vs closed SVG path contract
        if (frame.isOpenFrame) {
          expect(frame.strokePath.endsWith('Z'), `${label} open strokePath unclosed`).toBe(false);
          expect(frame.fillPath, `${label} open fillPath closes strokePath`).toBe(
            `${frame.strokePath} Z`,
          );
        } else {
          expect(frame.fillPath, `${label} closed fillPath === strokePath`).toBe(frame.strokePath);
          expect(frame.fillPath.endsWith(' Z'), `${label} closed path ends with Z`).toBe(true);
        }

        // 2. Measured SVG fillPath bounds match frameBBox exactly (floor/ceil for Bezier sub-pixel extrema)
        const measuredFill = measureSvgNodesBounds([svgPath(frame.fillPath)]);
        expect(measuredFill, `${label} measurable fillPath`).toBeDefined();
        if (measuredFill !== undefined) {
          expect(Math.floor(measuredFill.bbox.minX + 1e-6), `${label} fillPath minX`).toBe(
            frame.frameBBox.minX,
          );
          expect(Math.floor(measuredFill.bbox.minY + 1e-6), `${label} fillPath minY`).toBe(
            frame.frameBBox.minY,
          );
          expect(Math.ceil(measuredFill.bbox.maxX - 1e-6), `${label} fillPath maxX`).toBe(
            frame.frameBBox.maxX,
          );
          expect(Math.ceil(measuredFill.bbox.maxY - 1e-6), `${label} fillPath maxY`).toBe(
            frame.frameBBox.maxY,
          );
        }

        // 3. Analytical contour extents align with frameBBox (accounting for Space top cap at y = 53)
        expect(Math.floor(frame.contour.left.x + 1e-6), `${label} contour left vs minX`).toBe(
          frame.frameBBox.minX,
        );
        expect(Math.ceil(frame.contour.right.x - 1e-6), `${label} contour right vs maxX`).toBe(
          frame.frameBBox.maxX,
        );
        expect(Math.ceil(frame.contour.bottom.y - 1e-6), `${label} contour bottom vs maxY`).toBe(
          frame.frameBBox.maxY,
        );

        if (dimension === 'space') {
          expect(frame.contour.top.y, `${label} Space contour top at SPACE_CAP_Y`).toBe(
            SPACE_CAP_Y,
          );
          expect(frame.spaceCapPath, `${label} Space cap path present`).toBeDefined();
          const measuredCap = measureSvgNodesBounds([svgPath(frame.spaceCapPath ?? '')]);
          expect(measuredCap, `${label} measurable Space cap`).toBeDefined();
          const capChord = frame.contour.xSpan(SPACE_CAP_Y);
          expect(capChord, `${label} Space cap chord`).not.toBeNull();
          if (measuredCap !== undefined && measuredFill !== undefined && capChord !== null) {
            expect(measuredCap.bbox.maxY, `${label} Space cap bottom edge`).toBeCloseTo(
              SPACE_CAP_Y,
              2,
            );
            expect(measuredCap.bbox.minX, `${label} Space cap left chord`).toBeCloseTo(
              capChord[0],
              1,
            );
            expect(measuredCap.bbox.maxX, `${label} Space cap right chord`).toBeCloseTo(
              capChord[1],
              1,
            );
            expect(measuredCap.bbox.minY, `${label} Space cap apex vs fillPath minY`).toBeCloseTo(
              measuredFill.bbox.minY,
              1,
            );
          }
        } else {
          expect(frame.spaceCapPath, `${label} no Space cap`).toBeUndefined();
          expect(Math.floor(frame.contour.top.y + 1e-6), `${label} contour top vs minY`).toBe(
            frame.frameBBox.minY,
          );
        }

        // 4. Installation bar & bbox consistency
        if (dimension === 'land-installation') {
          expect(frame.installationBar, `${label} installationBar present`).toBeDefined();
          if (frame.installationBar !== undefined) {
            expect(frame.bbox.minY, `${label} bbox includes installationBar`).toBe(
              frame.installationBar.y,
            );
            expect(frame.bbox.maxY, `${label} bbox bottom matches frameBBox`).toBe(
              frame.frameBBox.maxY,
            );
          }
        } else {
          expect(frame.installationBar, `${label} no installationBar`).toBeUndefined();
          expect(frame.bbox, `${label} bbox equals frameBBox`).toEqual(frame.frameBBox);
        }

        // 5. Attachment anchors stay grounded within frameBBox (HQ on left side, symmetric Feint)
        expect(frame.hqAttachX, `${label} hqAttachX >= minX`).toBeGreaterThanOrEqual(
          frame.frameBBox.minX,
        );
        expect(frame.hqAttachX, `${label} hqAttachX < center`).toBeLessThan(100);
        expect(frame.hqAttachY, `${label} hqAttachY >= minY`).toBeGreaterThanOrEqual(
          frame.frameBBox.minY,
        );
        expect(frame.hqAttachY, `${label} hqAttachY <= maxY`).toBeLessThanOrEqual(
          frame.frameBBox.maxY,
        );
        expect(frame.feintLeftX + frame.feintRightX, `${label} feint X symmetry`).toBe(200);
        expect(frame.feintLeftX, `${label} feintLeftX >= minX`).toBeGreaterThanOrEqual(
          frame.frameBBox.minX,
        );
        expect(frame.feintRightX, `${label} feintRightX <= maxX`).toBeLessThanOrEqual(
          frame.frameBBox.maxX,
        );
        expect(frame.feintBaseY, `${label} feintBaseY >= minY`).toBeGreaterThanOrEqual(
          frame.frameBBox.minY,
        );
        expect(frame.feintBaseY, `${label} feintBaseY <= maxY`).toBeLessThanOrEqual(
          frame.frameBBox.maxY,
        );

        // 6. Octagon Sector 1/2 bounds stay synchronized with contour
        expect(frame.octagon.sector1, `${label} octagon.sector1 === contour.sector1Bounds`).toBe(
          frame.contour.sector1Bounds,
        );
        expect(frame.octagon.sector2, `${label} octagon.sector2 === contour.sector2Bounds`).toBe(
          frame.contour.sector2Bounds,
        );
      }
    }

    // 7. Exact parametric SVG path parity for curved & composite shapes
    expect(getFrameFor('land-unit', 'friend').fillPath).toBe('M 28 52 H 172 V 148 H 28 Z');
    expect(getFrameFor('land-equipment', 'friend').fillPath).toBe(
      'M 44 100 A 56 56 0 1 1 156 100 A 56 56 0 1 1 44 100 Z',
    );
    expect(getFrameFor('land-unit', 'hostile').fillPath).toBe(
      'M 100 32 L 168 100 L 100 168 L 32 100 Z',
    );
    expect(getFrameFor('land-unit', 'neutral').fillPath).toBe('M 45 45 H 155 V 155 H 45 Z');
    expect(getFrameFor('land-unit', 'unknown').fillPath).toBe(
      'M 64 64 A 36 30 0 0 1 136 64 A 30 36 0 0 1 136 136 A 36 30 0 0 1 64 136 A 30 36 0 0 1 64 64 Z',
    );
    expect(getFrameFor('air', 'unknown').strokePath).toBe(
      'M 52 155 V 132 C 24 128 24 74 58 68 C 64 34 136 34 142 68 C 176 74 176 128 148 132 V 155',
    );
    expect(getFrameFor('sea-subsurface', 'unknown').strokePath).toBe(
      'M 52 45 V 68 C 24 72 24 126 58 132 C 64 166 136 166 142 132 C 176 126 176 72 148 68 V 45',
    );
    expect(getFrameFor('space', 'friend').spaceCapPath).toBe(
      'M 71.43 53 A 55 55 0 0 1 128.57 53 Z',
    );
    expect(getFrameFor('space', 'hostile').spaceCapPath).toBe('M 85.7 53 L 100 40 L 114.3 53 Z');
    expect(getFrameFor('space', 'neutral').spaceCapPath).toBe('M 45 53 V 45 H 155 V 53 Z');
    expect(getFrameFor('space', 'unknown').spaceCapPath).toBe(
      'M 66.82 53 C 83.13 39 116.87 39 133.18 53 Z',
    );
    expect(getFrameFor('activity', 'friend').activityCornerPaths).toEqual([
      'M 28 52 H 44 V 62 H 28 Z',
      'M 156 52 H 172 V 62 H 156 Z',
    ]);
    expect(getFrameFor('activity', 'hostile').activityCornerPaths).toEqual([
      'M 92 40 L 83 49 L 87 53 L 96 44 Z',
      'M 108 40 L 117 49 L 113 53 L 104 44 Z',
    ]);
    expect(getFrameFor('activity', 'neutral').activityCornerPaths).toEqual([
      'M 45 45 H 58 V 55 H 45 Z',
      'M 142 45 H 155 V 55 H 142 Z',
    ]);
    expect(getFrameFor('activity', 'unknown').activityCornerPaths).toEqual([
      'M 67.01 52 A 36 30 0 0 1 78.4 40 L 82 44 L 74 52 Z',
      'M 121.6 40 A 36 30 0 0 1 132.99 52 L 126 52 L 118 44 Z',
    ]);
  });

  it('expands unframed viewBox accurately for curved paths, elliptical arc crests, compound primitives, and thick strokes via renderSymbol', () => {
    const pinPath =
      'M 100 32 C 76 32 60 49 60 71 C 60 96 100 168 100 168 C 100 168 140 96 140 71 C 140 49 124 32 100 32 Z';
    const measureSet: SymbolSetDefinition = {
      code: '25',
      id: 'unframed-bounds-test',
      name: 'Unframed Bounds Test',
      entities: {
        '130001': entity(
          '130001',
          'Thick Pin',
          [svgPath(pinPath, { stroke: '#000', 'stroke-width': 12 })],
          { layout: 'unframed', anchor: 'bottom-tip' },
        ),
        '130002': entity(
          '130002',
          'Tall Arc',
          [svgPath('M 60 80 A 40 45 0 0 1 140 80', { stroke: '#000', 'stroke-width': 4 })],
          { layout: 'unframed' },
        ),
        '130003': entity(
          '130003',
          'Compound Primitives',
          [
            svgRect(70, 60, 60, 40),
            svgCircle(100, 100, 30),
            svgLine(30, 100, 170, 100, { stroke: '#000', 'stroke-width': 16 }),
            svgPolygon('100,30 120,172 80,172'),
          ],
          { layout: 'unframed' },
        ),
      },
    };

    // Thick pin (minY=32, maxY=168, maxHalfStroke=6 -> padding=10 -> minY<=22, maxY>=178) and bottom-tip anchor at y=168
    const pinRes = renderSymbol(buildSidc({ symbolSet: '25', entityCode: '130001' }), {
      size: 64,
      sets: [measureSet],
    });
    expect(pinRes.viewBox.minY).toBeLessThanOrEqual(22);
    expect(pinRes.viewBox.minY + pinRes.viewBox.height).toBeGreaterThanOrEqual(178);
    expect(pinRes.anchor.y).toBeCloseTo((168 - pinRes.viewBox.minY) * (64 / 160), 2);

    // Semicircular arc crest reaches y = 80 - 45 = 35 even though endpoints sit at y = 80
    const arcRes = renderSymbol(buildSidc({ symbolSet: '25', entityCode: '130002' }), {
      size: 64,
      sets: [measureSet],
    });
    expect(arcRes.viewBox.minY).toBeLessThanOrEqual(29);

    // Compound primitives (minX=30, maxX=170, minY=30, maxY=172, maxHalfStroke=8 -> padding=12)
    const compoundRes = renderSymbol(buildSidc({ symbolSet: '25', entityCode: '130003' }), {
      size: 64,
      sets: [measureSet],
    });
    expect(compoundRes.viewBox.minX).toBeLessThanOrEqual(18);
    expect(compoundRes.viewBox.minX + compoundRes.viewBox.width).toBeGreaterThanOrEqual(182);
    expect(compoundRes.viewBox.minY).toBeLessThanOrEqual(18);
    expect(compoundRes.viewBox.minY + compoundRes.viewBox.height).toBeGreaterThanOrEqual(184);
  });
});

describe('Reusable Full-Frame Path Builders (sets-helpers)', () => {
  it('renders all 7 full-frame builders accurately across Friend, Hostile, Neutral, and Unknown frames', () => {
    const buildersSet: SymbolSetDefinition = {
      code: '10',
      id: 'full-frame-builders',
      name: 'Full Frame Builders',
      entities: {
        '121100': entity('121100', 'Cross', (ctx) => fullFrameCross(ctx), {
          layout: 'full-frame',
        }),
        '121300': entity('121300', 'Diagonal', (ctx) => [fullFrameDiagonal(ctx, 'sw-ne')], {
          layout: 'full-frame',
        }),
        '121301': entity('121301', 'Back Diagonal', (ctx) => [fullFrameDiagonal(ctx, 'nw-se', 4)], {
          layout: 'full-frame',
        }),
        '163400': entity('163400', 'Horizontal Bar', (ctx) => [fullFrameHorizontalBar(ctx, 128)], {
          layout: 'full-frame',
        }),
        '121104': entity('121104', 'Vertical Bar', (ctx) => [fullFrameVerticalBar(ctx, 100)], {
          layout: 'full-frame',
        }),
        '120400': entity('120400', 'Chevron', (ctx) => [fullFrameChevron(ctx)], {
          layout: 'full-frame',
        }),
        '130100': entity('130100', 'Bottom Dome', (ctx) => [fullFrameBottomDome(ctx, 94)], {
          layout: 'full-frame',
          clipToFrame: true,
        }),
        '120300': entity('120300', 'Wave', (ctx) => [fullFrameWave(ctx, 100, 7, 2)], {
          layout: 'full-frame',
          clipToFrame: true,
        }),
      },
    };

    const affiliations = [
      SIDC_STANDARD_IDENTITIES.FRIEND,
      SIDC_STANDARD_IDENTITIES.HOSTILE,
      SIDC_STANDARD_IDENTITIES.NEUTRAL,
      SIDC_STANDARD_IDENTITIES.UNKNOWN,
    ] as const;

    for (const code of Object.keys(buildersSet.entities ?? {})) {
      for (const standardIdentity of affiliations) {
        const sidc = buildSidc({ symbolSet: '10', standardIdentity, entityCode: code });
        const result = renderSymbol(sidc, { sets: [buildersSet] });
        expect(result.fallback).toBe(false);
        expect(result.svg.startsWith('<svg ')).toBe(true);
        expect(findElementsByAttr(result.ast, 'data-entity', code)).toHaveLength(1);
      }
    }

    // Verify exact Friend Rect and Hostile Diamond coordinates emitted by key builders
    const friendCross = renderSymbol(
      buildSidc({ symbolSet: '10', standardIdentity: '3', entityCode: '121100' }),
      { sets: [buildersSet] },
    );
    expect(friendCross.svg).toContain('x1="28" y1="52" x2="172" y2="148"');
    expect(friendCross.svg).toContain('x1="172" y1="52" x2="28" y2="148"');

    const hostileCross = renderSymbol(
      buildSidc({ symbolSet: '10', standardIdentity: '6', entityCode: '121100' }),
      { sets: [buildersSet] },
    );
    expect(hostileCross.svg).toContain('x1="66" y1="66" x2="134" y2="134"');
    expect(hostileCross.svg).toContain('x1="134" y1="66" x2="66" y2="134"');

    const unknownChevron = renderSymbol(
      buildSidc({ symbolSet: '10', standardIdentity: '1', entityCode: '120400' }),
      { sets: [buildersSet] },
    );
    expect(unknownChevron.svg).toContain('d="M 64 136 L 100 34 L 136 136"');

    const friendDome = renderSymbol(
      buildSidc({ symbolSet: '10', standardIdentity: '3', entityCode: '130100' }),
      { sets: [buildersSet] },
    );
    expect(friendDome.svg).toContain('d="M 28 148 A 72 54 0 0 1 172 148"');
    expect(friendDome.svg).toContain('clip-path="url(#msi-fc-land-unit-friend-');

    const friendWave = renderSymbol(
      buildSidc({ symbolSet: '10', standardIdentity: '3', entityCode: '120300' }),
      { sets: [buildersSet] },
    );
    // 2 cycles across [28, 172] -> 4 half-cycles of width 36, zero-crossing at x = 100
    expect(friendWave.svg).toContain(
      'd="M 28 100 Q 46 86 64 100 Q 82 114 100 100 Q 118 86 136 100 Q 154 114 172 100"',
    );

    // Custom strokeWidth override works cleanly
    const backDiag = renderSymbol(
      buildSidc({ symbolSet: '10', standardIdentity: '3', entityCode: '121301' }),
      { sets: [buildersSet] },
    );
    expect(backDiag.svg).toContain('stroke-width="4"');
  });

  it('throws descriptive RangeError for out-of-contour coordinates or invalid builder parameters', () => {
    const outOfBoundsSet: SymbolSetDefinition = {
      code: '10',
      id: 'bad-builders',
      name: 'Bad Builders',
      entities: {
        '000001': entity('000001', 'Bad HBar', (ctx) => [fullFrameHorizontalBar(ctx, 10)]),
        '000002': entity('000002', 'Bad VBar', (ctx) => [fullFrameVerticalBar(ctx, 10)]),
        '000003': entity('000003', 'Bad Wave', (ctx) => [fullFrameWave(ctx, 100, -1, 2)]),
        '000004': entity('000004', 'Bad Stroke', (ctx) => fullFrameCross(ctx, 0)),
      },
    };

    for (const code of ['000001', '000002', '000003', '000004']) {
      expect(() =>
        renderSymbol(buildSidc({ symbolSet: '10', entityCode: code }), { sets: [outOfBoundsSet] }),
      ).toThrow(RangeError);
    }
  });
});
