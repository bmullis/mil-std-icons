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
 * MIL-STD-2525D/E & APP-6D/E Symbol Set `20` — Land Installations.
 * Tree-shakeable, side-effect-free catalog of 18 curated Main Icons plus Sector 1 & 2 Modifiers.
 */
export const landInstallationsSymbolSet: SymbolSetDefinition = {
  code: '20',
  id: 'land-installations',
  name: 'Land Installations',
  entities: {
    '110300': entity('110300', 'Ammunition Cache', ({ tokens }) => [
      svgPath('M 92 120 V 95 Q 92 82 100 78 Q 108 82 108 95 V 120 Z', mainStroke(tokens, 0.74)),
      svgLine(92, 108, 108, 108, fineStroke(tokens)),
      svgLine(84, 120, 116, 120, mainStroke(tokens, 0.74)),
    ]),
    '110600': entity('110600', 'CBRN Facility', ({ tokens }) => [
      svgLine(80, 118, 118, 82, mainStroke(tokens, 0.74)),
      svgLine(120, 118, 82, 82, mainStroke(tokens, 0.74)),
      svgCircle(85, 86, 5, solidFill(tokens)),
      svgCircle(115, 86, 5, solidFill(tokens)),
    ]),
    '111500': entity('111500', 'Nuclear Facility', ({ tokens }) => [
      svgCircle(100, 100, 4.5, solidFill(tokens)),
      svgPath('M 100 94 L 92 81 A 16 16 0 0 1 108 81 Z', solidFill(tokens)),
      svgPath('M 95 103 L 82 106 A 16 16 0 0 0 90 116 Z', solidFill(tokens)),
      svgPath('M 105 103 L 118 106 A 16 16 0 0 1 110 116 Z', solidFill(tokens)),
    ]),
    '111600': entity('111600', 'Radar Site', ({ tokens }) => [
      svgPath('M 84 82 A 22 22 0 0 0 84 118', mainStroke(tokens, 0.76)),
      svgPath('M 92 100 L 106 92 L 102 102 L 124 90', mainStroke(tokens, 0.72)),
    ]),
    '111800': entity('111800', 'Command Post', ({ tokens }) => [
      svgRect(78, 84, 44, 32, { rx: 3, ry: 3, ...mainStroke(tokens, 0.72) }),
      mainText('TOC', tokens, 100, 13),
    ]),
    '111900': entity('111900', 'Checkpoint', ({ tokens }) => [
      svgRect(76, 94, 48, 8, mainStroke(tokens, 0.68)),
      svgLine(84, 94, 80, 102, fineStroke(tokens)),
      svgLine(96, 94, 92, 102, fineStroke(tokens)),
      svgLine(108, 94, 104, 102, fineStroke(tokens)),
      svgLine(120, 94, 116, 102, fineStroke(tokens)),
      svgLine(82, 102, 82, 120, mainStroke(tokens, 0.72)),
      svgLine(118, 102, 118, 120, mainStroke(tokens, 0.72)),
    ]),
    '112000': entity('112000', 'Warehouse/Storage Facility', ({ tokens }) => [
      svgPath('M 76 96 L 100 82 L 124 96 V 118 H 76 Z', mainStroke(tokens, 0.74)),
      svgLine(82, 110, 118, 110, fineStroke(tokens)),
    ]),
    '120502': entity('120502', 'Power Generation Station', ({ tokens }) => [
      svgPath('M 104 78 L 88 102 H 100 L 95 122 L 114 96 H 101 Z', mainStroke(tokens, 0.72)),
    ]),
    '120504': entity('120504', 'Petroleum Facility', ({ tokens }) => [
      svgPath('M 84 82 H 116 L 104 102 V 120 H 96 V 102 Z', mainStroke(tokens, 0.74)),
    ]),
    '120600': entity('120600', 'Government Facility', ({ tokens }) => [
      svgPolygon('76,94 100,80 124,94', mainStroke(tokens, 0.72)),
      svgLine(82, 94, 82, 116, mainStroke(tokens, 0.7)),
      svgLine(94, 94, 94, 116, mainStroke(tokens, 0.7)),
      svgLine(106, 94, 106, 116, mainStroke(tokens, 0.7)),
      svgLine(118, 94, 118, 116, mainStroke(tokens, 0.7)),
      svgLine(74, 118, 126, 118, mainStroke(tokens, 0.76)),
    ]),
    '120702': entity('120702', 'Hospital', ({ tokens }) => [
      svgLine(100, 78, 100, 122, mainStroke(tokens, 0.8)),
      svgLine(78, 100, 122, 100, mainStroke(tokens, 0.8)),
      svgLine(92, 91, 92, 109, fineStroke(tokens)),
      svgLine(108, 91, 108, 109, fineStroke(tokens)),
    ]),
    '120802': entity('120802', 'Military Base', ({ tokens }) => [
      svgLine(84, 80, 84, 120, mainStroke(tokens, 0.76)),
      svgPolygon('84,82 118,90 84,99', mainStroke(tokens, 0.72)),
      svgLine(76, 120, 124, 120, mainStroke(tokens, 0.72)),
    ]),
    '121203': entity('121203', 'Telecommunications Tower', ({ tokens }) => [
      svgPath('M 88 120 L 100 84 L 112 120 M 92 108 H 108 M 95 98 H 105', mainStroke(tokens, 0.7)),
      svgPath('M 86 88 A 14 14 0 0 1 86 78 M 114 88 A 14 14 0 0 0 114 78', fineStroke(tokens)),
    ]),
    '121301': entity('121301', 'Airport/Air Base', ({ tokens }) => [
      svgCircle(100, 100, 19, mainStroke(tokens, 0.7)),
      svgPath(
        'M 100 86 V 114 M 87 99 L 100 94 L 113 99 M 94 111 L 100 108 L 106 111',
        mainStroke(tokens, 0.72),
      ),
    ]),
    '121304': entity('121304', 'Bridge', ({ tokens }) => [
      svgLine(74, 92, 126, 92, mainStroke(tokens, 0.78)),
      svgPath(
        'M 78 116 V 92 M 122 116 V 92 M 78 112 A 22 16 0 0 1 122 112',
        mainStroke(tokens, 0.72),
      ),
    ]),
    '121305': entity('121305', 'Helicopter Landing Site', ({ tokens }) => [
      svgCircle(100, 100, 18, mainStroke(tokens, 0.74)),
      mainText('H', tokens, 100, 18),
    ]),
    '121309': entity('121309', 'Seaport/Naval Base', ({ tokens }) => [
      svgCircle(100, 84, 4, mainStroke(tokens, 0.68)),
      svgLine(100, 88, 100, 118, mainStroke(tokens, 0.74)),
      svgLine(90, 96, 110, 96, mainStroke(tokens, 0.72)),
      svgPath('M 84 108 A 16 12 0 0 0 116 108', mainStroke(tokens, 0.74)),
    ]),
    '121400': entity('121400', 'Water Supply Facility', ({ tokens }) => [
      svgPath(
        'M 100 80 C 100 80 114 96 114 106 A 14 14 0 0 1 86 106 C 86 96 100 80 100 80 Z',
        mainStroke(tokens, 0.74),
      ),
      svgPath('M 91 107 Q 96 103 100 107 Q 104 111 109 107', fineStroke(tokens)),
    ]),
  },
  modifiers1: {
    '01': mod1Label('01', 'Nuclear', 'NUC', 8.5),
    '02': mod1Label('02', 'Biological', 'BIO', 8.5),
    '03': mod1Label('03', 'Chemical', 'CHM', 8.5),
    '04': mod1Label('04', 'Supply', 'SUP', 8.5),
    '05': mod1Label('05', 'Maintenance', 'MNT', 8.5),
    '06': mod1Label('06', 'Medical', 'MED', 8.5),
  },
  modifiers2: {
    '01': mod2Label('01', 'Military', 'MIL', 8.5),
    '02': mod2Label('02', 'Civilian', 'CIV', 8.5),
    '03': mod2Label('03', 'Hardened', 'HRD', 8.5),
    '04': mod2Label('04', 'Underground', 'UG', 9),
  },
};
