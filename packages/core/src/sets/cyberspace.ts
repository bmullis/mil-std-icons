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
import { svgCircle, svgLine, svgPath, svgRect } from '../svg/builders.js';

/**
 * MIL-STD-2525D/E & APP-6D/E Symbol Set `60` — Cyberspace.
 * Tree-shakeable, side-effect-free catalog of 14 curated Main Icons plus contour-aware
 * Sector 1 (actor/attribution) & Sector 2 (operational tier) Modifiers.
 */
export const cyberspaceSymbolSet: SymbolSetDefinition = {
  code: '60',
  id: 'cyberspace',
  name: 'Cyberspace',
  entities: {
    '110000': entity('110000', 'Cyberspace Operations', ({ tokens }) => [
      svgCircle(100, 100, 22, mainStroke(tokens, 0.78)),
      svgPath('M 100 78 C 88 86 88 114 100 122', mainStroke(tokens, 0.66)),
      svgPath('M 100 78 C 112 86 112 114 100 122', mainStroke(tokens, 0.66)),
      svgLine(78, 100, 122, 100, mainStroke(tokens, 0.68)),
      svgLine(82, 89, 118, 89, fineStroke(tokens)),
      svgLine(82, 111, 118, 111, fineStroke(tokens)),
    ]),
    '110100': entity('110100', 'Defensive Cyber Operations', ({ tokens }) => [
      svgPath(
        'M 100 74 L 124 82 V 100 C 124 114 113 123 100 127 C 87 123 76 114 76 100 V 82 Z',
        mainStroke(tokens, 0.78),
      ),
      mainText('D', tokens, 101, 20),
    ]),
    '110200': entity('110200', 'Offensive Cyber Operations', ({ tokens }) => [
      svgPath('M 77 120 L 99 101 L 89 96 L 123 77', mainStroke(tokens, 0.8)),
      svgPath('M 111 76 L 124 76 L 120 89', mainStroke(tokens, 0.78)),
      svgCircle(77, 120, 4, solidFill(tokens)),
    ]),
    '110300': entity('110300', 'Cyber Operations Center', ({ tokens }) => [
      svgRect(66, 80, 68, 40, { rx: 4, ry: 4, ...mainStroke(tokens, 0.76) }),
      mainText('SOC', tokens, 100, 20),
    ]),
    '120100': entity('120100', 'Threat Actor/APT', ({ tokens }) => [
      mainText('APT', tokens, 100, 24),
    ]),
    '120200': entity('120200', 'Malware/Exploit', ({ tokens }) => [
      svgRect(89, 86, 22, 32, { rx: 11, ry: 11, ...mainStroke(tokens, 0.76) }),
      svgPath('M 93 86 A 7 7 0 0 1 107 86', mainStroke(tokens, 0.72)),
      svgLine(100, 86, 100, 118, fineStroke(tokens)),
      svgLine(74, 92, 89, 95, mainStroke(tokens, 0.7)),
      svgLine(72, 102, 89, 102, mainStroke(tokens, 0.7)),
      svgLine(74, 112, 89, 109, mainStroke(tokens, 0.7)),
      svgLine(126, 92, 111, 95, mainStroke(tokens, 0.7)),
      svgLine(128, 102, 111, 102, mainStroke(tokens, 0.7)),
      svgLine(126, 112, 111, 109, mainStroke(tokens, 0.7)),
    ]),
    '120300': entity('120300', 'Botnet', ({ tokens }) => [
      svgLine(78, 86, 100, 100, mainStroke(tokens, 0.68)),
      svgLine(122, 86, 100, 100, mainStroke(tokens, 0.68)),
      svgLine(78, 114, 100, 100, mainStroke(tokens, 0.68)),
      svgLine(122, 114, 100, 100, mainStroke(tokens, 0.68)),
      svgCircle(100, 100, 7, solidFill(tokens)),
      svgCircle(76, 84, 5.5, mainStroke(tokens, 0.72)),
      svgCircle(124, 84, 5.5, mainStroke(tokens, 0.72)),
      svgCircle(76, 116, 5.5, mainStroke(tokens, 0.72)),
      svgCircle(124, 116, 5.5, mainStroke(tokens, 0.72)),
    ]),
    '120400': entity('120400', 'Phishing/Social Engineering', ({ tokens }) => [
      svgRect(66, 86, 44, 28, { rx: 2, ry: 2, ...mainStroke(tokens, 0.74) }),
      svgPath('M 66 86 L 88 102 L 110 86', mainStroke(tokens, 0.7)),
      svgPath('M 124 76 V 110 A 8 8 0 0 1 108 110 L 113 105', mainStroke(tokens, 0.78)),
    ]),
    '120500': entity('120500', 'Denial of Service', ({ tokens }) => [
      svgPath('M 66 86 H 102 M 95 80 L 102 86 L 95 92', mainStroke(tokens, 0.72)),
      svgPath('M 66 100 H 102 M 95 94 L 102 100 L 95 106', mainStroke(tokens, 0.72)),
      svgPath('M 66 114 H 102 M 95 108 L 102 114 L 95 120', mainStroke(tokens, 0.72)),
      svgLine(112, 78, 112, 122, mainStroke(tokens, 0.8)),
      svgLine(120, 92, 134, 108, mainStroke(tokens, 0.78)),
      svgLine(134, 92, 120, 108, mainStroke(tokens, 0.78)),
    ]),
    '120600': entity('120600', 'Data Exfiltration/Breach', ({ tokens }) => [
      svgPath(
        'M 72 86 A 18 6 0 0 1 108 86 A 18 6 0 0 1 72 86 V 114 A 18 6 0 0 0 108 114 V 86',
        mainStroke(tokens, 0.76),
      ),
      svgPath('M 72 100 A 18 6 0 0 0 108 100', fineStroke(tokens)),
      svgLine(104, 100, 130, 80, mainStroke(tokens, 0.78)),
      svgPath('M 118 80 H 130 V 92', mainStroke(tokens, 0.76)),
    ]),
    '130100': entity('130100', 'Command and Control Server', ({ tokens }) => [
      svgRect(74, 76, 52, 13, { rx: 2, ry: 2, ...mainStroke(tokens, 0.72) }),
      svgRect(74, 93, 52, 13, { rx: 2, ry: 2, ...mainStroke(tokens, 0.72) }),
      svgRect(74, 110, 52, 13, { rx: 2, ry: 2, ...mainStroke(tokens, 0.72) }),
      svgCircle(83, 82.5, 2.5, solidFill(tokens)),
      svgCircle(83, 99.5, 2.5, solidFill(tokens)),
      svgCircle(83, 116.5, 2.5, solidFill(tokens)),
      svgLine(106, 82.5, 119, 82.5, fineStroke(tokens)),
      svgLine(106, 99.5, 119, 99.5, fineStroke(tokens)),
      svgLine(106, 116.5, 119, 116.5, fineStroke(tokens)),
    ]),
    '130200': entity('130200', 'Firewall/Network Defense Node', ({ tokens }) => [
      svgRect(66, 80, 68, 40, mainStroke(tokens, 0.78)),
      svgLine(66, 93, 134, 93, mainStroke(tokens, 0.66)),
      svgLine(66, 107, 134, 107, mainStroke(tokens, 0.66)),
      svgLine(89, 80, 89, 93, mainStroke(tokens, 0.66)),
      svgLine(111, 80, 111, 93, mainStroke(tokens, 0.66)),
      svgLine(78, 93, 78, 107, mainStroke(tokens, 0.66)),
      svgLine(100, 93, 100, 107, mainStroke(tokens, 0.66)),
      svgLine(122, 93, 122, 107, mainStroke(tokens, 0.66)),
      svgLine(89, 107, 89, 120, mainStroke(tokens, 0.66)),
      svgLine(111, 107, 111, 120, mainStroke(tokens, 0.66)),
    ]),
    '130300': entity('130300', 'Critical Infrastructure/SCADA Node', ({ tokens }) => [
      svgCircle(100, 100, 14, mainStroke(tokens, 0.78)),
      svgCircle(100, 100, 5.5, mainStroke(tokens, 0.7)),
      svgLine(100, 77, 100, 86, mainStroke(tokens, 0.8)),
      svgLine(100, 114, 100, 123, mainStroke(tokens, 0.8)),
      svgLine(77, 100, 86, 100, mainStroke(tokens, 0.8)),
      svgLine(114, 100, 123, 100, mainStroke(tokens, 0.8)),
      svgLine(83.7, 83.7, 90.1, 90.1, mainStroke(tokens, 0.8)),
      svgLine(109.9, 109.9, 116.3, 116.3, mainStroke(tokens, 0.8)),
      svgLine(116.3, 83.7, 109.9, 90.1, mainStroke(tokens, 0.8)),
      svgLine(90.1, 109.9, 83.7, 116.3, mainStroke(tokens, 0.8)),
    ]),
    '130400': entity('130400', 'Wireless/RF Cyber Access Node', ({ tokens }) => [
      svgCircle(100, 96, 5, solidFill(tokens)),
      svgLine(100, 101, 100, 124, mainStroke(tokens, 0.78)),
      svgLine(88, 124, 112, 124, mainStroke(tokens, 0.76)),
      svgPath('M 88 86 A 15 15 0 0 0 88 106', mainStroke(tokens, 0.72)),
      svgPath('M 78 80 A 25 25 0 0 0 78 112', mainStroke(tokens, 0.72)),
      svgPath('M 112 86 A 15 15 0 0 1 112 106', mainStroke(tokens, 0.72)),
      svgPath('M 122 80 A 25 25 0 0 1 122 112', mainStroke(tokens, 0.72)),
    ]),
  },
  modifiers1: {
    '01': mod1Label('01', 'Nation-State', 'APT'),
    '02': mod1Label('02', 'Criminal', 'CRM'),
    '03': mod1Label('03', 'Hacktivist', 'HCK'),
    '04': mod1Label('04', 'Insider', 'INS'),
    '05': mod1Label('05', 'Automated', 'AUT'),
  },
  modifiers2: {
    '01': mod2Label('01', 'Tactical', 'TAC'),
    '02': mod2Label('02', 'Strategic', 'STR'),
    '03': mod2Label('03', 'Operational', 'OPS'),
    '04': mod2Label('04', 'Cloud', 'CLD'),
    '05': mod2Label('05', 'Mobile', 'MOB'),
  },
};
