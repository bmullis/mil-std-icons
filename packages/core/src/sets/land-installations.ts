import type { SymbolSetDefinition } from '../registry/types.js';
import {
  entity,
  fineStroke,
  fullFrameHorizontalBar,
  fullFrameVerticalBar,
  mainStroke,
  mainText,
  mod1Label,
  mod2Label,
  solidFill,
} from '../sets-helpers.js';
import { svgCircle, svgLine, svgPath, svgPolygon, svgRect } from '../svg/builders.js';

/**
 * MIL-STD-2525D/E & APP-6D/E Symbol Set `20` — Land Installations.
 * Tree-shakeable, side-effect-free catalog of 18 curated Main Icons (1 full-frame Hospital + 17 octagon)
 * plus contour-aware Sector 1 & 2 Modifiers.
 */
export const landInstallationsSymbolSet: SymbolSetDefinition = {
  code: '20',
  id: 'land-installations',
  name: 'Land Installations',
  entities: {
    '110300': entity('110300', 'Ammunition Cache', ({ tokens }) => [
      svgPath('M 88 126 V 94 Q 88 78 100 72 Q 112 78 112 94 V 126 Z', mainStroke(tokens, 0.78)),
      svgLine(88, 111, 112, 111, mainStroke(tokens, 0.64)),
      svgLine(78, 126, 122, 126, mainStroke(tokens, 0.78)),
    ]),
    '110600': entity('110600', 'CBRN Facility', ({ tokens }) => [
      svgLine(74, 124, 124, 76, mainStroke(tokens, 0.78)),
      svgLine(126, 124, 76, 76, mainStroke(tokens, 0.78)),
      svgCircle(80, 82, 6.5, solidFill(tokens)),
      svgCircle(120, 82, 6.5, solidFill(tokens)),
    ]),
    '111500': entity('111500', 'Nuclear Facility', ({ tokens }) => [
      svgCircle(100, 100, 5.5, solidFill(tokens)),
      svgPath('M 100 92 L 88 75 A 24 24 0 0 1 112 75 Z', solidFill(tokens)),
      svgPath('M 93 104 L 76 108 A 24 24 0 0 0 88 122 Z', solidFill(tokens)),
      svgPath('M 107 104 L 124 108 A 24 24 0 0 1 112 122 Z', solidFill(tokens)),
    ]),
    '111600': entity('111600', 'Radar Site', ({ tokens }) => [
      svgPath('M 82 74 A 28 28 0 0 0 82 126', mainStroke(tokens, 0.8)),
      svgPath('M 86 100 L 108 88 L 102 103 L 134 86', mainStroke(tokens, 0.76)),
    ]),
    '111800': entity('111800', 'Command Post', ({ tokens }) => [
      svgRect(66, 80, 68, 40, { rx: 4, ry: 4, ...mainStroke(tokens, 0.76) }),
      mainText('TOC', tokens, 100, 20),
    ]),
    '111900': entity('111900', 'Checkpoint', ({ tokens }) => [
      svgRect(64, 88, 72, 14, mainStroke(tokens, 0.74)),
      svgLine(80, 88, 72, 102, mainStroke(tokens, 0.64)),
      svgLine(104, 88, 96, 102, mainStroke(tokens, 0.64)),
      svgLine(128, 88, 120, 102, mainStroke(tokens, 0.64)),
      svgLine(74, 102, 74, 126, mainStroke(tokens, 0.76)),
      svgLine(126, 102, 126, 126, mainStroke(tokens, 0.76)),
    ]),
    '112000': entity('112000', 'Warehouse/Storage Facility', ({ tokens }) => [
      svgPath('M 66 96 L 100 74 L 134 96 V 120 H 66 Z', mainStroke(tokens, 0.78)),
      svgLine(74, 110, 126, 110, mainStroke(tokens, 0.64)),
    ]),
    '120502': entity('120502', 'Power Generation Station', ({ tokens }) => [
      svgPath('M 106 72 L 82 103 H 100 L 92 128 L 120 94 H 101 Z', mainStroke(tokens, 0.76)),
    ]),
    '120504': entity('120504', 'Petroleum Facility', ({ tokens }) => [
      svgPath('M 76 74 H 124 L 106 102 V 128 H 94 V 102 Z', mainStroke(tokens, 0.78)),
    ]),
    '120600': entity('120600', 'Government Facility', ({ tokens }) => [
      svgPolygon('68,92 100,74 132,92', mainStroke(tokens, 0.76)),
      svgLine(76, 92, 76, 120, mainStroke(tokens, 0.74)),
      svgLine(100, 92, 100, 120, mainStroke(tokens, 0.74)),
      svgLine(124, 92, 124, 120, mainStroke(tokens, 0.74)),
      svgLine(68, 122, 132, 122, mainStroke(tokens, 0.8)),
    ]),
    '120702': entity(
      '120702',
      'Hospital',
      (ctx) => [
        fullFrameVerticalBar(ctx, 100),
        fullFrameHorizontalBar(ctx, 100),
        svgLine(82, 86, 82, 114, mainStroke(ctx.tokens, 0.74)),
        svgLine(118, 86, 118, 114, mainStroke(ctx.tokens, 0.74)),
      ],
      { layout: 'full-frame' },
    ),
    '120802': entity('120802', 'Military Base', ({ tokens }) => [
      svgLine(76, 74, 76, 124, mainStroke(tokens, 0.78)),
      svgPolygon('76,76 126,89 76,102', mainStroke(tokens, 0.76)),
      svgLine(72, 124, 128, 124, mainStroke(tokens, 0.76)),
    ]),
    '121203': entity('121203', 'Telecommunications Tower', ({ tokens }) => [
      svgPath('M 82 126 L 100 78 L 118 126 M 88 110 H 112 M 93 96 H 107', mainStroke(tokens, 0.74)),
      svgPath(
        'M 84 88 A 14 14 0 0 1 84 74 M 116 88 A 14 14 0 0 0 116 74',
        fineStroke(tokens, 0.64),
      ),
    ]),
    '121301': entity('121301', 'Airport/Air Base', ({ tokens }) => [
      svgCircle(100, 100, 25, mainStroke(tokens, 0.74)),
      svgPath(
        'M 100 82 V 118 M 82 99 L 100 92 L 118 99 M 91 114 L 100 110 L 109 114',
        mainStroke(tokens, 0.76),
      ),
    ]),
    '121304': entity('121304', 'Bridge', ({ tokens }) => [
      svgLine(62, 88, 138, 88, mainStroke(tokens, 0.82)),
      svgPath(
        'M 68 120 V 88 M 132 120 V 88 M 68 116 A 32 20 0 0 1 132 116',
        mainStroke(tokens, 0.76),
      ),
    ]),
    '121305': entity('121305', 'Helicopter Landing Site', ({ tokens }) => [
      svgCircle(100, 100, 24, mainStroke(tokens, 0.78)),
      mainText('H', tokens, 100, 26),
    ]),
    '121309': entity('121309', 'Seaport/Naval Base', ({ tokens }) => [
      svgCircle(100, 80, 5, mainStroke(tokens, 0.72)),
      svgLine(100, 85, 100, 124, mainStroke(tokens, 0.78)),
      svgLine(84, 95, 116, 95, mainStroke(tokens, 0.76)),
      svgPath('M 76 110 A 24 16 0 0 0 124 110', mainStroke(tokens, 0.78)),
    ]),
    '121400': entity('121400', 'Water Supply Facility', ({ tokens }) => [
      svgPath(
        'M 100 72 C 100 72 119 94 119 107 A 19 19 0 0 1 81 107 C 81 94 100 72 100 72 Z',
        mainStroke(tokens, 0.78),
      ),
      svgPath('M 88 109 Q 94 104 100 109 Q 106 114 112 109', mainStroke(tokens, 0.62)),
    ]),
  },
  modifiers1: {
    '01': mod1Label('01', 'Nuclear', 'NUC'),
    '02': mod1Label('02', 'Biological', 'BIO'),
    '03': mod1Label('03', 'Chemical', 'CHM'),
    '04': mod1Label('04', 'Supply', 'SUP'),
    '05': mod1Label('05', 'Maintenance', 'MNT'),
    '06': mod1Label('06', 'Medical', 'MED'),
  },
  modifiers2: {
    '01': mod2Label('01', 'Military', 'MIL'),
    '02': mod2Label('02', 'Civilian', 'CIV'),
    '03': mod2Label('03', 'Hardened', 'HRD'),
    '04': mod2Label('04', 'Underground', 'UG'),
  },
};
