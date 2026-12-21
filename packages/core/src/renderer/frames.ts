import { type ParsedSidc, SIDC_STATUSES, type SidcSymbolSet } from '../sidc/index.js';
import { type SvgElementNode, svgCircle, svgGroup, svgPath, svgRect } from '../svg/index.js';
import type { AffiliationPaletteKey, ResolvedThemeTokens } from '../themes/index.js';
import { resolveFrameContour } from './contours.js';
import {
  type BoundingBox,
  type ConstructionOctagon,
  createConstructionOctagon,
  type FrameContour,
} from './geometry.js';

/** Battle dimension frame families across MIL-STD-2525D/E & APP-6D/E. */
export type BattleDimension =
  | 'air'
  | 'space'
  | 'land-unit'
  | 'land-equipment'
  | 'land-installation'
  | 'sea-surface'
  | 'sea-subsurface'
  | 'activity'
  | 'cyberspace'
  | 'control-measure';

/** Solid installation rectangle rendered atop Land Installations (`20`) frames. */
export interface InstallationBarRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Resolved frame geometry, attachment anchors, analytical contour, octagon, and exact bounds for a Tactical Symbol. */
export interface FrameGeometry {
  readonly dimension: BattleDimension;
  readonly shapeIdentity: AffiliationPaletteKey;
  readonly colorIdentity: AffiliationPaletteKey;
  readonly dashed: boolean;
  readonly fillPath: string;
  readonly strokePath: string;
  readonly isOpenFrame: boolean;
  /** `true` for unframed symbol sets (such as Point Control Measures `25`) that draw no enclosing affiliation Frame. */
  readonly isUnframed: boolean;
  readonly frameBBox: BoundingBox;
  readonly bbox: BoundingBox;
  readonly hqAttachX: number;
  readonly hqAttachY: number;
  readonly feintLeftX: number;
  readonly feintRightX: number;
  readonly feintBaseY: number;
  readonly installationBar?: InstallationBarRect;
  /** Solid MIL-STD-2525D/E top interior cap path emitted on Space (`05` / `06` / `50`) frames. */
  readonly spaceCapPath?: string;
  /** Solid MIL-STD-2525D/E top-corner interior tick bar paths emitted on Activities (`40`) frames. */
  readonly activityCornerPaths?: readonly [string, string];
  /** Exact analytical inner frame contour with anchors, chord queries, containment, and Sector 1/2 bounds. */
  readonly contour: FrameContour;
  /** Standardized 8-vertex MIL-STD Construction Octagon paired with this frame's Sector 1/2 bounds. */
  readonly octagon: ConstructionOctagon;
}

interface RawFrameSpec {
  readonly fillPath: string;
  readonly strokePath: string;
  readonly isOpenFrame: boolean;
  readonly isUnframed: boolean;
  readonly frameBBox: BoundingBox;
  readonly hqAttachX: number;
  readonly hqAttachY: number;
  readonly feintLeftX: number;
  readonly feintRightX: number;
  readonly feintBaseY: number;
  readonly spaceCapPath?: string;
  readonly activityCornerPaths?: readonly [string, string];
}

/** Standard SVG `stroke-dasharray` pattern for Planned/Anticipated/Suspect/Assumed/Pending frames & unframed graphics. */
export const FRAME_DASH_ARRAY = '10 6';

// --- Shared closed frame paths centered at (100, 100) ---

const LAND_FRIEND_RECT_PATH = 'M 28 52 H 172 V 148 H 28 Z';
const CIRCLE_PATH = 'M 44 100 A 56 56 0 1 1 156 100 A 56 56 0 1 1 44 100 Z';
const DIAMOND_PATH = 'M 100 32 L 168 100 L 100 168 L 32 100 Z';
const SQUARE_PATH = 'M 45 45 H 155 V 155 H 45 Z';
const QUATREFOIL_PATH =
  'M 64 64 A 36 30 0 0 1 136 64 A 30 36 0 0 1 136 136 A 36 30 0 0 1 64 136 A 30 36 0 0 1 64 64 Z';

// --- Air / Air Missile open-bottom arch paths ---

const AIR_FRIEND_STROKE = 'M 45 155 V 100 A 55 55 0 0 1 155 100 V 155';
const AIR_FRIEND_FILL = `${AIR_FRIEND_STROKE} Z`;

const AIR_HOSTILE_STROKE = 'M 45 155 V 90 L 100 40 L 155 90 V 155';
const AIR_HOSTILE_FILL = `${AIR_HOSTILE_STROKE} Z`;

const AIR_NEUTRAL_STROKE = 'M 45 155 V 45 H 155 V 155';
const AIR_NEUTRAL_FILL = `${AIR_NEUTRAL_STROKE} Z`;

const AIR_UNKNOWN_STROKE =
  'M 52 155 V 132 C 24 128 24 74 58 68 C 64 34 136 34 142 68 C 176 74 176 128 148 132 V 155';
const AIR_UNKNOWN_FILL = `${AIR_UNKNOWN_STROKE} Z`;

// --- Space (`05` / `06` / `50`) solid top interior cap paths (bottom edge y = 53) ---

const SPACE_FRIEND_CAP = 'M 71.43 53 A 55 55 0 0 1 128.57 53 Z';
const SPACE_HOSTILE_CAP = 'M 85.7 53 L 100 40 L 114.3 53 Z';
const SPACE_NEUTRAL_CAP = 'M 45 53 V 45 H 155 V 53 Z';
const SPACE_UNKNOWN_CAP = 'M 66.82 53 C 83.13 39 116.87 39 133.18 53 Z';

// --- Activities (`40`) solid top-corner interior tick bars (>= 5.0u clear of Sector 1 & Octagon) ---

const ACTIVITY_FRIEND_CORNERS: readonly [string, string] = [
  'M 28 52 H 44 V 62 H 28 Z',
  'M 156 52 H 172 V 62 H 156 Z',
];
const ACTIVITY_HOSTILE_CORNERS: readonly [string, string] = [
  'M 92 40 L 83 49 L 87 53 L 96 44 Z',
  'M 108 40 L 117 49 L 113 53 L 104 44 Z',
];
const ACTIVITY_NEUTRAL_CORNERS: readonly [string, string] = [
  'M 45 45 H 58 V 55 H 45 Z',
  'M 142 45 H 155 V 55 H 142 Z',
];
const ACTIVITY_UNKNOWN_CORNERS: readonly [string, string] = [
  'M 67.01 52 A 36 30 0 0 1 78.4 40 L 82 44 L 74 52 Z',
  'M 121.6 40 A 36 30 0 0 1 132.99 52 L 126 52 L 118 44 Z',
];

// --- Sea Subsurface open-top arch paths ---

const SUB_FRIEND_STROKE = 'M 45 45 V 100 A 55 55 0 0 0 155 100 V 45';
const SUB_FRIEND_FILL = `${SUB_FRIEND_STROKE} Z`;

const SUB_HOSTILE_STROKE = 'M 45 45 V 110 L 100 160 L 155 110 V 45';
const SUB_HOSTILE_FILL = `${SUB_HOSTILE_STROKE} Z`;

const SUB_NEUTRAL_STROKE = 'M 45 45 V 155 H 155 V 45';
const SUB_NEUTRAL_FILL = `${SUB_NEUTRAL_STROKE} Z`;

const SUB_UNKNOWN_STROKE =
  'M 52 45 V 68 C 24 72 24 126 58 132 C 64 166 136 166 142 132 C 176 126 176 72 148 68 V 45';
const SUB_UNKNOWN_FILL = `${SUB_UNKNOWN_STROKE} Z`;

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

function getSpaceCapPath(shape: AffiliationPaletteKey): string {
  switch (shape) {
    case 'friend':
      return SPACE_FRIEND_CAP;
    case 'hostile':
      return SPACE_HOSTILE_CAP;
    case 'neutral':
      return SPACE_NEUTRAL_CAP;
    case 'unknown':
      return SPACE_UNKNOWN_CAP;
  }
}

function getActivityCornerPaths(shape: AffiliationPaletteKey): readonly [string, string] {
  switch (shape) {
    case 'friend':
      return ACTIVITY_FRIEND_CORNERS;
    case 'hostile':
      return ACTIVITY_HOSTILE_CORNERS;
    case 'neutral':
      return ACTIVITY_NEUTRAL_CORNERS;
    case 'unknown':
      return ACTIVITY_UNKNOWN_CORNERS;
  }
}

function getRawFrameSpec(dimension: BattleDimension, shape: AffiliationPaletteKey): RawFrameSpec {
  if (dimension === 'control-measure') {
    return {
      fillPath: SQUARE_PATH,
      strokePath: SQUARE_PATH,
      isOpenFrame: false,
      isUnframed: true,
      frameBBox: { minX: 45, minY: 45, maxX: 155, maxY: 155 },
      hqAttachX: 45,
      hqAttachY: 155,
      feintLeftX: 45,
      feintRightX: 155,
      feintBaseY: 45,
    };
  }

  if (dimension === 'air' || dimension === 'space') {
    const spaceCapPath = dimension === 'space' ? getSpaceCapPath(shape) : undefined;
    switch (shape) {
      case 'friend':
        return {
          fillPath: AIR_FRIEND_FILL,
          strokePath: AIR_FRIEND_STROKE,
          isOpenFrame: true,
          isUnframed: false,
          frameBBox: { minX: 45, minY: 45, maxX: 155, maxY: 155 },
          hqAttachX: 45,
          hqAttachY: 155,
          feintLeftX: 52,
          feintRightX: 148,
          feintBaseY: 74,
          ...(spaceCapPath !== undefined ? { spaceCapPath } : {}),
        };
      case 'hostile':
        return {
          fillPath: AIR_HOSTILE_FILL,
          strokePath: AIR_HOSTILE_STROKE,
          isOpenFrame: true,
          isUnframed: false,
          frameBBox: { minX: 45, minY: 40, maxX: 155, maxY: 155 },
          hqAttachX: 45,
          hqAttachY: 155,
          feintLeftX: 45,
          feintRightX: 155,
          feintBaseY: 90,
          ...(spaceCapPath !== undefined ? { spaceCapPath } : {}),
        };
      case 'neutral':
        return {
          fillPath: AIR_NEUTRAL_FILL,
          strokePath: AIR_NEUTRAL_STROKE,
          isOpenFrame: true,
          isUnframed: false,
          frameBBox: { minX: 45, minY: 45, maxX: 155, maxY: 155 },
          hqAttachX: 45,
          hqAttachY: 155,
          feintLeftX: 45,
          feintRightX: 155,
          feintBaseY: 45,
          ...(spaceCapPath !== undefined ? { spaceCapPath } : {}),
        };
      case 'unknown':
        return {
          fillPath: AIR_UNKNOWN_FILL,
          strokePath: AIR_UNKNOWN_STROKE,
          isOpenFrame: true,
          isUnframed: false,
          frameBBox: { minX: 31, minY: 42, maxX: 169, maxY: 155 },
          hqAttachX: 52,
          hqAttachY: 155,
          feintLeftX: 50,
          feintRightX: 150,
          feintBaseY: 68,
          ...(spaceCapPath !== undefined ? { spaceCapPath } : {}),
        };
    }
  }

  if (dimension === 'sea-subsurface') {
    switch (shape) {
      case 'friend':
        return {
          fillPath: SUB_FRIEND_FILL,
          strokePath: SUB_FRIEND_STROKE,
          isOpenFrame: true,
          isUnframed: false,
          frameBBox: { minX: 45, minY: 45, maxX: 155, maxY: 155 },
          hqAttachX: 45,
          hqAttachY: 100,
          feintLeftX: 45,
          feintRightX: 155,
          feintBaseY: 45,
        };
      case 'hostile':
        return {
          fillPath: SUB_HOSTILE_FILL,
          strokePath: SUB_HOSTILE_STROKE,
          isOpenFrame: true,
          isUnframed: false,
          frameBBox: { minX: 45, minY: 45, maxX: 155, maxY: 160 },
          hqAttachX: 45,
          hqAttachY: 110,
          feintLeftX: 45,
          feintRightX: 155,
          feintBaseY: 45,
        };
      case 'neutral':
        return {
          fillPath: SUB_NEUTRAL_FILL,
          strokePath: SUB_NEUTRAL_STROKE,
          isOpenFrame: true,
          isUnframed: false,
          frameBBox: { minX: 45, minY: 45, maxX: 155, maxY: 155 },
          hqAttachX: 45,
          hqAttachY: 155,
          feintLeftX: 45,
          feintRightX: 155,
          feintBaseY: 45,
        };
      case 'unknown':
        return {
          fillPath: SUB_UNKNOWN_FILL,
          strokePath: SUB_UNKNOWN_STROKE,
          isOpenFrame: true,
          isUnframed: false,
          frameBBox: { minX: 31, minY: 45, maxX: 169, maxY: 158 },
          hqAttachX: 52,
          hqAttachY: 132,
          feintLeftX: 52,
          feintRightX: 148,
          feintBaseY: 45,
        };
    }
  }

  // Closed frames: Land Unit, Land Equipment, Land Installation, Sea Surface, Activities, Cyberspace.
  const activityCornerPaths = dimension === 'activity' ? getActivityCornerPaths(shape) : undefined;
  switch (shape) {
    case 'friend':
      if (dimension === 'land-equipment' || dimension === 'sea-surface') {
        return {
          fillPath: CIRCLE_PATH,
          strokePath: CIRCLE_PATH,
          isOpenFrame: false,
          isUnframed: false,
          frameBBox: { minX: 44, minY: 44, maxX: 156, maxY: 156 },
          hqAttachX: 44,
          hqAttachY: 100,
          feintLeftX: 52,
          feintRightX: 148,
          feintBaseY: 71,
        };
      }
      return {
        fillPath: LAND_FRIEND_RECT_PATH,
        strokePath: LAND_FRIEND_RECT_PATH,
        isOpenFrame: false,
        isUnframed: false,
        frameBBox: { minX: 28, minY: 52, maxX: 172, maxY: 148 },
        hqAttachX: 28,
        hqAttachY: 148,
        feintLeftX: 28,
        feintRightX: 172,
        feintBaseY: 52,
        ...(activityCornerPaths !== undefined ? { activityCornerPaths } : {}),
      };
    case 'hostile':
      return {
        fillPath: DIAMOND_PATH,
        strokePath: DIAMOND_PATH,
        isOpenFrame: false,
        isUnframed: false,
        frameBBox: { minX: 32, minY: 32, maxX: 168, maxY: 168 },
        hqAttachX: 32,
        hqAttachY: 100,
        feintLeftX: 48,
        feintRightX: 152,
        feintBaseY: 84,
        ...(activityCornerPaths !== undefined ? { activityCornerPaths } : {}),
      };
    case 'neutral':
      return {
        fillPath: SQUARE_PATH,
        strokePath: SQUARE_PATH,
        isOpenFrame: false,
        isUnframed: false,
        frameBBox: { minX: 45, minY: 45, maxX: 155, maxY: 155 },
        hqAttachX: 45,
        hqAttachY: 155,
        feintLeftX: 45,
        feintRightX: 155,
        feintBaseY: 45,
        ...(activityCornerPaths !== undefined ? { activityCornerPaths } : {}),
      };
    case 'unknown':
      return {
        fillPath: QUATREFOIL_PATH,
        strokePath: QUATREFOIL_PATH,
        isOpenFrame: false,
        isUnframed: false,
        frameBBox: { minX: 34, minY: 34, maxX: 166, maxY: 166 },
        hqAttachX: 34,
        hqAttachY: 100,
        feintLeftX: 50,
        feintRightX: 150,
        feintBaseY: 64,
        ...(activityCornerPaths !== undefined ? { activityCornerPaths } : {}),
      };
  }
}

function getInstallationBar(
  shape: AffiliationPaletteKey,
  frameBBox: BoundingBox,
): InstallationBarRect {
  const height = 12;
  switch (shape) {
    case 'friend':
    case 'neutral':
      return { x: 78, y: frameBBox.minY - height, width: 44, height };
    case 'hostile':
      return { x: 80, y: frameBBox.minY - height + 2, width: 40, height };
    case 'unknown':
      return { x: 80, y: frameBBox.minY - height + 2, width: 40, height };
  }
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
  const raw = getRawFrameSpec(dimension, shapeIdentity);
  const contour = resolveFrameContour(dimension, shapeIdentity);
  const octagon = createConstructionOctagon(contour.sector1Bounds, contour.sector2Bounds);

  if (dimension === 'land-installation') {
    const installationBar = getInstallationBar(shapeIdentity, raw.frameBBox);
    return {
      dimension,
      shapeIdentity,
      colorIdentity,
      dashed,
      ...raw,
      installationBar,
      contour,
      octagon,
      bbox: {
        minX: Math.min(raw.frameBBox.minX, installationBar.x),
        minY: Math.min(raw.frameBBox.minY, installationBar.y),
        maxX: Math.max(raw.frameBBox.maxX, installationBar.x + installationBar.width),
        maxY: raw.frameBBox.maxY,
      },
    };
  }

  return {
    dimension,
    shapeIdentity,
    colorIdentity,
    dashed,
    ...raw,
    contour,
    octagon,
    bbox: raw.frameBBox,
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
