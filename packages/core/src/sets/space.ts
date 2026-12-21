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

/** Compact upper-band satellite bus & solar arrays leaving generous room beneath for bold 17–18u role labels. */
function satelliteUpper(tokens: ResolvedThemeTokens): readonly SvgElementNode[] {
  return [
    svgRect(92, 75, 16, 20, mainStroke(tokens, 0.72)),
    svgRect(68, 80, 18, 10, mainStroke(tokens, 0.68)),
    svgRect(114, 80, 18, 10, mainStroke(tokens, 0.68)),
    svgLine(86, 85, 92, 85, mainStroke(tokens, 0.68)),
    svgLine(108, 85, 114, 85, mainStroke(tokens, 0.68)),
  ];
}

/** Compact upper-band satellite paired with bold MIL-STD mission lettering beneath. */
function satelliteWithRole(
  tokens: ResolvedThemeTokens,
  label: string,
  fontSize = 17,
): readonly SvgElementNode[] {
  return [...satelliteUpper(tokens), mainText(label, tokens, 115, fontSize)];
}

/**
 * MIL-STD-2525D/E & APP-6D/E Symbol Set `05` — Space.
 * Tree-shakeable, side-effect-free catalog of 17 curated Main Icons plus contour-aware
 * Sector 1 (orbit regime) & Sector 2 (payload role) Modifiers that respect Space's top-cap clearance (`y >= 53`).
 */
export const spaceSymbolSet: SymbolSetDefinition = {
  code: '05',
  id: 'space',
  name: 'Space',
  entities: {
    '110000': entity('110000', 'Military Space Vehicle', ({ tokens }) => [
      svgPolygon('100,73 128,123 100,111 72,123', mainStroke(tokens, 0.78)),
      svgLine(100, 75, 100, 111, fineStroke(tokens)),
    ]),
    '110100': entity('110100', 'Crewed Space Vehicle', ({ tokens }) => [
      svgPath(
        'M 100 72 C 111 80 116 95 116 110 L 132 122 H 68 L 84 110 C 84 95 89 80 100 72 Z',
        mainStroke(tokens, 0.76),
      ),
      svgCircle(100, 96, 6, mainStroke(tokens, 0.7)),
    ]),
    '110200': entity('110200', 'Satellite', ({ tokens }) => [
      svgRect(90, 86, 20, 28, mainStroke(tokens, 0.78)),
      svgRect(61, 92, 23, 16, mainStroke(tokens, 0.72)),
      svgRect(116, 92, 23, 16, mainStroke(tokens, 0.72)),
      svgLine(84, 100, 90, 100, mainStroke(tokens, 0.72)),
      svgLine(110, 100, 116, 100, mainStroke(tokens, 0.72)),
      svgLine(72.5, 92, 72.5, 108, fineStroke(tokens)),
      svgLine(127.5, 92, 127.5, 108, fineStroke(tokens)),
    ]),
    '110300': entity('110300', 'Space Station', ({ tokens }) => [
      svgLine(62, 100, 138, 100, mainStroke(tokens, 0.74)),
      svgRect(89, 91, 22, 18, mainStroke(tokens, 0.76)),
      svgRect(95, 76, 10, 15, mainStroke(tokens, 0.68)),
      svgRect(95, 109, 10, 15, mainStroke(tokens, 0.68)),
      svgRect(62, 86, 12, 28, mainStroke(tokens, 0.7)),
      svgRect(126, 86, 12, 28, mainStroke(tokens, 0.7)),
    ]),
    '110400': entity('110400', 'Space Launch Vehicle', ({ tokens }) => [
      svgPath('M 100 72 L 109 85 V 117 L 122 126 H 78 L 91 117 V 85 Z', mainStroke(tokens, 0.76)),
      svgLine(91, 96, 109, 96, fineStroke(tokens)),
      svgLine(91, 110, 109, 110, fineStroke(tokens)),
      svgLine(100, 74, 100, 125, fineStroke(tokens)),
    ]),
    '110500': entity('110500', 'Communication Satellite', ({ tokens }) =>
      satelliteWithRole(tokens, 'COM', 17),
    ),
    '110600': entity('110600', 'Reconnaissance Satellite', ({ tokens }) =>
      satelliteWithRole(tokens, 'ISR', 17),
    ),
    '110700': entity('110700', 'Navigation Satellite', ({ tokens }) =>
      satelliteWithRole(tokens, 'NAV', 17),
    ),
    '110800': entity('110800', 'Weather Satellite', ({ tokens }) =>
      satelliteWithRole(tokens, 'WX', 18),
    ),
    '110900': entity('110900', 'Early Warning Satellite', ({ tokens }) =>
      satelliteWithRole(tokens, 'EW', 18),
    ),
    '111000': entity('111000', 'Anti-Satellite Weapon', ({ tokens }) => [
      svgCircle(100, 101, 18, mainStroke(tokens, 0.72)),
      svgLine(74, 124, 124, 76, mainStroke(tokens, 0.8)),
      svgPath('M 111 76 H 124 V 89', mainStroke(tokens, 0.78)),
      svgCircle(100, 101, 4.5, solidFill(tokens)),
    ]),
    '111100': entity('111100', 'Re-entry Vehicle', ({ tokens }) => [
      svgPath('M 100 73 L 122 108 Q 100 116 78 108 Z', mainStroke(tokens, 0.78)),
      svgPath('M 74 118 Q 100 130 126 118', mainStroke(tokens, 0.74)),
    ]),
    '111200': entity('111200', 'Orbital Transfer Vehicle', ({ tokens }) => [
      svgRect(85, 89, 28, 22, { rx: 4, ry: 4, ...mainStroke(tokens, 0.76) }),
      svgPath('M 85 94 L 72 88 V 112 L 85 106', mainStroke(tokens, 0.72)),
      svgPath('M 113 95 H 126 L 134 90 M 113 105 H 126 L 134 110', mainStroke(tokens, 0.74)),
      svgPath('M 78 80 Q 100 70 122 80', mainStroke(tokens, 0.68)),
    ]),
    '111300': entity('111300', 'Deep Space Probe', ({ tokens }) => [
      svgPath('M 82 76 A 22 22 0 0 0 114 108', mainStroke(tokens, 0.78)),
      svgLine(92, 98, 114, 78, mainStroke(tokens, 0.7)),
      svgCircle(115, 77, 3.5, solidFill(tokens)),
      svgRect(72, 103, 24, 15, { rx: 3, ry: 3, ...mainStroke(tokens, 0.74) }),
      svgLine(96, 111, 128, 120, mainStroke(tokens, 0.72)),
    ]),
    '120000': entity('120000', 'Civilian Space Vehicle', ({ tokens }) => [
      svgPolygon('100,74 120,97 100,91 80,97', mainStroke(tokens, 0.74)),
      mainText('CIV', tokens, 115, 17),
    ]),
    '120200': entity('120200', 'Civilian Satellite', ({ tokens }) =>
      satelliteWithRole(tokens, 'CIV', 17),
    ),
    '130000': entity('130000', 'Space Debris', ({ tokens }) => [
      svgPolygon('74,84 94,76 90,94 72,96', mainStroke(tokens, 0.72)),
      svgPolygon('108,82 128,88 120,104 104,96', mainStroke(tokens, 0.72)),
      svgPolygon('82,106 104,104 112,122 88,124', mainStroke(tokens, 0.72)),
      svgCircle(124, 114, 4, solidFill(tokens)),
      svgCircle(68, 108, 3.5, solidFill(tokens)),
    ]),
  },
  modifiers1: {
    '01': mod1Label('01', 'Low Earth Orbit', 'LEO'),
    '02': mod1Label('02', 'Medium Earth Orbit', 'MEO'),
    '03': mod1Label('03', 'Geosynchronous Earth Orbit', 'GEO'),
    '04': mod1Label('04', 'Highly Elliptical Orbit', 'HEO'),
    '05': mod1Label('05', 'Geostationary Orbit', 'GSO'),
    '06': mod1Label('06', 'Polar Orbit', 'POL'),
  },
  modifiers2: {
    '01': mod2Label('01', 'Optical', 'OPT'),
    '02': mod2Label('02', 'Radar', 'RAD'),
    '03': mod2Label('03', 'Signals Intelligence', 'SIG'),
    '04': mod2Label('04', 'Electronic Warfare', 'EW'),
    '05': mod2Label('05', 'Communications', 'COM'),
    '06': mod2Label('06', 'Navigation', 'PNT'),
    '07': mod2Label('07', 'Infrared', 'IR'),
  },
};
