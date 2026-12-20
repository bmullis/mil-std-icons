import type { SymbolSetDefinition } from '../registry/types.js';
import {
  entity,
  fineStroke,
  mainStroke,
  mainText,
  mod1Label,
  mod2Label,
  modifier,
  solidFill,
  solidStroked,
} from '../sets-helpers.js';
import { svgCircle, svgLine, svgPath, svgPolygon, svgRect } from '../svg/builders.js';
import type { SvgElementNode } from '../svg/types.js';
import type { ResolvedThemeTokens } from '../themes/types.js';

/** Classic MIL-STD-2525D/E Infantry crossed bandoliers (`X`). */
function infantryCross(tokens: ResolvedThemeTokens): readonly SvgElementNode[] {
  return [
    svgLine(72, 78, 128, 122, mainStroke(tokens, 0.78)),
    svgLine(128, 78, 72, 122, mainStroke(tokens, 0.78)),
  ];
}

/** Classic MIL-STD-2525D/E Armor stadium / track oval. */
function armorOval(tokens: ResolvedThemeTokens): SvgElementNode {
  return svgRect(74, 87, 52, 26, {
    rx: 13,
    ry: 13,
    ...mainStroke(tokens, 0.78),
  });
}

/** Classic MIL-STD-2525D/E Reconnaissance / Cavalry diagonal slash (`/`). */
function reconSlash(tokens: ResolvedThemeTokens): SvgElementNode {
  return svgLine(72, 122, 128, 78, mainStroke(tokens, 0.78));
}

/** Classic MIL-STD-2525D/E Amphibious sinusoidal wave line. */
function amphibiousWave(tokens: ResolvedThemeTokens, y = 100): SvgElementNode {
  return svgPath(
    `M 72 ${y} Q 79 ${y - 8} 86 ${y} Q 93 ${y + 8} 100 ${y} Q 107 ${y - 8} 114 ${y} Q 121 ${y + 8} 128 ${y}`,
    mainStroke(tokens, 0.72),
  );
}

/** Classic MIL-STD-2525D/E Engineer rotated-E bridge glyph (`⊓⊓`). */
function engineerGlyph(tokens: ResolvedThemeTokens, scaleSmall = false): readonly SvgElementNode[] {
  if (scaleSmall) {
    return [svgPath('M 84 107 V 93 H 116 V 107 M 100 93 V 107', mainStroke(tokens, 0.72))];
  }
  return [svgPath('M 76 112 V 88 H 124 V 112 M 100 88 V 112', mainStroke(tokens, 0.8))];
}

/**
 * MIL-STD-2525D/E & APP-6D/E Symbol Set `10` — Land Unit.
 * Tree-shakeable, side-effect-free catalog of 40 curated Main Icons plus Sector 1 & 2 Modifiers.
 */
export const landUnitSymbolSet: SymbolSetDefinition = {
  code: '10',
  id: 'land-unit',
  name: 'Land Unit',
  entities: {
    '110000': entity('110000', 'Command and Control', ({ tokens }) => [
      mainText('C2', tokens, 100, 18),
    ]),
    '110200': entity('110200', 'Civil Affairs', ({ tokens }) => [mainText('CA', tokens, 100, 18)]),
    '110600': entity('110600', 'Psychological Operations', ({ tokens }) => [
      mainText('PSYOP', tokens, 100, 12),
    ]),
    '111000': entity('111000', 'Signal', ({ tokens }) => [
      svgPath('M 74 78 L 106 100 L 94 100 L 126 122', mainStroke(tokens, 0.78)),
    ]),
    '120100': entity('120100', 'Air Assault', ({ tokens }) => [
      svgPath('M 74 104 Q 87 86 100 102 Q 113 86 126 104', mainStroke(tokens, 0.78)),
      svgLine(80, 114, 120, 114, mainStroke(tokens, 0.7)),
    ]),
    '120300': entity('120300', 'Amphibious', ({ tokens }) => [amphibiousWave(tokens, 100)]),
    '120400': entity('120400', 'Anti-Tank', ({ tokens }) => [
      svgPath('M 72 122 L 100 78 L 128 122', mainStroke(tokens, 0.78)),
    ]),
    '120500': entity('120500', 'Armor', ({ tokens }) => [armorOval(tokens)]),
    '120600': entity('120600', 'Rotary Wing Aviation', ({ tokens }) => [
      svgPolygon('74,88 100,100 74,112', solidStroked(tokens, 0.4)),
      svgPolygon('126,88 100,100 126,112', solidStroked(tokens, 0.4)),
    ]),
    '120800': entity('120800', 'Fixed Wing Aviation', ({ tokens }) => [
      svgPath(
        'M 76 90 C 84 90 94 97 100 100 C 106 97 116 90 124 90 V 110 C 116 110 106 103 100 100 C 94 103 84 110 76 110 Z',
        mainStroke(tokens, 0.74),
      ),
    ]),
    '121000': entity('121000', 'Combined Arms', ({ tokens }) => [
      ...infantryCross(tokens),
      armorOval(tokens),
      svgCircle(100, 100, 5, solidFill(tokens)),
    ]),
    '121100': entity('121100', 'Infantry', ({ tokens }) => infantryCross(tokens)),
    '121101': entity('121101', 'Amphibious Infantry', ({ tokens }) => [
      ...infantryCross(tokens),
      amphibiousWave(tokens, 114),
    ]),
    '121102': entity('121102', 'Mechanized Infantry', ({ tokens }) => [
      ...infantryCross(tokens),
      armorOval(tokens),
    ]),
    '121104': entity('121104', 'Motorized Infantry', ({ tokens }) => [
      ...infantryCross(tokens),
      svgLine(100, 78, 100, 122, mainStroke(tokens, 0.78)),
    ]),
    '121300': entity('121300', 'Reconnaissance', ({ tokens }) => [reconSlash(tokens)]),
    '121500': entity('121500', 'Sniper', ({ tokens }) => [
      svgCircle(100, 100, 14, mainStroke(tokens, 0.72)),
      svgLine(80, 100, 92, 100, mainStroke(tokens, 0.72)),
      svgLine(108, 100, 120, 100, mainStroke(tokens, 0.72)),
      svgLine(100, 80, 100, 92, mainStroke(tokens, 0.72)),
      svgLine(100, 108, 100, 120, mainStroke(tokens, 0.72)),
      svgCircle(100, 100, 2.5, solidFill(tokens)),
    ]),
    '121700': entity('121700', 'Special Forces', ({ tokens }) => [mainText('SF', tokens, 100, 18)]),
    '121800': entity('121800', 'Special Operations Forces', ({ tokens }) => [
      mainText('SOF', tokens, 100, 16),
    ]),
    '121900': entity('121900', 'Unmanned Aerial Systems', ({ tokens }) => [
      svgPolygon('74,90 100,104 126,90 100,114', solidStroked(tokens, 0.4)),
    ]),
    '130100': entity('130100', 'Air Defense', ({ tokens }) => [
      svgPath('M 74 120 A 26 26 0 0 1 126 120', mainStroke(tokens, 0.78)),
    ]),
    '130102': entity('130102', 'Air Defense Missile', ({ tokens }) => [
      svgPath('M 74 120 A 26 26 0 0 1 126 120', mainStroke(tokens, 0.74)),
      svgPath('M 95 112 V 92 L 100 84 L 105 92 V 112', mainStroke(tokens, 0.68)),
      svgLine(100, 85, 100, 114, fineStroke(tokens)),
    ]),
    '130300': entity('130300', 'Field Artillery', ({ tokens }) => [
      svgCircle(100, 100, 11, solidFill(tokens)),
    ]),
    '130301': entity('130301', 'Self-Propelled Field Artillery', ({ tokens }) => [
      armorOval(tokens),
      svgCircle(100, 100, 8, solidFill(tokens)),
    ]),
    '130700': entity('130700', 'Missile', ({ tokens }) => [
      svgPath('M 94 120 V 88 L 100 79 L 106 88 V 120', mainStroke(tokens, 0.74)),
      svgLine(100, 80, 100, 120, fineStroke(tokens)),
    ]),
    '130800': entity('130800', 'Mortar', ({ tokens }) => [
      svgLine(100, 80, 100, 108, mainStroke(tokens, 0.76)),
      svgPath('M 92 88 L 100 79 L 108 88', mainStroke(tokens, 0.76)),
      svgCircle(100, 114, 6, mainStroke(tokens, 0.74)),
    ]),
    '140100': entity('140100', 'CBRN Defense', ({ tokens }) => [
      svgLine(80, 118, 118, 82, mainStroke(tokens, 0.74)),
      svgLine(120, 118, 82, 82, mainStroke(tokens, 0.74)),
      svgCircle(85, 86, 5, solidFill(tokens)),
      svgCircle(115, 86, 5, solidFill(tokens)),
    ]),
    '140700': entity('140700', 'Engineer', ({ tokens }) => engineerGlyph(tokens, false)),
    '140701': entity('140701', 'Mechanized Engineer', ({ tokens }) => [
      armorOval(tokens),
      ...engineerGlyph(tokens, true),
    ]),
    '140800': entity('140800', 'Explosive Ordnance Disposal', ({ tokens }) => [
      mainText('EOD', tokens, 100, 16),
    ]),
    '141200': entity('141200', 'Military Police', ({ tokens }) => [
      mainText('MP', tokens, 100, 18),
    ]),
    '141700': entity('141700', 'Security', ({ tokens }) => [mainText('SEC', tokens, 100, 15.5)]),
    '150500': entity('150500', 'Electronic Warfare', ({ tokens }) => [
      mainText('EW', tokens, 100, 18),
    ]),
    '150900': entity('150900', 'Military Intelligence', ({ tokens }) => [
      mainText('MI', tokens, 100, 18),
    ]),
    '161100': entity('161100', 'Maintenance', ({ tokens }) => [
      svgLine(84, 100, 116, 100, mainStroke(tokens, 0.78)),
      svgPath('M 76 92 A 8 8 0 0 1 76 108', mainStroke(tokens, 0.76)),
      svgPath('M 124 92 A 8 8 0 0 0 124 108', mainStroke(tokens, 0.76)),
    ]),
    '161300': entity('161300', 'Medical', ({ tokens }) => [
      svgLine(100, 78, 100, 122, mainStroke(tokens, 0.85)),
      svgLine(78, 100, 122, 100, mainStroke(tokens, 0.85)),
    ]),
    '161301': entity('161301', 'Medical Treatment Facility', ({ tokens }) => [
      svgLine(100, 78, 100, 122, mainStroke(tokens, 0.82)),
      svgLine(78, 100, 122, 100, mainStroke(tokens, 0.82)),
      svgLine(92, 92, 92, 108, fineStroke(tokens)),
      svgLine(108, 92, 108, 108, fineStroke(tokens)),
    ]),
    '163400': entity('163400', 'Supply', ({ tokens }) => [
      svgLine(72, 114, 128, 114, mainStroke(tokens, 0.82)),
    ]),
    '163600': entity('163600', 'Transportation', ({ tokens }) => [
      svgCircle(100, 100, 16, mainStroke(tokens, 0.76)),
      svgLine(84, 100, 116, 100, fineStroke(tokens)),
      svgLine(100, 84, 100, 116, fineStroke(tokens)),
      svgLine(89, 89, 111, 111, fineStroke(tokens)),
      svgLine(111, 89, 89, 111, fineStroke(tokens)),
    ]),
    '180000': entity('180000', 'Named Headquarters', ({ tokens }) => [
      mainText('HQ', tokens, 100, 18),
    ]),
  },
  modifiers1: {
    '01': modifier('01', 'Air Mobile/Air Assault', ({ tokens }) => [
      svgPath('M 89 67 Q 95 60 100 66 Q 105 60 111 67', fineStroke(tokens)),
    ]),
    '02': mod1Label('02', 'Area', 'AREA', 8),
    '03': mod1Label('03', 'Attack', 'ATK', 8.5),
    '09': mod1Label('09', 'Command and Control', 'C2', 9.5),
    '12': modifier('12', 'Bridging', ({ tokens }) => [
      svgPath('M 89 68 L 93 61 H 107 L 111 68', fineStroke(tokens)),
    ]),
    '16': modifier('16', 'Reconnaissance', ({ tokens }) => [
      svgLine(92, 68, 108, 60, fineStroke(tokens)),
    ]),
    '18': mod1Label('18', 'Electronic Warfare', 'EW', 9),
    '27': mod1Label('27', 'Missile', 'MSL', 8.5),
    '35': modifier('35', 'Rocket', ({ tokens }) => [
      svgPath('M 92 65 L 100 59 L 108 65 M 92 69 L 100 63 L 108 69', fineStroke(tokens)),
    ]),
    '37': mod1Label('37', 'Self-Propelled', 'SP', 9.5),
    '44': mod1Label('44', 'Headquarters', 'HQ', 9.5),
    '47': mod1Label('47', 'Special Operations', 'SOF', 8.5),
  },
  modifiers2: {
    '01': modifier('01', 'Airborne', ({ tokens }) => [
      svgPath('M 89 139 Q 94 132 100 138 Q 106 132 111 139', fineStroke(tokens)),
    ]),
    '02': mod2Label('02', 'Arctic', 'ARC', 8.5),
    '04': modifier('04', 'Amphibious', ({ tokens }) => [
      svgPath('M 88 136 Q 92 132 96 136 Q 100 140 104 136 Q 108 132 112 136', fineStroke(tokens)),
    ]),
    '18': mod2Label('18', 'Heavy', 'H'),
    '21': mod2Label('21', 'Light', 'L'),
    '25': mod2Label('25', 'Medium', 'M'),
    '27': modifier('27', 'Mountain', ({ tokens }) => [
      svgPolygon('92,140 100,131 108,140', solidFill(tokens)),
    ]),
    '31': mod2Label('31', 'Motorized', 'MOT', 8.5),
    '50': modifier('50', 'Tracked', ({ tokens }) => [
      svgRect(89, 132, 22, 8, { rx: 4, ry: 4, ...fineStroke(tokens) }),
    ]),
    '51': modifier('51', 'Wheeled', ({ tokens }) => [
      svgLine(89, 133, 111, 133, fineStroke(tokens)),
      svgCircle(92, 138, 2.2, fineStroke(tokens, 0.45)),
      svgCircle(100, 138, 2.2, fineStroke(tokens, 0.45)),
      svgCircle(108, 138, 2.2, fineStroke(tokens, 0.45)),
    ]),
  },
};
