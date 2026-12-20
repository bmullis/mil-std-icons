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
import { svgCircle, svgLine, svgPath, svgPolygon, svgRect } from '../svg/builders.js';
import type { SvgElementNode } from '../svg/types.js';
import type { ResolvedThemeTokens } from '../themes/types.js';

/** Classic MIL-STD-2525D/E vertical weapon shaft with upward arrowhead. */
function weaponShaft(tokens: ResolvedThemeTokens, bottomY = 120): readonly SvgElementNode[] {
  return [
    svgLine(100, 79, 100, bottomY, mainStroke(tokens, 0.74)),
    svgPath('M 92 88 L 100 78 L 108 88', mainStroke(tokens, 0.74)),
  ];
}

/**
 * MIL-STD-2525D/E & APP-6D/E Symbol Set `15` — Land Equipment.
 * Tree-shakeable, side-effect-free catalog of 19 curated Main Icons plus Sector 1 & 2 Modifiers.
 */
export const landEquipmentSymbolSet: SymbolSetDefinition = {
  code: '15',
  id: 'land-equipment',
  name: 'Land Equipment',
  entities: {
    '110100': entity('110100', 'Rifle', ({ tokens }) => [
      ...weaponShaft(tokens, 121),
      svgLine(92, 104, 108, 104, mainStroke(tokens, 0.72)),
    ]),
    '110200': entity('110200', 'Machine Gun', ({ tokens }) => [
      ...weaponShaft(tokens, 118),
      svgLine(88, 118, 112, 118, mainStroke(tokens, 0.74)),
      svgLine(92, 102, 108, 102, fineStroke(tokens)),
      svgLine(92, 108, 108, 108, fineStroke(tokens)),
    ]),
    '110300': entity('110300', 'Grenade Launcher', ({ tokens }) => [
      ...weaponShaft(tokens, 121),
      svgCircle(100, 104, 5, mainStroke(tokens, 0.68)),
    ]),
    '110500': entity('110500', 'Air Defense Gun', ({ tokens }) => [
      ...weaponShaft(tokens, 118),
      svgPath('M 82 121 A 18 14 0 0 1 118 121', mainStroke(tokens, 0.72)),
    ]),
    '110600': entity('110600', 'Anti-Tank Gun', ({ tokens }) => [
      ...weaponShaft(tokens, 120),
      svgPath('M 84 120 L 100 94 L 116 120', mainStroke(tokens, 0.72)),
    ]),
    '110900': entity('110900', 'Howitzer', ({ tokens }) => [
      ...weaponShaft(tokens, 121),
      svgCircle(100, 106, 7.5, solidFill(tokens)),
    ]),
    '111100': entity('111100', 'Air Defense Missile Launcher', ({ tokens }) => [
      svgPath('M 94 114 V 88 L 100 80 L 106 88 V 114', mainStroke(tokens, 0.7)),
      svgLine(100, 81, 100, 116, fineStroke(tokens)),
      svgPath('M 78 122 A 22 14 0 0 1 122 122', mainStroke(tokens, 0.72)),
    ]),
    '111200': entity('111200', 'Anti-Tank Missile Launcher', ({ tokens }) => [
      svgPath('M 95 112 V 88 L 100 80 L 105 88 V 112', mainStroke(tokens, 0.68)),
      svgPath('M 80 121 L 100 96 L 120 121', mainStroke(tokens, 0.72)),
    ]),
    '111400': entity('111400', 'Mortar', ({ tokens }) => [
      ...weaponShaft(tokens, 108),
      svgCircle(100, 115, 6, mainStroke(tokens, 0.72)),
    ]),
    '111600': entity('111600', 'Multiple Rocket Launcher', ({ tokens }) => [
      svgLine(100, 82, 100, 121, mainStroke(tokens, 0.72)),
      svgPath('M 88 92 L 100 80 L 112 92 M 88 102 L 100 90 L 112 102', mainStroke(tokens, 0.72)),
      svgLine(86, 121, 114, 121, mainStroke(tokens, 0.72)),
    ]),
    '120101': entity('120101', 'Armored Fighting Vehicle', ({ tokens }) => [
      svgPath('M 76 106 L 82 93 H 112 L 124 106 V 114 H 76 Z', mainStroke(tokens, 0.72)),
      svgLine(104, 93, 126, 89, mainStroke(tokens, 0.72)),
      svgRect(76, 114, 48, 7, { rx: 3.5, ry: 3.5, ...fineStroke(tokens) }),
    ]),
    '120103': entity('120103', 'Armored Personnel Carrier', ({ tokens }) => [
      svgPath('M 76 112 V 92 H 116 L 124 102 V 112 Z', mainStroke(tokens, 0.72)),
      svgRect(76, 112, 48, 8, { rx: 4, ry: 4, ...fineStroke(tokens) }),
    ]),
    '120200': entity('120200', 'Tank', ({ tokens }) => [
      svgRect(74, 104, 52, 15, { rx: 7.5, ry: 7.5, ...mainStroke(tokens, 0.74) }),
      svgPath('M 86 104 V 91 H 108 V 104', mainStroke(tokens, 0.72)),
      svgLine(108, 95, 128, 95, mainStroke(tokens, 0.76)),
    ]),
    '130100': entity('130100', 'Bridge', ({ tokens }) => [
      svgPath('M 74 114 L 82 96 H 118 L 126 114', mainStroke(tokens, 0.78)),
      svgLine(82, 96, 74, 88, fineStroke(tokens)),
      svgLine(118, 96, 126, 88, fineStroke(tokens)),
      svgLine(78, 106, 122, 106, fineStroke(tokens)),
    ]),
    '130900': entity('130900', 'Mine Clearing Equipment', ({ tokens }) => [
      svgRect(84, 93, 38, 18, { rx: 4, ry: 4, ...mainStroke(tokens, 0.72) }),
      svgPath('M 84 96 L 74 96 M 84 108 L 74 108 M 74 90 V 114', mainStroke(tokens, 0.72)),
      svgLine(74, 94, 70, 94, fineStroke(tokens)),
      svgLine(74, 102, 70, 102, fineStroke(tokens)),
      svgLine(74, 110, 70, 110, fineStroke(tokens)),
    ]),
    '140100': entity('140100', 'Utility Vehicle', ({ tokens }) => [
      svgPath('M 76 108 V 96 H 88 L 94 88 H 114 L 120 96 H 124 V 108 Z', mainStroke(tokens, 0.72)),
      svgCircle(86, 113, 5, mainStroke(tokens, 0.68)),
      svgCircle(114, 113, 5, mainStroke(tokens, 0.68)),
    ]),
    '140800': entity('140800', 'Cross-Country Truck', ({ tokens }) => [
      svgRect(74, 90, 32, 18, mainStroke(tokens, 0.72)),
      svgPath('M 106 96 H 120 L 125 102 V 108 H 106 Z', mainStroke(tokens, 0.72)),
      svgCircle(82, 114, 4.5, mainStroke(tokens, 0.66)),
      svgCircle(96, 114, 4.5, mainStroke(tokens, 0.66)),
      svgCircle(116, 114, 4.5, mainStroke(tokens, 0.66)),
    ]),
    '220100': entity('220100', 'Sensor', ({ tokens }) => [
      svgPolygon('86,100 112,86 112,114', mainStroke(tokens, 0.72)),
      svgPath('M 118 92 A 10 10 0 0 1 118 108', fineStroke(tokens)),
      svgPath('M 124 86 A 18 18 0 0 1 124 114', fineStroke(tokens)),
    ]),
    '220300': entity('220300', 'Radar', ({ tokens }) => [
      svgPath('M 84 82 A 22 22 0 0 0 84 118', mainStroke(tokens, 0.76)),
      svgPath('M 92 100 L 106 92 L 102 102 L 124 90', mainStroke(tokens, 0.72)),
      mainText('R', tokens, 116, 10.5),
    ]),
  },
  modifiers1: {
    '01': mod1Label('01', 'Light', 'L'),
    '02': mod1Label('02', 'Medium', 'M'),
    '03': mod1Label('03', 'Heavy', 'H'),
    '04': mod1Label('04', 'Short Range', 'SR', 9),
    '05': mod1Label('05', 'Medium Range', 'MR', 9),
    '06': mod1Label('06', 'Long Range', 'LR', 9),
  },
  modifiers2: {
    '01': modifier('01', 'Wheeled', ({ tokens }) => [
      svgLine(89, 133, 111, 133, fineStroke(tokens)),
      svgCircle(92, 138, 2.2, fineStroke(tokens, 0.45)),
      svgCircle(100, 138, 2.2, fineStroke(tokens, 0.45)),
      svgCircle(108, 138, 2.2, fineStroke(tokens, 0.45)),
    ]),
    '02': modifier('02', 'Tracked', ({ tokens }) => [
      svgRect(89, 132, 22, 8, { rx: 4, ry: 4, ...fineStroke(tokens) }),
    ]),
    '03': modifier('03', 'Towed', ({ tokens }) => [
      svgLine(92, 136, 108, 136, fineStroke(tokens)),
      svgCircle(90, 136, 2.5, fineStroke(tokens, 0.45)),
      svgCircle(110, 136, 2.5, fineStroke(tokens, 0.45)),
    ]),
    '04': modifier('04', 'Amphibious', ({ tokens }) => [
      svgPath('M 88 136 Q 92 132 96 136 Q 100 140 104 136 Q 108 132 112 136', fineStroke(tokens)),
    ]),
  },
};
