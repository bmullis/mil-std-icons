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

/** Classic MIL-STD-2525D/E surface vessel trapezoid hull. */
function shipHull(tokens: ResolvedThemeTokens, topY = 98, botY = 114): SvgElementNode {
  return svgPolygon(`74,${topY} 126,${topY} 118,${botY} 82,${botY}`, mainStroke(tokens, 0.74));
}

/** Surface combatant chevron-diamond hull with concise hull classification code. */
function combatantWithCode(
  tokens: ResolvedThemeTokens,
  code: string,
  fontSize = 11.5,
): readonly SvgElementNode[] {
  return [
    svgPath('M 74 92 L 100 80 L 126 92', mainStroke(tokens, 0.72)),
    mainText(code, tokens, 108, fontSize),
  ];
}

/**
 * MIL-STD-2525D/E & APP-6D/E Symbol Set `30` — Sea Surface.
 * Tree-shakeable, side-effect-free catalog of 20 curated Main Icons plus Sector 1 & 2 Modifiers.
 */
export const seaSurfaceSymbolSet: SymbolSetDefinition = {
  code: '30',
  id: 'sea-surface',
  name: 'Sea Surface',
  entities: {
    '110000': entity('110000', 'Military Ship', ({ tokens }) => [
      shipHull(tokens, 98, 114),
      svgPath('M 88 98 V 88 H 108 V 98', mainStroke(tokens, 0.7)),
    ]),
    '120100': entity('120100', 'Aircraft Carrier', ({ tokens }) => [
      svgPolygon('74,94 126,94 120,106 80,106', mainStroke(tokens, 0.72)),
      svgRect(104, 84, 12, 10, mainStroke(tokens, 0.68)),
      mainText('CV', tokens, 116, 11),
    ]),
    '120200': entity('120200', 'Surface Combatant', ({ tokens }) => [
      svgPolygon('74,100 100,82 126,100 100,118', mainStroke(tokens, 0.74)),
    ]),
    '120202': entity('120202', 'Cruiser', ({ tokens }) => combatantWithCode(tokens, 'CG', 13)),
    '120203': entity('120203', 'Destroyer', ({ tokens }) => combatantWithCode(tokens, 'DD', 13)),
    '120204': entity('120204', 'Frigate', ({ tokens }) => combatantWithCode(tokens, 'FF', 13)),
    '120205': entity('120205', 'Corvette', ({ tokens }) => combatantWithCode(tokens, 'FS', 13)),
    '120206': entity('120206', 'Littoral Combat Ship', ({ tokens }) =>
      combatantWithCode(tokens, 'LCS', 11),
    ),
    '120300': entity('120300', 'Amphibious Warfare Ship', ({ tokens }) => [
      shipHull(tokens, 92, 106),
      svgPath(
        'M 76 116 Q 82 111 88 116 Q 94 121 100 116 Q 106 111 112 116 Q 118 121 124 116',
        fineStroke(tokens),
      ),
    ]),
    '120308': entity('120308', 'Landing Craft', ({ tokens }) => [
      svgPath('M 76 108 H 124 L 128 96 M 76 108 V 96 H 116', mainStroke(tokens, 0.74)),
      mainText('LC', tokens, 117, 10.5),
    ]),
    '120400': entity('120400', 'Mine Warfare Ship', ({ tokens }) => [
      shipHull(tokens, 102, 116),
      svgCircle(100, 90, 6.5, mainStroke(tokens, 0.68)),
      svgLine(100, 80, 100, 84, fineStroke(tokens)),
      svgLine(91, 90, 94, 90, fineStroke(tokens)),
      svgLine(106, 90, 109, 90, fineStroke(tokens)),
    ]),
    '120500': entity('120500', 'Patrol Boat', ({ tokens }) => [
      svgPolygon('76,102 124,96 116,110 80,110', mainStroke(tokens, 0.72)),
      mainText('PB', tokens, 88, 10.5),
    ]),
    '120700': entity('120700', 'Unmanned Surface Vessel', ({ tokens }) => [
      shipHull(tokens, 102, 114),
      svgPolygon('86,86 100,95 114,86 100,99', solidFill(tokens)),
    ]),
    '130100': entity('130100', 'Auxiliary Ship', ({ tokens }) => [
      shipHull(tokens, 100, 116),
      mainText('AUX', tokens, 90, 10.5),
    ]),
    '130107': entity('130107', 'Hospital Ship', ({ tokens }) => [
      shipHull(tokens, 102, 116),
      svgLine(100, 82, 100, 98, mainStroke(tokens, 0.74)),
      svgLine(92, 90, 108, 90, mainStroke(tokens, 0.74)),
    ]),
    '130110': entity('130110', 'Replenishment Oiler', ({ tokens }) => [
      shipHull(tokens, 102, 116),
      svgPath('M 90 82 H 110 L 103 93 V 100 H 97 V 93 Z', fineStroke(tokens)),
    ]),
    '140101': entity('140101', 'Cargo Ship', ({ tokens }) => [
      shipHull(tokens, 102, 116),
      svgRect(82, 92, 12, 10, fineStroke(tokens)),
      svgRect(96, 92, 12, 10, fineStroke(tokens)),
      svgRect(110, 88, 8, 14, fineStroke(tokens)),
    ]),
    '140109': entity('140109', 'Tanker Ship', ({ tokens }) => [
      shipHull(tokens, 102, 116),
      svgPath('M 84 102 A 16 12 0 0 1 116 102', mainStroke(tokens, 0.72)),
    ]),
    '140200': entity('140200', 'Fishing Vessel', ({ tokens }) => [
      svgPath(
        'M 78 100 C 86 90 104 90 114 100 C 104 110 86 110 78 100 Z',
        mainStroke(tokens, 0.74),
      ),
      svgPolygon('114,100 124,91 124,109', mainStroke(tokens, 0.72)),
    ]),
    '140300': entity('140300', 'Law Enforcement Vessel', ({ tokens }) => [
      shipHull(tokens, 102, 116),
      mainText('LE', tokens, 90, 12),
    ]),
  },
  modifiers1: {
    '01': mod1Label('01', 'Own Ship', 'OWN', 8.5),
    '02': mod1Label('02', 'Anti-Air Warfare', 'AAW', 8.5),
    '03': mod1Label('03', 'Anti-Submarine Warfare', 'ASW', 8.5),
    '04': mod1Label('04', 'Escort', 'ESC', 8.5),
    '05': mod1Label('05', 'Guided Missile', 'GM', 9),
    '06': mod1Label('06', 'Nuclear Powered', 'NUC', 8.5),
  },
  modifiers2: {
    '01': mod2Label('01', 'Nuclear Powered', 'N'),
    '02': mod2Label('02', 'Heavy', 'H'),
    '03': mod2Label('03', 'Light', 'L'),
    '04': mod2Label('04', 'Fast', 'F'),
    '05': mod2Label('05', 'Unmanned', 'USV', 8.5),
  },
};
