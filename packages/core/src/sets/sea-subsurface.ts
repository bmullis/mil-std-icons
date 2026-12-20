import type { SymbolSetDefinition } from '../registry/types.js';
import {
  entity,
  fineStroke,
  mainStroke,
  mainText,
  mod1Label,
  mod2Label,
  solidFill,
} from '../sets-helpers.js';
import { svgCircle, svgLine, svgPath, svgPolygon, svgRect } from '../svg/builders.js';
import type { SvgElementNode } from '../svg/types.js';
import type { ResolvedThemeTokens } from '../themes/types.js';

/** Classic MIL-STD-2525D/E submarine hull with conning tower / sail. */
function submarineHull(tokens: ResolvedThemeTokens, yOffset = 0): readonly SvgElementNode[] {
  const hullY = 98 + yOffset;
  const sailTop = 86 + yOffset;
  return [
    svgRect(76, hullY, 48, 14, { rx: 7, ry: 7, ...mainStroke(tokens, 0.74) }),
    svgPath(`M 94 ${hullY} V ${sailTop} H 106 V ${hullY}`, mainStroke(tokens, 0.72)),
  ];
}

/**
 * MIL-STD-2525D/E & APP-6D/E Symbol Set `35` — Sea Subsurface.
 * Tree-shakeable, side-effect-free catalog of 12 curated Main Icons plus Sector 1 & 2 Modifiers.
 */
export const seaSubsurfaceSymbolSet: SymbolSetDefinition = {
  code: '35',
  id: 'sea-subsurface',
  name: 'Sea Subsurface',
  entities: {
    '110100': entity('110100', 'Submarine', ({ tokens }) => submarineHull(tokens, 0)),
    '110101': entity('110101', 'Surfaced Submarine', ({ tokens }) => [
      ...submarineHull(tokens, 4),
      svgPath('M 74 96 Q 82 92 90 96 Q 98 100 106 96 Q 114 92 126 96', fineStroke(tokens)),
    ]),
    '110102': entity('110102', 'Snorkeling Submarine', ({ tokens }) => [
      ...submarineHull(tokens, 4),
      svgPath('M 100 90 V 80 H 107', mainStroke(tokens, 0.68)),
    ]),
    '110103': entity('110103', 'Bottomed Submarine', ({ tokens }) => [
      ...submarineHull(tokens, -4),
      svgLine(74, 118, 126, 118, mainStroke(tokens, 0.78)),
    ]),
    '110200': entity('110200', 'Submersible', ({ tokens }) => [
      svgRect(80, 94, 40, 16, { rx: 8, ry: 8, ...mainStroke(tokens, 0.74) }),
      svgCircle(110, 102, 3.5, fineStroke(tokens)),
      svgPath('M 94 94 V 87 H 104 V 94', fineStroke(tokens)),
    ]),
    '110300': entity('110300', 'Nonsubmarine', ({ tokens }) => [
      svgPath('M 76 114 L 100 82 L 124 114', mainStroke(tokens, 0.74)),
      mainText('NS', tokens, 114, 10),
    ]),
    '110400': entity('110400', 'Autonomous Underwater Vehicle', ({ tokens }) => [
      svgRect(78, 90, 44, 11, { rx: 5.5, ry: 5.5, ...mainStroke(tokens, 0.72) }),
      svgLine(74, 88, 78, 95, fineStroke(tokens)),
      svgLine(74, 103, 78, 96, fineStroke(tokens)),
      mainText('UUV', tokens, 114, 10.5),
    ]),
    '110500': entity('110500', 'Diver', ({ tokens }) => [
      svgCircle(114, 96, 4.5, solidFill(tokens)),
      svgLine(84, 102, 108, 98, mainStroke(tokens, 0.76)),
      svgPath('M 84 102 L 74 96 M 84 102 L 74 108', mainStroke(tokens, 0.7)),
      svgLine(94, 95, 104, 93, fineStroke(tokens)),
    ]),
    '130100': entity('130100', 'Torpedo', ({ tokens }) => [
      svgPath('M 82 95 H 116 Q 124 100 116 105 H 82 Z', mainStroke(tokens, 0.74)),
      svgLine(76, 92, 82, 95, mainStroke(tokens, 0.7)),
      svgLine(76, 108, 82, 105, mainStroke(tokens, 0.7)),
      svgLine(76, 92, 76, 108, fineStroke(tokens)),
    ]),
    '130200': entity('130200', 'Underwater Improvised Explosive Device', ({ tokens }) => [
      svgCircle(100, 100, 12, mainStroke(tokens, 0.74)),
      svgLine(100, 81, 100, 88, mainStroke(tokens, 0.7)),
      svgLine(100, 112, 100, 119, mainStroke(tokens, 0.7)),
      svgLine(81, 100, 88, 100, mainStroke(tokens, 0.7)),
      svgLine(112, 100, 119, 100, mainStroke(tokens, 0.7)),
      svgLine(87, 87, 92, 92, fineStroke(tokens)),
      svgLine(113, 87, 108, 92, fineStroke(tokens)),
      svgLine(87, 113, 92, 108, fineStroke(tokens)),
      svgLine(113, 113, 108, 108, fineStroke(tokens)),
    ]),
    '130300': entity('130300', 'Underwater Decoy', ({ tokens }) => [
      svgPolygon('76,100 122,88 114,100 122,112', mainStroke(tokens, 0.72)),
      svgLine(88, 100, 114, 100, fineStroke(tokens)),
    ]),
    '200200': entity('200200', 'Wreck', ({ tokens }) => [
      svgLine(76, 100, 124, 100, mainStroke(tokens, 0.78)),
      svgLine(88, 90, 88, 110, mainStroke(tokens, 0.72)),
      svgLine(100, 86, 100, 114, mainStroke(tokens, 0.72)),
      svgLine(112, 90, 112, 110, mainStroke(tokens, 0.72)),
    ]),
  },
  modifiers1: {
    '01': mod1Label('01', 'Anti-Submarine Warfare', 'ASW', 8.5),
    '02': mod1Label('02', 'Auxiliary', 'AUX', 8.5),
    '03': mod1Label('03', 'Command and Control', 'C2', 9.5),
    '04': mod1Label('04', 'Intelligence/Surveillance', 'ISR', 8.5),
    '05': mod1Label('05', 'Mine Countermeasures', 'MCM', 8.5),
    '06': mod1Label('06', 'Special Operations', 'SOF', 8.5),
    '07': mod1Label('07', 'Attack', 'ATK', 8.5),
    '08': mod1Label('08', 'Ballistic Missile', 'BM', 9),
    '09': mod1Label('09', 'Guided Missile', 'GM', 9),
  },
  modifiers2: {
    '01': mod2Label('01', 'Nuclear Powered', 'N'),
    '02': mod2Label('02', 'Conventional Powered', 'C'),
    '03': mod2Label('03', 'Possible Submarine', '?'),
    '04': mod2Label('04', 'Unmanned', 'UUV', 8.5),
  },
};
