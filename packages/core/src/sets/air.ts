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

/** Standalone MIL-STD-2525D/E fixed-wing figure-8 silhouette expanded to Construction Octagon width. */
function fixedWingStandalone(tokens: ResolvedThemeTokens): SvgElementNode {
  return svgPath(
    'M 62 86 C 74 86 91 96 100 100 C 109 96 126 86 138 86 V 114 C 126 114 109 104 100 100 C 91 104 74 114 62 114 Z',
    mainStroke(tokens, 0.76),
  );
}

/** Upper-band fixed-wing silhouette leaving generous room beneath for bold 17–21u role labels. */
function fixedWingUpper(tokens: ResolvedThemeTokens): SvgElementNode {
  return svgPath(
    'M 70 76 C 80 76 92 83 100 85 C 108 83 120 76 130 76 V 94 C 120 94 108 87 100 85 C 92 87 80 94 70 94 Z',
    mainStroke(tokens, 0.74),
  );
}

/** Fixed-wing silhouette paired with bold MIL-STD role lettering beneath. */
function fixedWingRole(
  tokens: ResolvedThemeTokens,
  label: string,
  fontSize = 21,
): readonly SvgElementNode[] {
  return [fixedWingUpper(tokens), mainText(label, tokens, 113, fontSize)];
}

/** Classic MIL-STD-2525D/E rotary-wing bow-tie silhouette matching Land Unit Aviation (`10/120600`). */
function rotaryWingGlyph(tokens: ResolvedThemeTokens): readonly SvgElementNode[] {
  const attrs = solidStroked(tokens, 0.4);
  return [svgPolygon('60,86 100,100 60,114', attrs), svgPolygon('140,86 100,100 140,114', attrs)];
}

/**
 * MIL-STD-2525D/E & APP-6D/E Symbol Set `01` — Air.
 * Tree-shakeable, side-effect-free catalog of 21 curated Main Icons plus contour-aware Sector 1 & 2 Modifiers.
 */
export const airSymbolSet: SymbolSetDefinition = {
  code: '01',
  id: 'air',
  name: 'Air',
  entities: {
    '110000': entity('110000', 'Military Aircraft', ({ tokens }) => [
      mainText('MIL', tokens, 100, 24),
    ]),
    '110100': entity('110100', 'Fixed Wing Aircraft', ({ tokens }) => [
      fixedWingStandalone(tokens),
    ]),
    '110101': entity('110101', 'MEDEVAC Aircraft', ({ tokens }) => [
      fixedWingUpper(tokens),
      svgLine(100, 103, 100, 125, mainStroke(tokens, 0.78)),
      svgLine(89, 114, 111, 114, mainStroke(tokens, 0.78)),
    ]),
    '110102': entity('110102', 'Attack Aircraft', ({ tokens }) => fixedWingRole(tokens, 'A', 21)),
    '110103': entity('110103', 'Bomber', ({ tokens }) => fixedWingRole(tokens, 'B', 21)),
    '110104': entity('110104', 'Fighter', ({ tokens }) => fixedWingRole(tokens, 'F', 21)),
    '110105': entity('110105', 'Fighter/Bomber', ({ tokens }) => fixedWingRole(tokens, 'F/B', 17)),
    '110107': entity('110107', 'Cargo Aircraft', ({ tokens }) => fixedWingRole(tokens, 'C', 21)),
    '110108': entity('110108', 'Electronic Combat Aircraft', ({ tokens }) =>
      fixedWingRole(tokens, 'EW', 18),
    ),
    '110109': entity('110109', 'Tanker Aircraft', ({ tokens }) => fixedWingRole(tokens, 'K', 21)),
    '110110': entity('110110', 'Patrol Aircraft', ({ tokens }) => fixedWingRole(tokens, 'P', 21)),
    '110111': entity('110111', 'Reconnaissance Aircraft', ({ tokens }) =>
      fixedWingRole(tokens, 'R', 21),
    ),
    '110113': entity('110113', 'Utility Aircraft', ({ tokens }) => fixedWingRole(tokens, 'U', 21)),
    '110200': entity('110200', 'Rotary Wing Aircraft', ({ tokens }) => rotaryWingGlyph(tokens)),
    '110300': entity('110300', 'Unmanned Aircraft', ({ tokens }) => [
      svgPolygon('60,86 100,104 140,86 100,118', solidStroked(tokens, 0.4)),
    ]),
    '110400': entity('110400', 'Vertical-Takeoff Unmanned Aircraft', ({ tokens }) => [
      svgPolygon('68,78 100,92 132,78 100,102', solidStroked(tokens, 0.4)),
      mainText('VT', tokens, 116, 18),
    ]),
    '110500': entity('110500', 'Lighter Than Air Craft', ({ tokens }) => [
      svgCircle(100, 90, 18, mainStroke(tokens, 0.76)),
      svgLine(91, 106, 93, 117, mainStroke(tokens, 0.64)),
      svgLine(109, 106, 107, 117, mainStroke(tokens, 0.64)),
      svgRect(91, 117, 18, 9, mainStroke(tokens, 0.7)),
    ]),
    '110600': entity('110600', 'Airship', ({ tokens }) => [
      svgPath('M 64 98 C 64 81 132 81 138 98 C 132 115 64 115 64 98 Z', mainStroke(tokens, 0.76)),
      svgPath('M 71 89 L 65 82 L 78 86 M 71 107 L 65 114 L 78 110', mainStroke(tokens, 0.64)),
      svgRect(92, 112, 16, 7, solidFill(tokens)),
    ]),
    '120100': entity('120100', 'Civilian Fixed Wing Aircraft', ({ tokens }) => [
      fixedWingUpper(tokens),
      mainText('CIV', tokens, 114, 17),
    ]),
    '120200': entity('120200', 'Civilian Rotary Wing Aircraft', ({ tokens }) => [
      svgPolygon('68,78 100,88 68,98', mainStroke(tokens, 0.72)),
      svgPolygon('132,78 100,88 132,98', mainStroke(tokens, 0.72)),
      mainText('CIV', tokens, 115, 17),
    ]),
    '130200': entity('130200', 'Air Decoy', ({ tokens }) => [
      svgPath('M 62 100 L 134 81 L 122 100 L 134 119 Z', mainStroke(tokens, 0.76)),
      svgLine(78, 100, 122, 100, fineStroke(tokens)),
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
    '10': mod1Label('10', 'Airborne Early Warning', 'AEW'),
    '11': mod1Label('11', 'Electronic Warfare', 'EW'),
    '12': mod1Label('12', 'MEDEVAC', 'MED'),
    '14': mod1Label('14', 'Reconnaissance', 'R'),
    '17': mod1Label('17', 'Unmanned', 'UAV'),
  },
  modifiers2: {
    '01': mod2Label('01', 'Heavy', 'H'),
    '02': mod2Label('02', 'Medium', 'M'),
    '03': mod2Label('03', 'Light', 'L'),
    '04': mod2Label('04', 'Boom-Only', 'B'),
    '05': mod2Label('05', 'Drogue-Only', 'D'),
    '06': mod2Label('06', 'Boom and Drogue', 'B/D'),
  },
};
