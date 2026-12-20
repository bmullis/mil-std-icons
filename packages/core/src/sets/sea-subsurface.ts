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

/** Classic MIL-STD-2525D/E submarine hull with conning tower / sail expanded to Construction Octagon width. */
function submarineHull(tokens: ResolvedThemeTokens, yOffset = 0): readonly SvgElementNode[] {
  const hullY = 98 + yOffset;
  const sailTop = hullY - 15;
  return [
    svgRect(62, hullY, 76, 18, { rx: 9, ry: 9, ...mainStroke(tokens, 0.78) }),
    svgPath(`M 91 ${hullY} V ${sailTop} H 109 V ${hullY}`, mainStroke(tokens, 0.74)),
  ];
}

/**
 * MIL-STD-2525D/E & APP-6D/E Symbol Set `35` — Sea Subsurface.
 * Tree-shakeable, side-effect-free catalog of 12 curated Main Icons plus contour-aware Sector 1 & 2 Modifiers.
 */
export const seaSubsurfaceSymbolSet: SymbolSetDefinition = {
  code: '35',
  id: 'sea-subsurface',
  name: 'Sea Subsurface',
  entities: {
    '110100': entity('110100', 'Submarine', ({ tokens }) => submarineHull(tokens, 0)),
    '110101': entity('110101', 'Surfaced Submarine', ({ tokens }) => [
      ...submarineHull(tokens, 4),
      svgPath(
        'M 62 96 Q 71.5 90 81 96 Q 90.5 102 100 96 Q 109.5 90 119 96 Q 128.5 102 138 96',
        mainStroke(tokens, 0.64),
      ),
    ]),
    '110102': entity('110102', 'Snorkeling Submarine', ({ tokens }) => [
      ...submarineHull(tokens, 5),
      svgPath('M 100 88 V 74 H 112', mainStroke(tokens, 0.72)),
    ]),
    '110103': entity('110103', 'Bottomed Submarine', ({ tokens }) => [
      ...submarineHull(tokens, -6),
      svgLine(66, 120, 134, 120, mainStroke(tokens, 0.82)),
    ]),
    '110200': entity('110200', 'Submersible', ({ tokens }) => [
      svgRect(70, 92, 60, 22, { rx: 11, ry: 11, ...mainStroke(tokens, 0.78) }),
      svgCircle(115, 103, 5, mainStroke(tokens, 0.64)),
      svgPath('M 91 92 V 82 H 106 V 92', mainStroke(tokens, 0.68)),
    ]),
    '110300': entity('110300', 'Nonsubmarine', ({ tokens }) => [
      svgPath('M 66 118 L 100 76 L 134 118', mainStroke(tokens, 0.78)),
      mainText('NS', tokens, 115, 17),
    ]),
    '110400': entity('110400', 'Autonomous Underwater Vehicle', ({ tokens }) => [
      svgRect(72, 82, 62, 15, { rx: 7.5, ry: 7.5, ...mainStroke(tokens, 0.74) }),
      svgLine(66, 81, 73, 89, mainStroke(tokens, 0.66)),
      svgLine(66, 98, 73, 90, mainStroke(tokens, 0.66)),
      mainText('UUV', tokens, 115, 16),
    ]),
    '110500': entity('110500', 'Diver', ({ tokens }) => [
      svgCircle(122, 94, 6.5, solidFill(tokens)),
      svgLine(78, 103, 113, 97, mainStroke(tokens, 0.82)),
      svgPath('M 78 103 L 64 94 M 78 103 L 64 112', mainStroke(tokens, 0.76)),
      svgLine(92, 92, 108, 89, mainStroke(tokens, 0.66)),
    ]),
    '130100': entity('130100', 'Torpedo', ({ tokens }) => [
      svgPath('M 74 92 H 124 Q 138 100 124 108 H 74 Z', mainStroke(tokens, 0.78)),
      svgLine(64, 88, 74, 92, mainStroke(tokens, 0.72)),
      svgLine(64, 112, 74, 108, mainStroke(tokens, 0.72)),
      svgLine(64, 88, 64, 112, mainStroke(tokens, 0.68)),
    ]),
    '130200': entity('130200', 'Underwater Improvised Explosive Device', ({ tokens }) => [
      svgCircle(100, 100, 16, mainStroke(tokens, 0.78)),
      svgLine(75, 100, 84, 100, mainStroke(tokens, 0.74)),
      svgLine(116, 100, 125, 100, mainStroke(tokens, 0.74)),
      svgLine(87.5, 78.35, 92, 86.14, mainStroke(tokens, 0.74)),
      svgLine(108, 113.86, 112.5, 121.65, mainStroke(tokens, 0.74)),
      svgLine(112.5, 78.35, 108, 86.14, mainStroke(tokens, 0.74)),
      svgLine(92, 113.86, 87.5, 121.65, mainStroke(tokens, 0.74)),
    ]),
    '130300': entity('130300', 'Underwater Decoy', ({ tokens }) => [
      svgPolygon('64,100 132,82 120,100 132,118', mainStroke(tokens, 0.76)),
      svgLine(80, 100, 120, 100, fineStroke(tokens)),
    ]),
    '200200': entity('200200', 'Wreck', ({ tokens }) => [
      svgLine(64, 100, 136, 100, mainStroke(tokens, 0.8)),
      svgLine(82, 86, 82, 114, mainStroke(tokens, 0.76)),
      svgLine(100, 78, 100, 122, mainStroke(tokens, 0.76)),
      svgLine(118, 86, 118, 114, mainStroke(tokens, 0.76)),
    ]),
  },
  modifiers1: {
    '01': mod1Label('01', 'Anti-Submarine Warfare', 'ASW'),
    '02': mod1Label('02', 'Auxiliary', 'AUX'),
    '03': mod1Label('03', 'Command and Control', 'C2'),
    '04': mod1Label('04', 'Intelligence/Surveillance', 'ISR'),
    '05': mod1Label('05', 'Mine Countermeasures', 'MCM'),
    '06': mod1Label('06', 'Special Operations', 'SOF'),
    '07': mod1Label('07', 'Attack', 'ATK'),
    '08': mod1Label('08', 'Ballistic Missile', 'BM'),
    '09': mod1Label('09', 'Guided Missile', 'GM'),
  },
  modifiers2: {
    '01': mod2Label('01', 'Nuclear Powered', 'N'),
    '02': mod2Label('02', 'Conventional Powered', 'C'),
    '03': mod2Label('03', 'Possible Submarine', '?'),
    '04': mod2Label('04', 'Unmanned', 'UUV'),
  },
};
