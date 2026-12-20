import type { SymbolSetDefinition } from '../registry/types.js';
import { entity, fineStroke, mainStroke, mod1Label, mod2Label } from '../sets-helpers.js';
import { svgLine, svgPath, svgTextElement } from '../svg/builders.js';
import type { SvgElementNode } from '../svg/types.js';
import type { ResolvedThemeTokens } from '../themes/types.js';

/** Classic MIL-STD-2525D/E vertical missile body centered inside `FRAME_SAFE_ZONE.mainIcon`. */
function missileBody(tokens: ResolvedThemeTokens, cx = 100): readonly SvgElementNode[] {
  return [
    svgPath(
      `M ${cx} 78 L ${cx + 5} 87 V 114 L ${cx + 10} 122 M ${cx} 78 L ${cx - 5} 87 V 114 L ${cx - 10} 122`,
      mainStroke(tokens, 0.72),
    ),
    svgLine(cx, 79, cx, 121, fineStroke(tokens)),
  ];
}

/** Missile body offset left with concise tactical role code on the right. */
function missileWithCode(
  tokens: ResolvedThemeTokens,
  code: string,
  fontSize = 10.5,
): readonly SvgElementNode[] {
  return [
    ...missileBody(tokens, 84),
    svgTextElement(code, {
      x: 113,
      y: 101,
      'text-anchor': 'middle',
      'dominant-baseline': 'central',
      'font-family': 'sans-serif',
      'font-size': fontSize,
      'font-weight': 700,
      fill: tokens.iconColor,
    }),
  ];
}

/**
 * MIL-STD-2525D/E & APP-6D/E Symbol Set `02` — Air Missile.
 * Supports both canonical `110000` + Sector 1/2 modifiers and curated typed missile Entity Codes.
 */
export const airMissileSymbolSet: SymbolSetDefinition = {
  code: '02',
  id: 'air-missile',
  name: 'Air Missile',
  entities: {
    '110000': entity('110000', 'Missile', ({ tokens }) => missileBody(tokens, 100)),
    '110100': entity('110100', 'Air-to-Air Missile', ({ tokens }) =>
      missileWithCode(tokens, 'A/A'),
    ),
    '110200': entity('110200', 'Air-to-Surface Missile', ({ tokens }) =>
      missileWithCode(tokens, 'A/S'),
    ),
    '110300': entity('110300', 'Surface-to-Air Missile', ({ tokens }) =>
      missileWithCode(tokens, 'S/A'),
    ),
    '110400': entity('110400', 'Surface-to-Surface Missile', ({ tokens }) =>
      missileWithCode(tokens, 'S/S'),
    ),
    '110500': entity('110500', 'Anti-Ballistic Missile', ({ tokens }) =>
      missileWithCode(tokens, 'ABM', 9.5),
    ),
    '110600': entity('110600', 'Ballistic Missile', ({ tokens }) => [
      ...missileBody(tokens, 86),
      svgPath('M 102 118 Q 112 80 124 118', fineStroke(tokens)),
    ]),
    '110700': entity('110700', 'Cruise Missile', ({ tokens }) => [
      ...missileBody(tokens, 100),
      svgPath('M 76 102 L 95 96 M 124 102 L 105 96', mainStroke(tokens, 0.72)),
    ]),
    '110800': entity('110800', 'Interceptor Missile', ({ tokens }) =>
      missileWithCode(tokens, 'INT', 9.5),
    ),
    '110900': entity('110900', 'Anti-Ship Missile', ({ tokens }) =>
      missileWithCode(tokens, 'ASM', 9.5),
    ),
  },
  modifiers1: {
    '01': mod1Label('01', 'Air', 'A'),
    '02': mod1Label('02', 'Surface', 'S'),
    '03': mod1Label('03', 'Subsurface', 'SU', 9),
    '04': mod1Label('04', 'Space', 'SP', 9),
    '05': mod1Label('05', 'Anti-Ballistic', 'AB', 9),
    '06': mod1Label('06', 'Ballistic', 'B'),
    '07': mod1Label('07', 'Cruise', 'C'),
    '08': mod1Label('08', 'Interceptor', 'I'),
  },
  modifiers2: {
    '01': mod2Label('01', 'Air', 'A'),
    '02': mod2Label('02', 'Surface', 'S'),
    '03': mod2Label('03', 'Subsurface', 'SU', 9),
    '04': mod2Label('04', 'Space', 'SP', 9),
    '05': mod2Label('05', 'Launched', 'L'),
    '06': mod2Label('06', 'Missile', 'M'),
    '07': mod2Label('07', 'Long Range', 'LR', 9),
    '08': mod2Label('08', 'Medium Range', 'MR', 9),
    '09': mod2Label('09', 'Short Range', 'SR', 9),
    '10': mod2Label('10', 'Anti-Ship', 'AS', 9),
  },
};
