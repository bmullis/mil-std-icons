import { describe, expect, it } from 'vitest';
import {
  buildSidc,
  CORE_SYMBOL_SETS,
  createRenderer,
  createSymbolRegistry,
  FRAME_SAFE_ZONE,
  HIGH_CONTRAST_THEME,
  LOW_LIGHT_THEME,
  parseSidc,
  renderSymbol,
  SIDC_AMPLIFIERS,
  SIDC_CONTEXTS,
  SIDC_HQ_TASK_FORCE_DUMMY,
  SIDC_STANDARD_IDENTITIES,
  SIDC_STATUSES,
  SIDC_SYMBOL_SETS,
  STANDARD_THEME,
  type SvgChildNode,
  type SvgDocument,
  type SvgElementNode,
  type SymbolSetDefinition,
  svgCircle,
  svgLine,
  svgPath,
  svgRect,
  THEME_NAMES,
  type ViewBox,
} from '../src/index.js';
import { entity, unframedFill, unframedHaloStroke, unframedStroke } from '../src/sets-helpers.js';

/**
 * Lightweight strict XML well-formedness check for serialized SVG strings:
 * - Single root `<svg ...>...</svg>` with SVG namespace
 * - Balanced start/end tags with valid XML tag names
 * - No unescaped `<` or raw `&` outside valid XML entities
 * - No forbidden tags (`<script`, `<foreignObject`) or `on*=` attributes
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
      // Any '&' must be a valid XML character or named entity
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
    // Validate every parsed attribute name and value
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

/**
 * Walks an SVG AST and checks that every explicit geometric coordinate (`rect`, `circle`, `line`,
 * `text` origin, and `path` move/line/endpoint vertices) lies strictly within the computed `viewBox`.
 */
function assertGeometryInsideViewBox(ast: SvgDocument, viewBox: ViewBox): void {
  const maxX = viewBox.minX + viewBox.width;
  const maxY = viewBox.minY + viewBox.height;

  function checkPoint(x: number, y: number): void {
    expect(x).toBeGreaterThanOrEqual(viewBox.minX);
    expect(x).toBeLessThanOrEqual(maxX);
    expect(y).toBeGreaterThanOrEqual(viewBox.minY);
    expect(y).toBeLessThanOrEqual(maxY);
  }

  function checkPathEndpoints(d: string): void {
    const tokens = d.match(/[a-zA-Z]|-?\d+(?:\.\d+)?/g) ?? [];
    let i = 0;
    let cx = 0;
    let cy = 0;

    const readNum = (): number => {
      const val = Number(tokens[i]);
      i += 1;
      return val;
    };

    while (i < tokens.length) {
      const cmd = tokens[i];
      if (cmd === undefined) break;
      i += 1;
      switch (cmd) {
        case 'M':
        case 'L':
        case 'T': {
          cx = readNum();
          cy = readNum();
          checkPoint(cx, cy);
          break;
        }
        case 'H': {
          cx = readNum();
          checkPoint(cx, cy);
          break;
        }
        case 'V': {
          cy = readNum();
          checkPoint(cx, cy);
          break;
        }
        case 'Q': {
          readNum();
          readNum();
          cx = readNum();
          cy = readNum();
          checkPoint(cx, cy);
          break;
        }
        case 'C': {
          readNum();
          readNum();
          readNum();
          readNum();
          cx = readNum();
          cy = readNum();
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
        case 'Z':
        case 'z':
          break;
        default:
          break;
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
    } else if (node.tag === 'line') {
      checkPoint(Number(attrs.x1), Number(attrs.y1));
      checkPoint(Number(attrs.x2), Number(attrs.y2));
    } else if (node.tag === 'text') {
      checkPoint(Number(attrs.x), Number(attrs.y));
    } else if (node.tag === 'path' && typeof attrs.d === 'string') {
      checkPathEndpoints(attrs.d);
    }
    for (const child of node.children ?? []) {
      visit(child);
    }
  }

  for (const child of ast.children ?? []) {
    visit(child);
  }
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

describe('renderSymbol — Affiliation Frames & Battle Dimensions', () => {
  it('runs cleanly without browser globals in Node/Vitest', () => {
    expect(typeof (globalThis as { document?: unknown }).document).toBe('undefined');
    const result = renderSymbol(buildSidc());
    expect(result.fallback).toBe(true);
    expect(result.width).toBeGreaterThan(0);
    expect(result.height).toBeGreaterThan(0);
    expect(result.anchor.x).toBeGreaterThan(0);
    expect(result.anchor.x).toBeLessThan(result.width);
    expect(result.anchor.y).toBeGreaterThan(0);
    expect(result.anchor.y).toBeLessThan(result.height);
    assertWellFormedSafeSvgXml(result.svg);
    assertGeometryInsideViewBox(result.ast, result.viewBox);
  });

  it('renders all 7 Core Tactical Pack symbol sets across all 7 Standard Identities without clipping', () => {
    const coreSets = Object.values(CORE_SYMBOL_SETS);
    const identities = Object.values(SIDC_STANDARD_IDENTITIES);

    for (const symbolSet of coreSets) {
      for (const standardIdentity of identities) {
        const sidc = buildSidc({ symbolSet, standardIdentity });
        const result = renderSymbol(sidc);

        assertWellFormedSafeSvgXml(result.svg);
        assertGeometryInsideViewBox(result.ast, result.viewBox);
        expect(result.parsed.raw).toBe(sidc);
        expect(result.fallback).toBe(true);

        // Open-frame check for Air (01, 02) and Sea Subsurface (35)
        if (symbolSet === '01' || symbolSet === '02' || symbolSet === '35') {
          expect(findElementsByAttr(result.ast, 'data-layer', 'frame-stroke')).toHaveLength(1);
          expect(findElementsByAttr(result.ast, 'data-layer', 'frame-fill')).toHaveLength(1);
        } else {
          expect(findElementsByAttr(result.ast, 'data-layer', 'frame')).toHaveLength(1);
        }

        // Installation top bar check for Land Installations (20)
        if (symbolSet === '20') {
          expect(findElementsByAttr(result.ast, 'data-layer', 'installation-bar')).toHaveLength(1);
        }

        // Dashed frame stroke for Pending (0), Assumed Friend (2), and Suspect (5)
        const shouldBeDashed =
          standardIdentity === '0' || standardIdentity === '2' || standardIdentity === '5';
        if (shouldBeDashed) {
          expect(result.svg).toContain('stroke-dasharray=');
        } else {
          expect(result.svg).not.toContain('stroke-dasharray=');
        }
      }
    }
  });

  it('distinguishes Land Unit rectangle vs Land Equipment / Sea Surface circle for Friend frames', () => {
    const landUnit = renderSymbol(buildSidc({ symbolSet: '10', standardIdentity: '3' }));
    const landEquip = renderSymbol(buildSidc({ symbolSet: '15', standardIdentity: '3' }));
    const seaSurface = renderSymbol(buildSidc({ symbolSet: '30', standardIdentity: '3' }));

    const landUnitFrame = findElementsByAttr(landUnit.ast, 'data-layer', 'frame')[0];
    const landEquipFrame = findElementsByAttr(landEquip.ast, 'data-layer', 'frame')[0];
    const seaSurfaceFrame = findElementsByAttr(seaSurface.ast, 'data-layer', 'frame')[0];

    expect(landUnitFrame?.attrs?.d).toBe('M 28 52 H 172 V 148 H 28 Z');
    expect(landEquipFrame?.attrs?.d).toContain('A 56 56');
    expect(seaSurfaceFrame?.attrs?.d).toBe(landEquipFrame?.attrs?.d);
  });

  it('renders Exercise (X), Joker (J), Faker (K), and Simulation (S) with spec-accurate frame/fill/badges', () => {
    // Exercise Friend -> X badge + Friend shape + Friend fill
    const exFriend = renderSymbol(
      buildSidc({
        context: SIDC_CONTEXTS.EXERCISE,
        standardIdentity: SIDC_STANDARD_IDENTITIES.FRIEND,
      }),
    );
    expect(findElementsByAttr(exFriend.ast, 'data-badge', 'X')).toHaveLength(1);
    expect(exFriend.svg).toContain(STANDARD_THEME.affiliations.friend.fill);
    assertWellFormedSafeSvgXml(exFriend.svg);
    assertGeometryInsideViewBox(exFriend.ast, exFriend.viewBox);

    // Exercise Joker (context=1, identity=5) -> Friend shape + Hostile fill + J badge
    const joker = renderSymbol(
      buildSidc({
        context: SIDC_CONTEXTS.EXERCISE,
        standardIdentity: SIDC_STANDARD_IDENTITIES.SUSPECT,
      }),
    );
    expect(findElementsByAttr(joker.ast, 'data-badge', 'J')).toHaveLength(1);
    expect(findElementsByAttr(joker.ast, 'data-identity', 'friend')).toHaveLength(1);
    expect(joker.svg).toContain(STANDARD_THEME.affiliations.hostile.fill);
    assertWellFormedSafeSvgXml(joker.svg);
    assertGeometryInsideViewBox(joker.ast, joker.viewBox);

    // Exercise Faker (context=1, identity=6) -> Friend shape + Hostile fill + K badge
    const faker = renderSymbol(
      buildSidc({
        context: SIDC_CONTEXTS.EXERCISE,
        standardIdentity: SIDC_STANDARD_IDENTITIES.HOSTILE,
      }),
    );
    expect(findElementsByAttr(faker.ast, 'data-badge', 'K')).toHaveLength(1);
    expect(findElementsByAttr(faker.ast, 'data-identity', 'friend')).toHaveLength(1);
    expect(faker.svg).toContain(STANDARD_THEME.affiliations.hostile.fill);
    assertWellFormedSafeSvgXml(faker.svg);
    assertGeometryInsideViewBox(faker.ast, faker.viewBox);

    // Simulation Hostile -> S badge + Hostile shape + Hostile fill
    const simHostile = renderSymbol(
      buildSidc({
        context: SIDC_CONTEXTS.SIMULATION,
        standardIdentity: SIDC_STANDARD_IDENTITIES.HOSTILE,
      }),
    );
    expect(findElementsByAttr(simHostile.ast, 'data-badge', 'S')).toHaveLength(1);
    expect(findElementsByAttr(simHostile.ast, 'data-identity', 'hostile')).toHaveLength(1);
    assertWellFormedSafeSvgXml(simHostile.svg);
    assertGeometryInsideViewBox(simHostile.ast, simHostile.viewBox);
  });

  it('gracefully renders fallback frames for non-Core valid 20-digit Symbol Sets', () => {
    const nonCoreSets = [
      SIDC_SYMBOL_SETS.UNSPECIFIED,
      SIDC_SYMBOL_SETS.SPACE,
      SIDC_SYMBOL_SETS.CONTROL_MEASURE,
      SIDC_SYMBOL_SETS.ACTIVITY,
      SIDC_SYMBOL_SETS.CYBERSPACE,
    ];

    for (const symbolSet of nonCoreSets) {
      const result = renderSymbol(buildSidc({ symbolSet, standardIdentity: '3' }));
      assertWellFormedSafeSvgXml(result.svg);
      assertGeometryInsideViewBox(result.ast, result.viewBox);
      expect(result.fallback).toBe(true);
    }
  });
});

describe('renderSymbol — Status, HQ/Task Force/Dummy, and Amplifiers', () => {
  it('renders all 6 Status codes with accurate bars, dashed frame, and Destroyed cross-out', () => {
    const statusExpectations: ReadonlyArray<{
      code: (typeof SIDC_STATUSES)[keyof typeof SIDC_STATUSES];
      barStatus?: string;
      color?: string;
      dashed?: boolean;
      crossOut?: boolean;
    }> = [
      { code: SIDC_STATUSES.PRESENT },
      { code: SIDC_STATUSES.PLANNED_ANTICIPATED_SUSPECT, dashed: true },
      {
        code: SIDC_STATUSES.PRESENT_FULLY_CAPABLE,
        barStatus: 'fully-capable',
        color: STANDARD_THEME.status['fully-capable'],
      },
      {
        code: SIDC_STATUSES.PRESENT_DAMAGED,
        barStatus: 'damaged',
        color: STANDARD_THEME.status.damaged,
      },
      {
        code: SIDC_STATUSES.PRESENT_DESTROYED,
        barStatus: 'destroyed',
        color: STANDARD_THEME.status.destroyed,
        crossOut: true,
      },
      {
        code: SIDC_STATUSES.PRESENT_FULL_TO_CAPACITY,
        barStatus: 'full-to-capacity',
        color: STANDARD_THEME.status['full-to-capacity'],
      },
    ];

    for (const item of statusExpectations) {
      const result = renderSymbol(buildSidc({ status: item.code }));
      assertWellFormedSafeSvgXml(result.svg);
      assertGeometryInsideViewBox(result.ast, result.viewBox);

      if (item.dashed) {
        expect(result.svg).toContain('stroke-dasharray=');
      }
      if (item.barStatus !== undefined) {
        const bars = findElementsByAttr(result.ast, 'data-status', item.barStatus);
        expect(bars).toHaveLength(1);
        expect(bars[0]?.attrs?.fill).toBe(item.color);
      } else {
        expect(findElementsByAttr(result.ast, 'data-layer', 'status-bar')).toHaveLength(0);
      }
      if (item.crossOut) {
        expect(findElementsByAttr(result.ast, 'data-layer', 'status-destroyed-cross')).toHaveLength(
          1,
        );
      }
    }

    // destroyedCrossOut: false disables diagonal cross while keeping red operational condition bar
    const destroyedBarOnly = renderSymbol(buildSidc({ status: SIDC_STATUSES.PRESENT_DESTROYED }), {
      destroyedCrossOut: false,
    });
    expect(
      findElementsByAttr(destroyedBarOnly.ast, 'data-layer', 'status-destroyed-cross'),
    ).toHaveLength(0);
    expect(findElementsByAttr(destroyedBarOnly.ast, 'data-status', 'destroyed')).toHaveLength(1);
  });

  it('renders all 8 HQ/Task Force/Dummy combinations without overlap or clipping and adjusts HQ anchor', () => {
    const plain = renderSymbol(buildSidc({ hqTaskForceDummy: SIDC_HQ_TASK_FORCE_DUMMY.NONE }));

    for (const code of Object.values(SIDC_HQ_TASK_FORCE_DUMMY)) {
      const result = renderSymbol(buildSidc({ hqTaskForceDummy: code }));
      assertWellFormedSafeSvgXml(result.svg);
      assertGeometryInsideViewBox(result.ast, result.viewBox);

      const hasHq = result.parsed.isHeadquarters;
      const hasTf = result.parsed.isTaskForce;
      const hasFeint = result.parsed.isFeintDummy;

      expect(findElementsByAttr(result.ast, 'data-layer', 'hq-staff')).toHaveLength(hasHq ? 1 : 0);
      expect(findElementsByAttr(result.ast, 'data-layer', 'task-force-bracket')).toHaveLength(
        hasTf ? 1 : 0,
      );
      expect(findElementsByAttr(result.ast, 'data-layer', 'feint-dummy')).toHaveLength(
        hasFeint ? 1 : 0,
      );

      if (hasHq) {
        // HQ staff expands height below frame and moves anchor to staff tip near bottom-left
        expect(result.height).toBeGreaterThan(plain.height);
        expect(result.anchor.y).toBeGreaterThan(result.height * 0.7);
        expect(result.anchor.x).toBeLessThan(result.width * 0.3);
      }
    }

    // hqAnchor: 'center' keeps anchor centered in the frame instead of the staff tip
    const hqCenterAnchor = renderSymbol(
      buildSidc({ hqTaskForceDummy: SIDC_HQ_TASK_FORCE_DUMMY.HEADQUARTERS }),
      { hqAnchor: 'center' },
    );
    expect(hqCenterAnchor.anchor.x).toBeCloseTo(hqCenterAnchor.width / 2, 1);
    expect(hqCenterAnchor.anchor.y).toBeLessThan(hqCenterAnchor.height * 0.5);
  });

  it('renders every Echelon (11–26), Leadership (71), Mobility (31–54), and Towed Array (61–62) inside viewBox', () => {
    const echelonCodes = [
      '11',
      '12',
      '13',
      '14',
      '15',
      '16',
      '17',
      '18',
      '21',
      '22',
      '23',
      '24',
      '25',
      '26',
      '71',
    ];
    for (const amplifier of echelonCodes) {
      const result = renderSymbol(buildSidc({ amplifier }));
      assertWellFormedSafeSvgXml(result.svg);
      assertGeometryInsideViewBox(result.ast, result.viewBox);
      expect(findElementsByAttr(result.ast, 'data-amplifier', amplifier)).toHaveLength(1);
    }

    const lowerCodes = [
      '31',
      '32',
      '33',
      '34',
      '35',
      '36',
      '37',
      '41',
      '42',
      '51',
      '52',
      '53',
      '54',
      '61',
      '62',
    ];
    for (const amplifier of lowerCodes) {
      const symbolSet = amplifier === '61' || amplifier === '62' ? '30' : '15';
      const result = renderSymbol(buildSidc({ symbolSet, amplifier }));
      assertWellFormedSafeSvgXml(result.svg);
      assertGeometryInsideViewBox(result.ast, result.viewBox);
      expect(findElementsByAttr(result.ast, 'data-amplifier', amplifier)).toHaveLength(1);
    }
  });

  it('composes maximally stacked exterior features (Installation + Region + TF + Feint + HQ + Destroyed + Exercise) without clipping', () => {
    const stacked = renderSymbol(
      buildSidc({
        context: SIDC_CONTEXTS.EXERCISE,
        standardIdentity: SIDC_STANDARD_IDENTITIES.HOSTILE,
        symbolSet: CORE_SYMBOL_SETS.LAND_INSTALLATIONS,
        status: SIDC_STATUSES.PRESENT_DESTROYED,
        hqTaskForceDummy: SIDC_HQ_TASK_FORCE_DUMMY.FEINT_DUMMY_TASK_FORCE_HEADQUARTERS,
        amplifier: SIDC_AMPLIFIERS.REGION_THEATER,
      }),
      { theme: 'high-contrast' },
    );

    assertWellFormedSafeSvgXml(stacked.svg);
    assertGeometryInsideViewBox(stacked.ast, stacked.viewBox);
    expect(stacked.viewBox.height).toBeLessThanOrEqual(320);
    expect(findElementsByAttr(stacked.ast, 'data-layer', 'installation-bar')).toHaveLength(1);
    expect(findElementsByAttr(stacked.ast, 'data-layer', 'task-force-bracket')).toHaveLength(1);
    expect(findElementsByAttr(stacked.ast, 'data-amplifier', '25')).toHaveLength(1);
    expect(findElementsByAttr(stacked.ast, 'data-layer', 'feint-dummy')).toHaveLength(1);
    expect(findElementsByAttr(stacked.ast, 'data-layer', 'hq-staff')).toHaveLength(1);
    expect(findElementsByAttr(stacked.ast, 'data-status', 'destroyed')).toHaveLength(1);
    expect(findElementsByAttr(stacked.ast, 'data-badge', 'K')).toHaveLength(1);
  });

  it('seats Feint/Dummy chevron strictly above Task Force bracket with bounded height across all frame shapes and wide echelons', () => {
    const identities = [
      SIDC_STANDARD_IDENTITIES.FRIEND,
      SIDC_STANDARD_IDENTITIES.HOSTILE,
      SIDC_STANDARD_IDENTITIES.NEUTRAL,
      SIDC_STANDARD_IDENTITIES.UNKNOWN,
    ] as const;
    const amplifiers = [
      SIDC_AMPLIFIERS.NONE,
      SIDC_AMPLIFIERS.ARMY,
      SIDC_AMPLIFIERS.REGION_THEATER,
      SIDC_AMPLIFIERS.COMMAND,
    ] as const;
    const hqTfDummyCodes = [
      SIDC_HQ_TASK_FORCE_DUMMY.FEINT_DUMMY_TASK_FORCE,
      SIDC_HQ_TASK_FORCE_DUMMY.FEINT_DUMMY_TASK_FORCE_HEADQUARTERS,
    ] as const;
    const symbolSets = [CORE_SYMBOL_SETS.LAND_UNIT, CORE_SYMBOL_SETS.LAND_INSTALLATIONS] as const;

    for (const symbolSet of symbolSets) {
      for (const standardIdentity of identities) {
        for (const amplifier of amplifiers) {
          for (const hqTaskForceDummy of hqTfDummyCodes) {
            const result = renderSymbol(
              buildSidc({ symbolSet, standardIdentity, amplifier, hqTaskForceDummy }),
            );
            assertWellFormedSafeSvgXml(result.svg);
            assertGeometryInsideViewBox(result.ast, result.viewBox);

            // No unformatted long floating-point decimals in generated SVG path strings
            expect(result.svg).not.toMatch(/\.\d{3,}/);

            // Bounded vertical viewBox height (no vertical spire blowups)
            const maxExpectedHeight = result.parsed.isHeadquarters ? 310 : 240;
            expect(result.viewBox.height).toBeLessThanOrEqual(maxExpectedHeight);

            const feintEl = findElementsByAttr(result.ast, 'data-layer', 'feint-dummy')[0];
            const tfEl = findElementsByAttr(result.ast, 'data-layer', 'task-force-bracket')[0];
            expect(feintEl).toBeDefined();
            expect(tfEl).toBeDefined();

            const feintMatch =
              /^M\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+L\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+L\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)$/.exec(
                String(feintEl?.attrs?.d ?? ''),
              );
            const tfMatch =
              /^M\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+V\s+(-?\d+(?:\.\d+)?)\s+H\s+(-?\d+(?:\.\d+)?)\s+V\s+(-?\d+(?:\.\d+)?)$/.exec(
                String(tfEl?.attrs?.d ?? ''),
              );
            expect(feintMatch).not.toBeNull();
            expect(tfMatch).not.toBeNull();

            const feintBaseY = Number(feintMatch?.[2]);
            const feintApexY = Number(feintMatch?.[4]);
            const tfTopY = Number(tfMatch?.[3]);

            // Entire Feint/Dummy chevron sits strictly above the Task Force bracket with zero intersection
            expect(feintApexY).toBeLessThan(feintBaseY);
            expect(feintBaseY).toBeLessThan(tfTopY);
            expect(feintBaseY - feintApexY).toBeCloseTo(30, 1);
          }
        }
      }
    }
  });

  it('keeps FRAME_SAFE_ZONE mainIcon, modifier1, and modifier2 strictly inside angled Hostile and curved frames', () => {
    const regions = [
      FRAME_SAFE_ZONE.mainIcon,
      FRAME_SAFE_ZONE.modifier1,
      FRAME_SAFE_ZONE.modifier2,
    ];

    for (const region of regions) {
      const corners: ReadonlyArray<readonly [number, number]> = [
        [region.minX, region.minY],
        [region.maxX, region.minY],
        [region.minX, region.maxY],
        [region.maxX, region.maxY],
      ];

      for (const [x, y] of corners) {
        const dx = Math.abs(x - 100);
        const dy = Math.abs(y - 100);

        // Hostile diamond: |dx| + |dy| <= 68 (keep >= 6 units margin inside boundary)
        expect(dx + dy).toBeLessThanOrEqual(62);

        // Air Hostile pointed roof: y >= 40 + (10 / 11) * |dx| (keep >= 3 units vertical clearance)
        expect(y).toBeGreaterThanOrEqual(40 + (10 / 11) * dx + 3);

        // Sea Subsurface Hostile V-bottom: y <= 160 - (10 / 11) * |dx| (keep >= 3 units vertical clearance)
        expect(y).toBeLessThanOrEqual(160 - (10 / 11) * dx - 3);

        // Friend circle (r = 56) & Air/Subsurface dome/bowl (r = 55)
        expect(Math.hypot(dx, dy)).toBeLessThanOrEqual(52);

        // Friend Land Unit rectangle (28..172 x 52..148)
        expect(x).toBeGreaterThan(28);
        expect(x).toBeLessThan(172);
        expect(y).toBeGreaterThan(52);
        expect(y).toBeLessThan(148);
      }
    }
  });
});

describe('renderSymbol — Themes, Registry, XSS Safety, and Scaling', () => {
  it('renders all 4 built-in themes cleanly in both resolved and css-vars modes', () => {
    const sidc = buildSidc({
      context: SIDC_CONTEXTS.EXERCISE,
      standardIdentity: SIDC_STANDARD_IDENTITIES.FRIEND,
      status: SIDC_STATUSES.PRESENT_DAMAGED,
      hqTaskForceDummy: SIDC_HQ_TASK_FORCE_DUMMY.HEADQUARTERS,
      amplifier: SIDC_AMPLIFIERS.BATTALION_SQUADRON,
    });

    for (const theme of THEME_NAMES) {
      const resolved = renderSymbol(sidc, { theme, themeMode: 'resolved' });
      assertWellFormedSafeSvgXml(resolved.svg);
      assertGeometryInsideViewBox(resolved.ast, resolved.viewBox);
      expect(resolved.svg).not.toContain('var(');
      expect(resolved.svg).toContain(`data-theme="${theme}"`);

      const cssVars = renderSymbol(sidc, { theme, themeMode: 'css-vars' });
      assertWellFormedSafeSvgXml(cssVars.svg);
      assertGeometryInsideViewBox(cssVars.ast, cssVars.viewBox);
      expect(cssVars.svg).toContain('var(--msi-frame-fill-friend,');
      expect(cssVars.svg).toContain('var(--msi-frame-stroke-friend,');
      expect(cssVars.svg).toContain('var(--msi-amplifier-color,');
      expect(cssVars.svg).toContain('var(--msi-status-damaged,');
    }

    // Verify low-light and high-contrast emit exterior halo layers by default
    const lowLight = renderSymbol(sidc, { theme: 'low-light' });
    expect(lowLight.svg).toContain(LOW_LIGHT_THEME.halo);
    expect(findElementsByAttr(lowLight.ast, 'data-layer', 'frame-halo')).toHaveLength(1);

    const highContrast = renderSymbol(sidc, { theme: 'high-contrast' });
    expect(highContrast.svg).toContain(HIGH_CONTRAST_THEME.halo);
    expect(findElementsByAttr(highContrast.ast, 'data-layer', 'frame-halo')).toHaveLength(1);
  });

  it('neutralizes XSS payloads in ariaLabel and custom theme values', () => {
    const xssPayloads = [
      '<script>alert(1)</script>',
      '" onload="alert(1)',
      "' onmouseover='alert(1)",
      'Alpha & Bravo <Charlie> "Delta" \'Echo\'',
      'Nul\u0000Byte]]><svg/onload=alert(1)>',
    ];

    for (const payload of xssPayloads) {
      const result = renderSymbol(buildSidc(), { ariaLabel: payload });
      assertWellFormedSafeSvgXml(result.svg);
      expect(result.ariaLabel).toBe(payload);
      expect(result.svg).not.toContain('<script>');
      expect(result.svg).not.toContain('onload="alert');
      expect(result.svg).not.toContain('<svg/onload');
    }

    // Malicious custom theme string cannot break out of SVG attribute quotes
    const poisonedTheme = {
      ...STANDARD_THEME,
      name: 'custom" onclick="alert(1)',
      amplifier: '#000" onload="alert(1)',
    };
    const poisoned = renderSymbol(buildSidc({ hqTaskForceDummy: '2' }), { theme: poisonedTheme });
    assertWellFormedSafeSvgXml(poisoned.svg);
    expect(poisoned.svg).toContain('data-theme="custom&quot; onclick=&quot;alert(1)"');
  });

  it('supports pluggable tree-shakeable SymbolSetDefinition registries and fallback detection', () => {
    const mockLandUnitSet: SymbolSetDefinition = {
      code: '10',
      id: 'land-unit',
      name: 'Land Unit',
      entities: {
        '121100': {
          code: '121100',
          name: 'Infantry',
          render: ({ tokens, safeZone }) => [
            svgLine(
              safeZone.mainIcon.minX,
              safeZone.mainIcon.minY,
              safeZone.mainIcon.maxX,
              safeZone.mainIcon.maxY,
              { stroke: tokens.iconColor, 'stroke-width': 3.5 },
            ),
            svgLine(
              safeZone.mainIcon.maxX,
              safeZone.mainIcon.minY,
              safeZone.mainIcon.minX,
              safeZone.mainIcon.maxY,
              { stroke: tokens.iconColor, 'stroke-width': 3.5 },
            ),
          ],
        },
        '999001': {
          code: '999001',
          name: 'Custom Cyber Recon',
          render: [svgRect(90, 90, 20, 20, { fill: '#000000' })],
        },
      },
      modifiers1: {
        '01': {
          code: '01',
          name: 'Airborne',
          render: ({ tokens }) => [
            svgPath('M 84 64 Q 92 56 100 64 Q 108 56 116 64', {
              fill: 'none',
              stroke: tokens.iconColor,
              'stroke-width': 2.5,
            }),
          ],
        },
      },
      modifiers2: {
        '02': {
          code: '02',
          name: 'Mountain',
          render: ({ tokens }) => [
            svgPath('M 90 142 L 100 132 L 110 142 Z', {
              fill: tokens.iconColor,
            }),
          ],
        },
      },
    };

    const infantrySidc = buildSidc({
      symbolSet: '10',
      entityCode: '121100',
      modifier1: '01',
      modifier2: '02',
    });

    // Without registry -> fallback: true
    const fallbackResult = renderSymbol(infantrySidc);
    expect(fallbackResult.fallback).toBe(true);
    expect(findElementsByAttr(fallbackResult.ast, 'data-layer', 'main-icon')).toHaveLength(0);

    // Via options.sets -> fallback: false, renders Main Icon + Sector 1 & 2 Modifiers
    const matched = renderSymbol(infantrySidc, { sets: [mockLandUnitSet] });
    expect(matched.fallback).toBe(false);
    expect(findElementsByAttr(matched.ast, 'data-entity', '121100')).toHaveLength(1);
    expect(findElementsByAttr(matched.ast, 'data-layer', 'modifier-1')).toHaveLength(1);
    expect(findElementsByAttr(matched.ast, 'data-layer', 'modifier-2')).toHaveLength(1);
    assertWellFormedSafeSvgXml(matched.svg);
    assertGeometryInsideViewBox(matched.ast, matched.viewBox);

    // Custom entity name flows through into ARIA label automatically
    const customEntityResult = renderSymbol(buildSidc({ symbolSet: '10', entityCode: '999001' }), {
      registry: createSymbolRegistry([mockLandUnitSet]),
    });
    expect(customEntityResult.fallback).toBe(false);
    expect(customEntityResult.ariaLabel).toContain('Custom Cyber Recon');

    // Unregistered entity code in the same symbol set -> fallback: true
    const renderer = createRenderer({ sets: [mockLandUnitSet], theme: 'low-light' });
    const unregistered = renderer.renderSymbol(
      buildSidc({ symbolSet: '10', entityCode: '888888' }),
    );
    expect(unregistered.fallback).toBe(true);
    expect(unregistered.svg).toContain('data-theme="low-light"');

    // Pre-parsed SIDC input works identically
    const parsed = parseSidc(infantrySidc);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      const fromParsed = renderer.renderSymbol(parsed.value);
      expect(fromParsed.fallback).toBe(false);
      expect(fromParsed.parsed.raw).toBe(infantrySidc);
    }
  });

  it('scales width, height, and anchor proportionally with options.size and respects frame/fill options', () => {
    const sidc = buildSidc({ hqTaskForceDummy: SIDC_HQ_TASK_FORCE_DUMMY.HEADQUARTERS });
    const small = renderSymbol(sidc, { size: 64 });
    const large = renderSymbol(sidc, { size: 128 });

    expect(large.width).toBeCloseTo(small.width * 2, 1);
    expect(large.height).toBeCloseTo(small.height * 2, 1);
    expect(large.anchor.x).toBeCloseTo(small.anchor.x * 2, 1);
    expect(large.anchor.y).toBeCloseTo(small.anchor.y * 2, 1);

    const noFill = renderSymbol(buildSidc(), { fill: false });
    expect(findElementsByAttr(noFill.ast, 'data-layer', 'frame')[0]?.attrs?.fill).toBe('none');

    const noFrame = renderSymbol(buildSidc(), { frame: false, fill: false });
    expect(findElementsByAttr(noFrame.ast, 'data-layer', 'frame-group')).toHaveLength(0);

    expect(FRAME_SAFE_ZONE.mainIcon.centerX).toBe(100);
    expect(FRAME_SAFE_ZONE.mainIcon.centerY).toBe(100);
  });

  it('throws descriptive RangeErrors for malformed SIDCs and invalid render options', () => {
    expect(() => renderSymbol('not-a-sidc')).toThrow(RangeError);
    expect(() => renderSymbol('1003100000000000000')).toThrow(RangeError);
    expect(() => renderSymbol('99031000000000000000')).toThrow(RangeError);
    expect(() => renderSymbol(buildSidc(), { size: 0 })).toThrow(RangeError);
    expect(() => renderSymbol(buildSidc(), { size: -32 })).toThrow(RangeError);
    expect(() => renderSymbol(buildSidc(), { size: Number.NaN })).toThrow(RangeError);

    // Malicious custom icon returning disallowed <script> element is rejected by serializer
    const badSet: SymbolSetDefinition = {
      code: '10',
      id: 'bad',
      name: 'Bad',
      entities: {
        '121100': {
          code: '121100',
          name: 'Bad',
          render: [{ kind: 'element', tag: 'script' as unknown as 'g' }],
        },
      },
    };
    expect(() =>
      renderSymbol(buildSidc({ symbolSet: '10', entityCode: '121100' }), { sets: [badSet] }),
    ).toThrow(RangeError);
  });
});

describe('renderSymbol — Extended Frames (Space 05, Activities 40, Cyberspace 60) & Unframed Control Measures (25)', () => {
  const PRIMARY_IDENTITIES = [
    SIDC_STANDARD_IDENTITIES.FRIEND,
    SIDC_STANDARD_IDENTITIES.HOSTILE,
    SIDC_STANDARD_IDENTITIES.NEUTRAL,
    SIDC_STANDARD_IDENTITIES.UNKNOWN,
  ] as const;

  it('renders Space (05/06/50) capped open-bottom arches across all 4 affiliations, 4 themes, resolved & css-vars, halos, and dashed Planned/Suspect strokes', () => {
    for (const symbolSet of [
      SIDC_SYMBOL_SETS.SPACE,
      SIDC_SYMBOL_SETS.SPACE_MISSILE,
      SIDC_SYMBOL_SETS.SIGINT_SPACE,
    ] as const) {
      for (const standardIdentity of PRIMARY_IDENTITIES) {
        for (const theme of THEME_NAMES) {
          for (const themeMode of ['resolved', 'css-vars'] as const) {
            const sidc = buildSidc({ symbolSet, standardIdentity });
            const result = renderSymbol(sidc, { theme, themeMode });

            assertWellFormedSafeSvgXml(result.svg);
            assertGeometryInsideViewBox(result.ast, result.viewBox);
            expect(findElementsByAttr(result.ast, 'data-dimension', 'space')).toHaveLength(1);
            expect(findElementsByAttr(result.ast, 'data-layer', 'frame-stroke')).toHaveLength(1);
            expect(findElementsByAttr(result.ast, 'data-layer', 'space-cap')).toHaveLength(1);

            const cap = findElementsByAttr(result.ast, 'data-layer', 'space-cap')[0];
            if (themeMode === 'css-vars') {
              expect(String(cap?.attrs?.fill ?? '')).toContain('var(--msi-frame-stroke-');
            } else {
              expect(String(cap?.attrs?.fill ?? '')).not.toContain('var(');
            }

            if (theme === 'low-light' || theme === 'high-contrast' || theme === 'monochrome') {
              expect(findElementsByAttr(result.ast, 'data-layer', 'frame-halo')).toHaveLength(1);
            }
          }
        }
      }
    }

    // Dashed Planned/Anticipated & Suspect/Assumed/Pending strokes work cleanly on Space frames
    const plannedSpace = renderSymbol(
      buildSidc({
        symbolSet: SIDC_SYMBOL_SETS.SPACE,
        standardIdentity: SIDC_STANDARD_IDENTITIES.FRIEND,
        status: SIDC_STATUSES.PLANNED_ANTICIPATED_SUSPECT,
      }),
      { theme: 'low-light' },
    );
    expect(findElementsByAttr(plannedSpace.ast, 'data-layer', 'space-cap')).toHaveLength(1);
    expect(findElementsByAttr(plannedSpace.ast, 'data-layer', 'frame-halo')).toHaveLength(1);
    expect(plannedSpace.svg).toContain('stroke-dasharray="10 6"');

    // Space cap respects frame: false toggle while fill: false preserves cap
    const noFillSpace = renderSymbol(buildSidc({ symbolSet: SIDC_SYMBOL_SETS.SPACE }), {
      fill: false,
    });
    expect(findElementsByAttr(noFillSpace.ast, 'data-layer', 'frame-fill')).toHaveLength(0);
    expect(findElementsByAttr(noFillSpace.ast, 'data-layer', 'space-cap')).toHaveLength(1);

    const noFrameSpace = renderSymbol(buildSidc({ symbolSet: SIDC_SYMBOL_SETS.SPACE }), {
      frame: false,
    });
    expect(findElementsByAttr(noFrameSpace.ast, 'data-layer', 'space-cap')).toHaveLength(0);
  });

  it('renders Activities (40) ground frames with top-corner interior tick bars across all 4 affiliations, 4 themes, resolved & css-vars, and dashed status', () => {
    for (const standardIdentity of PRIMARY_IDENTITIES) {
      for (const theme of THEME_NAMES) {
        for (const themeMode of ['resolved', 'css-vars'] as const) {
          const result = renderSymbol(
            buildSidc({ symbolSet: SIDC_SYMBOL_SETS.ACTIVITY, standardIdentity }),
            { theme, themeMode },
          );

          assertWellFormedSafeSvgXml(result.svg);
          assertGeometryInsideViewBox(result.ast, result.viewBox);
          expect(findElementsByAttr(result.ast, 'data-dimension', 'activity')).toHaveLength(1);
          expect(findElementsByAttr(result.ast, 'data-layer', 'frame')).toHaveLength(1);
          const corners = findElementsByAttr(result.ast, 'data-layer', 'activity-corner');
          expect(corners).toHaveLength(2);
          for (const corner of corners) {
            if (themeMode === 'css-vars') {
              expect(String(corner.attrs?.fill ?? '')).toContain('var(--msi-frame-stroke-');
            } else {
              expect(String(corner.attrs?.fill ?? '')).not.toContain('var(');
            }
          }
        }
      }
    }

    const plannedActivity = renderSymbol(
      buildSidc({
        symbolSet: SIDC_SYMBOL_SETS.ACTIVITY,
        standardIdentity: SIDC_STANDARD_IDENTITIES.HOSTILE,
        status: SIDC_STATUSES.PLANNED_ANTICIPATED_SUSPECT,
      }),
      { theme: 'high-contrast' },
    );
    expect(plannedActivity.svg).toContain('stroke-dasharray="10 6"');
    expect(findElementsByAttr(plannedActivity.ast, 'data-layer', 'activity-corner')).toHaveLength(
      2,
    );
  });

  it('renders Cyberspace (60) ground frames across all 4 affiliations with full Status, HQ/TF/Dummy, Context badge, and Exterior Amplifiers', () => {
    for (const standardIdentity of PRIMARY_IDENTITIES) {
      const result = renderSymbol(
        buildSidc({
          context: SIDC_CONTEXTS.SIMULATION,
          symbolSet: SIDC_SYMBOL_SETS.CYBERSPACE,
          standardIdentity,
          status: SIDC_STATUSES.PRESENT_DAMAGED,
          hqTaskForceDummy: SIDC_HQ_TASK_FORCE_DUMMY.FEINT_DUMMY_TASK_FORCE_HEADQUARTERS,
          amplifier: SIDC_AMPLIFIERS.BRIGADE,
        }),
        { theme: 'low-light' },
      );

      assertWellFormedSafeSvgXml(result.svg);
      assertGeometryInsideViewBox(result.ast, result.viewBox);
      expect(findElementsByAttr(result.ast, 'data-dimension', 'cyberspace')).toHaveLength(1);
      expect(findElementsByAttr(result.ast, 'data-layer', 'frame')).toHaveLength(1);
      expect(findElementsByAttr(result.ast, 'data-status', 'damaged')).toHaveLength(1);
      expect(findElementsByAttr(result.ast, 'data-layer', 'hq-staff')).toHaveLength(1);
      expect(findElementsByAttr(result.ast, 'data-layer', 'task-force-bracket')).toHaveLength(1);
      expect(findElementsByAttr(result.ast, 'data-layer', 'feint-dummy')).toHaveLength(1);
      expect(findElementsByAttr(result.ast, 'data-amplifier', '18')).toHaveLength(1);
      expect(findElementsByAttr(result.ast, 'data-badge', 'S')).toHaveLength(1);
    }
  });

  it('renders unframed Control Measures (25) with crisp affiliation-colored fallback, dark-map halos, Planned dashed strokes, and zero enclosing frame', () => {
    for (const standardIdentity of PRIMARY_IDENTITIES) {
      for (const theme of THEME_NAMES) {
        for (const themeMode of ['resolved', 'css-vars'] as const) {
          const result = renderSymbol(
            buildSidc({ symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE, standardIdentity }),
            { theme, themeMode },
          );

          assertWellFormedSafeSvgXml(result.svg);
          assertGeometryInsideViewBox(result.ast, result.viewBox);
          expect(result.fallback).toBe(true);
          expect(findElementsByAttr(result.ast, 'data-layer', 'frame-group')).toHaveLength(0);
          expect(findElementsByAttr(result.ast, 'data-layer', 'frame')).toHaveLength(0);
          expect(findElementsByAttr(result.ast, 'data-layer', 'frame-stroke')).toHaveLength(0);
          expect(
            findElementsByAttr(result.ast, 'data-layer', 'control-measure-fallback'),
          ).toHaveLength(1);

          if (theme === 'low-light' || theme === 'high-contrast' || theme === 'monochrome') {
            expect(
              findElementsByAttr(result.ast, 'data-layer', 'control-measure-halo'),
            ).toHaveLength(1);
          } else {
            expect(
              findElementsByAttr(result.ast, 'data-layer', 'control-measure-halo'),
            ).toHaveLength(0);
          }

          if (themeMode === 'css-vars') {
            expect(result.svg).toContain('var(--msi-frame-stroke-');
          }
        }
      }
    }

    // Planned / Anticipated status emits dashed strokes on unframed Control Measures
    const plannedCm = renderSymbol(
      buildSidc({
        symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE,
        standardIdentity: SIDC_STANDARD_IDENTITIES.HOSTILE,
        status: SIDC_STATUSES.PLANNED_ANTICIPATED_SUSPECT,
      }),
      { theme: 'low-light' },
    );
    expect(plannedCm.svg).toContain('stroke-dasharray="10 6"');
    expect(plannedCm.svg).toContain(LOW_LIGHT_THEME.affiliations.hostile.fill);
    expect(plannedCm.svg).toContain(LOW_LIGHT_THEME.halo);
  });

  it('supports unframed registered Control Measure entities, custom bottom-tip/center/Point2D anchors, viewBox expansion, and HQ anchor precedence', () => {
    const pinPath = 'M 100 50 L 130 96 L 100 162 L 70 96 Z';
    const mockControlMeasures: SymbolSetDefinition = {
      code: '25',
      id: 'control-measures-mock',
      name: 'Control Measures Mock',
      entities: {
        '130100': entity(
          '130100',
          'Checkpoint',
          (ctx) => {
            const haloAttrs = unframedHaloStroke(ctx);
            return [
              ...(haloAttrs !== undefined ? [svgPath(pinPath, haloAttrs)] : []),
              svgPath(pinPath, unframedFill(ctx)),
            ];
          },
          { layout: 'unframed', anchor: 'bottom-tip', clipToFrame: true },
        ),
        '130200': entity(
          '130200',
          'Target Reference Point',
          (ctx) => {
            const haloAttrs = unframedHaloStroke(ctx);
            const cross = 'M 100 60 V 140 M 60 100 H 140';
            return [
              ...(haloAttrs !== undefined ? [svgPath(cross, haloAttrs)] : []),
              svgPath(cross, unframedStroke(ctx)),
              svgCircle(100, 100, 6, { fill: ctx.tokens.frameStroke }),
            ];
          },
          { layout: 'unframed', anchor: 'center' },
        ),
        '130300': entity(
          '130300',
          'Offset Flag Point',
          (ctx) => [
            svgLine(72, 40, 72, 160, unframedStroke(ctx)),
            svgPath('M 72 40 L 136 62 L 72 84 Z', unframedFill(ctx)),
          ],
          { layout: 'unframed', anchor: { x: 72, y: 160 } },
        ),
        '130400': entity('130400', 'Empty Bottom Tip', [], {
          layout: 'unframed',
          anchor: 'bottom-tip',
        }),
        '130500': entity('130500', 'Invalid Anchor', [svgCircle(100, 100, 10)], {
          layout: 'unframed',
          anchor: { x: Number.NaN, y: 100 },
        }),
      },
    };

    // 1. bottom-tip pin extends past default frameBBox (y = 162 > 155) -> viewBox expands & anchor matches tip exactly
    const pin = renderSymbol(
      buildSidc({ symbolSet: '25', standardIdentity: '3', entityCode: '130100' }),
      { size: 64, theme: 'low-light', sets: [mockControlMeasures] },
    );
    assertWellFormedSafeSvgXml(pin.svg);
    assertGeometryInsideViewBox(pin.ast, pin.viewBox);
    expect(pin.fallback).toBe(false);
    expect(findElementsByAttr(pin.ast, 'data-layer', 'frame-group')).toHaveLength(0);
    expect(findElementsByAttr(pin.ast, 'data-layer', 'control-measure-fallback')).toHaveLength(0);
    expect(findElementsByAttr(pin.ast, 'data-layer', 'main-icon')).toHaveLength(1);
    expect(findElementsByAttr(pin.ast, 'data-layer', 'control-measure-halo')).toHaveLength(1);
    // clipToFrame is ignored on unframed symbols
    expect(pin.svg).not.toContain('clip-path=');
    // Exact bottom-tip anchor at base (100, 162)
    const scale64 = 64 / 160;
    expect(pin.viewBox.minY + pin.viewBox.height).toBeGreaterThan(162);
    expect(pin.anchor.x).toBeCloseTo((100 - pin.viewBox.minX) * scale64, 2);
    expect(pin.anchor.y).toBeCloseTo((162 - pin.viewBox.minY) * scale64, 2);

    // 2. center-anchored TRP -> anchor sits at geometric center of symmetric viewBox
    const trp = renderSymbol(
      buildSidc({ symbolSet: '25', standardIdentity: '6', entityCode: '130200' }),
      { size: 64, sets: [mockControlMeasures] },
    );
    expect(trp.fallback).toBe(false);
    expect(trp.anchor.x).toBeCloseTo(trp.width / 2, 2);
    expect(trp.anchor.y).toBeCloseTo(trp.height / 2, 2);

    // 3. Explicit Point2D custom anchor at (72, 160)
    const flag = renderSymbol(
      buildSidc({ symbolSet: '25', standardIdentity: '3', entityCode: '130300' }),
      { size: 64, sets: [mockControlMeasures] },
    );
    assertGeometryInsideViewBox(flag.ast, flag.viewBox);
    expect(flag.anchor.x).toBeCloseTo((72 - flag.viewBox.minX) * scale64, 2);
    expect(flag.anchor.y).toBeCloseTo((160 - flag.viewBox.minY) * scale64, 2);

    // 4. Empty bottom-tip falls back to frame.contour.bottom.y (155)
    const emptyTip = renderSymbol(buildSidc({ symbolSet: '25', entityCode: '130400' }), {
      size: 64,
      sets: [mockControlMeasures],
    });
    expect(emptyTip.anchor.x).toBeCloseTo((100 - emptyTip.viewBox.minX) * scale64, 2);
    expect(emptyTip.anchor.y).toBeCloseTo((155 - emptyTip.viewBox.minY) * scale64, 2);

    // 5. HQ staff-tip precedence overrides custom entity anchor; hqAnchor: 'center' overrides back to center
    const pinWithHq = renderSymbol(
      buildSidc({
        symbolSet: '25',
        entityCode: '130100',
        hqTaskForceDummy: SIDC_HQ_TASK_FORCE_DUMMY.HEADQUARTERS,
      }),
      { size: 64, sets: [mockControlMeasures] },
    );
    expect(findElementsByAttr(pinWithHq.ast, 'data-layer', 'hq-staff')).toHaveLength(1);
    expect(pinWithHq.anchor.x).toBeLessThan(pinWithHq.width * 0.35);
    expect(pinWithHq.anchor.y).toBeGreaterThan((162 - pinWithHq.viewBox.minY) * scale64);

    const pinWithHqCenter = renderSymbol(
      buildSidc({
        symbolSet: '25',
        entityCode: '130100',
        hqTaskForceDummy: SIDC_HQ_TASK_FORCE_DUMMY.HEADQUARTERS,
      }),
      { size: 64, hqAnchor: 'center', sets: [mockControlMeasures] },
    );
    expect(pinWithHqCenter.anchor.x).toBeCloseTo((100 - pinWithHqCenter.viewBox.minX) * scale64, 2);
    expect(pinWithHqCenter.anchor.y).toBeCloseTo((100 - pinWithHqCenter.viewBox.minY) * scale64, 2);

    // 6. Invalid custom anchor throws RangeError
    expect(() =>
      renderSymbol(buildSidc({ symbolSet: '25', entityCode: '130500' }), {
        sets: [mockControlMeasures],
      }),
    ).toThrow(RangeError);
  });
});
