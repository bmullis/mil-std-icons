import type { SymbolSetDefinition } from '../registry/types.js';
import {
  entity,
  fineStroke,
  mainStroke,
  mainText,
  mod1Label,
  mod2Label,
  solidFill,
  solidStroked,
} from '../sets-helpers.js';
import { svgCircle, svgLine, svgPath, svgPolygon, svgRect } from '../svg/builders.js';
import type { SvgElementNode } from '../svg/types.js';
import type { ResolvedThemeTokens } from '../themes/types.js';

/** Classic MIL-STD-2525D/E fixed-wing bow-tie aircraft glyph (centered inside `mainIcon`). */
function fixedWingGlyph(tokens: ResolvedThemeTokens, yOffset = 0, filled = false): SvgElementNode {
  const top = 86 + yOffset;
  const mid = 96 + yOffset;
  const bot = 106 + yOffset;
  return svgPath(
    `M 76 ${top} C 82 ${top} 94 ${mid - 3} 100 ${mid} C 106 ${mid - 3} 118 ${top} 124 ${top} L 124 ${bot} C 118 ${bot} 106 ${mid + 3} 100 ${mid} C 94 ${mid + 3} 82 ${bot} 76 ${bot} Z`,
    filled ? solidStroked(tokens, 0.4) : mainStroke(tokens, 0.72),
  );
}

/** Fixed-wing silhouette with concise MIL-STD role lettering beneath. */
function fixedWingRole(
  tokens: ResolvedThemeTokens,
  label: string,
  fontSize = 12,
): readonly SvgElementNode[] {
  return [fixedWingGlyph(tokens, -7, false), mainText(label, tokens, 114, fontSize)];
}

/** Classic MIL-STD-2525D/E rotary-wing bow-tie silhouette (two opposing triangles meeting at center). */
function rotaryWingGlyph(tokens: ResolvedThemeTokens, filled = true): readonly SvgElementNode[] {
  const attrs = filled ? solidStroked(tokens, 0.4) : mainStroke(tokens, 0.72);
  return [svgPolygon('74,88 100,100 74,112', attrs), svgPolygon('126,88 100,100 126,112', attrs)];
}

/**
 * MIL-STD-2525D/E & APP-6D/E Symbol Set `01` — Air.
 * Tree-shakeable, side-effect-free catalog of 21 curated Main Icons plus Sector 1 & 2 Modifiers.
 */
export const airSymbolSet: SymbolSetDefinition = {
  code: '01',
  id: 'air',
  name: 'Air',
  entities: {
    '110000': entity('110000', 'Military Aircraft', ({ tokens }) => [
      mainText('MIL', tokens, 100, 17),
    ]),
    '110100': entity('110100', 'Fixed Wing Aircraft', ({ tokens }) => [
      fixedWingGlyph(tokens, 4, false),
    ]),
    '110101': entity('110101', 'MEDEVAC Aircraft', ({ tokens }) => [
      fixedWingGlyph(tokens, -7, false),
      svgLine(100, 106, 100, 122, mainStroke(tokens, 0.72)),
      svgLine(92, 114, 108, 114, mainStroke(tokens, 0.72)),
    ]),
    '110102': entity('110102', 'Attack Aircraft', ({ tokens }) => fixedWingRole(tokens, 'A', 13)),
    '110103': entity('110103', 'Bomber', ({ tokens }) => fixedWingRole(tokens, 'B', 13)),
    '110104': entity('110104', 'Fighter', ({ tokens }) => fixedWingRole(tokens, 'F', 13)),
    '110105': entity('110105', 'Fighter/Bomber', ({ tokens }) => fixedWingRole(tokens, 'F/B', 11)),
    '110107': entity('110107', 'Cargo Aircraft', ({ tokens }) => fixedWingRole(tokens, 'C', 13)),
    '110108': entity('110108', 'Electronic Combat Aircraft', ({ tokens }) =>
      fixedWingRole(tokens, 'EW', 11.5),
    ),
    '110109': entity('110109', 'Tanker Aircraft', ({ tokens }) => fixedWingRole(tokens, 'K', 13)),
    '110110': entity('110110', 'Patrol Aircraft', ({ tokens }) => fixedWingRole(tokens, 'P', 13)),
    '110111': entity('110111', 'Reconnaissance Aircraft', ({ tokens }) =>
      fixedWingRole(tokens, 'R', 13),
    ),
    '110113': entity('110113', 'Utility Aircraft', ({ tokens }) => fixedWingRole(tokens, 'U', 13)),
    '110200': entity('110200', 'Rotary Wing Aircraft', ({ tokens }) =>
      rotaryWingGlyph(tokens, true),
    ),
    '110300': entity('110300', 'Unmanned Aircraft', ({ tokens }) => [
      svgPolygon('74,90 100,104 126,90 100,114', solidStroked(tokens, 0.4)),
    ]),
    '110400': entity('110400', 'Vertical-Takeoff Unmanned Aircraft', ({ tokens }) => [
      svgPolygon('76,84 100,96 124,84 100,104', solidStroked(tokens, 0.4)),
      mainText('VT', tokens, 116, 11),
    ]),
    '110500': entity('110500', 'Lighter Than Air Craft', ({ tokens }) => [
      svgCircle(100, 92, 14, mainStroke(tokens, 0.72)),
      svgLine(94, 105, 96, 114, fineStroke(tokens)),
      svgLine(106, 105, 104, 114, fineStroke(tokens)),
      svgRect(94, 114, 12, 7, mainStroke(tokens, 0.65)),
    ]),
    '110600': entity('110600', 'Airship', ({ tokens }) => [
      svgPath(
        'M 74 100 C 74 88 122 88 126 100 C 122 112 74 112 74 100 Z',
        mainStroke(tokens, 0.72),
      ),
      svgPath('M 78 93 L 72 86 L 84 91 M 78 107 L 72 114 L 84 109', fineStroke(tokens)),
      svgRect(95, 111, 10, 5, solidFill(tokens)),
    ]),
    '120100': entity('120100', 'Civilian Fixed Wing Aircraft', ({ tokens }) => [
      fixedWingGlyph(tokens, -7, false),
      mainText('CIV', tokens, 114, 11),
    ]),
    '120200': entity('120200', 'Civilian Rotary Wing Aircraft', ({ tokens }) => [
      svgPolygon('76,82 100,92 76,102', mainStroke(tokens, 0.68)),
      svgPolygon('124,82 100,92 124,102', mainStroke(tokens, 0.68)),
      mainText('CIV', tokens, 115, 11),
    ]),
    '130200': entity('130200', 'Air Decoy', ({ tokens }) => [
      svgPath('M 76 100 L 122 86 L 114 100 L 122 114 Z', mainStroke(tokens, 0.72)),
      svgLine(88, 100, 114, 100, fineStroke(tokens)),
    ]),
  },
  modifiers1: {
    '01': mod1Label('01', 'Attack/Strike', 'A'),
    '02': mod1Label('02', 'Bomber', 'B'),
    '03': mod1Label('03', 'Cargo', 'C'),
    '04': mod1Label('04', 'Fighter', 'F'),
    '05': mod1Label('05', 'Interceptor', 'I'),
    '06': mod1Label('06', 'Tanker', 'K'),
    '07': mod1Label('07', 'Utility', 'U'),
    '08': mod1Label('08', 'VSTOL', 'V'),
    '10': mod1Label('10', 'Airborne Early Warning', 'AEW', 8.5),
    '11': mod1Label('11', 'Electronic Warfare', 'EW', 9),
    '12': mod1Label('12', 'MEDEVAC', 'MED', 8.5),
    '14': mod1Label('14', 'Reconnaissance', 'R'),
    '17': mod1Label('17', 'Unmanned', 'UAV', 8.5),
  },
  modifiers2: {
    '01': mod2Label('01', 'Heavy', 'H'),
    '02': mod2Label('02', 'Medium', 'M'),
    '03': mod2Label('03', 'Light', 'L'),
    '04': mod2Label('04', 'Boom-Only', 'B'),
    '05': mod2Label('05', 'Drogue-Only', 'D'),
    '06': mod2Label('06', 'Boom and Drogue', 'B/D', 8.5),
  },
};
