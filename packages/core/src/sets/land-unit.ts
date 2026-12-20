import type { IconRenderContext, SymbolSetDefinition } from '../registry/types.js';
import {
  entity,
  fineStroke,
  fullFrameBottomDome,
  fullFrameChevron,
  fullFrameCross,
  fullFrameDiagonal,
  fullFrameHorizontalBar,
  fullFrameStroke,
  fullFrameVerticalBar,
  fullFrameWave,
  mainStroke,
  mainText,
  mod1Label,
  mod2Label,
  modifier,
  solidFill,
  solidStroked,
} from '../sets-helpers.js';
import {
  formatSvgNumber,
  svgCircle,
  svgLine,
  svgPath,
  svgPolygon,
  svgRect,
} from '../svg/builders.js';
import type { SvgElementNode } from '../svg/types.js';
import type { AffiliationPaletteKey, ResolvedThemeTokens } from '../themes/types.js';

/** Expanded MIL-STD-2525D/E Construction Octagon Armor stadium (`84 × 40`, `rx = 20`). */
function armorOval(tokens: ResolvedThemeTokens): SvgElementNode {
  return svgRect(58, 80, 84, 40, {
    rx: 20,
    ry: 20,
    ...mainStroke(tokens, 0.8),
  });
}

/** Slightly compact Armor stadium for full-frame Infantry compounds so `X` legs extend boldly. */
function compoundArmorOval(tokens: ResolvedThemeTokens, tall = false): SvgElementNode {
  const y = tall ? 81 : 83;
  const height = tall ? 38 : 34;
  const radius = height / 2;
  return svgRect(62, y, 76, height, {
    rx: radius,
    ry: radius,
    ...mainStroke(tokens, 0.78),
  });
}

/** Full-frame Signal lightning bolt anchored cleanly to `nw` and `se` with a crisp center jog. */
function fullFrameSignalBolt(ctx: IconRenderContext): SvgElementNode {
  const { nw, se } = ctx.contour;
  return svgPath(
    `M ${formatSvgNumber(nw.x)} ${formatSvgNumber(nw.y)} L 100 112 L 100 88 L ${formatSvgNumber(se.x)} ${formatSvgNumber(se.y)}`,
    fullFrameStroke(ctx.tokens),
  );
}

/** Frame-shape-aware lower horizontal Supply bar `y` coordinate (ADR-0002 / Study Section 3.1). */
function resolveSupplyBarY(shape: AffiliationPaletteKey): number {
  switch (shape) {
    case 'friend':
      return 126;
    case 'hostile':
      return 132;
    case 'neutral':
      return 128;
    case 'unknown':
      return 130;
  }
}

/** Classic MIL-STD-2525D/E Engineer rotated-E bridge glyph (`⊓⊓`). */
function engineerGlyph(
  tokens: ResolvedThemeTokens,
  insideArmor = false,
): readonly SvgElementNode[] {
  if (insideArmor) {
    return [svgPath('M 78 109 V 91 H 122 V 109 M 100 91 V 109', mainStroke(tokens, 0.72))];
  }
  return [svgPath('M 66 118 V 82 H 134 V 118 M 100 82 V 118', mainStroke(tokens, 0.82))];
}

function sectorHalfW(regionWidth: number, maxHalf: number, ratio: number): number {
  return Math.round(Math.min(maxHalf, regionWidth * ratio) * 100) / 100;
}

/**
 * MIL-STD-2525D/E & APP-6D/E Symbol Set `10` — Land Unit.
 * Tree-shakeable, side-effect-free catalog of 40 curated Main Icons (14 full-frame + 26 octagon)
 * plus contour-aware Sector 1 & 2 Modifiers.
 */
export const landUnitSymbolSet: SymbolSetDefinition = {
  code: '10',
  id: 'land-unit',
  name: 'Land Unit',
  entities: {
    '110000': entity('110000', 'Command and Control', ({ tokens }) => [
      mainText('C2', tokens, 100, 29),
    ]),
    '110200': entity('110200', 'Civil Affairs', ({ tokens }) => [mainText('CA', tokens, 100, 29)]),
    '110600': entity('110600', 'Psychological Operations', ({ tokens }) => [
      svgPath('M 64 93 H 78 L 106 78 V 122 L 78 107 H 64 Z', mainStroke(tokens, 0.76)),
      svgLine(78, 93, 78, 107, mainStroke(tokens, 0.68)),
      svgPath('M 116 89 A 15 15 0 0 1 116 111', mainStroke(tokens, 0.72)),
      svgPath('M 126 82 A 24 24 0 0 1 126 118', mainStroke(tokens, 0.72)),
    ]),
    '111000': entity('111000', 'Signal', (ctx) => [fullFrameSignalBolt(ctx)], {
      layout: 'full-frame',
    }),
    '120100': entity('120100', 'Air Assault', ({ tokens }) => [
      svgPath('M 60 105 Q 80 78 100 102 Q 120 78 140 105', mainStroke(tokens, 0.8)),
      svgLine(68, 118, 132, 118, mainStroke(tokens, 0.76)),
    ]),
    '120300': entity('120300', 'Amphibious', (ctx) => [fullFrameWave(ctx, 100, 7, 2)], {
      layout: 'full-frame',
      clipToFrame: true,
    }),
    '120400': entity('120400', 'Anti-Tank', (ctx) => [fullFrameChevron(ctx)], {
      layout: 'full-frame',
    }),
    '120500': entity('120500', 'Armor', ({ tokens }) => [armorOval(tokens)]),
    '120600': entity('120600', 'Rotary Wing Aviation', ({ tokens }) => [
      svgPolygon('60,86 100,100 60,114', solidStroked(tokens, 0.4)),
      svgPolygon('140,86 100,100 140,114', solidStroked(tokens, 0.4)),
    ]),
    '120800': entity('120800', 'Fixed Wing Aviation', ({ tokens }) => [
      svgPath(
        'M 62 86 C 74 86 91 96 100 100 C 109 96 126 86 138 86 V 114 C 126 114 109 104 100 100 C 91 104 74 114 62 114 Z',
        mainStroke(tokens, 0.76),
      ),
    ]),
    '121000': entity(
      '121000',
      'Combined Arms',
      (ctx) => [
        ...fullFrameCross(ctx),
        compoundArmorOval(ctx.tokens, true),
        svgCircle(100, 100, 7, solidFill(ctx.tokens)),
      ],
      { layout: 'full-frame' },
    ),
    '121100': entity('121100', 'Infantry', (ctx) => fullFrameCross(ctx), {
      layout: 'full-frame',
    }),
    '121101': entity(
      '121101',
      'Amphibious Infantry',
      (ctx) => [...fullFrameCross(ctx), fullFrameWave(ctx, 100, 7, 2)],
      { layout: 'full-frame', clipToFrame: true },
    ),
    '121102': entity(
      '121102',
      'Mechanized Infantry',
      (ctx) => [...fullFrameCross(ctx), compoundArmorOval(ctx.tokens, false)],
      { layout: 'full-frame' },
    ),
    '121104': entity(
      '121104',
      'Motorized Infantry',
      (ctx) => [...fullFrameCross(ctx), fullFrameVerticalBar(ctx, 100)],
      { layout: 'full-frame' },
    ),
    '121300': entity('121300', 'Reconnaissance', (ctx) => [fullFrameDiagonal(ctx, 'sw-ne')], {
      layout: 'full-frame',
    }),
    '121500': entity('121500', 'Sniper', ({ tokens }) => [
      svgCircle(100, 100, 19, mainStroke(tokens, 0.76)),
      svgLine(66, 100, 86, 100, mainStroke(tokens, 0.76)),
      svgLine(114, 100, 134, 100, mainStroke(tokens, 0.76)),
      svgLine(100, 72, 100, 86, mainStroke(tokens, 0.76)),
      svgLine(100, 114, 100, 128, mainStroke(tokens, 0.76)),
      svgCircle(100, 100, 3.5, solidFill(tokens)),
    ]),
    '121700': entity('121700', 'Special Forces', ({ tokens }) => [mainText('SF', tokens, 100, 29)]),
    '121800': entity('121800', 'Special Operations Forces', ({ tokens }) => [
      mainText('SOF', tokens, 100, 23),
    ]),
    '121900': entity('121900', 'Unmanned Aerial Systems', ({ tokens }) => [
      svgPolygon('60,86 100,104 140,86 100,118', solidStroked(tokens, 0.4)),
    ]),
    '130100': entity('130100', 'Air Defense', (ctx) => [fullFrameBottomDome(ctx, 94)], {
      layout: 'full-frame',
      clipToFrame: true,
    }),
    '130102': entity(
      '130102',
      'Air Defense Missile',
      (ctx) => [
        fullFrameBottomDome(ctx, 113),
        svgPath('M 94 106 V 82 L 100 72 L 106 82 V 106', mainStroke(ctx.tokens, 0.74)),
        svgLine(100, 73, 100, 106, fineStroke(ctx.tokens)),
      ],
      { layout: 'full-frame', clipToFrame: true },
    ),
    '130300': entity('130300', 'Field Artillery', ({ tokens }) => [
      svgCircle(100, 100, 15, solidFill(tokens)),
    ]),
    '130301': entity('130301', 'Self-Propelled Field Artillery', ({ tokens }) => [
      armorOval(tokens),
      svgCircle(100, 100, 9.5, solidFill(tokens)),
    ]),
    '130700': entity('130700', 'Missile', ({ tokens }) => [
      svgPath('M 91 128 V 85 L 100 72 L 109 85 V 128', mainStroke(tokens, 0.76)),
      svgLine(100, 73, 100, 128, fineStroke(tokens)),
    ]),
    '130800': entity('130800', 'Mortar', ({ tokens }) => [
      svgLine(100, 74, 100, 112, mainStroke(tokens, 0.78)),
      svgPath('M 88 86 L 100 72 L 112 86', mainStroke(tokens, 0.78)),
      svgCircle(100, 120, 8, mainStroke(tokens, 0.76)),
    ]),
    '140100': entity('140100', 'CBRN Defense', ({ tokens }) => [
      svgLine(74, 124, 124, 76, mainStroke(tokens, 0.78)),
      svgLine(126, 124, 76, 76, mainStroke(tokens, 0.78)),
      svgCircle(80, 82, 6.5, solidFill(tokens)),
      svgCircle(120, 82, 6.5, solidFill(tokens)),
    ]),
    '140700': entity('140700', 'Engineer', ({ tokens }) => engineerGlyph(tokens, false)),
    '140701': entity('140701', 'Mechanized Engineer', ({ tokens }) => [
      armorOval(tokens),
      ...engineerGlyph(tokens, true),
    ]),
    '140800': entity('140800', 'Explosive Ordnance Disposal', ({ tokens }) => [
      mainText('EOD', tokens, 100, 23),
    ]),
    '141200': entity('141200', 'Military Police', ({ tokens }) => [
      mainText('MP', tokens, 100, 29),
    ]),
    '141700': entity('141700', 'Security', ({ tokens }) => [mainText('SEC', tokens, 100, 23)]),
    '150500': entity('150500', 'Electronic Warfare', ({ tokens }) => [
      mainText('EW', tokens, 100, 29),
    ]),
    '150900': entity('150900', 'Military Intelligence', ({ tokens }) => [
      mainText('MI', tokens, 100, 29),
    ]),
    '161100': entity('161100', 'Maintenance', ({ tokens }) => [
      svgLine(78, 100, 122, 100, mainStroke(tokens, 0.82)),
      svgPath('M 66 88 A 12 12 0 0 1 66 112', mainStroke(tokens, 0.8)),
      svgPath('M 134 88 A 12 12 0 0 0 134 112', mainStroke(tokens, 0.8)),
    ]),
    '161300': entity(
      '161300',
      'Medical',
      (ctx) => [fullFrameVerticalBar(ctx, 100), fullFrameHorizontalBar(ctx, 100)],
      { layout: 'full-frame' },
    ),
    '161301': entity(
      '161301',
      'Medical Treatment Facility',
      (ctx) => [
        fullFrameVerticalBar(ctx, 100),
        fullFrameHorizontalBar(ctx, 100),
        svgLine(82, 86, 82, 114, mainStroke(ctx.tokens, 0.74)),
        svgLine(118, 86, 118, 114, mainStroke(ctx.tokens, 0.74)),
      ],
      { layout: 'full-frame' },
    ),
    '163400': entity(
      '163400',
      'Supply',
      (ctx) => [fullFrameHorizontalBar(ctx, resolveSupplyBarY(ctx.frame.shapeIdentity))],
      { layout: 'full-frame' },
    ),
    '163600': entity('163600', 'Transportation', ({ tokens }) => [
      svgCircle(100, 100, 22, mainStroke(tokens, 0.78)),
      svgLine(78, 100, 122, 100, mainStroke(tokens, 0.64)),
      svgLine(89, 81, 111, 119, mainStroke(tokens, 0.64)),
      svgLine(111, 81, 89, 119, mainStroke(tokens, 0.64)),
    ]),
    '180000': entity('180000', 'Named Headquarters', ({ tokens }) => [
      mainText('HQ', tokens, 100, 29),
    ]),
  },
  modifiers1: {
    '01': modifier('01', 'Air Mobile/Air Assault', ({ tokens, contour }) => {
      const hw = sectorHalfW(contour.sector1Bounds.width, 14, 0.36);
      return [
        svgPath(
          `M ${formatSvgNumber(100 - hw)} 67 Q ${formatSvgNumber(100 - hw * 0.5)} 58 100 65 Q ${formatSvgNumber(100 + hw * 0.5)} 58 ${formatSvgNumber(100 + hw)} 67`,
          fineStroke(tokens, 0.62),
        ),
      ];
    }),
    '02': mod1Label('02', 'Area', 'AREA'),
    '03': mod1Label('03', 'Attack', 'ATK'),
    '09': mod1Label('09', 'Command and Control', 'C2'),
    '12': modifier('12', 'Bridging', ({ tokens, contour }) => {
      const hw = sectorHalfW(contour.sector1Bounds.width, 14, 0.36);
      const inner = hw * 0.65;
      return [
        svgPath(
          `M ${formatSvgNumber(100 - hw)} 67 L ${formatSvgNumber(100 - inner)} 59 H ${formatSvgNumber(100 + inner)} L ${formatSvgNumber(100 + hw)} 67`,
          fineStroke(tokens, 0.62),
        ),
      ];
    }),
    '16': modifier('16', 'Reconnaissance', ({ tokens, contour }) => {
      const hw = sectorHalfW(contour.sector1Bounds.width, 11, 0.3);
      return [svgLine(100 - hw, 67, 100 + hw, 59, fineStroke(tokens, 0.62))];
    }),
    '18': mod1Label('18', 'Electronic Warfare', 'EW'),
    '27': mod1Label('27', 'Missile', 'MSL'),
    '35': modifier('35', 'Rocket', ({ tokens, contour }) => {
      const hw = sectorHalfW(contour.sector1Bounds.width, 10, 0.28);
      return [
        svgPath(
          `M ${formatSvgNumber(100 - hw)} 64 L 100 59 L ${formatSvgNumber(100 + hw)} 64 M ${formatSvgNumber(100 - hw)} 68 L 100 63 L ${formatSvgNumber(100 + hw)} 68`,
          fineStroke(tokens, 0.62),
        ),
      ];
    }),
    '37': mod1Label('37', 'Self-Propelled', 'SP'),
    '44': mod1Label('44', 'Headquarters', 'HQ'),
    '47': mod1Label('47', 'Special Operations', 'SOF'),
  },
  modifiers2: {
    '01': modifier('01', 'Airborne', ({ tokens, contour }) => {
      const hw = sectorHalfW(contour.sector2Bounds.width, 16, 0.38);
      return [
        svgPath(
          `M ${formatSvgNumber(100 - hw)} 141 Q ${formatSvgNumber(100 - hw * 0.5)} 132 100 139 Q ${formatSvgNumber(100 + hw * 0.5)} 132 ${formatSvgNumber(100 + hw)} 141`,
          fineStroke(tokens, 0.64),
        ),
      ];
    }),
    '02': mod2Label('02', 'Arctic', 'ARC'),
    '04': modifier('04', 'Amphibious', ({ tokens, contour }) => {
      const hw = sectorHalfW(contour.sector2Bounds.width, 16, 0.38);
      return [
        svgPath(
          `M ${formatSvgNumber(100 - hw)} 137 Q ${formatSvgNumber(100 - hw * 0.75)} 132 ${formatSvgNumber(100 - hw * 0.5)} 137 Q ${formatSvgNumber(100 - hw * 0.25)} 142 100 137 Q ${formatSvgNumber(100 + hw * 0.25)} 132 ${formatSvgNumber(100 + hw * 0.5)} 137 Q ${formatSvgNumber(100 + hw * 0.75)} 142 ${formatSvgNumber(100 + hw)} 137`,
          fineStroke(tokens, 0.62),
        ),
      ];
    }),
    '18': mod2Label('18', 'Heavy', 'H'),
    '21': mod2Label('21', 'Light', 'L'),
    '25': mod2Label('25', 'Medium', 'M'),
    '27': modifier('27', 'Mountain', ({ tokens, contour }) => {
      const hw = sectorHalfW(contour.sector2Bounds.width, 11, 0.3);
      return [
        svgPolygon(
          `${formatSvgNumber(100 - hw)},141 100,132 ${formatSvgNumber(100 + hw)},141`,
          solidFill(tokens),
        ),
      ];
    }),
    '31': mod2Label('31', 'Motorized', 'MOT'),
    '50': modifier('50', 'Tracked', ({ tokens, contour }) => {
      const hw = sectorHalfW(contour.sector2Bounds.width, 14, 0.36);
      return [
        svgRect(100 - hw, 133, hw * 2, 8, {
          rx: 4,
          ry: 4,
          ...fineStroke(tokens, 0.62),
        }),
      ];
    }),
    '51': modifier('51', 'Wheeled', ({ tokens, contour }) => {
      const hw = sectorHalfW(contour.sector2Bounds.width, 14, 0.36);
      const wheelOffset = Math.max(4, hw - 3.2);
      return [
        svgLine(100 - hw, 134, 100 + hw, 134, fineStroke(tokens, 0.62)),
        svgCircle(100 - wheelOffset, 139.2, 2.2, fineStroke(tokens, 0.48)),
        svgCircle(100, 139.2, 2.2, fineStroke(tokens, 0.48)),
        svgCircle(100 + wheelOffset, 139.2, 2.2, fineStroke(tokens, 0.48)),
      ];
    }),
  },
};
