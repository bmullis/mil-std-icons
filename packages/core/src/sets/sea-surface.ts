import type { SymbolSetDefinition } from '../registry/types.js';
import { entity, mainStroke, mainText, mod1Label, mod2Label, solidFill } from '../sets-helpers.js';
import { svgCircle, svgLine, svgPath, svgPolygon, svgRect } from '../svg/builders.js';
import type { SvgElementNode } from '../svg/types.js';
import type { ResolvedThemeTokens } from '../themes/types.js';

/** Classic MIL-STD-2525D/E surface vessel trapezoid hull expanded to Construction Octagon width. */
function shipHull(tokens: ResolvedThemeTokens, topY = 98, botY = 118): SvgElementNode {
  return svgPolygon(`62,${topY} 138,${topY} 128,${botY} 72,${botY}`, mainStroke(tokens, 0.78));
}

/** Surface combatant upper chevron paired with bold 17–20u hull classification code. */
function combatantWithCode(
  tokens: ResolvedThemeTokens,
  code: string,
  fontSize = 20,
): readonly SvgElementNode[] {
  return [
    svgPath('M 64 92 L 100 74 L 136 92', mainStroke(tokens, 0.76)),
    mainText(code, tokens, 111, fontSize),
  ];
}

/**
 * MIL-STD-2525D/E & APP-6D/E Symbol Set `30` — Sea Surface.
 * Tree-shakeable, side-effect-free catalog of 20 curated Main Icons plus contour-aware Sector 1 & 2 Modifiers.
 */
export const seaSurfaceSymbolSet: SymbolSetDefinition = {
  code: '30',
  id: 'sea-surface',
  name: 'Sea Surface',
  entities: {
    '110000': entity('110000', 'Military Ship', ({ tokens }) => [
      shipHull(tokens, 98, 118),
      svgPath('M 82 98 V 82 H 114 V 98', mainStroke(tokens, 0.74)),
    ]),
    '120100': entity('120100', 'Aircraft Carrier', ({ tokens }) => [
      svgPolygon('62,92 138,92 130,104 70,104', mainStroke(tokens, 0.74)),
      svgRect(108, 78, 16, 14, mainStroke(tokens, 0.72)),
      mainText('CV', tokens, 118, 19),
    ]),
    '120200': entity('120200', 'Surface Combatant', ({ tokens }) => [
      svgPolygon('62,100 100,74 138,100 100,126', mainStroke(tokens, 0.78)),
    ]),
    '120202': entity('120202', 'Cruiser', ({ tokens }) => combatantWithCode(tokens, 'CG', 20)),
    '120203': entity('120203', 'Destroyer', ({ tokens }) => combatantWithCode(tokens, 'DD', 20)),
    '120204': entity('120204', 'Frigate', ({ tokens }) => combatantWithCode(tokens, 'FF', 20)),
    '120205': entity('120205', 'Corvette', ({ tokens }) => combatantWithCode(tokens, 'FS', 20)),
    '120206': entity('120206', 'Littoral Combat Ship', ({ tokens }) =>
      combatantWithCode(tokens, 'LCS', 17),
    ),
    '120300': entity('120300', 'Amphibious Warfare Ship', ({ tokens }) => [
      shipHull(tokens, 88, 106),
      svgPath(
        'M 64 118 Q 73 111 82 118 Q 91 125 100 118 Q 109 111 118 118 Q 127 125 136 118',
        mainStroke(tokens, 0.66),
      ),
    ]),
    '120308': entity('120308', 'Landing Craft', ({ tokens }) => [
      svgPath('M 66 105 H 130 L 136 88 M 66 105 V 88 H 120', mainStroke(tokens, 0.76)),
      mainText('LC', tokens, 118, 18),
    ]),
    '120400': entity('120400', 'Mine Warfare Ship', ({ tokens }) => [
      shipHull(tokens, 104, 122),
      svgCircle(100, 88, 9, mainStroke(tokens, 0.74)),
      svgLine(100, 74, 100, 79, mainStroke(tokens, 0.66)),
      svgLine(86, 88, 91, 88, mainStroke(tokens, 0.66)),
      svgLine(109, 88, 114, 88, mainStroke(tokens, 0.66)),
    ]),
    '120500': entity('120500', 'Patrol Boat', ({ tokens }) => [
      svgPolygon('64,106 136,98 124,118 70,118', mainStroke(tokens, 0.76)),
      mainText('PB', tokens, 86, 18),
    ]),
    '120700': entity('120700', 'Unmanned Surface Vessel', ({ tokens }) => [
      shipHull(tokens, 104, 122),
      svgPolygon('80,80 100,92 120,80 100,98', solidFill(tokens)),
    ]),
    '130100': entity('130100', 'Auxiliary Ship', ({ tokens }) => [
      shipHull(tokens, 104, 122),
      mainText('AUX', tokens, 88, 17),
    ]),
    '130107': entity('130107', 'Hospital Ship', ({ tokens }) => [
      shipHull(tokens, 104, 122),
      svgLine(100, 76, 100, 98, mainStroke(tokens, 0.78)),
      svgLine(89, 87, 111, 87, mainStroke(tokens, 0.78)),
    ]),
    '130110': entity('130110', 'Replenishment Oiler', ({ tokens }) => [
      shipHull(tokens, 104, 122),
      svgPath('M 86 76 H 114 L 104 90 V 100 H 96 V 90 Z', mainStroke(tokens, 0.68)),
    ]),
    '140101': entity('140101', 'Cargo Ship', ({ tokens }) => [
      shipHull(tokens, 104, 122),
      svgRect(74, 90, 16, 14, mainStroke(tokens, 0.64)),
      svgRect(93, 90, 16, 14, mainStroke(tokens, 0.64)),
      svgRect(112, 84, 12, 20, mainStroke(tokens, 0.64)),
    ]),
    '140109': entity('140109', 'Tanker Ship', ({ tokens }) => [
      shipHull(tokens, 104, 122),
      svgPath('M 78 104 A 22 18 0 0 1 122 104', mainStroke(tokens, 0.76)),
    ]),
    '140200': entity('140200', 'Fishing Vessel', ({ tokens }) => [
      svgPath(
        'M 64 100 C 78 82 106 82 120 100 C 106 118 78 118 64 100 Z',
        mainStroke(tokens, 0.76),
      ),
      svgPolygon('120,100 136,86 136,114', mainStroke(tokens, 0.76)),
    ]),
    '140300': entity('140300', 'Law Enforcement Vessel', ({ tokens }) => [
      shipHull(tokens, 104, 122),
      mainText('LE', tokens, 87, 19),
    ]),
  },
  modifiers1: {
    '01': mod1Label('01', 'Own Ship', 'OWN'),
    '02': mod1Label('02', 'Anti-Air Warfare', 'AAW'),
    '03': mod1Label('03', 'Anti-Submarine Warfare', 'ASW'),
    '04': mod1Label('04', 'Escort', 'ESC'),
    '05': mod1Label('05', 'Guided Missile', 'GM'),
    '06': mod1Label('06', 'Nuclear Powered', 'NUC'),
  },
  modifiers2: {
    '01': mod2Label('01', 'Nuclear Powered', 'N'),
    '02': mod2Label('02', 'Heavy', 'H'),
    '03': mod2Label('03', 'Light', 'L'),
    '04': mod2Label('04', 'Fast', 'F'),
    '05': mod2Label('05', 'Unmanned', 'USV'),
  },
};
