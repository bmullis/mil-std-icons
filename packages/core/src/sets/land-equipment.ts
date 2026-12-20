import type { SymbolSetDefinition } from '../registry/types.js';
import {
  entity,
  fineStroke,
  mainStroke,
  mainText,
  mod1Label,
  modifier,
  solidFill,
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
import type { ResolvedThemeTokens } from '../themes/types.js';

/** Classic MIL-STD-2525D/E vertical weapon shaft with upward arrowhead spanning the octagon. */
function weaponShaft(tokens: ResolvedThemeTokens, bottomY = 126): readonly SvgElementNode[] {
  return [
    svgLine(100, 73, 100, bottomY, mainStroke(tokens, 0.78)),
    svgPath('M 88 86 L 100 72 L 112 86', mainStroke(tokens, 0.78)),
  ];
}

function sectorHalfW(regionWidth: number, maxHalf: number, ratio: number): number {
  return Math.round(Math.min(maxHalf, regionWidth * ratio) * 100) / 100;
}

/**
 * MIL-STD-2525D/E & APP-6D/E Symbol Set `15` — Land Equipment.
 * Tree-shakeable, side-effect-free catalog of 19 curated Main Icons plus contour-aware Sector 1 & 2 Modifiers.
 */
export const landEquipmentSymbolSet: SymbolSetDefinition = {
  code: '15',
  id: 'land-equipment',
  name: 'Land Equipment',
  entities: {
    '110100': entity('110100', 'Rifle', ({ tokens }) => [
      ...weaponShaft(tokens, 127),
      svgLine(88, 104, 112, 104, mainStroke(tokens, 0.76)),
    ]),
    '110200': entity('110200', 'Machine Gun', ({ tokens }) => [
      ...weaponShaft(tokens, 124),
      svgLine(82, 124, 118, 124, mainStroke(tokens, 0.78)),
      svgLine(88, 100, 112, 100, mainStroke(tokens, 0.66)),
      svgLine(88, 110, 112, 110, mainStroke(tokens, 0.66)),
    ]),
    '110300': entity('110300', 'Grenade Launcher', ({ tokens }) => [
      ...weaponShaft(tokens, 127),
      svgCircle(100, 104, 7, mainStroke(tokens, 0.74)),
    ]),
    '110500': entity('110500', 'Air Defense Gun', ({ tokens }) => [
      ...weaponShaft(tokens, 124),
      svgPath('M 74 126 A 26 18 0 0 1 126 126', mainStroke(tokens, 0.76)),
    ]),
    '110600': entity('110600', 'Anti-Tank Gun', ({ tokens }) => [
      ...weaponShaft(tokens, 126),
      svgPath('M 76 126 L 100 94 L 124 126', mainStroke(tokens, 0.76)),
    ]),
    '110900': entity('110900', 'Howitzer', ({ tokens }) => [
      ...weaponShaft(tokens, 127),
      svgCircle(100, 108, 10, solidFill(tokens)),
    ]),
    '111100': entity('111100', 'Air Defense Missile Launcher', ({ tokens }) => [
      svgPath('M 93 106 V 83 L 100 72 L 107 83 V 106', mainStroke(tokens, 0.74)),
      svgLine(100, 73, 100, 106, fineStroke(tokens)),
      svgPath('M 74 127 A 26 14 0 0 1 126 127', mainStroke(tokens, 0.76)),
    ]),
    '111200': entity('111200', 'Anti-Tank Missile Launcher', ({ tokens }) => [
      svgPath('M 93 108 V 83 L 100 72 L 107 83 V 108', mainStroke(tokens, 0.74)),
      svgPath('M 74 126 L 100 96 L 126 126', mainStroke(tokens, 0.76)),
    ]),
    '111400': entity('111400', 'Mortar', ({ tokens }) => [
      ...weaponShaft(tokens, 111),
      svgCircle(100, 120, 8, mainStroke(tokens, 0.76)),
    ]),
    '111600': entity('111600', 'Multiple Rocket Launcher', ({ tokens }) => [
      svgLine(100, 75, 100, 126, mainStroke(tokens, 0.76)),
      svgPath('M 84 88 L 100 73 L 116 88 M 84 102 L 100 87 L 116 102', mainStroke(tokens, 0.76)),
      svgLine(80, 126, 120, 126, mainStroke(tokens, 0.76)),
    ]),
    '120101': entity('120101', 'Armored Fighting Vehicle', ({ tokens }) => [
      svgPath('M 66 104 L 76 86 H 114 L 132 104 V 111 H 66 Z', mainStroke(tokens, 0.76)),
      svgLine(104, 86, 136, 83, mainStroke(tokens, 0.78)),
      svgRect(66, 111, 66, 10, { rx: 5, ry: 5, ...mainStroke(tokens, 0.68) }),
    ]),
    '120103': entity('120103', 'Armored Personnel Carrier', ({ tokens }) => [
      svgPath('M 66 111 V 86 H 118 L 132 100 V 111 Z', mainStroke(tokens, 0.76)),
      svgRect(66, 111, 66, 10, { rx: 5, ry: 5, ...mainStroke(tokens, 0.68) }),
    ]),
    '120200': entity('120200', 'Tank', ({ tokens }) => [
      svgRect(62, 103, 72, 18, { rx: 9, ry: 9, ...mainStroke(tokens, 0.78) }),
      svgPath('M 78 103 V 84 H 112 V 103', mainStroke(tokens, 0.76)),
      svgLine(112, 91, 143, 91, mainStroke(tokens, 0.82)),
    ]),
    '130100': entity('130100', 'Bridge', ({ tokens }) => [
      svgPath('M 62 114 L 74 92 H 126 L 138 114', mainStroke(tokens, 0.8)),
      svgLine(74, 92, 64, 82, mainStroke(tokens, 0.66)),
      svgLine(126, 92, 136, 82, mainStroke(tokens, 0.66)),
      svgLine(68, 105, 132, 105, mainStroke(tokens, 0.66)),
    ]),
    '130900': entity('130900', 'Mine Clearing Equipment', ({ tokens }) => [
      svgRect(82, 88, 52, 24, { rx: 5, ry: 5, ...mainStroke(tokens, 0.76) }),
      svgPath('M 82 93 H 68 M 82 107 H 68 M 68 85 V 115', mainStroke(tokens, 0.76)),
      svgLine(68, 90, 61, 90, mainStroke(tokens, 0.64)),
      svgLine(68, 100, 61, 100, mainStroke(tokens, 0.64)),
      svgLine(68, 110, 61, 110, mainStroke(tokens, 0.64)),
    ]),
    '140100': entity('140100', 'Utility Vehicle', ({ tokens }) => [
      svgPath('M 64 109 V 93 H 80 L 90 81 H 118 L 126 93 H 136 V 109 Z', mainStroke(tokens, 0.76)),
      svgCircle(78, 116, 7, mainStroke(tokens, 0.72)),
      svgCircle(122, 116, 7, mainStroke(tokens, 0.72)),
    ]),
    '140800': entity('140800', 'Cross-Country Truck', ({ tokens }) => [
      svgRect(64, 84, 44, 24, mainStroke(tokens, 0.76)),
      svgPath('M 108 92 H 128 L 136 100 V 108 H 108 Z', mainStroke(tokens, 0.76)),
      svgCircle(74, 115, 6, mainStroke(tokens, 0.72)),
      svgCircle(94, 115, 6, mainStroke(tokens, 0.72)),
      svgCircle(124, 115, 6, mainStroke(tokens, 0.72)),
    ]),
    '220100': entity('220100', 'Sensor', ({ tokens }) => [
      svgPolygon('74,100 112,80 112,120', mainStroke(tokens, 0.78)),
      svgPath('M 121 89 A 14 14 0 0 1 121 111', mainStroke(tokens, 0.68)),
      svgPath('M 131 82 A 24 24 0 0 1 131 118', mainStroke(tokens, 0.68)),
    ]),
    '220300': entity('220300', 'Radar', ({ tokens }) => [
      svgPath('M 82 76 A 26 26 0 0 0 82 124', mainStroke(tokens, 0.8)),
      svgPath('M 86 98 L 106 87 L 101 99 L 130 84', mainStroke(tokens, 0.74)),
      mainText('R', tokens, 117, 16, { x: 115 }),
    ]),
  },
  modifiers1: {
    '01': mod1Label('01', 'Light', 'L'),
    '02': mod1Label('02', 'Medium', 'M'),
    '03': mod1Label('03', 'Heavy', 'H'),
    '04': mod1Label('04', 'Short Range', 'SR'),
    '05': mod1Label('05', 'Medium Range', 'MR'),
    '06': mod1Label('06', 'Long Range', 'LR'),
  },
  modifiers2: {
    '01': modifier('01', 'Wheeled', ({ tokens, contour }) => {
      const hw = sectorHalfW(contour.sector2Bounds.width, 14, 0.36);
      const wheelOffset = Math.max(4, hw - 3.2);
      return [
        svgLine(100 - hw, 134, 100 + hw, 134, fineStroke(tokens, 0.62)),
        svgCircle(100 - wheelOffset, 139.2, 2.2, fineStroke(tokens, 0.48)),
        svgCircle(100, 139.2, 2.2, fineStroke(tokens, 0.48)),
        svgCircle(100 + wheelOffset, 139.2, 2.2, fineStroke(tokens, 0.48)),
      ];
    }),
    '02': modifier('02', 'Tracked', ({ tokens, contour }) => {
      const hw = sectorHalfW(contour.sector2Bounds.width, 14, 0.36);
      return [
        svgRect(100 - hw, 133, hw * 2, 8, {
          rx: 4,
          ry: 4,
          ...fineStroke(tokens, 0.62),
        }),
      ];
    }),
    '03': modifier('03', 'Towed', ({ tokens, contour }) => {
      const hw = sectorHalfW(contour.sector2Bounds.width, 12, 0.32);
      const cxOffset = Math.max(4, hw - 2.5);
      return [
        svgLine(100 - cxOffset + 2.5, 137, 100 + cxOffset - 2.5, 137, fineStroke(tokens, 0.62)),
        svgCircle(100 - cxOffset, 137, 2.5, fineStroke(tokens, 0.52)),
        svgCircle(100 + cxOffset, 137, 2.5, fineStroke(tokens, 0.52)),
      ];
    }),
    '04': modifier('04', 'Amphibious', ({ tokens, contour }) => {
      const hw = sectorHalfW(contour.sector2Bounds.width, 16, 0.38);
      return [
        svgPath(
          `M ${formatSvgNumber(100 - hw)} 137 Q ${formatSvgNumber(100 - hw * 0.75)} 132 ${formatSvgNumber(100 - hw * 0.5)} 137 Q ${formatSvgNumber(100 - hw * 0.25)} 142 100 137 Q ${formatSvgNumber(100 + hw * 0.25)} 132 ${formatSvgNumber(100 + hw * 0.5)} 137 Q ${formatSvgNumber(100 + hw * 0.75)} 142 ${formatSvgNumber(100 + hw)} 137`,
          fineStroke(tokens, 0.62),
        ),
      ];
    }),
  },
};
