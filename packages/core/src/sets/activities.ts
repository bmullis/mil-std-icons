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

/**
 * MIL-STD-2525D/E & APP-6D/E Symbol Set `40` — Activities.
 * Tree-shakeable, side-effect-free catalog of 18 curated Main Icons plus contour-aware
 * Sector 1 & Sector 2 Modifiers for civil-military, security, and stability operations.
 */
export const activitiesSymbolSet: SymbolSetDefinition = {
  code: '40',
  id: 'activities',
  name: 'Activities',
  entities: {
    '110000': entity('110000', 'Incident', ({ tokens }) => [
      svgPolygon('100,74 130,124 70,124', mainStroke(tokens, 0.78)),
      svgLine(100, 90, 100, 108, mainStroke(tokens, 0.8)),
      svgCircle(100, 116, 3.2, solidFill(tokens)),
    ]),
    '110101': entity('110101', 'Arrest/Detention', ({ tokens }) => [
      svgCircle(81, 106, 13, mainStroke(tokens, 0.78)),
      svgCircle(119, 106, 13, mainStroke(tokens, 0.78)),
      svgPath('M 90 95 Q 100 80 110 95', mainStroke(tokens, 0.74)),
      svgLine(81, 93, 81, 98, mainStroke(tokens, 0.64)),
      svgLine(119, 93, 119, 98, mainStroke(tokens, 0.64)),
    ]),
    '110102': entity('110102', 'Arson/Fire', ({ tokens }) => [
      svgPath(
        'M 100 73 C 115 86 122 97 122 109 A 22 19 0 0 1 78 109 C 78 96 87 86 93 79 C 93 87 98 89 100 73 Z',
        mainStroke(tokens, 0.78),
      ),
      svgPath(
        'M 100 98 C 107 104 109 111 100 119 C 91 111 93 104 100 98 Z',
        mainStroke(tokens, 0.66),
      ),
    ]),
    '110103': entity('110103', 'Assassination/Murder', ({ tokens }) => [
      svgCircle(100, 77, 4, mainStroke(tokens, 0.72)),
      svgLine(84, 88, 116, 88, mainStroke(tokens, 0.8)),
      svgPolygon('94,88 106,88 100,126', mainStroke(tokens, 0.76)),
      svgLine(100, 81, 100, 124, fineStroke(tokens)),
    ]),
    '110200': entity('110200', 'Bombing/IED Explosion', ({ tokens }) => [
      svgPolygon(
        '100,74 107,90 124,82 114,96 132,102 114,108 122,122 106,113 100,127 94,113 78,122 86,108 68,102 86,96 76,82 93,90',
        mainStroke(tokens, 0.74),
      ),
      svgCircle(100, 101, 4.5, solidFill(tokens)),
    ]),
    '110500': entity('110500', 'Sniper/Ambush Incident', ({ tokens }) => [
      svgCircle(100, 100, 19, mainStroke(tokens, 0.76)),
      svgLine(66, 100, 86, 100, mainStroke(tokens, 0.76)),
      svgLine(114, 100, 134, 100, mainStroke(tokens, 0.76)),
      svgLine(100, 73, 100, 86, mainStroke(tokens, 0.76)),
      svgLine(100, 114, 100, 127, mainStroke(tokens, 0.76)),
      svgCircle(100, 100, 3.8, solidFill(tokens)),
    ]),
    '110600': entity('110600', 'Poisoning/CBRN Incident', ({ tokens }) => [
      svgLine(91, 74, 109, 74, mainStroke(tokens, 0.78)),
      svgPath(
        'M 95 74 V 88 L 76 118 Q 74 125 81 125 H 119 Q 126 125 124 118 L 105 88 V 74',
        mainStroke(tokens, 0.76),
      ),
      svgLine(91, 104, 109, 118, mainStroke(tokens, 0.72)),
      svgLine(109, 104, 91, 118, mainStroke(tokens, 0.72)),
    ]),
    '110800': entity('110800', 'Kidnapping/Hostage', ({ tokens }) => [
      svgCircle(100, 86, 7.5, mainStroke(tokens, 0.74)),
      svgPath('M 84 118 C 84 100 116 100 116 118', mainStroke(tokens, 0.76)),
      svgLine(72, 78, 72, 122, mainStroke(tokens, 0.8)),
      svgLine(128, 78, 128, 122, mainStroke(tokens, 0.8)),
      svgLine(72, 100, 80, 100, mainStroke(tokens, 0.68)),
      svgLine(120, 100, 128, 100, mainStroke(tokens, 0.68)),
    ]),
    '110900': entity('110900', 'Hijacking', ({ tokens }) => [
      svgPath('M 70 96 V 86 H 82 L 90 77 H 114 L 122 86 H 130 V 96 Z', mainStroke(tokens, 0.74)),
      svgCircle(83, 100, 4.5, solidFill(tokens)),
      svgCircle(117, 100, 4.5, solidFill(tokens)),
      mainText('HIJ', tokens, 117, 17),
    ]),
    '111000': entity('111000', 'Looting/Pillaging', ({ tokens }) => [
      svgPath('M 86 76 L 92 88 H 108 L 114 76', mainStroke(tokens, 0.76)),
      svgPath('M 92 88 C 72 93 72 125 100 125 C 128 125 128 93 108 88 Z', mainStroke(tokens, 0.78)),
      svgLine(93, 101, 107, 115, mainStroke(tokens, 0.72)),
      svgLine(107, 101, 93, 115, mainStroke(tokens, 0.72)),
    ]),
    '111100': entity('111100', 'Piracy', ({ tokens }) => [
      svgLine(84, 75, 116, 97, mainStroke(tokens, 0.76)),
      svgLine(116, 75, 84, 97, mainStroke(tokens, 0.76)),
      svgPolygon('66,104 134,104 125,121 75,121', mainStroke(tokens, 0.78)),
    ]),
    '111200': entity('111200', 'Smuggling/Trafficking', ({ tokens }) => [
      svgRect(83, 86, 34, 28, mainStroke(tokens, 0.76)),
      svgLine(83, 100, 117, 100, fineStroke(tokens)),
      svgLine(100, 86, 100, 114, fineStroke(tokens)),
      svgPath('M 64 100 H 78 M 71 93 L 64 100 L 71 107', mainStroke(tokens, 0.74)),
      svgPath('M 122 100 H 136 M 129 93 L 136 100 L 129 107', mainStroke(tokens, 0.74)),
    ]),
    '111300': entity('111300', 'Narcotics/Drug Operation', ({ tokens }) => [
      svgPath(
        'M 78.22 106.22 L 106.22 78.22 A 11 11 0 0 1 121.78 93.78 L 93.78 121.78 A 11 11 0 0 1 78.22 106.22 Z',
        mainStroke(tokens, 0.78),
      ),
      svgLine(92.22, 92.22, 107.78, 107.78, mainStroke(tokens, 0.76)),
    ]),
    '111400': entity('111400', 'Sabotage', ({ tokens }) => [
      svgPath('M 65 93 H 96 L 91 100 L 96 107 H 65 Z', mainStroke(tokens, 0.76)),
      svgPath('M 135 93 H 104 L 109 100 L 104 107 H 135 Z', mainStroke(tokens, 0.76)),
      svgLine(100, 75, 100, 86, mainStroke(tokens, 0.74)),
      svgLine(100, 114, 100, 125, mainStroke(tokens, 0.74)),
      svgLine(89, 78, 94, 86, mainStroke(tokens, 0.66)),
      svgLine(111, 78, 106, 86, mainStroke(tokens, 0.66)),
    ]),
    '120000': entity('120000', 'Criminal Activity', ({ tokens }) => [
      mainText('CRM', tokens, 100, 23),
    ]),
    '120100': entity('120100', 'Civil Disturbance/Riot', ({ tokens }) => [
      svgCircle(80, 95, 5.5, solidFill(tokens)),
      svgCircle(100, 91, 6, solidFill(tokens)),
      svgCircle(120, 95, 5.5, solidFill(tokens)),
      svgPath('M 68 120 C 68 107 92 107 92 120', mainStroke(tokens, 0.74)),
      svgPath('M 88 122 C 88 106 112 106 112 122', mainStroke(tokens, 0.76)),
      svgPath('M 108 120 C 108 107 132 107 132 120', mainStroke(tokens, 0.74)),
      svgPath('M 80 76 L 87 82 M 100 72 V 80 M 120 76 L 113 82', mainStroke(tokens, 0.72)),
    ]),
    '120200': entity('120200', 'Demonstration/Protest', ({ tokens }) => [
      svgRect(74, 75, 52, 26, { rx: 2, ry: 2, ...mainStroke(tokens, 0.76) }),
      svgLine(83, 84, 117, 84, mainStroke(tokens, 0.66)),
      svgLine(83, 92, 111, 92, mainStroke(tokens, 0.66)),
      svgLine(100, 101, 100, 125, mainStroke(tokens, 0.78)),
      svgLine(86, 125, 114, 125, mainStroke(tokens, 0.76)),
    ]),
    '120300': entity('120300', 'Search and Rescue/Humanitarian Event', ({ tokens }) => [
      mainText('SAR', tokens, 100, 24),
    ]),
  },
  modifiers1: {
    '01': mod1Label('01', 'Attempted', 'ATT'),
    '02': mod1Label('02', 'Gang/Organized Crime', 'GNG'),
    '03': mod1Label('03', 'Terrorism/Insurgent', 'TER'),
    '04': mod1Label('04', 'Jailed/Detained', 'DET'),
    '05': mod1Label('05', 'Assassination', 'ASN'),
    '06': mod1Label('06', 'Execution', 'EXE'),
  },
  modifiers2: {
    '01': mod2Label('01', 'Civilian', 'CIV'),
    '02': mod2Label('02', 'Military', 'MIL'),
    '03': mod2Label('03', 'Law Enforcement', 'LE'),
    '04': mod2Label('04', 'Government', 'GOV'),
    '05': mod2Label('05', 'Maritime', 'MAR'),
    '06': mod2Label('06', 'Cyber-Enabled', 'CYB'),
  },
};
