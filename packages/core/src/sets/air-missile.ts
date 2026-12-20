import type { SymbolSetDefinition } from '../registry/types.js';
import { entity, fineStroke, mainStroke, mainText, mod1Label, mod2Label } from '../sets-helpers.js';
import { svgLine, svgPath } from '../svg/builders.js';
import type { SvgElementNode } from '../svg/types.js';
import type { ResolvedThemeTokens } from '../themes/types.js';

/** Classic MIL-STD-2525D/E vertical missile body sized for the Construction Octagon. */
function missileBody(
  tokens: ResolvedThemeTokens,
  cx = 100,
  topY = 72,
  botY = 128,
  finHalf = 12,
  bodyHalf = 6,
): readonly SvgElementNode[] {
  const shoulderY = topY + 11;
  const finStartY = botY - 10;
  return [
    svgPath(
      `M ${cx} ${topY} L ${cx + bodyHalf} ${shoulderY} V ${finStartY} L ${cx + finHalf} ${botY} M ${cx} ${topY} L ${cx - bodyHalf} ${shoulderY} V ${finStartY} L ${cx - finHalf} ${botY}`,
      mainStroke(tokens, 0.76),
    ),
    svgLine(cx, topY + 1, cx, botY - 1, fineStroke(tokens)),
  ];
}

/** Missile body offset left with bold 16–16.5u tactical role code on the right. */
function missileWithCode(
  tokens: ResolvedThemeTokens,
  code: string,
  fontSize = 16.5,
): readonly SvgElementNode[] {
  return [
    ...missileBody(tokens, 78, 76, 122, 9, 5),
    mainText(code, tokens, 100, fontSize, { x: 115 }),
  ];
}

/**
 * MIL-STD-2525D/E & APP-6D/E Symbol Set `02` — Air Missile.
 * Supports both canonical `110000` + contour-aware Sector 1/2 modifiers and curated typed missile Entity Codes.
 */
export const airMissileSymbolSet: SymbolSetDefinition = {
  code: '02',
  id: 'air-missile',
  name: 'Air Missile',
  entities: {
    '110000': entity('110000', 'Missile', ({ tokens }) => missileBody(tokens)),
    '110100': entity('110100', 'Air-to-Air Missile', ({ tokens }) =>
      missileWithCode(tokens, 'A/A', 16.5),
    ),
    '110200': entity('110200', 'Air-to-Surface Missile', ({ tokens }) =>
      missileWithCode(tokens, 'A/S', 16.5),
    ),
    '110300': entity('110300', 'Surface-to-Air Missile', ({ tokens }) =>
      missileWithCode(tokens, 'S/A', 16.5),
    ),
    '110400': entity('110400', 'Surface-to-Surface Missile', ({ tokens }) =>
      missileWithCode(tokens, 'S/S', 16.5),
    ),
    '110500': entity('110500', 'Anti-Ballistic Missile', ({ tokens }) =>
      missileWithCode(tokens, 'ABM', 16),
    ),
    '110600': entity('110600', 'Ballistic Missile', ({ tokens }) => [
      ...missileBody(tokens, 82, 75, 124, 9, 5),
      svgPath('M 98 122 C 104 74 124 74 130 122', mainStroke(tokens, 0.68)),
    ]),
    '110700': entity('110700', 'Cruise Missile', ({ tokens }) => [
      ...missileBody(tokens),
      svgPath('M 64 106 L 94 96 M 136 106 L 106 96', mainStroke(tokens, 0.76)),
    ]),
    '110800': entity('110800', 'Interceptor Missile', ({ tokens }) =>
      missileWithCode(tokens, 'INT', 16),
    ),
    '110900': entity('110900', 'Anti-Ship Missile', ({ tokens }) =>
      missileWithCode(tokens, 'ASM', 16),
    ),
  },
  modifiers1: {
    '01': mod1Label('01', 'Air', 'A'),
    '02': mod1Label('02', 'Surface', 'S'),
    '03': mod1Label('03', 'Subsurface', 'SU'),
    '04': mod1Label('04', 'Space', 'SP'),
    '05': mod1Label('05', 'Anti-Ballistic', 'AB'),
    '06': mod1Label('06', 'Ballistic', 'B'),
    '07': mod1Label('07', 'Cruise', 'C'),
    '08': mod1Label('08', 'Interceptor', 'I'),
  },
  modifiers2: {
    '01': mod2Label('01', 'Air', 'A'),
    '02': mod2Label('02', 'Surface', 'S'),
    '03': mod2Label('03', 'Subsurface', 'SU'),
    '04': mod2Label('04', 'Space', 'SP'),
    '05': mod2Label('05', 'Launched', 'L'),
    '06': mod2Label('06', 'Missile', 'M'),
    '07': mod2Label('07', 'Long Range', 'LR'),
    '08': mod2Label('08', 'Medium Range', 'MR'),
    '09': mod2Label('09', 'Short Range', 'SR'),
    '10': mod2Label('10', 'Anti-Ship', 'AS'),
  },
};
