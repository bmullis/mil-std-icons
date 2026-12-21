import type { IconRenderContext, SymbolSetDefinition } from '../registry/types.js';
import {
  entity,
  mainStroke,
  mainText,
  solidFill,
  unframedFill,
  unframedHaloStroke,
  unframedStroke,
} from '../sets-helpers.js';
import { svgCircle, svgLine, svgPath, svgRect } from '../svg/builders.js';
import type { SvgElementNode } from '../svg/types.js';

/** Standard pentagonal point control measure pin with sharp geospatial tip at `(100, 155)`. */
const POINT_PIN_PATH = 'M 62 50 H 138 V 106 L 100 155 L 62 106 Z';

/** Downward-pointing crystalline decision pin with sharp geospatial tip at `(100, 155)`. */
const DECISION_PIN_PATH = 'M 100 48 L 138 74 L 126 116 L 100 155 L 74 116 L 62 74 Z';

/** Classic rounded teardrop map pin with sharp geospatial tip at `(100, 155)`. */
const TEARDROP_PIN_PATH =
  'M 100 48 C 72 48 56 68 56 91 C 56 118 100 155 100 155 C 100 155 144 118 144 91 C 144 68 128 48 100 48 Z';

/** Tapered aviation zone pin silhouette with sharp geospatial tip at `(100, 155)`. */
const ZONE_PIN_PATH = 'M 66 50 H 134 L 144 82 L 100 155 L 56 82 Z';

/** Rounded-top sustainment point pin with sharp geospatial tip at `(100, 155)`. */
const SUSTAINMENT_PIN_PATH =
  'M 60 56 Q 60 48 68 48 H 132 Q 140 48 140 56 V 108 L 100 155 L 60 108 Z';

/** Observation Post equilateral triangle resting atop a downward pointer stem to `(100, 155)`. */
const OP_TRIANGLE_PATH = 'M 100 50 L 144 126 H 56 Z';
const OP_STEM_PATH = 'M 100 126 V 155';

/** Emits an optional dark-map contrast halo underlay followed by a filled unframed path. */
function filledPathWithHalo(
  ctx: IconRenderContext,
  d: string,
  scale = 1,
): readonly SvgElementNode[] {
  const halo = unframedHaloStroke(ctx, scale);
  return [...(halo !== undefined ? [svgPath(d, halo)] : []), svgPath(d, unframedFill(ctx, scale))];
}

/** Emits an optional dark-map contrast halo underlay followed by an open stroked unframed path. */
function strokedPathWithHalo(
  ctx: IconRenderContext,
  d: string,
  scale = 1,
): readonly SvgElementNode[] {
  const halo = unframedHaloStroke(ctx, scale);
  return [
    ...(halo !== undefined ? [svgPath(d, halo)] : []),
    svgPath(d, unframedStroke(ctx, scale)),
  ];
}

/** Emits an optional dark-map contrast halo underlay followed by a filled unframed circle. */
function filledCircleWithHalo(
  ctx: IconRenderContext,
  cx: number,
  cy: number,
  r: number,
  scale = 1,
): readonly SvgElementNode[] {
  const halo = unframedHaloStroke(ctx, scale);
  return [
    ...(halo !== undefined ? [svgCircle(cx, cy, r, halo)] : []),
    svgCircle(cx, cy, r, unframedFill(ctx, scale)),
  ];
}

/** Emits an optional dark-map contrast halo underlay followed by a filled unframed rounded rect. */
function filledRectWithHalo(
  ctx: IconRenderContext,
  x: number,
  y: number,
  width: number,
  height: number,
  rx = 0,
  scale = 1,
): readonly SvgElementNode[] {
  const halo = unframedHaloStroke(ctx, scale);
  const radii = rx > 0 ? { rx, ry: rx } : undefined;
  return [
    ...(halo !== undefined ? [svgRect(x, y, width, height, { ...radii, ...halo })] : []),
    svgRect(x, y, width, height, { ...radii, ...unframedFill(ctx, scale) }),
  ];
}

/** Pin badge helper for bottom-tip Control Measures carrying bold uppercase lettering. */
function labeledPin(
  ctx: IconRenderContext,
  pinPath: string,
  label: string,
  y: number,
  fontSize: number,
  letterSpacing?: number,
): readonly SvgElementNode[] {
  return [
    ...filledPathWithHalo(ctx, pinPath),
    mainText(
      label,
      ctx.tokens,
      y,
      fontSize,
      letterSpacing !== undefined ? { 'letter-spacing': letterSpacing } : undefined,
    ),
  ];
}

/** Observation Post triangle + downward stem base anchored at `(100, 155)`. */
function opBase(ctx: IconRenderContext): readonly SvgElementNode[] {
  return [...strokedPathWithHalo(ctx, OP_STEM_PATH), ...filledPathWithHalo(ctx, OP_TRIANGLE_PATH)];
}

/**
 * MIL-STD-2525D/E & APP-6D/E Symbol Set `25` — Control Measures (Point Tactical Graphics).
 *
 * Tree-shakeable, side-effect-free catalog of 35 curated unframed point tactical graphics across
 * Maneuver & Navigation, Aviation & Airspace, Fires & Targets, Reconnaissance & Tactical,
 * Protection & Obstacles, and Sustainment & Medical categories.
 *
 * Every entity uses the unframed Control Measure contract (`layout: 'unframed'`), affiliation
 * colors, dark-map halos (`data-layer="control-measure-halo"`), Planned/Anticipated dashed states,
 * automatic `opticalSizing` (`20px–64px`), and an explicit geospatial anchor (`'bottom-tip'` or `'center'`).
 */
export const controlMeasuresSymbolSet: SymbolSetDefinition = {
  code: '25',
  id: 'control-measures',
  name: 'Control Measures',
  entities: {
    // ─── Maneuver & Navigation ('bottom-tip') ─────────────────────────────────
    '130300': entity(
      '130300',
      'Checkpoint',
      (ctx) => labeledPin(ctx, POINT_PIN_PATH, 'CKP', 82, 20),
      { layout: 'unframed', anchor: 'bottom-tip' },
    ),
    '130400': entity(
      '130400',
      'Contact Point',
      (ctx) => [
        ...strokedPathWithHalo(ctx, 'M 100 112 V 155'),
        ...filledRectWithHalo(ctx, 66, 50, 68, 62),
        mainText('CP', ctx.tokens, 81, 24),
      ],
      { layout: 'unframed', anchor: 'bottom-tip' },
    ),
    '130500': entity(
      '130500',
      'Coordination Point',
      (ctx) => [
        ...strokedPathWithHalo(ctx, 'M 100 118 V 155'),
        ...filledCircleWithHalo(ctx, 100, 84, 34),
        svgLine(78, 62, 122, 106, mainStroke(ctx.tokens, 0.85)),
        svgLine(122, 62, 78, 106, mainStroke(ctx.tokens, 0.85)),
      ],
      { layout: 'unframed', anchor: 'bottom-tip' },
    ),
    '130600': entity(
      '130600',
      'Decision Point',
      (ctx) => labeledPin(ctx, DECISION_PIN_PATH, 'DP', 92, 23),
      { layout: 'unframed', anchor: 'bottom-tip' },
    ),
    '131000': entity(
      '131000',
      'Linkup Point',
      (ctx) => labeledPin(ctx, POINT_PIN_PATH, 'LU', 82, 24),
      { layout: 'unframed', anchor: 'bottom-tip' },
    ),
    '131100': entity(
      '131100',
      'Passage Point',
      (ctx) => labeledPin(ctx, POINT_PIN_PATH, 'PP', 82, 24),
      { layout: 'unframed', anchor: 'bottom-tip' },
    ),
    '131300': entity(
      '131300',
      'Rally Point',
      (ctx) => labeledPin(ctx, TEARDROP_PIN_PATH, 'RLY', 90, 20),
      { layout: 'unframed', anchor: 'bottom-tip' },
    ),
    '131400': entity(
      '131400',
      'Release Point',
      (ctx) => labeledPin(ctx, POINT_PIN_PATH, 'RP', 82, 24),
      { layout: 'unframed', anchor: 'bottom-tip' },
    ),
    '131500': entity(
      '131500',
      'Start Point',
      (ctx) => labeledPin(ctx, POINT_PIN_PATH, 'SP', 82, 24),
      { layout: 'unframed', anchor: 'bottom-tip' },
    ),
    '131700': entity(
      '131700',
      'Waypoint',
      (ctx) => [
        ...filledPathWithHalo(ctx, TEARDROP_PIN_PATH),
        svgCircle(100, 90, 17, mainStroke(ctx.tokens, 0.82)),
        svgCircle(100, 90, 6.5, solidFill(ctx.tokens)),
      ],
      { layout: 'unframed', anchor: 'bottom-tip' },
    ),
    '160300': entity(
      '160300',
      'Point of Departure',
      (ctx) => labeledPin(ctx, POINT_PIN_PATH, 'PD', 82, 24),
      { layout: 'unframed', anchor: 'bottom-tip' },
    ),

    // ─── Reconnaissance & Tactical ('bottom-tip' & 'center') ──────────────────
    '160100': entity(
      '160100',
      'Observation Post/Outpost',
      (ctx) => [...opBase(ctx), svgCircle(100, 102, 7, solidFill(ctx.tokens))],
      { layout: 'unframed', anchor: 'bottom-tip' },
    ),
    '160200': entity(
      '160200',
      'Combat Outpost',
      (ctx) => [
        ...opBase(ctx),
        svgLine(86, 92, 114, 114, mainStroke(ctx.tokens, 0.85)),
        svgLine(114, 92, 86, 114, mainStroke(ctx.tokens, 0.85)),
      ],
      { layout: 'unframed', anchor: 'bottom-tip' },
    ),
    '160203': entity(
      '160203',
      'Sensor Outpost',
      (ctx) => [
        ...opBase(ctx),
        svgCircle(100, 113, 5, solidFill(ctx.tokens)),
        svgPath('M 89 102 A 14 14 0 0 1 111 102', mainStroke(ctx.tokens, 0.78)),
        svgPath('M 82 93 A 22 22 0 0 1 118 93', mainStroke(ctx.tokens, 0.78)),
      ],
      { layout: 'unframed', anchor: 'bottom-tip' },
    ),

    // ─── Aviation & Airspace ('bottom-tip' & 'center') ────────────────────────
    '180100': entity(
      '180100',
      'Air Control Point',
      (ctx) => [...filledCircleWithHalo(ctx, 100, 100, 40), mainText('ACP', ctx.tokens, 100, 22)],
      { layout: 'unframed', anchor: 'center' },
    ),
    '180400': entity(
      '180400',
      'Downed Aircrew Pickup Point',
      (ctx) => [
        ...filledPathWithHalo(ctx, POINT_PIN_PATH),
        svgPath('M 76 64 L 100 74 L 124 64', mainStroke(ctx.tokens, 0.82)),
        mainText('DAP', ctx.tokens, 92, 19),
      ],
      { layout: 'unframed', anchor: 'bottom-tip' },
    ),
    '200100': entity(
      '200100',
      'Drop Zone',
      (ctx) => [
        ...filledPathWithHalo(ctx, ZONE_PIN_PATH),
        svgPath('M 82 68 A 18 12 0 0 1 118 68', mainStroke(ctx.tokens, 0.78)),
        mainText('DZ', ctx.tokens, 91, 22),
      ],
      { layout: 'unframed', anchor: 'bottom-tip' },
    ),
    '200300': entity(
      '200300',
      'Landing Zone',
      (ctx) => labeledPin(ctx, ZONE_PIN_PATH, 'LZ', 82, 24),
      { layout: 'unframed', anchor: 'bottom-tip' },
    ),
    '200400': entity(
      '200400',
      'Pickup Zone',
      (ctx) => labeledPin(ctx, ZONE_PIN_PATH, 'PZ', 82, 24),
      { layout: 'unframed', anchor: 'bottom-tip' },
    ),

    // ─── Fires & Targets ('center') ───────────────────────────────────────────
    '240600': entity(
      '240600',
      'Point/Single Target',
      (ctx) => [
        ...strokedPathWithHalo(ctx, 'M 100 50 V 82 M 100 118 V 150 M 50 100 H 82 M 118 100 H 150'),
        ...filledPathWithHalo(ctx, 'M 100 82 L 118 100 L 100 118 L 82 100 Z'),
        svgCircle(100, 100, 4.5, solidFill(ctx.tokens)),
      ],
      { layout: 'unframed', anchor: 'center' },
    ),
    '240601': entity(
      '240601',
      'Nuclear Target',
      (ctx) => [
        ...strokedPathWithHalo(ctx, 'M 100 50 V 72 M 100 128 V 150 M 50 100 H 72 M 128 100 H 150'),
        ...filledCircleWithHalo(ctx, 100, 100, 28),
        svgPath('M 100 100 L 90 82 A 20 20 0 0 1 110 82 Z', solidFill(ctx.tokens)),
        svgPath('M 100 100 L 120 100 A 20 20 0 0 1 110 117 Z', solidFill(ctx.tokens)),
        svgPath('M 100 100 L 90 117 A 20 20 0 0 1 80 100 Z', solidFill(ctx.tokens)),
        svgCircle(100, 100, 4.5, solidFill(ctx.tokens)),
      ],
      { layout: 'unframed', anchor: 'center' },
    ),
    '240602': entity(
      '240602',
      'Target Reference Point',
      (ctx) => [
        ...strokedPathWithHalo(ctx, 'M 100 50 V 80 M 100 120 V 150 M 50 100 H 68 M 132 100 H 150'),
        ...filledRectWithHalo(ctx, 68, 80, 64, 40, 4),
        mainText('TRP', ctx.tokens, 100, 21),
      ],
      { layout: 'unframed', anchor: 'center' },
    ),
    '240603': entity(
      '240603',
      'Fire Support/Aim Point',
      (ctx) => [
        ...strokedPathWithHalo(ctx, 'M 100 50 V 66 M 100 134 V 150 M 50 100 H 66 M 134 100 H 150'),
        ...filledCircleWithHalo(ctx, 100, 100, 34),
        svgCircle(100, 100, 16, mainStroke(ctx.tokens, 0.8)),
        svgCircle(100, 100, 5.5, solidFill(ctx.tokens)),
      ],
      { layout: 'unframed', anchor: 'center' },
    ),

    // ─── Protection & Obstacles ('center' & 'bottom-tip') ─────────────────────
    '270100': entity(
      '270100',
      'Obstacle Point',
      (ctx) => [
        ...filledPathWithHalo(ctx, 'M 100 52 L 148 100 L 100 148 L 52 100 Z'),
        svgPath(
          'M 72 100 L 83 86 L 94 114 L 106 86 L 117 114 L 128 100',
          mainStroke(ctx.tokens, 0.85),
        ),
      ],
      { layout: 'unframed', anchor: 'center' },
    ),
    '270500': entity(
      '270500',
      'Minefield Point',
      (ctx) => [
        ...strokedPathWithHalo(ctx, 'M 100 50 V 150 M 57 75 L 143 125 M 143 75 L 57 125'),
        ...filledCircleWithHalo(ctx, 100, 100, 28),
        svgCircle(100, 100, 7, solidFill(ctx.tokens)),
      ],
      { layout: 'unframed', anchor: 'center' },
    ),
    '270600': entity(
      '270600',
      'Booby Trap/IED Point',
      (ctx) => [
        ...filledPathWithHalo(
          ctx,
          'M 100 50 L 114 70 L 138 62 L 130 86 L 150 100 L 130 114 L 138 138 L 114 130 L 100 150 L 86 130 L 62 138 L 70 114 L 50 100 L 70 86 L 62 62 L 86 70 Z',
        ),
        mainText('IED', ctx.tokens, 100, 18),
      ],
      { layout: 'unframed', anchor: 'center' },
    ),
    '270900': entity(
      '270900',
      'Bridge/Crossing Point',
      (ctx) => [
        ...filledRectWithHalo(ctx, 68, 78, 64, 44),
        ...strokedPathWithHalo(
          ctx,
          'M 54 64 L 68 78 H 132 L 146 64 M 54 136 L 68 122 H 132 L 146 136',
        ),
        svgLine(78, 100, 122, 100, mainStroke(ctx.tokens, 0.82)),
        svgPath(
          'M 86 92 L 78 100 L 86 108 M 114 92 L 122 100 L 114 108',
          mainStroke(ctx.tokens, 0.8),
        ),
      ],
      { layout: 'unframed', anchor: 'center' },
    ),
    '271700': entity(
      '271700',
      'CBRN Contaminated Point',
      (ctx) => [
        ...filledPathWithHalo(ctx, POINT_PIN_PATH),
        svgLine(82, 66, 116, 98, mainStroke(ctx.tokens, 0.82)),
        svgLine(118, 66, 84, 98, mainStroke(ctx.tokens, 0.82)),
        svgCircle(84, 98, 6, solidFill(ctx.tokens)),
        svgCircle(116, 98, 6, solidFill(ctx.tokens)),
        svgCircle(100, 62, 4, solidFill(ctx.tokens)),
      ],
      { layout: 'unframed', anchor: 'bottom-tip' },
    ),
    '280100': entity(
      '280100',
      'Ambush',
      (ctx) => [
        ...strokedPathWithHalo(ctx, 'M 100 56 V 96'),
        ...filledPathWithHalo(ctx, 'M 86 82 L 100 98 L 114 82 Z'),
        ...filledPathWithHalo(ctx, 'M 58 144 A 42 42 0 0 1 142 144 Z'),
        svgLine(86, 122, 114, 136, mainStroke(ctx.tokens, 0.8)),
        svgLine(114, 122, 86, 136, mainStroke(ctx.tokens, 0.8)),
      ],
      { layout: 'unframed', anchor: 'center' },
    ),

    // ─── Sustainment & Medical ('bottom-tip') ─────────────────────────────────
    '320100': entity(
      '320100',
      'Ambulance Exchange Point',
      (ctx) => labeledPin(ctx, SUSTAINMENT_PIN_PATH, 'AXP', 82, 21),
      { layout: 'unframed', anchor: 'bottom-tip' },
    ),
    '320300': entity(
      '320300',
      'Casualty Collection Point',
      (ctx) => [
        ...filledPathWithHalo(ctx, SUSTAINMENT_PIN_PATH),
        svgLine(100, 60, 100, 104, mainStroke(ctx.tokens, 1.1)),
        svgLine(78, 82, 122, 82, mainStroke(ctx.tokens, 1.1)),
      ],
      { layout: 'unframed', anchor: 'bottom-tip' },
    ),
    '320500': entity(
      '320500',
      'Detainee Collection Point',
      (ctx) => labeledPin(ctx, SUSTAINMENT_PIN_PATH, 'DET', 82, 21),
      { layout: 'unframed', anchor: 'bottom-tip' },
    ),
    '321400': entity(
      '321400',
      'Supply Point',
      (ctx) => [
        ...filledPathWithHalo(ctx, SUSTAINMENT_PIN_PATH),
        mainText('SUP', ctx.tokens, 75, 20),
        svgLine(66, 98, 134, 98, mainStroke(ctx.tokens, 0.85)),
      ],
      { layout: 'unframed', anchor: 'bottom-tip' },
    ),
    '321500': entity(
      '321500',
      'Ammunition Supply Point',
      (ctx) => [
        ...filledPathWithHalo(ctx, SUSTAINMENT_PIN_PATH),
        mainText('ASP', ctx.tokens, 75, 20),
        svgLine(66, 98, 134, 98, mainStroke(ctx.tokens, 0.85)),
      ],
      { layout: 'unframed', anchor: 'bottom-tip' },
    ),
    '321600': entity(
      '321600',
      'Forward Arming and Refueling Point',
      (ctx) => labeledPin(ctx, SUSTAINMENT_PIN_PATH, 'FARP', 82, 18, -0.6),
      { layout: 'unframed', anchor: 'bottom-tip' },
    ),
  },
};
