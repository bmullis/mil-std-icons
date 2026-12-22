import { type ParsedSidc, SIDC_STATUSES, type SidcSymbolSet } from '../sidc/index.js';
import { type SvgElementNode, svgCircle, svgGroup, svgPath, svgRect } from '../svg/index.js';
import type { AffiliationPaletteKey, ResolvedThemeTokens } from '../themes/index.js';
import {
  type BattleDimension,
  type InstallationBarRect,
  type ParametricFrameSpec,
  resolveParametricFrameSpec,
} from './frame-model.js';

export type { BattleDimension, InstallationBarRect };

/** Resolved frame geometry, attachment anchors, analytical contour, octagon, and exact bounds for a Tactical Symbol. */
export interface FrameGeometry extends ParametricFrameSpec {
  readonly dimension: BattleDimension;
  readonly shapeIdentity: AffiliationPaletteKey;
  readonly colorIdentity: AffiliationPaletteKey;
  readonly dashed: boolean;
}

/** Standard SVG `stroke-dasharray` pattern for Planned/Anticipated/Suspect/Assumed/Pending frames & unframed graphics. */
export const FRAME_DASH_ARRAY = '10 6';

/** Resolves any recognized MIL-STD-2525D/E & APP-6D/E Symbol Set to its battle dimension frame family. */
export function resolveBattleDimension(symbolSet: SidcSymbolSet): BattleDimension {
  switch (symbolSet) {
    case '01':
    case '02':
    case '51':
      return 'air';
    case '05':
    case '06':
    case '50':
      return 'space';
    case '15':
      return 'land-equipment';
    case '20':
      return 'land-installation';
    case '25':
      return 'control-measure';
    case '30':
    case '53':
      return 'sea-surface';
    case '35':
    case '36':
    case '54':
      return 'sea-subsurface';
    case '40':
      return 'activity';
    case '60':
      return 'cyberspace';
    default:
      return 'land-unit';
  }
}

/**
 * Resolves the frame shape identity, affiliation color identity, and dashed stroke state
 * from a parsed SIDC (handling Assumed Friend, Suspect, Pending, Exercise Joker/Faker, and Planned Status).
 */
export function resolveIdentityPresentation(parsed: ParsedSidc): {
  readonly shapeIdentity: AffiliationPaletteKey;
  readonly colorIdentity: AffiliationPaletteKey;
  readonly dashed: boolean;
} {
  let shapeIdentity: AffiliationPaletteKey;
  let colorIdentity: AffiliationPaletteKey;
  let identityDashed = false;

  switch (parsed.effectiveIdentity) {
    case 'friend':
      shapeIdentity = 'friend';
      colorIdentity = 'friend';
      break;
    case 'assumed-friend':
      shapeIdentity = 'friend';
      colorIdentity = 'friend';
      identityDashed = true;
      break;
    case 'hostile':
      shapeIdentity = 'hostile';
      colorIdentity = 'hostile';
      break;
    case 'suspect':
      shapeIdentity = 'hostile';
      colorIdentity = 'hostile';
      identityDashed = true;
      break;
    case 'neutral':
      shapeIdentity = 'neutral';
      colorIdentity = 'neutral';
      break;
    case 'unknown':
      shapeIdentity = 'unknown';
      colorIdentity = 'unknown';
      break;
    case 'pending':
      shapeIdentity = 'unknown';
      colorIdentity = 'unknown';
      identityDashed = true;
      break;
    case 'joker':
    case 'faker':
      // MIL-STD-2525D/E: Joker & Faker render with Friend frame shape and Hostile fill color.
      shapeIdentity = 'friend';
      colorIdentity = 'hostile';
      break;
  }

  return {
    shapeIdentity,
    colorIdentity,
    dashed: identityDashed || parsed.status === SIDC_STATUSES.PLANNED_ANTICIPATED_SUSPECT,
  };
}

const SAFE_ID_PREFIX_RE = /^[a-zA-Z0-9_-]+$/;

function hashFillPathDeterministic(fillPath: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < fillPath.length; i += 1) {
    hash ^= fillPath.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/**
 * Validates an optional SVG `idPrefix` for safe ASCII fragment identifier composition.
 */
export function assertValidIdPrefix(idPrefix: string | undefined): void {
  if (idPrefix === undefined || idPrefix === '') {
    return;
  }
  if (typeof idPrefix !== 'string' || !SAFE_ID_PREFIX_RE.test(idPrefix)) {
    throw new RangeError(
      `Invalid idPrefix ${JSON.stringify(idPrefix)}: expected ASCII letters, digits, hyphens, or underscores.`,
    );
  }
}

/**
 * Builds a deterministic, collision-free, XSS-safe `<clipPath>` ID derived from the frame
 * battle dimension, shape identity, and `fillPath` digest, with optional per-instance `idPrefix`.
 */
export function buildFrameClipPathId(
  frame: Pick<FrameGeometry, 'dimension' | 'shapeIdentity' | 'fillPath'>,
  idPrefix?: string,
): string {
  assertValidIdPrefix(idPrefix);
  const digest = hashFillPathDeterministic(frame.fillPath);
  if (idPrefix === undefined || idPrefix === '') {
    return `msi-fc-${frame.dimension}-${frame.shapeIdentity}-${digest}`;
  }
  return `msi-fc-${idPrefix}-${frame.dimension}-${frame.shapeIdentity}-${digest}`;
}

/** Computes complete FrameGeometry (paths, anchors, contour, octagon, and bounding box) for a parsed SIDC. */
export function buildFrameGeometry(parsed: ParsedSidc): FrameGeometry {
  const dimension = resolveBattleDimension(parsed.symbolSet);
  const { shapeIdentity, colorIdentity, dashed } = resolveIdentityPresentation(parsed);
  const spec = resolveParametricFrameSpec(dimension, shapeIdentity);

  return {
    dimension,
    shapeIdentity,
    colorIdentity,
    dashed,
    ...spec,
  };
}

export interface RenderFrameLayerOptions {
  readonly fill: boolean;
  readonly frame: boolean;
}

/** Builds the SVG AST nodes for the outer affiliation Frame (with optional halo, Space cap, Activity corners, or installation bar). */
export function renderFrameNodes(
  geometry: FrameGeometry,
  tokens: ResolvedThemeTokens,
  options: RenderFrameLayerOptions,
): readonly SvgElementNode[] {
  if (geometry.isUnframed || (!options.frame && !options.fill)) {
    return [];
  }

  const nodes: SvgElementNode[] = [];
  const hasHalo = tokens.haloWidth > 0;
  const strokeDasharray = geometry.dashed ? FRAME_DASH_ARRAY : undefined;
  const effectiveFill = options.fill ? tokens.frameFill : 'none';
  const fillOpacity =
    options.fill && tokens.frameFill !== 'none' && tokens.fillOpacity < 1
      ? tokens.fillOpacity
      : undefined;

  // 1. Optional exterior contrast halo behind the frame boundary.
  if (options.frame && hasHalo) {
    nodes.push(
      svgPath(geometry.strokePath, {
        fill: 'none',
        stroke: tokens.haloColor,
        'stroke-width': tokens.strokeWidth + tokens.haloWidth * 2,
        'stroke-linejoin': 'round',
        'stroke-linecap': 'round',
        'stroke-dasharray': strokeDasharray,
        'data-layer': 'frame-halo',
      }),
    );

    if (geometry.installationBar !== undefined) {
      const bar = geometry.installationBar;
      nodes.push(
        svgRect(bar.x, bar.y, bar.width, bar.height, {
          fill: 'none',
          stroke: tokens.haloColor,
          'stroke-width': tokens.haloWidth * 2,
          'stroke-linejoin': 'round',
          'data-layer': 'installation-bar-halo',
        }),
      );
    }
  }

  // 2. Frame interior fill, optional Space top cap, & outline stroke.
  if (geometry.isOpenFrame) {
    if (options.fill && effectiveFill !== 'none') {
      nodes.push(
        svgPath(geometry.fillPath, {
          fill: effectiveFill,
          'fill-opacity': fillOpacity,
          stroke: 'none',
          'data-layer': 'frame-fill',
        }),
      );
    }
    if (options.frame && geometry.spaceCapPath !== undefined) {
      nodes.push(
        svgPath(geometry.spaceCapPath, {
          fill: tokens.frameStroke,
          stroke: 'none',
          'data-layer': 'space-cap',
        }),
      );
    }
    if (options.frame) {
      nodes.push(
        svgPath(geometry.strokePath, {
          fill: 'none',
          stroke: tokens.frameStroke,
          'stroke-width': tokens.strokeWidth,
          'stroke-linejoin': 'round',
          'stroke-linecap': 'square',
          'stroke-dasharray': strokeDasharray,
          'data-layer': 'frame-stroke',
        }),
      );
    }
  } else {
    nodes.push(
      svgPath(geometry.strokePath, {
        fill: effectiveFill,
        'fill-opacity': fillOpacity,
        stroke: options.frame ? tokens.frameStroke : 'none',
        'stroke-width': options.frame ? tokens.strokeWidth : undefined,
        'stroke-linejoin': options.frame ? 'miter' : undefined,
        'stroke-miterlimit': options.frame ? 4 : undefined,
        'stroke-dasharray': options.frame ? strokeDasharray : undefined,
        'data-layer': 'frame',
      }),
    );
    if (options.frame && geometry.activityCornerPaths !== undefined) {
      for (const cornerPath of geometry.activityCornerPaths) {
        nodes.push(
          svgPath(cornerPath, {
            fill: tokens.frameStroke,
            stroke: 'none',
            'data-layer': 'activity-corner',
          }),
        );
      }
    }
  }

  // 3. Solid Land Installation top bar (`20`).
  if (options.frame && geometry.installationBar !== undefined) {
    const bar = geometry.installationBar;
    nodes.push(
      svgRect(bar.x, bar.y, bar.width, bar.height, {
        fill: tokens.frameStroke,
        stroke: tokens.frameStroke,
        'stroke-width': 1,
        'data-layer': 'installation-bar',
      }),
    );
  }

  return [
    svgGroup(
      {
        'data-layer': 'frame-group',
        'data-dimension': geometry.dimension,
        'data-identity': geometry.shapeIdentity,
      },
      nodes,
    ),
  ];
}

const CONTROL_MEASURE_FALLBACK_CROSSHAIR =
  'M 100 58 V 74 M 100 126 V 142 M 58 100 H 74 M 126 100 H 142';
const CONTROL_MEASURE_FALLBACK_DIAMOND = 'M 100 74 L 126 100 L 100 126 L 74 100 Z';

/**
 * Builds an unframed tactical point crosshair/diamond fallback glyph for unregistered
 * Symbol Set `25` (Control Measure) entity codes, preserving affiliation coloring,
 * dark-map halos, Planned/Anticipated dashed strokes, and automatic optical sizing.
 */
export function renderControlMeasureFallbackNodes(
  geometry: FrameGeometry,
  tokens: ResolvedThemeTokens,
  options: { readonly fill: boolean },
): readonly SvgElementNode[] {
  const nodes: SvgElementNode[] = [];
  const hasHalo = tokens.haloWidth > 0;
  const strokeDasharray = geometry.dashed ? FRAME_DASH_ARRAY : undefined;
  const effectiveFill = options.fill ? tokens.frameFill : 'none';
  const fillOpacity =
    options.fill && tokens.frameFill !== 'none' && tokens.fillOpacity < 1
      ? tokens.fillOpacity
      : undefined;

  if (hasHalo) {
    const haloStrokeWidth = Math.round((tokens.strokeWidth + tokens.haloWidth * 2) * 100) / 100;
    nodes.push(
      svgPath(CONTROL_MEASURE_FALLBACK_CROSSHAIR, {
        fill: 'none',
        stroke: tokens.haloColor,
        'stroke-width': haloStrokeWidth,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        'stroke-dasharray': strokeDasharray,
        'data-layer': 'control-measure-halo',
      }),
      svgPath(CONTROL_MEASURE_FALLBACK_DIAMOND, {
        fill: 'none',
        stroke: tokens.haloColor,
        'stroke-width': haloStrokeWidth,
        'stroke-linejoin': 'round',
        'stroke-dasharray': strokeDasharray,
      }),
    );
  }

  nodes.push(
    svgPath(CONTROL_MEASURE_FALLBACK_CROSSHAIR, {
      fill: 'none',
      stroke: tokens.frameStroke,
      'stroke-width': tokens.strokeWidth,
      'stroke-linecap': 'round',
      'stroke-dasharray': strokeDasharray,
    }),
    svgPath(CONTROL_MEASURE_FALLBACK_DIAMOND, {
      fill: effectiveFill,
      'fill-opacity': fillOpacity,
      stroke: tokens.frameStroke,
      'stroke-width': tokens.strokeWidth,
      'stroke-linejoin': 'round',
      'stroke-dasharray': strokeDasharray,
    }),
    svgCircle(100, 100, 4.5, {
      fill: tokens.iconColor,
      stroke: 'none',
    }),
  );

  return [
    svgGroup(
      {
        'data-layer': 'control-measure-fallback',
        'data-dimension': geometry.dimension,
        'data-identity': geometry.colorIdentity,
      },
      nodes,
    ),
  ];
}
