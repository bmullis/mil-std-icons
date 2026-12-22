import { describe, expect, it } from 'vitest';
import {
  buildSidc,
  CORE_SYMBOL_SETS,
  computeOpticalSizing,
  createRenderer,
  type DetailLevel,
  type IconRenderContext,
  renderSymbol,
  SIDC_AMPLIFIERS,
  SIDC_CONTEXTS,
  SIDC_HQ_TASK_FORCE_DUMMY,
  SIDC_STANDARD_IDENTITIES,
  SIDC_STATUSES,
  SIDC_SYMBOL_SETS,
  type SvgChildNode,
  type SvgDocument,
  type SvgElementNode,
  type SymbolSetDefinition,
  svgPath,
  THEME_NAMES,
  type ViewBox,
} from '../src/index.js';
import { coreSymbolSets, landUnitSymbolSet } from '../src/sets/core.js';
import {
  entity,
  mod1Label,
  mod2Label,
  unframedFill,
  unframedHaloStroke,
} from '../src/sets-helpers.js';

const NOMINAL_BASE_SIZE = 160;
const SPEC_MAX_FRAME_STROKE = 11.5;
const SPEC_MAX_ICON_STROKE = 8.8;
const SPEC_MAX_FINE_STROKE = 7.0;
const SPEC_MAX_HALO_WIDTH = 9.5;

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

function findFirstElementByTag(node: SvgChildNode, tag: string): SvgElementNode | undefined {
  if (node.kind !== 'element') return undefined;
  if (node.tag === tag) return node;
  for (const child of node.children ?? []) {
    const match = findFirstElementByTag(child, tag);
    if (match !== undefined) return match;
  }
  return undefined;
}

function getStrokeWidthNumber(node: SvgElementNode | undefined): number {
  const raw = node?.attrs?.['stroke-width'];
  return typeof raw === 'number' ? raw : Number(raw);
}

function assertGeometryInsideViewBox(ast: SvgDocument, viewBox: ViewBox): void {
  const maxX = viewBox.minX + viewBox.width;
  const maxY = viewBox.minY + viewBox.height;

  function checkPoint(x: number, y: number): void {
    expect(x).toBeGreaterThanOrEqual(viewBox.minX);
    expect(x).toBeLessThanOrEqual(maxX);
    expect(y).toBeGreaterThanOrEqual(viewBox.minY);
    expect(y).toBeLessThanOrEqual(maxY);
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
    }
    for (const child of node.children ?? []) {
      visit(child);
    }
  }

  for (const child of ast.children ?? []) {
    visit(child);
  }
}

const INFANTRY_SIDC = buildSidc({
  symbolSet: CORE_SYMBOL_SETS.LAND_UNIT,
  standardIdentity: SIDC_STANDARD_IDENTITIES.FRIEND,
  entityCode: '121100',
});

const FULL_STACK_SIDC = buildSidc({
  context: SIDC_CONTEXTS.EXERCISE,
  standardIdentity: SIDC_STANDARD_IDENTITIES.FRIEND,
  symbolSet: CORE_SYMBOL_SETS.LAND_UNIT,
  status: SIDC_STATUSES.PRESENT_DAMAGED,
  hqTaskForceDummy: SIDC_HQ_TASK_FORCE_DUMMY.TASK_FORCE_HEADQUARTERS,
  amplifier: SIDC_AMPLIFIERS.BATTALION_SQUADRON,
  entityCode: '121100',
  modifier1: '01',
  modifier2: '01',
});

const MOBILITY_SIDC = buildSidc({
  context: SIDC_CONTEXTS.REALITY,
  standardIdentity: SIDC_STANDARD_IDENTITIES.FRIEND,
  symbolSet: CORE_SYMBOL_SETS.LAND_EQUIPMENT,
  status: SIDC_STATUSES.PRESENT_FULLY_CAPABLE,
  hqTaskForceDummy: SIDC_HQ_TASK_FORCE_DUMMY.HEADQUARTERS,
  amplifier: SIDC_AMPLIFIERS.TRACKED,
  entityCode: '120200',
  modifier1: '03',
  modifier2: '02',
});

describe('Optical Sizing Engine (ADR-0002 / Study Section 5)', () => {
  it('matches Section 5 mathematical compensation curves across 16px–96px and converges to 1.0x at >= 64px', () => {
    const cases: ReadonlyArray<{
      readonly size: number;
      readonly expectedFrameStroke: number;
      readonly expectedHalo: number;
      readonly expectedFontMult: number;
      readonly expectedBold: boolean;
    }> = [
      {
        size: 16,
        expectedFrameStroke: 10.6,
        expectedHalo: 8.8,
        expectedFontMult: 1.25,
        expectedBold: true,
      },
      {
        size: 20,
        expectedFrameStroke: 10.14,
        expectedHalo: 8.52,
        expectedFontMult: 1.25,
        expectedBold: true,
      },
      {
        size: 24,
        expectedFrameStroke: 8.77,
        expectedHalo: 7.57,
        expectedFontMult: 1.2167,
        expectedBold: true,
      },
      {
        size: 32,
        expectedFrameStroke: 6.96,
        expectedHalo: 6.28,
        expectedFontMult: 1.1487,
        expectedBold: true,
      },
      {
        size: 48,
        expectedFrameStroke: 5.04,
        expectedHalo: 4.82,
        expectedFontMult: 1.0592,
        expectedBold: false,
      },
      {
        size: 64,
        expectedFrameStroke: 4.0,
        expectedHalo: 4.0,
        expectedFontMult: 1.0,
        expectedBold: false,
      },
      {
        size: 96,
        expectedFrameStroke: 4.0,
        expectedHalo: 4.0,
        expectedFontMult: 1.0,
        expectedBold: false,
      },
    ];

    for (const c of cases) {
      const m = computeOpticalSizing(c.size, 4.0, 4.0, true);
      expect(m.frameStrokeWidth).toBeCloseTo(c.expectedFrameStroke, 2);
      expect(m.haloWidth).toBeCloseTo(c.expectedHalo, 2);
      expect(m.fontMultiplier).toBeCloseTo(c.expectedFontMult, 3);
      expect(m.boldWeight).toBe(c.expectedBold);
      expect(m.active).toBe(c.size < 64);
    }

    // Clamp below 16px uses 16px floor
    const tiny = computeOpticalSizing(10, 4.0, 4.0, true);
    const atFloor = computeOpticalSizing(16, 4.0, 4.0, true);
    expect(tiny.clampedSize).toBe(16);
    expect(tiny.frameStrokeWidth).toBe(atFloor.frameStrokeWidth);
    expect(tiny.haloWidth).toBe(atFloor.haloWidth);
    expect(tiny.fontMultiplier).toBe(atFloor.fontMultiplier);
  });

  it('produces >= 1.25 CSS px frame strokes and >= 0.95 CSS px main icon strokes at 20px and 24px by default', () => {
    for (const size of [20, 24, 32, 48, 64] as const) {
      const rendered = renderSymbol(INFANTRY_SIDC, {
        size,
        sets: [landUnitSymbolSet],
      });
      const scale = size / NOMINAL_BASE_SIZE;

      const frameEl = findElementsByAttr(rendered.ast, 'data-layer', 'frame')[0];
      const mainIconGroup = findElementsByAttr(rendered.ast, 'data-layer', 'main-icon')[0];
      const iconLine = mainIconGroup ? findFirstElementByTag(mainIconGroup, 'line') : undefined;

      const frameStrokeBase = getStrokeWidthNumber(frameEl);
      const iconStrokeBase = getStrokeWidthNumber(iconLine);

      const frameStrokeCssPx = frameStrokeBase * scale;
      const iconStrokeCssPx = iconStrokeBase * scale;

      expect(frameStrokeCssPx, `frame stroke at ${size}px`).toBeGreaterThanOrEqual(1.25);
      expect(iconStrokeCssPx, `main icon stroke at ${size}px`).toBeGreaterThanOrEqual(0.95);
      // Frame stroke remains strictly heavier than interior icon stroke for clear counter separation
      expect(frameStrokeBase).toBeGreaterThan(iconStrokeBase);
      assertGeometryInsideViewBox(rendered.ast, rendered.viewBox);
    }
  });

  it('converges identically to opticalSizing: false at size >= 64 and bypasses all compensation when opticalSizing: false', () => {
    for (const size of [64, 96, 128] as const) {
      const opticalOn = renderSymbol(FULL_STACK_SIDC, {
        size,
        theme: 'low-light',
        sets: [landUnitSymbolSet],
      });
      const opticalOff = renderSymbol(FULL_STACK_SIDC, {
        size,
        theme: 'low-light',
        opticalSizing: false,
        sets: [landUnitSymbolSet],
      });

      expect(opticalOn.svg).toBe(opticalOff.svg);
      expect(opticalOn.viewBox).toEqual(opticalOff.viewBox);
      expect(opticalOn.width).toBe(opticalOff.width);
      expect(opticalOn.height).toBe(opticalOff.height);
      expect(opticalOn.anchor).toEqual(opticalOff.anchor);

      const frameEl = findElementsByAttr(opticalOn.ast, 'data-layer', 'frame')[0];
      expect(getStrokeWidthNumber(frameEl)).toBe(4);
    }

    // At 20px, opticalSizing: false uses exact linear 4.0 base stroke & linear dimensions
    const linear20 = renderSymbol(INFANTRY_SIDC, {
      size: 20,
      opticalSizing: false,
      sets: [landUnitSymbolSet],
    });
    const linear64 = renderSymbol(INFANTRY_SIDC, {
      size: 64,
      opticalSizing: false,
      sets: [landUnitSymbolSet],
    });
    const optical20 = renderSymbol(INFANTRY_SIDC, {
      size: 20,
      opticalSizing: true,
      sets: [landUnitSymbolSet],
    });

    const linearFrame = findElementsByAttr(linear20.ast, 'data-layer', 'frame')[0];
    const opticalFrame = findElementsByAttr(optical20.ast, 'data-layer', 'frame')[0];
    expect(getStrokeWidthNumber(linearFrame)).toBe(4);
    expect(getStrokeWidthNumber(opticalFrame)).toBeCloseTo(10.14, 2);
    expect(linear20.viewBox).toEqual(linear64.viewBox);
    expect(linear64.width).toBeCloseTo((linear20.width * 64) / 20, 1);

    // Optical viewBox expands smoothly to prevent clipping thicker strokes at 20px
    expect(optical20.viewBox.width).toBeGreaterThan(linear20.viewBox.width);
    expect(optical20.viewBox.height).toBeGreaterThan(linear20.viewBox.height);
  });

  it('caps thick themes (high-contrast, monochrome) and scales halos, fine strokes, and typography cleanly', () => {
    const hc20 = renderSymbol(
      buildSidc({
        context: SIDC_CONTEXTS.EXERCISE,
        symbolSet: CORE_SYMBOL_SETS.LAND_UNIT,
        entityCode: '110000', // C2 text icon
        modifier1: '05', // fineStroke graphic/label
      }),
      { size: 20, theme: 'high-contrast', sets: [landUnitSymbolSet] },
    );

    const frameEl = findElementsByAttr(hc20.ast, 'data-layer', 'frame')[0];
    const haloEl = findElementsByAttr(hc20.ast, 'data-layer', 'frame-halo')[0];
    const badgeEl = findElementsByAttr(hc20.ast, 'data-layer', 'context-badge')[0];
    const mainIconGroup = findElementsByAttr(hc20.ast, 'data-layer', 'main-icon')[0];
    const mainTextEl = mainIconGroup ? findFirstElementByTag(mainIconGroup, 'text') : undefined;

    const frameW = getStrokeWidthNumber(frameEl);
    const haloStrokeW = getStrokeWidthNumber(haloEl);
    const effectiveHalo = (haloStrokeW - frameW) / 2;

    expect(frameW).toBeLessThanOrEqual(SPEC_MAX_FRAME_STROKE);
    expect(frameW).toBe(SPEC_MAX_FRAME_STROKE);
    expect(effectiveHalo).toBeLessThanOrEqual(SPEC_MAX_HALO_WIDTH);
    expect(effectiveHalo).toBeCloseTo(SPEC_MAX_HALO_WIDTH, 2);

    // Optical typography boosts font-size by 1.25x at 20px and promotes context badge weight to 800
    expect(Number(mainTextEl?.attrs?.['font-size'])).toBeCloseTo(29 * 1.25, 2);
    expect(Number(badgeEl?.attrs?.['font-size'])).toBeCloseTo(24 * 1.25, 2);
    expect(Number(badgeEl?.attrs?.['font-weight'])).toBe(800);

    // At 48px (>= 36px), context badge keeps weight 700 while scaling size gently by m_font(48)
    const hc48 = renderSymbol(
      buildSidc({
        context: SIDC_CONTEXTS.EXERCISE,
        symbolSet: CORE_SYMBOL_SETS.LAND_UNIT,
        entityCode: '110000',
      }),
      { size: 48, theme: 'high-contrast', sets: [landUnitSymbolSet] },
    );
    const badge48 = findElementsByAttr(hc48.ast, 'data-layer', 'context-badge')[0];
    expect(Number(badge48?.attrs?.['font-weight'])).toBe(700);
    expect(Number(badge48?.attrs?.['font-size'])).toBeGreaterThan(24);
    expect(Number(badge48?.attrs?.['font-size'])).toBeLessThan(26);

    // Fine stroke cap verified on a high-contrast 20px Air Missile centerline
    const missile20 = renderSymbol(
      buildSidc({
        symbolSet: CORE_SYMBOL_SETS.AIR_MISSILE,
        entityCode: '110000',
      }),
      { size: 20, theme: 'high-contrast', sets: coreSymbolSets },
    );
    const missileMain = findElementsByAttr(missile20.ast, 'data-layer', 'main-icon')[0];
    const missilePath = missileMain ? findFirstElementByTag(missileMain, 'path') : undefined;
    const missileLine = missileMain ? findFirstElementByTag(missileMain, 'line') : undefined;
    expect(getStrokeWidthNumber(missilePath)).toBeLessThanOrEqual(SPEC_MAX_ICON_STROKE);
    expect(getStrokeWidthNumber(missileLine)).toBeLessThanOrEqual(SPEC_MAX_FINE_STROKE);

    // Standard theme keeps haloWidth === 0 unless explicitly opted in
    const std20 = renderSymbol(INFANTRY_SIDC, {
      size: 20,
      theme: 'standard',
      sets: [landUnitSymbolSet],
    });
    expect(findElementsByAttr(std20.ast, 'data-layer', 'frame-halo')).toHaveLength(0);
  });

  it('keeps viewBox unclipped across all 7 symbol sets, 4 affiliations, and 4 themes at 20px–64px', () => {
    const sampleEntities: ReadonlyArray<
      readonly [(typeof CORE_SYMBOL_SETS)[keyof typeof CORE_SYMBOL_SETS], string]
    > = [
      [CORE_SYMBOL_SETS.AIR, '110200'],
      [CORE_SYMBOL_SETS.AIR_MISSILE, '110000'],
      [CORE_SYMBOL_SETS.LAND_UNIT, '121101'],
      [CORE_SYMBOL_SETS.LAND_EQUIPMENT, '120200'],
      [CORE_SYMBOL_SETS.LAND_INSTALLATIONS, '120702'],
      [CORE_SYMBOL_SETS.SEA_SURFACE, '120200'],
      [CORE_SYMBOL_SETS.SEA_SUBSURFACE, '110100'],
    ];

    for (const [symbolSet, entityCode] of sampleEntities) {
      for (const standardIdentity of ['1', '3', '4', '6'] as const) {
        const sidc = buildSidc({
          context: SIDC_CONTEXTS.EXERCISE,
          standardIdentity,
          symbolSet,
          status: SIDC_STATUSES.PRESENT_DAMAGED,
          entityCode,
        });
        for (const theme of THEME_NAMES) {
          for (const size of [20, 24, 32, 48, 64] as const) {
            const res = renderSymbol(sidc, { size, theme, sets: coreSymbolSets });
            assertGeometryInsideViewBox(res.ast, res.viewBox);
          }
        }
      }
    }
  });
});

describe('Opt-In Detail LOD (detail: full | auto | compact)', () => {
  it('enforces exact detail: auto threshold boundaries (32px, 31px, 28px, 27px, 24px, 23px) and full/compact extremes through renderSymbol', () => {
    // 'full' shows every layer even at 16px
    const full16 = renderSymbol(FULL_STACK_SIDC, {
      size: 16,
      detail: 'full',
      sets: [landUnitSymbolSet],
    });
    expect(findElementsByAttr(full16.ast, 'data-layer', 'modifier-1')).toHaveLength(1);
    expect(findElementsByAttr(full16.ast, 'data-layer', 'task-force-bracket')).toHaveLength(1);
    expect(findElementsByAttr(full16.ast, 'data-layer', 'amplifier-upper')).toHaveLength(1);

    const mobFull16 = renderSymbol(MOBILITY_SIDC, {
      size: 16,
      detail: 'full',
      sets: coreSymbolSets,
    });
    expect(findElementsByAttr(mobFull16.ast, 'data-layer', 'amplifier-lower')).toHaveLength(1);

    // 'auto' exact 32px / 31px modifier boundary
    const auto32 = renderSymbol(FULL_STACK_SIDC, {
      size: 32,
      detail: 'auto',
      sets: [landUnitSymbolSet],
    });
    const auto31 = renderSymbol(FULL_STACK_SIDC, {
      size: 31,
      detail: 'auto',
      sets: [landUnitSymbolSet],
    });
    expect(findElementsByAttr(auto32.ast, 'data-layer', 'modifier-1')).toHaveLength(1);
    expect(findElementsByAttr(auto31.ast, 'data-layer', 'modifier-1')).toHaveLength(0);
    expect(findElementsByAttr(auto31.ast, 'data-layer', 'amplifier-upper')).toHaveLength(1);

    // 'auto' exact 28px / 27px lower amplifier boundary
    const mobAuto28 = renderSymbol(MOBILITY_SIDC, {
      size: 28,
      detail: 'auto',
      sets: coreSymbolSets,
    });
    const mobAuto27 = renderSymbol(MOBILITY_SIDC, {
      size: 27,
      detail: 'auto',
      sets: coreSymbolSets,
    });
    expect(findElementsByAttr(mobAuto28.ast, 'data-layer', 'amplifier-lower')).toHaveLength(1);
    expect(findElementsByAttr(mobAuto27.ast, 'data-layer', 'amplifier-lower')).toHaveLength(0);

    // 'auto' exact 24px / 23px upper amplifier boundary
    const auto24 = renderSymbol(FULL_STACK_SIDC, {
      size: 24,
      detail: 'auto',
      sets: [landUnitSymbolSet],
    });
    const auto23 = renderSymbol(FULL_STACK_SIDC, {
      size: 23,
      detail: 'auto',
      sets: [landUnitSymbolSet],
    });
    expect(findElementsByAttr(auto24.ast, 'data-layer', 'amplifier-upper')).toHaveLength(1);
    expect(findElementsByAttr(auto24.ast, 'data-layer', 'task-force-bracket')).toHaveLength(1);
    expect(findElementsByAttr(auto23.ast, 'data-layer', 'amplifier-upper')).toHaveLength(0);
    expect(findElementsByAttr(auto23.ast, 'data-layer', 'task-force-bracket')).toHaveLength(0);

    // 'compact' omits modifiers + upper/lower amps even at 128px while preserving HQ/Status/Context
    const compact128 = renderSymbol(FULL_STACK_SIDC, {
      size: 128,
      detail: 'compact',
      sets: [landUnitSymbolSet],
    });
    expect(findElementsByAttr(compact128.ast, 'data-layer', 'modifier-1')).toHaveLength(0);
    expect(findElementsByAttr(compact128.ast, 'data-layer', 'amplifier-upper')).toHaveLength(0);
    expect(findElementsByAttr(compact128.ast, 'data-layer', 'hq-staff')).toHaveLength(1);
  });

  it('defaults strictly to detail: full and preserves all modifiers and amplifiers at 20px', () => {
    const default20 = renderSymbol(FULL_STACK_SIDC, {
      size: 20,
      sets: [landUnitSymbolSet],
    });
    const explicitFull20 = renderSymbol(FULL_STACK_SIDC, {
      size: 20,
      detail: 'full',
      sets: [landUnitSymbolSet],
    });

    expect(default20.svg).toBe(explicitFull20.svg);
    expect(findElementsByAttr(default20.ast, 'data-layer', 'frame')).toHaveLength(1);
    expect(findElementsByAttr(default20.ast, 'data-layer', 'main-icon')).toHaveLength(1);
    expect(findElementsByAttr(default20.ast, 'data-layer', 'modifier-1')).toHaveLength(1);
    expect(findElementsByAttr(default20.ast, 'data-layer', 'modifier-2')).toHaveLength(1);
    expect(findElementsByAttr(default20.ast, 'data-layer', 'status-bar')).toHaveLength(1);
    expect(findElementsByAttr(default20.ast, 'data-layer', 'task-force-bracket')).toHaveLength(1);
    expect(findElementsByAttr(default20.ast, 'data-layer', 'amplifier-upper')).toHaveLength(1);
    expect(findElementsByAttr(default20.ast, 'data-layer', 'hq-staff')).toHaveLength(1);
    expect(findElementsByAttr(default20.ast, 'data-layer', 'context-badge')).toHaveLength(1);

    const defaultMobility20 = renderSymbol(MOBILITY_SIDC, {
      size: 20,
      sets: coreSymbolSets,
    });
    expect(findElementsByAttr(defaultMobility20.ast, 'data-layer', 'amplifier-lower')).toHaveLength(
      1,
    );
    expect(findElementsByAttr(defaultMobility20.ast, 'data-layer', 'modifier-1')).toHaveLength(1);
    expect(findElementsByAttr(defaultMobility20.ast, 'data-layer', 'modifier-2')).toHaveLength(1);
  });

  it('enforces detail: auto size thresholds while always preserving Frame, Main Icon, Status, HQ, Context, and full ARIA label', () => {
    const fullBaseline = renderSymbol(FULL_STACK_SIDC, {
      size: 64,
      detail: 'full',
      sets: [landUnitSymbolSet],
    });

    // At 32px: all layers still shown
    const auto32 = renderSymbol(FULL_STACK_SIDC, {
      size: 32,
      detail: 'auto',
      sets: [landUnitSymbolSet],
    });
    expect(findElementsByAttr(auto32.ast, 'data-layer', 'modifier-1')).toHaveLength(1);
    expect(findElementsByAttr(auto32.ast, 'data-layer', 'modifier-2')).toHaveLength(1);
    expect(findElementsByAttr(auto32.ast, 'data-layer', 'task-force-bracket')).toHaveLength(1);
    expect(findElementsByAttr(auto32.ast, 'data-layer', 'amplifier-upper')).toHaveLength(1);
    expect(auto32.ariaLabel).toBe(fullBaseline.ariaLabel);

    // At 28px: Sector 1/2 modifiers omitted (< 32px), upper & lower amplifiers still present
    const auto28 = renderSymbol(FULL_STACK_SIDC, {
      size: 28,
      detail: 'auto',
      sets: [landUnitSymbolSet],
    });
    expect(findElementsByAttr(auto28.ast, 'data-layer', 'modifier-1')).toHaveLength(0);
    expect(findElementsByAttr(auto28.ast, 'data-layer', 'modifier-2')).toHaveLength(0);
    expect(findElementsByAttr(auto28.ast, 'data-layer', 'task-force-bracket')).toHaveLength(1);
    expect(findElementsByAttr(auto28.ast, 'data-layer', 'amplifier-upper')).toHaveLength(1);
    expect(findElementsByAttr(auto28.ast, 'data-layer', 'status-bar')).toHaveLength(1);
    expect(findElementsByAttr(auto28.ast, 'data-layer', 'hq-staff')).toHaveLength(1);
    expect(findElementsByAttr(auto28.ast, 'data-layer', 'context-badge')).toHaveLength(1);
    expect(auto28.ariaLabel).toBe(fullBaseline.ariaLabel);

    const mobAuto28 = renderSymbol(MOBILITY_SIDC, {
      size: 28,
      detail: 'auto',
      sets: coreSymbolSets,
    });
    expect(findElementsByAttr(mobAuto28.ast, 'data-layer', 'modifier-1')).toHaveLength(0);
    expect(findElementsByAttr(mobAuto28.ast, 'data-layer', 'amplifier-lower')).toHaveLength(1);

    // At 24px: lower mobility omitted (< 28px), upper echelon/TF still present (>= 24px)
    const mobAuto24 = renderSymbol(MOBILITY_SIDC, {
      size: 24,
      detail: 'auto',
      sets: coreSymbolSets,
    });
    expect(findElementsByAttr(mobAuto24.ast, 'data-layer', 'amplifier-lower')).toHaveLength(0);
    expect(findElementsByAttr(mobAuto24.ast, 'data-layer', 'status-bar')).toHaveLength(1);
    expect(findElementsByAttr(mobAuto24.ast, 'data-layer', 'hq-staff')).toHaveLength(1);

    const auto24 = renderSymbol(FULL_STACK_SIDC, {
      size: 24,
      detail: 'auto',
      sets: [landUnitSymbolSet],
    });
    expect(findElementsByAttr(auto24.ast, 'data-layer', 'modifier-1')).toHaveLength(0);
    expect(findElementsByAttr(auto24.ast, 'data-layer', 'modifier-2')).toHaveLength(0);
    expect(findElementsByAttr(auto24.ast, 'data-layer', 'task-force-bracket')).toHaveLength(1);
    expect(findElementsByAttr(auto24.ast, 'data-layer', 'amplifier-upper')).toHaveLength(1);

    // At 20px (< 24px): modifiers, lower, and upper echelon/TF all omitted; Frame/Main/Status/HQ/Context kept
    const auto20 = renderSymbol(FULL_STACK_SIDC, {
      size: 20,
      detail: 'auto',
      sets: [landUnitSymbolSet],
    });
    expect(findElementsByAttr(auto20.ast, 'data-layer', 'frame')).toHaveLength(1);
    expect(findElementsByAttr(auto20.ast, 'data-layer', 'main-icon')).toHaveLength(1);
    expect(findElementsByAttr(auto20.ast, 'data-layer', 'modifier-1')).toHaveLength(0);
    expect(findElementsByAttr(auto20.ast, 'data-layer', 'modifier-2')).toHaveLength(0);
    expect(findElementsByAttr(auto20.ast, 'data-layer', 'task-force-bracket')).toHaveLength(0);
    expect(findElementsByAttr(auto20.ast, 'data-layer', 'amplifier-upper')).toHaveLength(0);
    expect(findElementsByAttr(auto20.ast, 'data-layer', 'status-bar')).toHaveLength(1);
    expect(findElementsByAttr(auto20.ast, 'data-layer', 'hq-staff')).toHaveLength(1);
    expect(findElementsByAttr(auto20.ast, 'data-layer', 'context-badge')).toHaveLength(1);
    expect(auto20.ariaLabel).toBe(fullBaseline.ariaLabel);
    expect(auto20.svg).toContain(`<title>${fullBaseline.ariaLabel}</title>`);
    expect(auto20.svg).toContain(`aria-label="${fullBaseline.ariaLabel}"`);
    assertGeometryInsideViewBox(auto20.ast, auto20.viewBox);
  });

  it('enforces detail: compact at all sizes while shortening HQ staff and preserving full ARIA label', () => {
    const full64 = renderSymbol(FULL_STACK_SIDC, {
      size: 64,
      detail: 'full',
      sets: [landUnitSymbolSet],
    });
    const compact64 = renderSymbol(FULL_STACK_SIDC, {
      size: 64,
      detail: 'compact',
      sets: [landUnitSymbolSet],
    });

    expect(findElementsByAttr(compact64.ast, 'data-layer', 'frame')).toHaveLength(1);
    expect(findElementsByAttr(compact64.ast, 'data-layer', 'main-icon')).toHaveLength(1);
    expect(findElementsByAttr(compact64.ast, 'data-layer', 'status-bar')).toHaveLength(1);
    expect(findElementsByAttr(compact64.ast, 'data-layer', 'hq-staff')).toHaveLength(1);
    expect(findElementsByAttr(compact64.ast, 'data-layer', 'context-badge')).toHaveLength(1);
    expect(findElementsByAttr(compact64.ast, 'data-layer', 'modifier-1')).toHaveLength(0);
    expect(findElementsByAttr(compact64.ast, 'data-layer', 'modifier-2')).toHaveLength(0);
    expect(findElementsByAttr(compact64.ast, 'data-layer', 'task-force-bracket')).toHaveLength(0);
    expect(findElementsByAttr(compact64.ast, 'data-layer', 'amplifier-upper')).toHaveLength(0);

    // Compact reduces vertical footprint and still anchors accurately at the shortened HQ staff tip
    expect(compact64.height).toBeLessThan(full64.height);
    expect(compact64.anchor.y).toBeGreaterThan(compact64.height * 0.7);
    expect(compact64.ariaLabel).toBe(full64.ariaLabel);
    expect(compact64.svg).toContain(`<title>${full64.ariaLabel}</title>`);
    assertGeometryInsideViewBox(compact64.ast, compact64.viewBox);

    // Lower mobility amplifier is also omitted in compact mode at 64px
    const mobCompact64 = renderSymbol(MOBILITY_SIDC, {
      size: 64,
      detail: 'compact',
      sets: coreSymbolSets,
    });
    expect(findElementsByAttr(mobCompact64.ast, 'data-layer', 'amplifier-lower')).toHaveLength(0);
    expect(mobCompact64.ariaLabel).toContain('Tracked');
  });

  it('passes active detail and optical metrics into IconRenderContext and createRenderer defaults', () => {
    let captured: IconRenderContext | undefined;
    const spySet: SymbolSetDefinition = {
      code: '10',
      id: 'spy',
      name: 'Spy',
      entities: {
        '121100': {
          code: '121100',
          name: 'Spy Infantry',
          render: (ctx) => {
            captured = ctx;
            return [];
          },
        },
      },
    };

    const renderer = createRenderer({
      sets: [spySet],
      size: 24,
      opticalSizing: true,
      detail: 'compact',
    });
    renderer.renderSymbol(INFANTRY_SIDC);

    expect(captured?.detail).toBe('compact');
    expect(captured?.optical.enabled).toBe(true);
    expect(captured?.optical.active).toBe(true);
    expect(captured?.optical.size).toBe(24);

    // Override opticalSizing: false on single call
    renderer.renderSymbol(INFANTRY_SIDC, { opticalSizing: false, detail: 'full' });
    expect(captured?.detail).toBe('full');
    expect(captured?.optical.enabled).toBe(false);
    expect(captured?.optical.active).toBe(false);
  });

  it('rejects invalid opticalSizing or detail option values with descriptive RangeErrors', () => {
    expect(() => renderSymbol(INFANTRY_SIDC, { detail: 'minimal' as DetailLevel })).toThrow(
      RangeError,
    );
    expect(() =>
      renderSymbol(INFANTRY_SIDC, { opticalSizing: 'yes' as unknown as boolean }),
    ).toThrow(RangeError);
  });

  it('applies opticalSizing (20px–64px) and detail LOD cleanly to Space (05), Activities (40), Cyberspace (60), and unframed Control Measures (25)', () => {
    const mockControlMeasures: SymbolSetDefinition = {
      code: '25',
      id: 'cm-optical-test',
      name: 'Control Measures Optical Test',
      entities: {
        '130100': entity(
          '130100',
          'Checkpoint',
          (ctx) => {
            const d = 'M 100 54 L 134 100 L 100 155 L 66 100 Z';
            const halo = unframedHaloStroke(ctx);
            return [
              ...(halo !== undefined ? [svgPath(d, halo)] : []),
              svgPath(d, unframedFill(ctx)),
            ];
          },
          { layout: 'unframed', anchor: 'bottom-tip' },
        ),
      },
      modifiers1: {
        '01': mod1Label('01', 'Alpha', 'A'),
      },
      modifiers2: {
        '01': mod2Label('01', 'Bravo', 'B'),
      },
    };

    // 1. Optical sizing on unframed Control Measures (fallback + registered) across 20px–64px
    const cmFallbackSidc = buildSidc({
      symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE,
      standardIdentity: SIDC_STANDARD_IDENTITIES.HOSTILE,
      status: SIDC_STATUSES.PLANNED_ANTICIPATED_SUSPECT,
    });
    const cmEntitySidc = buildSidc({
      context: SIDC_CONTEXTS.EXERCISE,
      symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE,
      standardIdentity: SIDC_STANDARD_IDENTITIES.FRIEND,
      status: SIDC_STATUSES.PRESENT_DAMAGED,
      hqTaskForceDummy: SIDC_HQ_TASK_FORCE_DUMMY.TASK_FORCE_HEADQUARTERS,
      amplifier: SIDC_AMPLIFIERS.BATTALION_SQUADRON,
      entityCode: '130100',
      modifier1: '01',
      modifier2: '01',
    });

    for (const size of [20, 24, 32, 48, 64] as const) {
      const scale = size / NOMINAL_BASE_SIZE;

      const fb = renderSymbol(cmFallbackSidc, { size, theme: 'low-light' });
      assertGeometryInsideViewBox(fb.ast, fb.viewBox);
      const fbHalo = findElementsByAttr(fb.ast, 'data-layer', 'control-measure-halo')[0];
      expect(fbHalo).toBeDefined();
      const fbGroup = findElementsByAttr(fb.ast, 'data-layer', 'control-measure-fallback')[0];
      const fbPaths = fbGroup?.children?.filter(
        (c): c is SvgElementNode =>
          c.kind === 'element' && c.tag === 'path' && c.attrs?.stroke !== '#0B0F14',
      );
      const fgStroke = getStrokeWidthNumber(fbPaths?.[0]);
      expect(fgStroke * scale, `CM fallback stroke at ${size}px`).toBeGreaterThanOrEqual(1.25);

      const reg = renderSymbol(cmEntitySidc, {
        size,
        theme: 'high-contrast',
        sets: [mockControlMeasures],
      });
      assertGeometryInsideViewBox(reg.ast, reg.viewBox);
    }

    // Optical sizing converges identically to opticalSizing: false at 64px for unframed Control Measures
    const cmOn64 = renderSymbol(cmEntitySidc, {
      size: 64,
      theme: 'low-light',
      sets: [mockControlMeasures],
    });
    const cmOff64 = renderSymbol(cmEntitySidc, {
      size: 64,
      theme: 'low-light',
      opticalSizing: false,
      sets: [mockControlMeasures],
    });
    expect(cmOn64.svg).toBe(cmOff64.svg);

    // 2. Detail LOD on unframed Control Measures ('full' vs 'auto' vs 'compact')
    const cmAuto20 = renderSymbol(cmEntitySidc, {
      size: 20,
      detail: 'auto',
      sets: [mockControlMeasures],
    });
    expect(findElementsByAttr(cmAuto20.ast, 'data-layer', 'main-icon')).toHaveLength(1);
    expect(findElementsByAttr(cmAuto20.ast, 'data-layer', 'modifier-1')).toHaveLength(0);
    expect(findElementsByAttr(cmAuto20.ast, 'data-layer', 'modifier-2')).toHaveLength(0);
    expect(findElementsByAttr(cmAuto20.ast, 'data-layer', 'task-force-bracket')).toHaveLength(0);
    expect(findElementsByAttr(cmAuto20.ast, 'data-layer', 'amplifier-upper')).toHaveLength(0);
    expect(findElementsByAttr(cmAuto20.ast, 'data-layer', 'status-bar')).toHaveLength(1);
    expect(findElementsByAttr(cmAuto20.ast, 'data-layer', 'hq-staff')).toHaveLength(1);
    expect(findElementsByAttr(cmAuto20.ast, 'data-layer', 'context-badge')).toHaveLength(1);
    expect(cmAuto20.ariaLabel).toBe(cmOn64.ariaLabel);

    const cmCompact64 = renderSymbol(cmEntitySidc, {
      size: 64,
      detail: 'compact',
      sets: [mockControlMeasures],
    });
    expect(findElementsByAttr(cmCompact64.ast, 'data-layer', 'main-icon')).toHaveLength(1);
    expect(findElementsByAttr(cmCompact64.ast, 'data-layer', 'modifier-1')).toHaveLength(0);
    expect(findElementsByAttr(cmCompact64.ast, 'data-layer', 'task-force-bracket')).toHaveLength(0);
    expect(cmCompact64.ariaLabel).toBe(cmOn64.ariaLabel);

    // 3. Space (05), Activities (40), Cyberspace (60) stay unclipped across all 4 themes & 20px–64px
    for (const symbolSet of [
      SIDC_SYMBOL_SETS.SPACE,
      SIDC_SYMBOL_SETS.ACTIVITY,
      SIDC_SYMBOL_SETS.CYBERSPACE,
    ] as const) {
      for (const standardIdentity of ['1', '3', '4', '6'] as const) {
        const sidc = buildSidc({
          context: SIDC_CONTEXTS.EXERCISE,
          symbolSet,
          standardIdentity,
          status: SIDC_STATUSES.PRESENT_DAMAGED,
        });
        for (const theme of THEME_NAMES) {
          for (const size of [20, 32, 64] as const) {
            const res = renderSymbol(sidc, { size, theme });
            assertGeometryInsideViewBox(res.ast, res.viewBox);
          }
        }
      }
    }
  });
});
