import { formatSvgNumber } from '../svg/index.js';
import type { AffiliationPaletteKey } from '../themes/index.js';
import {
  BASE_CENTER_X,
  BASE_CENTER_Y,
  type BoundingBox,
  type ConstructionOctagon,
  createConstructionOctagon,
  createSafeZoneRegion,
  type FrameContour,
  type Point2D,
  type SafeZoneRegion,
  SECTOR1_FALLBACK_BOUNDS,
  SECTOR2_FALLBACK_BOUNDS,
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

/**
 * Single-source geometric specification emitted by each parametric shape family,
 * combining SVG paths, bounding boxes, attachment anchors, auxiliary frame marks,
 * analytical inner contour, and Construction Octagon.
 */
export interface ParametricFrameSpec {
  readonly fillPath: string;
  readonly strokePath: string;
  readonly isOpenFrame: boolean;
  readonly isUnframed: boolean;
  readonly frameBBox: BoundingBox;
  readonly bbox: BoundingBox;
  readonly hqAttachX: number;
  readonly hqAttachY: number;
  readonly feintLeftX: number;
  readonly feintRightX: number;
  readonly feintBaseY: number;
  readonly installationBar?: InstallationBarRect;
  readonly spaceCapPath?: string;
  readonly activityCornerPaths?: readonly [string, string];
  readonly contour: FrameContour;
  readonly octagon: ConstructionOctagon;
}

// --- Canonical parametric frame constants (single source of truth) ---

const EPS = 1e-9;
const INV_PHI = (Math.sqrt(5) - 1) / 2;
const SECTOR1_MIN_Y = 58;
const SECTOR1_MAX_Y = 68;
const SECTOR2_MIN_Y = 132;
const SECTOR2_MAX_Y = 142;
const SECTOR_INSET = 5;
const SECTOR_CAP_MIN_X = 64;
const SECTOR_CAP_MAX_X = 136;

/** Bottom edge of the solid MIL-STD-2525D/E Space interior top cap (`5.0u` above Sector 1 `y = 58`). */
export const SPACE_CAP_Y = 53 as const;

interface RectParams {
  readonly minX: number;
  readonly minY: number;
  readonly maxX: number;
  readonly maxY: number;
}

interface CircleParams {
  readonly radius: number;
  readonly feintHalfSpan: number;
  readonly feintBaseY: number;
}

interface DiamondParams {
  readonly halfExtent: number;
  readonly feintHalfSpan: number;
}

interface QuatrefoilParams {
  readonly coreHalf: number;
  readonly lobeOut: number;
  readonly feintHalfSpan: number;
}

interface ArchFriendParams {
  readonly radius: number;
  readonly bottomY: number;
  readonly feintHalfSpan: number;
  readonly feintBaseY: number;
}

interface ArchHostileParams {
  readonly halfWidth: number;
  readonly apexY: number;
  readonly shoulderY: number;
  readonly bottomY: number;
}

interface CubicBezier2D {
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly x3: number;
  readonly y3: number;
}

interface ArchUnknownParams {
  readonly wallX: number;
  readonly bottomY: number;
  readonly feintHalfSpan: number;
  readonly leftBezier: CubicBezier2D;
  readonly topBezier: CubicBezier2D;
}

const LAND_RECT_PARAMS: RectParams = { minX: 28, minY: 52, maxX: 172, maxY: 148 };
const SQUARE_PARAMS: RectParams = { minX: 45, minY: 45, maxX: 155, maxY: 155 };
const CIRCLE_PARAMS: CircleParams = { radius: 56, feintHalfSpan: 48, feintBaseY: 71 };
const DIAMOND_PARAMS: DiamondParams = { halfExtent: 68, feintHalfSpan: 52 };
const QUATREFOIL_PARAMS: QuatrefoilParams = { coreHalf: 36, lobeOut: 30, feintHalfSpan: 50 };

const ARCH_FRIEND_PARAMS: ArchFriendParams = {
  radius: 55,
  bottomY: 155,
  feintHalfSpan: 48,
  feintBaseY: 74,
};

const ARCH_HOSTILE_PARAMS: ArchHostileParams = {
  halfWidth: 55,
  apexY: 40,
  shoulderY: 90,
  bottomY: 155,
};

const ARCH_UNKNOWN_PARAMS: ArchUnknownParams = {
  wallX: 52,
  bottomY: 155,
  feintHalfSpan: 50,
  leftBezier: {
    x0: 52,
    y0: 132,
    x1: 24,
    y1: 128,
    x2: 24,
    y2: 74,
    x3: 58,
    y3: 68,
  },
  topBezier: {
    x0: 58,
    y0: 68,
    x1: 64,
    y1: 34,
    x2: 136,
    y2: 34,
    x3: 142,
    y3: 68,
  },
};

const ACTIVITY_RECT_CORNER = { width: 16, height: 10 } as const;
const ACTIVITY_SQUARE_CORNER = { width: 13, height: 10 } as const;
const ACTIVITY_DIAMOND_CORNER = { startOffset: 8, length: 9, inset: 4 } as const;
const ACTIVITY_QUATREFOIL_CORNER = {
  yTop: 40,
  yBot: 52,
  topInnerHalfX: 18,
  botInnerHalfX: 26,
  topInnerY: 44,
} as const;

const INSTALLATION_BAR_HEIGHT = 12;

// --- Shared analytical curve & contour math helpers ---

function mirrorX(x: number): number {
  return 2 * BASE_CENTER_X - x;
}

function mirrorY(y: number): number {
  return 2 * BASE_CENTER_Y - y;
}

function assertValidInset(inset: number): void {
  if (typeof inset !== 'number' || !Number.isFinite(inset) || inset < 0) {
    throw new RangeError(`Invalid inset ${String(inset)}: expected a finite number >= 0.`);
  }
}

function evalCubicCoord(c0: number, c1: number, c2: number, c3: number, t: number): number {
  const mt = 1 - t;
  return mt * mt * mt * c0 + 3 * mt * mt * t * c1 + 3 * mt * t * t * c2 + t * t * t * c3;
}

/**
 * Solves `evalCubicCoord(c0, c1, c2, c3, t) = target` on a strictly monotonic interval `[tLo, tHi]`.
 */
function solveMonotonicCubic(
  c0: number,
  c1: number,
  c2: number,
  c3: number,
  target: number,
  tLo: number,
  tHi: number,
): number {
  let lo = tLo;
  let hi = tHi;
  const vLo = evalCubicCoord(c0, c1, c2, c3, lo);
  const vHi = evalCubicCoord(c0, c1, c2, c3, hi);
  const increasing = vHi >= vLo;

  for (let i = 0; i < 56; i += 1) {
    const mid = (lo + hi) * 0.5;
    const vMid = evalCubicCoord(c0, c1, c2, c3, mid);
    if (increasing ? vMid < target : vMid > target) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return (lo + hi) * 0.5;
}

/** Finds the interior minimum-coordinate parameter `t ∈ (0, 1)` of a 1D cubic Bezier curve. */
function findCubicMinT(c0: number, c1: number, c2: number, c3: number): number {
  const a = -c0 + 3 * c1 - 3 * c2 + c3;
  const b = c0 - 2 * c1 + c2;
  const c = c1 - c0;
  const candidates = [0, 1];
  if (Math.abs(a) < 1e-12) {
    if (Math.abs(b) > 1e-12) {
      const t = -c / (2 * b);
      if (t > 0 && t < 1) candidates.push(t);
    }
  } else {
    const disc = b * b - a * c;
    if (disc >= 0) {
      const sqrtDisc = Math.sqrt(disc);
      for (const t of [(-b + sqrtDisc) / a, (-b - sqrtDisc) / a]) {
        if (t > 0 && t < 1) candidates.push(t);
      }
    }
  }
  let bestT = 0;
  let bestVal = evalCubicCoord(c0, c1, c2, c3, 0);
  for (const t of candidates) {
    const val = evalCubicCoord(c0, c1, c2, c3, t);
    if (val < bestVal) {
      bestVal = val;
      bestT = t;
    }
  }
  return bestT;
}

function splitCubicBezier(
  curve: CubicBezier2D,
  t: number,
): { readonly left: CubicBezier2D; readonly right: CubicBezier2D } {
  const lerp = (a: number, b: number): number => a + (b - a) * t;
  const q0x = lerp(curve.x0, curve.x1);
  const q0y = lerp(curve.y0, curve.y1);
  const q1x = lerp(curve.x1, curve.x2);
  const q1y = lerp(curve.y1, curve.y2);
  const q2x = lerp(curve.x2, curve.x3);
  const q2y = lerp(curve.y2, curve.y3);
  const r0x = lerp(q0x, q1x);
  const r0y = lerp(q0y, q1y);
  const r1x = lerp(q1x, q2x);
  const r1y = lerp(q1y, q2y);
  const sx = lerp(r0x, r1x);
  const sy = lerp(r0y, r1y);

  return {
    left: { x0: curve.x0, y0: curve.y0, x1: q0x, y1: q0y, x2: r0x, y2: r0y, x3: sx, y3: sy },
    right: { x0: sx, y0: sy, x1: r1x, y1: r1y, x2: q2x, y2: q2y, x3: curve.x3, y3: curve.y3 },
  };
}

function sliceCubicBezier(curve: CubicBezier2D, tStart: number, tEnd: number): CubicBezier2D {
  const right = splitCubicBezier(curve, tStart).right;
  const u = (tEnd - tStart) / (1 - tStart);
  return splitCubicBezier(right, u).left;
}

function distanceToSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): number {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  if (lenSq === 0) {
    return Math.hypot(px - ax, py - ay);
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / lenSq));
  return Math.hypot(px - (ax + t * abx), py - (ay + t * aby));
}

function minimizeUnivariate1D(
  fn: (t: number) => number,
  aStart: number,
  bStart: number,
  iterations = 48,
): number {
  let a = aStart;
  let b = bStart;
  let c = b - (b - a) * INV_PHI;
  let d = a + (b - a) * INV_PHI;
  let fc = fn(c);
  let fd = fn(d);
  for (let i = 0; i < iterations; i += 1) {
    if (fc < fd) {
      b = d;
      d = c;
      fd = fc;
      c = b - (b - a) * INV_PHI;
      fc = fn(c);
    } else {
      a = c;
      c = d;
      fc = fd;
      d = a + (b - a) * INV_PHI;
      fd = fn(d);
    }
  }
  return fn((a + b) * 0.5);
}

function minDistanceToParametricCurve(
  distSqAt: (t: number) => number,
  tMin: number,
  tMax: number,
  samples = 24,
): number {
  const vals = new Float64Array(samples + 1);
  for (let i = 0; i <= samples; i += 1) {
    const t = tMin + ((tMax - tMin) * i) / samples;
    vals[i] = distSqAt(t);
  }

  let bestSq = Number.POSITIVE_INFINITY;
  for (let i = 0; i <= samples; i += 1) {
    const cur = vals[i] ?? Number.POSITIVE_INFINITY;
    const prev = i > 0 ? (vals[i - 1] ?? Number.POSITIVE_INFINITY) : Number.POSITIVE_INFINITY;
    const next = i < samples ? (vals[i + 1] ?? Number.POSITIVE_INFINITY) : Number.POSITIVE_INFINITY;
    if (cur <= prev && cur <= next) {
      const a = tMin + ((tMax - tMin) * Math.max(0, i - 1)) / samples;
      const b = tMin + ((tMax - tMin) * Math.min(samples, i + 1)) / samples;
      const refined = minimizeUnivariate1D(distSqAt, a, b);
      if (refined < bestSq) {
        bestSq = refined;
      }
    }
  }
  return Math.sqrt(Math.max(0, bestSq));
}

function distanceToQuarterEllipse(
  px: number,
  py: number,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
): number {
  return minDistanceToParametricCurve(
    (t) => {
      const ex = cx + rx * Math.cos(t);
      const ey = cy + ry * Math.sin(t);
      const dx = px - ex;
      const dy = py - ey;
      return dx * dx + dy * dy;
    },
    0,
    Math.PI * 0.5,
  );
}

function distanceToCubicBezier(
  px: number,
  py: number,
  curve: CubicBezier2D,
  tMin: number,
  tMax: number,
): number {
  return minDistanceToParametricCurve(
    (t) => {
      const ex = evalCubicCoord(curve.x0, curve.x1, curve.x2, curve.x3, t);
      const ey = evalCubicCoord(curve.y0, curve.y1, curve.y2, curve.y3, t);
      const dx = px - ex;
      const dy = py - ey;
      return dx * dx + dy * dy;
    },
    tMin,
    tMax,
  );
}

function computeSectorBounds(
  xSpan: (y: number, inset?: number) => readonly [number, number] | null,
  minY: number,
  maxY: number,
  fallback: SafeZoneRegion,
): SafeZoneRegion {
  let minX = SECTOR_CAP_MIN_X;
  let maxX = SECTOR_CAP_MAX_X;
  const steps = 10;
  for (let i = 0; i <= steps; i += 1) {
    const y = minY + ((maxY - minY) * i) / steps;
    const span = xSpan(y, SECTOR_INSET);
    if (span === null) {
      return fallback;
    }
    if (span[0] > minX) minX = span[0];
    if (span[1] < maxX) maxX = span[1];
  }
  if (minX >= maxX) {
    return fallback;
  }
  return createSafeZoneRegion(minX, minY, maxX, maxY);
}

interface ContourAnchors {
  readonly nw: Point2D;
  readonly ne: Point2D;
  readonly se: Point2D;
  readonly sw: Point2D;
  readonly top: Point2D;
  readonly bottom: Point2D;
  readonly left: Point2D;
  readonly right: Point2D;
}

function finalizeContour(
  anchors: ContourAnchors,
  xSpan: (y: number, inset?: number) => readonly [number, number] | null,
  ySpan: (x: number, inset?: number) => readonly [number, number] | null,
  containsPoint: (x: number, y: number, inset?: number) => boolean,
): FrameContour {
  const sector1Bounds = computeSectorBounds(
    xSpan,
    SECTOR1_MIN_Y,
    SECTOR1_MAX_Y,
    SECTOR1_FALLBACK_BOUNDS,
  );
  const sector2Bounds = computeSectorBounds(
    xSpan,
    SECTOR2_MIN_Y,
    SECTOR2_MAX_Y,
    SECTOR2_FALLBACK_BOUNDS,
  );
  return {
    ...anchors,
    xSpan,
    ySpan,
    containsPoint,
    sector1Bounds,
    sector2Bounds,
  };
}

function createSymmetricDistanceContour(
  anchors: ContourAnchors,
  xSpanZero: (y: number) => readonly [number, number] | null,
  ySpanZero: (x: number) => readonly [number, number] | null,
  boundaryDistance: (x: number, y: number) => number,
): FrameContour {
  const containsPoint = (x: number, y: number, inset = 0): boolean => {
    assertValidInset(inset);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
    const span = xSpanZero(y);
    if (span === null || x < span[0] - EPS || x > span[1] + EPS) return false;
    if (inset === 0) return true;
    return boundaryDistance(x, y) >= inset - EPS;
  };

  const xSpan = (y: number, inset = 0): readonly [number, number] | null => {
    assertValidInset(inset);
    if (!Number.isFinite(y)) return null;
    const zeroSpan = xSpanZero(y);
    if (zeroSpan === null) return null;
    if (inset === 0) return zeroSpan;
    if (boundaryDistance(BASE_CENTER_X, y) < inset - EPS) return null;

    let lo = 0;
    let hi = zeroSpan[1] - BASE_CENTER_X;
    for (let i = 0; i < 52; i += 1) {
      const mid = (lo + hi) * 0.5;
      if (boundaryDistance(BASE_CENTER_X + mid, y) >= inset) {
        lo = mid;
      } else {
        hi = mid;
      }
    }
    return [BASE_CENTER_X - lo, BASE_CENTER_X + lo];
  };

  const ySpan = (x: number, inset = 0): readonly [number, number] | null => {
    assertValidInset(inset);
    if (!Number.isFinite(x)) return null;
    const zeroSpan = ySpanZero(x);
    if (zeroSpan === null) return null;
    if (inset === 0) return zeroSpan;

    const [y0Min, y0Max] = zeroSpan;
    const samples = 32;
    let bestY = (y0Min + y0Max) * 0.5;
    let bestDist = -1;
    let bestIndex = 0;
    for (let i = 0; i <= samples; i += 1) {
      const y = y0Min + ((y0Max - y0Min) * i) / samples;
      const dist = boundaryDistance(x, y);
      if (dist > bestDist) {
        bestDist = dist;
        bestY = y;
        bestIndex = i;
      }
    }

    let a = y0Min + ((y0Max - y0Min) * Math.max(0, bestIndex - 1)) / samples;
    let b = y0Min + ((y0Max - y0Min) * Math.min(samples, bestIndex + 1)) / samples;
    let c = b - (b - a) * INV_PHI;
    let d = a + (b - a) * INV_PHI;
    let fc = boundaryDistance(x, c);
    let fd = boundaryDistance(x, d);
    for (let i = 0; i < 28; i += 1) {
      if (fc > fd) {
        b = d;
        d = c;
        fd = fc;
        c = b - (b - a) * INV_PHI;
        fc = boundaryDistance(x, c);
      } else {
        a = c;
        c = d;
        fc = fd;
        d = a + (b - a) * INV_PHI;
        fd = boundaryDistance(x, d);
      }
    }
    const refinedY = (a + b) * 0.5;
    const refinedDist = boundaryDistance(x, refinedY);
    if (refinedDist > bestDist) {
      bestDist = refinedDist;
      bestY = refinedY;
    }

    if (bestDist < inset - EPS) return null;

    let loMin = y0Min;
    let hiMin = bestY;
    for (let i = 0; i < 52; i += 1) {
      const mid = (loMin + hiMin) * 0.5;
      if (boundaryDistance(x, mid) >= inset) {
        hiMin = mid;
      } else {
        loMin = mid;
      }
    }

    let loMax = bestY;
    let hiMax = y0Max;
    for (let i = 0; i < 52; i += 1) {
      const mid = (loMax + hiMax) * 0.5;
      if (boundaryDistance(x, mid) >= inset) {
        loMax = mid;
      } else {
        hiMax = mid;
      }
    }

    return [hiMin, loMax];
  };

  return finalizeContour(anchors, xSpan, ySpan, containsPoint);
}

function mirrorContourVertically(source: FrameContour): FrameContour {
  const mirrorPoint = (pt: Point2D): Point2D => ({
    x: pt.x,
    y: mirrorY(pt.y),
  });

  const mirrorRegion = (region: SafeZoneRegion): SafeZoneRegion =>
    createSafeZoneRegion(region.minX, mirrorY(region.maxY), region.maxX, mirrorY(region.minY));

  return {
    nw: mirrorPoint(source.sw),
    ne: mirrorPoint(source.se),
    se: mirrorPoint(source.ne),
    sw: mirrorPoint(source.nw),
    top: mirrorPoint(source.bottom),
    bottom: mirrorPoint(source.top),
    left: mirrorPoint(source.left),
    right: mirrorPoint(source.right),
    xSpan(y: number, inset = 0): readonly [number, number] | null {
      return source.xSpan(mirrorY(y), inset);
    },
    ySpan(x: number, inset = 0): readonly [number, number] | null {
      const span = source.ySpan(x, inset);
      return span === null ? null : [mirrorY(span[1]), mirrorY(span[0])];
    },
    containsPoint(x: number, y: number, inset = 0): boolean {
      return source.containsPoint(x, mirrorY(y), inset);
    },
    sector1Bounds: mirrorRegion(source.sector2Bounds),
    sector2Bounds: mirrorRegion(source.sector1Bounds),
  };
}

function createConvexCappedContour(base: FrameContour, capY: number): FrameContour {
  const xSpan = (y: number, inset = 0): readonly [number, number] | null => {
    assertValidInset(inset);
    if (!Number.isFinite(y) || y < capY + inset - EPS) return null;
    return base.xSpan(y, inset);
  };

  const ySpan = (x: number, inset = 0): readonly [number, number] | null => {
    assertValidInset(inset);
    if (!Number.isFinite(x)) return null;
    const span = base.ySpan(x, inset);
    if (span === null) return null;
    const yMin = Math.max(span[0], capY + inset);
    if (yMin > span[1] + EPS) return null;
    return [yMin, Math.max(yMin, span[1])];
  };

  const containsPoint = (x: number, y: number, inset = 0): boolean => {
    assertValidInset(inset);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
    if (y < capY + inset - EPS) return false;
    return base.containsPoint(x, y, inset);
  };

  return finalizeContour(
    {
      nw: base.nw,
      ne: base.ne,
      se: base.se,
      sw: base.sw,
      top: { x: BASE_CENTER_X, y: capY },
      bottom: base.bottom,
      left: base.left,
      right: base.right,
    },
    xSpan,
    ySpan,
    containsPoint,
  );
}

function createSpecWithContour(
  base: Omit<ParametricFrameSpec, 'bbox' | 'contour' | 'octagon'>,
  contour: FrameContour,
): ParametricFrameSpec {
  return {
    ...base,
    bbox: base.frameBBox,
    contour,
    octagon: createConstructionOctagon(contour.sector1Bounds, contour.sector2Bounds),
  };
}

function withSpaceCap(
  airSpec: ParametricFrameSpec,
  spaceCapPath: string,
  contour: FrameContour,
): ParametricFrameSpec {
  return {
    ...airSpec,
    spaceCapPath,
    contour,
    octagon: createConstructionOctagon(contour.sector1Bounds, contour.sector2Bounds),
  };
}

function mirrorOpenArchSpec(
  airSpec: ParametricFrameSpec,
  strokePath: string,
  anchors: {
    readonly hqAttachX: number;
    readonly hqAttachY: number;
    readonly feintLeftX: number;
    readonly feintRightX: number;
    readonly feintBaseY: number;
  },
): ParametricFrameSpec {
  return createSpecWithContour(
    {
      fillPath: `${strokePath} Z`,
      strokePath,
      isOpenFrame: true,
      isUnframed: false,
      frameBBox: {
        minX: airSpec.frameBBox.minX,
        minY: mirrorY(airSpec.frameBBox.maxY),
        maxX: airSpec.frameBBox.maxX,
        maxY: mirrorY(airSpec.frameBBox.minY),
      },
      ...anchors,
    },
    mirrorContourVertically(airSpec.contour),
  );
}

// --- Parametric shape family builders (emit SVG path + bbox + anchors + analytical contour) ---

function createRectContour(minX: number, minY: number, maxX: number, maxY: number): FrameContour {
  const xSpan = (y: number, inset = 0): readonly [number, number] | null => {
    assertValidInset(inset);
    if (!Number.isFinite(y)) return null;
    const xLo = minX + inset;
    const xHi = maxX - inset;
    const yLo = minY + inset;
    const yHi = maxY - inset;
    if (xLo > xHi + EPS || y < yLo - EPS || y > yHi + EPS) {
      return null;
    }
    const clampedLo = xLo > xHi ? (xLo + xHi) * 0.5 : xLo;
    const clampedHi = xLo > xHi ? clampedLo : xHi;
    return [clampedLo, clampedHi];
  };

  const ySpan = (x: number, inset = 0): readonly [number, number] | null => {
    assertValidInset(inset);
    if (!Number.isFinite(x)) return null;
    const xLo = minX + inset;
    const xHi = maxX - inset;
    const yLo = minY + inset;
    const yHi = maxY - inset;
    if (yLo > yHi + EPS || x < xLo - EPS || x > xHi + EPS) {
      return null;
    }
    const clampedLo = yLo > yHi ? (yLo + yHi) * 0.5 : yLo;
    const clampedHi = yLo > yHi ? clampedLo : yHi;
    return [clampedLo, clampedHi];
  };

  const containsPoint = (x: number, y: number, inset = 0): boolean => {
    assertValidInset(inset);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
    return (
      x >= minX + inset - EPS &&
      x <= maxX - inset + EPS &&
      y >= minY + inset - EPS &&
      y <= maxY - inset + EPS &&
      minX + inset <= maxX - inset + EPS &&
      minY + inset <= maxY - inset + EPS
    );
  };

  return finalizeContour(
    {
      nw: { x: minX, y: minY },
      ne: { x: maxX, y: minY },
      se: { x: maxX, y: maxY },
      sw: { x: minX, y: maxY },
      top: { x: BASE_CENTER_X, y: minY },
      bottom: { x: BASE_CENTER_X, y: maxY },
      left: { x: minX, y: BASE_CENTER_Y },
      right: { x: maxX, y: BASE_CENTER_Y },
    },
    xSpan,
    ySpan,
    containsPoint,
  );
}

function buildRectFrameSpec(params: RectParams): ParametricFrameSpec {
  const { minX, minY, maxX, maxY } = params;
  const path = `M ${minX} ${minY} H ${maxX} V ${maxY} H ${minX} Z`;
  return createSpecWithContour(
    {
      fillPath: path,
      strokePath: path,
      isOpenFrame: false,
      isUnframed: false,
      frameBBox: { minX, minY, maxX, maxY },
      hqAttachX: minX,
      hqAttachY: maxY,
      feintLeftX: minX,
      feintRightX: maxX,
      feintBaseY: minY,
    },
    createRectContour(minX, minY, maxX, maxY),
  );
}

function buildRectActivityCorners(
  params: RectParams,
  corner: { readonly width: number; readonly height: number },
): readonly [string, string] {
  const { minX, minY, maxX } = params;
  const yBot = minY + corner.height;
  return [
    `M ${minX} ${minY} H ${minX + corner.width} V ${yBot} H ${minX} Z`,
    `M ${maxX - corner.width} ${minY} H ${maxX} V ${yBot} H ${maxX - corner.width} Z`,
  ];
}

function buildCircleFrameSpec(params: CircleParams): ParametricFrameSpec {
  const { radius, feintHalfSpan, feintBaseY } = params;
  const minX = BASE_CENTER_X - radius;
  const maxX = BASE_CENTER_X + radius;
  const minY = BASE_CENTER_Y - radius;
  const maxY = BASE_CENTER_Y + radius;
  const path = `M ${minX} ${BASE_CENTER_Y} A ${radius} ${radius} 0 1 1 ${maxX} ${BASE_CENTER_Y} A ${radius} ${radius} 0 1 1 ${minX} ${BASE_CENTER_Y} Z`;
  const frameBBox: BoundingBox = { minX, minY, maxX, maxY };
  const diag = radius / Math.SQRT2;

  const xSpan = (y: number, inset = 0): readonly [number, number] | null => {
    assertValidInset(inset);
    if (!Number.isFinite(y)) return null;
    const r = radius - inset;
    const dy = Math.abs(y - BASE_CENTER_Y);
    if (r < -EPS || dy > r + EPS) return null;
    const rClamped = Math.max(0, r);
    const dx = Math.sqrt(Math.max(0, rClamped * rClamped - dy * dy));
    return [BASE_CENTER_X - dx, BASE_CENTER_X + dx];
  };

  const ySpan = (x: number, inset = 0): readonly [number, number] | null => {
    assertValidInset(inset);
    if (!Number.isFinite(x)) return null;
    const r = radius - inset;
    const dx = Math.abs(x - BASE_CENTER_X);
    if (r < -EPS || dx > r + EPS) return null;
    const rClamped = Math.max(0, r);
    const dy = Math.sqrt(Math.max(0, rClamped * rClamped - dx * dx));
    return [BASE_CENTER_Y - dy, BASE_CENTER_Y + dy];
  };

  const containsPoint = (x: number, y: number, inset = 0): boolean => {
    assertValidInset(inset);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
    const r = radius - inset;
    return r >= -EPS && Math.hypot(x - BASE_CENTER_X, y - BASE_CENTER_Y) <= r + EPS;
  };

  const contour = finalizeContour(
    {
      nw: { x: BASE_CENTER_X - diag, y: BASE_CENTER_Y - diag },
      ne: { x: BASE_CENTER_X + diag, y: BASE_CENTER_Y - diag },
      se: { x: BASE_CENTER_X + diag, y: BASE_CENTER_Y + diag },
      sw: { x: BASE_CENTER_X - diag, y: BASE_CENTER_Y + diag },
      top: { x: BASE_CENTER_X, y: minY },
      bottom: { x: BASE_CENTER_X, y: maxY },
      left: { x: minX, y: BASE_CENTER_Y },
      right: { x: maxX, y: BASE_CENTER_Y },
    },
    xSpan,
    ySpan,
    containsPoint,
  );
  return createSpecWithContour(
    {
      fillPath: path,
      strokePath: path,
      isOpenFrame: false,
      isUnframed: false,
      frameBBox,
      hqAttachX: minX,
      hqAttachY: BASE_CENTER_Y,
      feintLeftX: BASE_CENTER_X - feintHalfSpan,
      feintRightX: BASE_CENTER_X + feintHalfSpan,
      feintBaseY,
    },
    contour,
  );
}

function buildDiamondFrameSpec(params: DiamondParams): ParametricFrameSpec {
  const { halfExtent, feintHalfSpan } = params;
  const minX = BASE_CENTER_X - halfExtent;
  const maxX = BASE_CENTER_X + halfExtent;
  const minY = BASE_CENTER_Y - halfExtent;
  const maxY = BASE_CENTER_Y + halfExtent;
  const path = `M ${BASE_CENTER_X} ${minY} L ${maxX} ${BASE_CENTER_Y} L ${BASE_CENTER_X} ${maxY} L ${minX} ${BASE_CENTER_Y} Z`;
  const frameBBox: BoundingBox = { minX, minY, maxX, maxY };
  const halfDiag = halfExtent * 0.5;

  const xSpan = (y: number, inset = 0): readonly [number, number] | null => {
    assertValidInset(inset);
    if (!Number.isFinite(y)) return null;
    const effectiveR = halfExtent - inset * Math.SQRT2;
    const dy = Math.abs(y - BASE_CENTER_Y);
    if (effectiveR < -EPS || dy > effectiveR + EPS) return null;
    const dx = Math.max(0, effectiveR - dy);
    return [BASE_CENTER_X - dx, BASE_CENTER_X + dx];
  };

  const ySpan = (x: number, inset = 0): readonly [number, number] | null => {
    assertValidInset(inset);
    if (!Number.isFinite(x)) return null;
    const effectiveR = halfExtent - inset * Math.SQRT2;
    const dx = Math.abs(x - BASE_CENTER_X);
    if (effectiveR < -EPS || dx > effectiveR + EPS) return null;
    const dy = Math.max(0, effectiveR - dx);
    return [BASE_CENTER_Y - dy, BASE_CENTER_Y + dy];
  };

  const containsPoint = (x: number, y: number, inset = 0): boolean => {
    assertValidInset(inset);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
    const effectiveR = halfExtent - inset * Math.SQRT2;
    return (
      effectiveR >= -EPS &&
      Math.abs(x - BASE_CENTER_X) + Math.abs(y - BASE_CENTER_Y) <= effectiveR + EPS
    );
  };

  const contour = finalizeContour(
    {
      nw: { x: BASE_CENTER_X - halfDiag, y: BASE_CENTER_Y - halfDiag },
      ne: { x: BASE_CENTER_X + halfDiag, y: BASE_CENTER_Y - halfDiag },
      se: { x: BASE_CENTER_X + halfDiag, y: BASE_CENTER_Y + halfDiag },
      sw: { x: BASE_CENTER_X - halfDiag, y: BASE_CENTER_Y + halfDiag },
      top: { x: BASE_CENTER_X, y: minY },
      bottom: { x: BASE_CENTER_X, y: maxY },
      left: { x: minX, y: BASE_CENTER_Y },
      right: { x: maxX, y: BASE_CENTER_Y },
    },
    xSpan,
    ySpan,
    containsPoint,
  );
  return createSpecWithContour(
    {
      fillPath: path,
      strokePath: path,
      isOpenFrame: false,
      isUnframed: false,
      frameBBox,
      hqAttachX: minX,
      hqAttachY: BASE_CENTER_Y,
      feintLeftX: BASE_CENTER_X - feintHalfSpan,
      feintRightX: BASE_CENTER_X + feintHalfSpan,
      feintBaseY: BASE_CENTER_Y - (halfExtent - feintHalfSpan),
    },
    contour,
  );
}

function buildDiamondActivityCorners(params: DiamondParams): readonly [string, string] {
  const { startOffset, length, inset } = ACTIVITY_DIAMOND_CORNER;
  const topY = BASE_CENTER_Y - params.halfExtent;
  const outerTopX = BASE_CENTER_X - startOffset;
  const outerTopY = topY + startOffset;
  const outerBotX = outerTopX - length;
  const outerBotY = outerTopY + length;
  const innerBotX = outerBotX + inset;
  const innerBotY = outerBotY + inset;
  const innerTopX = outerTopX + inset;
  const innerTopY = outerTopY + inset;

  return [
    `M ${outerTopX} ${outerTopY} L ${outerBotX} ${outerBotY} L ${innerBotX} ${innerBotY} L ${innerTopX} ${innerTopY} Z`,
    `M ${mirrorX(outerTopX)} ${outerTopY} L ${mirrorX(outerBotX)} ${outerBotY} L ${mirrorX(innerBotX)} ${innerBotY} L ${mirrorX(innerTopX)} ${innerTopY} Z`,
  ];
}

function buildQuatrefoilFrameSpec(params: QuatrefoilParams): ParametricFrameSpec {
  const { coreHalf, lobeOut, feintHalfSpan } = params;
  const outerExtent = coreHalf + lobeOut;
  const xL = BASE_CENTER_X - coreHalf;
  const xR = BASE_CENTER_X + coreHalf;
  const yT = BASE_CENTER_Y - coreHalf;
  const yB = BASE_CENTER_Y + coreHalf;
  const minX = BASE_CENTER_X - outerExtent;
  const maxX = BASE_CENTER_X + outerExtent;
  const minY = BASE_CENTER_Y - outerExtent;
  const maxY = BASE_CENTER_Y + outerExtent;

  const path = `M ${xL} ${yT} A ${coreHalf} ${lobeOut} 0 0 1 ${xR} ${yT} A ${lobeOut} ${coreHalf} 0 0 1 ${xR} ${yB} A ${coreHalf} ${lobeOut} 0 0 1 ${xL} ${yB} A ${lobeOut} ${coreHalf} 0 0 1 ${xL} ${yT} Z`;
  const frameBBox: BoundingBox = { minX, minY, maxX, maxY };

  const containsRaw = (x: number, y: number): boolean => {
    const dx = Math.abs(x - BASE_CENTER_X);
    const dy = Math.abs(y - BASE_CENTER_Y);
    if (dx <= coreHalf + EPS && dy <= coreHalf + EPS) {
      return true;
    }
    if (dx <= coreHalf + EPS && dy > coreHalf && dy <= outerExtent + EPS) {
      const ux = dx / coreHalf;
      const uy = (dy - coreHalf) / lobeOut;
      return ux * ux + uy * uy <= 1 + EPS;
    }
    if (dy <= coreHalf + EPS && dx > coreHalf && dx <= outerExtent + EPS) {
      const ux = (dx - coreHalf) / lobeOut;
      const uy = dy / coreHalf;
      return ux * ux + uy * uy <= 1 + EPS;
    }
    return false;
  };

  const boundaryDistance = (x: number, y: number): number => {
    const dx = Math.abs(x - BASE_CENTER_X);
    const dy = Math.abs(y - BASE_CENTER_Y);
    const distBottomLobe = distanceToQuarterEllipse(dx, dy, 0, coreHalf, coreHalf, lobeOut);
    const distRightLobe = distanceToQuarterEllipse(dx, dy, coreHalf, 0, lobeOut, coreHalf);
    return Math.min(distBottomLobe, distRightLobe);
  };

  const xSpanZero = (y: number): readonly [number, number] | null => {
    const dy = Math.abs(y - BASE_CENTER_Y);
    if (dy > outerExtent + EPS) return null;
    if (dy <= coreHalf) {
      const t = dy / coreHalf;
      const lobe = lobeOut * Math.sqrt(Math.max(0, 1 - t * t));
      const dx = coreHalf + lobe;
      return [BASE_CENTER_X - dx, BASE_CENTER_X + dx];
    }
    const t = Math.min(1, (dy - coreHalf) / lobeOut);
    const dx = coreHalf * Math.sqrt(Math.max(0, 1 - t * t));
    return [BASE_CENTER_X - dx, BASE_CENTER_X + dx];
  };

  const containsPoint = (x: number, y: number, inset = 0): boolean => {
    assertValidInset(inset);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
    if (!containsRaw(x, y)) return false;
    if (inset === 0) return true;
    return boundaryDistance(x, y) >= inset - EPS;
  };

  const xSpan = (y: number, inset = 0): readonly [number, number] | null => {
    assertValidInset(inset);
    if (!Number.isFinite(y)) return null;
    const zeroSpan = xSpanZero(y);
    if (zeroSpan === null) return null;
    if (inset === 0) return zeroSpan;
    if (!containsPoint(BASE_CENTER_X, y, inset)) return null;

    let lo = 0;
    let hi = zeroSpan[1] - BASE_CENTER_X;
    for (let i = 0; i < 52; i += 1) {
      const mid = (lo + hi) * 0.5;
      if (boundaryDistance(BASE_CENTER_X + mid, y) >= inset) {
        lo = mid;
      } else {
        hi = mid;
      }
    }
    return [BASE_CENTER_X - lo, BASE_CENTER_X + lo];
  };

  // Exact 90-degree rotational symmetry: ySpan(x, inset) === xSpan(x, inset).
  const ySpan = (x: number, inset = 0): readonly [number, number] | null => xSpan(x, inset);

  const contour = finalizeContour(
    {
      nw: { x: xL, y: yT },
      ne: { x: xR, y: yT },
      se: { x: xR, y: yB },
      sw: { x: xL, y: yB },
      top: { x: BASE_CENTER_X, y: minY },
      bottom: { x: BASE_CENTER_X, y: maxY },
      left: { x: minX, y: BASE_CENTER_Y },
      right: { x: maxX, y: BASE_CENTER_Y },
    },
    xSpan,
    ySpan,
    containsPoint,
  );
  return createSpecWithContour(
    {
      fillPath: path,
      strokePath: path,
      isOpenFrame: false,
      isUnframed: false,
      frameBBox,
      hqAttachX: minX,
      hqAttachY: BASE_CENTER_Y,
      feintLeftX: BASE_CENTER_X - feintHalfSpan,
      feintRightX: BASE_CENTER_X + feintHalfSpan,
      feintBaseY: yT,
    },
    contour,
  );
}

function buildQuatrefoilActivityCorners(
  params: QuatrefoilParams,
  contour: FrameContour,
): readonly [string, string] {
  const { coreHalf, lobeOut } = params;
  const { yTop, yBot, topInnerHalfX, botInnerHalfX, topInnerY } = ACTIVITY_QUATREFOIL_CORNER;
  const botSpan = contour.xSpan(yBot);
  const topSpan = contour.xSpan(yTop);
  if (botSpan === null || topSpan === null) {
    throw new RangeError('Quatrefoil activity corner band lies outside frame contour.');
  }
  const [botL, botR] = botSpan;
  const [topL, topR] = topSpan;
  return [
    `M ${formatSvgNumber(botL)} ${yBot} A ${coreHalf} ${lobeOut} 0 0 1 ${formatSvgNumber(topL)} ${yTop} L ${BASE_CENTER_X - topInnerHalfX} ${topInnerY} L ${BASE_CENTER_X - botInnerHalfX} ${yBot} Z`,
    `M ${formatSvgNumber(topR)} ${yTop} A ${coreHalf} ${lobeOut} 0 0 1 ${formatSvgNumber(botR)} ${yBot} L ${BASE_CENTER_X + botInnerHalfX} ${yBot} L ${BASE_CENTER_X + topInnerHalfX} ${topInnerY} Z`,
  ];
}

function buildAirFriendFrameSpec(params: ArchFriendParams): ParametricFrameSpec {
  const { radius, bottomY, feintHalfSpan, feintBaseY } = params;
  const leftX = BASE_CENTER_X - radius;
  const rightX = BASE_CENTER_X + radius;
  const topY = BASE_CENTER_Y - radius;
  const strokePath = `M ${leftX} ${bottomY} V ${BASE_CENTER_Y} A ${radius} ${radius} 0 0 1 ${rightX} ${BASE_CENTER_Y} V ${bottomY}`;
  const frameBBox: BoundingBox = { minX: leftX, minY: topY, maxX: rightX, maxY: bottomY };
  const diag = radius / Math.SQRT2;

  const xSpan = (y: number, inset = 0): readonly [number, number] | null => {
    assertValidInset(inset);
    if (!Number.isFinite(y)) return null;
    const r = radius - inset;
    if (r < -EPS || y > bottomY - inset + EPS) return null;
    if (y < BASE_CENTER_Y) {
      const dy = BASE_CENTER_Y - y;
      if (dy > r + EPS) return null;
      const rClamped = Math.max(0, r);
      const dx = Math.sqrt(Math.max(0, rClamped * rClamped - dy * dy));
      return [BASE_CENTER_X - dx, BASE_CENTER_X + dx];
    }
    const clampedR = Math.max(0, r);
    return [BASE_CENTER_X - clampedR, BASE_CENTER_X + clampedR];
  };

  const ySpan = (x: number, inset = 0): readonly [number, number] | null => {
    assertValidInset(inset);
    if (!Number.isFinite(x)) return null;
    const r = radius - inset;
    const dx = Math.abs(x - BASE_CENTER_X);
    if (r < -EPS || dx > r + EPS) return null;
    const rClamped = Math.max(0, r);
    const yMin = BASE_CENTER_Y - Math.sqrt(Math.max(0, rClamped * rClamped - dx * dx));
    const yMax = bottomY - inset;
    if (yMin > yMax + EPS) return null;
    return [yMin, Math.max(yMin, yMax)];
  };

  const containsPoint = (x: number, y: number, inset = 0): boolean => {
    assertValidInset(inset);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
    const r = radius - inset;
    if (r < -EPS || y > bottomY - inset + EPS) return false;
    if (y < BASE_CENTER_Y) {
      return Math.hypot(x - BASE_CENTER_X, y - BASE_CENTER_Y) <= r + EPS;
    }
    return Math.abs(x - BASE_CENTER_X) <= r + EPS;
  };

  const contour = finalizeContour(
    {
      nw: { x: BASE_CENTER_X - diag, y: BASE_CENTER_Y - diag },
      ne: { x: BASE_CENTER_X + diag, y: BASE_CENTER_Y - diag },
      se: { x: rightX, y: bottomY },
      sw: { x: leftX, y: bottomY },
      top: { x: BASE_CENTER_X, y: topY },
      bottom: { x: BASE_CENTER_X, y: bottomY },
      left: { x: leftX, y: BASE_CENTER_Y },
      right: { x: rightX, y: BASE_CENTER_Y },
    },
    xSpan,
    ySpan,
    containsPoint,
  );
  return createSpecWithContour(
    {
      fillPath: `${strokePath} Z`,
      strokePath,
      isOpenFrame: true,
      isUnframed: false,
      frameBBox,
      hqAttachX: leftX,
      hqAttachY: bottomY,
      feintLeftX: BASE_CENTER_X - feintHalfSpan,
      feintRightX: BASE_CENTER_X + feintHalfSpan,
      feintBaseY,
    },
    contour,
  );
}

function buildSpaceFriendFrameSpec(
  airSpec: ParametricFrameSpec,
  params: ArchFriendParams,
): ParametricFrameSpec {
  const capSpan = airSpec.contour.xSpan(SPACE_CAP_Y);
  if (capSpan === null) {
    throw new RangeError('Space Friend cap height lies outside Air Friend arch contour.');
  }
  const [xL, xR] = capSpan;
  const spaceCapPath = `M ${formatSvgNumber(xL)} ${SPACE_CAP_Y} A ${params.radius} ${params.radius} 0 0 1 ${formatSvgNumber(xR)} ${SPACE_CAP_Y} Z`;
  return withSpaceCap(
    airSpec,
    spaceCapPath,
    createConvexCappedContour(airSpec.contour, SPACE_CAP_Y),
  );
}

function buildSubFriendFrameSpec(
  airSpec: ParametricFrameSpec,
  params: ArchFriendParams,
): ParametricFrameSpec {
  const { radius, bottomY } = params;
  const leftX = BASE_CENTER_X - radius;
  const rightX = BASE_CENTER_X + radius;
  const topY = mirrorY(bottomY);
  const strokePath = `M ${leftX} ${topY} V ${BASE_CENTER_Y} A ${radius} ${radius} 0 0 0 ${rightX} ${BASE_CENTER_Y} V ${topY}`;
  return mirrorOpenArchSpec(airSpec, strokePath, {
    hqAttachX: leftX,
    hqAttachY: BASE_CENTER_Y,
    feintLeftX: leftX,
    feintRightX: rightX,
    feintBaseY: topY,
  });
}

function buildAirHostileFrameSpec(params: ArchHostileParams): ParametricFrameSpec {
  const { halfWidth, apexY, shoulderY, bottomY } = params;
  const leftX = BASE_CENTER_X - halfWidth;
  const rightX = BASE_CENTER_X + halfWidth;
  const roofRise = shoulderY - apexY;
  const roofRun = halfWidth;
  const roofNorm = Math.hypot(roofRise, roofRun);
  const roofDiag = ((BASE_CENTER_Y - apexY) * roofRun) / (roofRun + roofRise);

  const strokePath = `M ${leftX} ${bottomY} V ${shoulderY} L ${BASE_CENTER_X} ${apexY} L ${rightX} ${shoulderY} V ${bottomY}`;
  const frameBBox: BoundingBox = { minX: leftX, minY: apexY, maxX: rightX, maxY: bottomY };

  const xSpan = (y: number, inset = 0): readonly [number, number] | null => {
    assertValidInset(inset);
    if (!Number.isFinite(y)) return null;
    const yMin = apexY + (inset * roofNorm) / roofRun;
    const yMax = bottomY - inset;
    const dxWall = halfWidth - inset;
    if (dxWall < -EPS || y < yMin - EPS || y > yMax + EPS) return null;
    const dxRoof = (roofRun * (y - apexY) - inset * roofNorm) / roofRise;
    const dx = Math.min(dxWall, dxRoof);
    if (dx < -EPS) return null;
    const clamped = Math.max(0, dx);
    return [BASE_CENTER_X - clamped, BASE_CENTER_X + clamped];
  };

  const ySpan = (x: number, inset = 0): readonly [number, number] | null => {
    assertValidInset(inset);
    if (!Number.isFinite(x)) return null;
    const dx = Math.abs(x - BASE_CENTER_X);
    if (dx > halfWidth - inset + EPS) return null;
    const yMin = apexY + (roofRise * dx + inset * roofNorm) / roofRun;
    const yMax = bottomY - inset;
    if (yMin > yMax + EPS) return null;
    return [yMin, Math.max(yMin, yMax)];
  };

  const containsPoint = (x: number, y: number, inset = 0): boolean => {
    assertValidInset(inset);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
    const dx = Math.abs(x - BASE_CENTER_X);
    if (dx > halfWidth - inset + EPS || y > bottomY - inset + EPS) return false;
    return roofRun * (y - apexY) - roofRise * dx >= inset * roofNorm - EPS;
  };

  const contour = finalizeContour(
    {
      nw: { x: BASE_CENTER_X - roofDiag, y: BASE_CENTER_Y - roofDiag },
      ne: { x: BASE_CENTER_X + roofDiag, y: BASE_CENTER_Y - roofDiag },
      se: { x: rightX, y: bottomY },
      sw: { x: leftX, y: bottomY },
      top: { x: BASE_CENTER_X, y: apexY },
      bottom: { x: BASE_CENTER_X, y: bottomY },
      left: { x: leftX, y: BASE_CENTER_Y },
      right: { x: rightX, y: BASE_CENTER_Y },
    },
    xSpan,
    ySpan,
    containsPoint,
  );
  return createSpecWithContour(
    {
      fillPath: `${strokePath} Z`,
      strokePath,
      isOpenFrame: true,
      isUnframed: false,
      frameBBox,
      hqAttachX: leftX,
      hqAttachY: bottomY,
      feintLeftX: leftX,
      feintRightX: rightX,
      feintBaseY: shoulderY,
    },
    contour,
  );
}

function buildSpaceHostileFrameSpec(
  airSpec: ParametricFrameSpec,
  params: ArchHostileParams,
): ParametricFrameSpec {
  const capSpan = airSpec.contour.xSpan(SPACE_CAP_Y);
  if (capSpan === null) {
    throw new RangeError('Space Hostile cap height lies outside Air Hostile arch contour.');
  }
  const [xL, xR] = capSpan;
  const spaceCapPath = `M ${formatSvgNumber(xL)} ${SPACE_CAP_Y} L ${BASE_CENTER_X} ${params.apexY} L ${formatSvgNumber(xR)} ${SPACE_CAP_Y} Z`;
  return withSpaceCap(
    airSpec,
    spaceCapPath,
    createConvexCappedContour(airSpec.contour, SPACE_CAP_Y),
  );
}

function buildSubHostileFrameSpec(
  airSpec: ParametricFrameSpec,
  params: ArchHostileParams,
): ParametricFrameSpec {
  const { halfWidth, apexY, shoulderY, bottomY } = params;
  const leftX = BASE_CENTER_X - halfWidth;
  const rightX = BASE_CENTER_X + halfWidth;
  const topY = mirrorY(bottomY);
  const mShoulderY = mirrorY(shoulderY);
  const mApexY = mirrorY(apexY);
  const strokePath = `M ${leftX} ${topY} V ${mShoulderY} L ${BASE_CENTER_X} ${mApexY} L ${rightX} ${mShoulderY} V ${topY}`;
  return mirrorOpenArchSpec(airSpec, strokePath, {
    hqAttachX: leftX,
    hqAttachY: mShoulderY,
    feintLeftX: leftX,
    feintRightX: rightX,
    feintBaseY: topY,
  });
}

function buildOpenNeutralFrameSpec(
  squareSpec: ParametricFrameSpec,
  strokePath: string,
): ParametricFrameSpec {
  return {
    ...squareSpec,
    fillPath: `${strokePath} Z`,
    strokePath,
    isOpenFrame: true,
  };
}

function buildSpaceNeutralFrameSpec(
  airNeutralSpec: ParametricFrameSpec,
  params: RectParams,
): ParametricFrameSpec {
  const { minX, minY, maxX, maxY } = params;
  const spaceCapPath = `M ${minX} ${SPACE_CAP_Y} V ${minY} H ${maxX} V ${SPACE_CAP_Y} Z`;
  return withSpaceCap(
    airNeutralSpec,
    spaceCapPath,
    createRectContour(minX, SPACE_CAP_Y, maxX, maxY),
  );
}

interface UnknownArchModel {
  readonly leftMinX: number;
  readonly leftXMinT: number;
  readonly topApexY: number;
  readonly xSpanZero: (y: number) => readonly [number, number] | null;
  readonly ySpanZero: (x: number) => readonly [number, number] | null;
  readonly strokePath: (mirroredY: boolean) => string;
}

function createUnknownArchModel(params: ArchUnknownParams): UnknownArchModel {
  const { wallX, bottomY, leftBezier, topBezier } = params;
  const rightWallX = mirrorX(wallX);
  const leftXMinT = findCubicMinT(leftBezier.x0, leftBezier.x1, leftBezier.x2, leftBezier.x3);
  const leftMinX = evalCubicCoord(
    leftBezier.x0,
    leftBezier.x1,
    leftBezier.x2,
    leftBezier.x3,
    leftXMinT,
  );
  const topApexY = evalCubicCoord(topBezier.y0, topBezier.y1, topBezier.y2, topBezier.y3, 0.5);

  const xSpanZero = (y: number): readonly [number, number] | null => {
    if (y < topApexY - EPS || y > bottomY + EPS) return null;
    if (y <= topBezier.y0) {
      const clampedY = Math.max(topApexY, y);
      const t = solveMonotonicCubic(
        topBezier.y0,
        topBezier.y1,
        topBezier.y2,
        topBezier.y3,
        clampedY,
        0,
        0.5,
      );
      const xMin = evalCubicCoord(topBezier.x0, topBezier.x1, topBezier.x2, topBezier.x3, t);
      return [xMin, mirrorX(xMin)];
    }
    if (y <= leftBezier.y0) {
      const t = solveMonotonicCubic(
        leftBezier.y0,
        leftBezier.y1,
        leftBezier.y2,
        leftBezier.y3,
        y,
        0,
        1,
      );
      const xMin = evalCubicCoord(leftBezier.x0, leftBezier.x1, leftBezier.x2, leftBezier.x3, t);
      return [xMin, mirrorX(xMin)];
    }
    return [wallX, rightWallX];
  };

  const ySpanZero = (x: number): readonly [number, number] | null => {
    const xLeft = BASE_CENTER_X - Math.abs(x - BASE_CENTER_X);
    if (xLeft < leftMinX - EPS) return null;
    const clampedX = Math.max(leftMinX, xLeft);

    if (clampedX < wallX) {
      const tLo = solveMonotonicCubic(
        leftBezier.x0,
        leftBezier.x1,
        leftBezier.x2,
        leftBezier.x3,
        clampedX,
        0,
        leftXMinT,
      );
      const tHi = solveMonotonicCubic(
        leftBezier.x0,
        leftBezier.x1,
        leftBezier.x2,
        leftBezier.x3,
        clampedX,
        leftXMinT,
        1,
      );
      const yMin = evalCubicCoord(leftBezier.y0, leftBezier.y1, leftBezier.y2, leftBezier.y3, tHi);
      const yMax = evalCubicCoord(leftBezier.y0, leftBezier.y1, leftBezier.y2, leftBezier.y3, tLo);
      return [yMin, yMax];
    }

    if (clampedX < leftBezier.x3) {
      const tHi = solveMonotonicCubic(
        leftBezier.x0,
        leftBezier.x1,
        leftBezier.x2,
        leftBezier.x3,
        clampedX,
        leftXMinT,
        1,
      );
      const yMin = evalCubicCoord(leftBezier.y0, leftBezier.y1, leftBezier.y2, leftBezier.y3, tHi);
      return [yMin, bottomY];
    }

    const t = solveMonotonicCubic(
      topBezier.x0,
      topBezier.x1,
      topBezier.x2,
      topBezier.x3,
      clampedX,
      0,
      0.5,
    );
    const yMin = evalCubicCoord(topBezier.y0, topBezier.y1, topBezier.y2, topBezier.y3, t);
    return [yMin, bottomY];
  };

  const strokePath = (mirroredY: boolean): string => {
    const ty = (y: number): number => (mirroredY ? mirrorY(y) : y);
    const lb = leftBezier;
    const tb = topBezier;
    return [
      `M ${wallX} ${ty(bottomY)}`,
      `V ${ty(lb.y0)}`,
      `C ${lb.x1} ${ty(lb.y1)} ${lb.x2} ${ty(lb.y2)} ${lb.x3} ${ty(lb.y3)}`,
      `C ${tb.x1} ${ty(tb.y1)} ${tb.x2} ${ty(tb.y2)} ${tb.x3} ${ty(tb.y3)}`,
      `C ${mirrorX(lb.x2)} ${ty(lb.y2)} ${mirrorX(lb.x1)} ${ty(lb.y1)} ${rightWallX} ${ty(lb.y0)}`,
      `V ${ty(bottomY)}`,
    ].join(' ');
  };

  return { leftMinX, leftXMinT, topApexY, xSpanZero, ySpanZero, strokePath };
}

let unknownArchModelCache: UnknownArchModel | undefined;

function getUnknownArchModel(): UnknownArchModel {
  if (unknownArchModelCache === undefined) {
    unknownArchModelCache = createUnknownArchModel(ARCH_UNKNOWN_PARAMS);
  }
  return unknownArchModelCache;
}

function buildAirUnknownFrameSpec(params: ArchUnknownParams): ParametricFrameSpec {
  const { wallX, bottomY, feintHalfSpan, leftBezier, topBezier } = params;
  const model = getUnknownArchModel();
  const rightWallX = mirrorX(wallX);
  const strokePath = model.strokePath(false);
  const minX = Math.floor(model.leftMinX);
  const frameBBox: BoundingBox = {
    minX,
    minY: Math.floor(model.topApexY),
    maxX: mirrorX(minX),
    maxY: bottomY,
  };

  const boundaryDistance = (x: number, y: number): number => {
    const xLeft = BASE_CENTER_X - Math.abs(x - BASE_CENTER_X);
    const dLeftWall = distanceToSegment(xLeft, y, wallX, leftBezier.y0, wallX, bottomY);
    const dBottom = distanceToSegment(xLeft, y, wallX, bottomY, BASE_CENTER_X, bottomY);
    const dLeftLobe = distanceToCubicBezier(xLeft, y, leftBezier, 0, 1);
    const dTopLobe = distanceToCubicBezier(xLeft, y, topBezier, 0, 0.5);
    return Math.min(dLeftWall, dBottom, dLeftLobe, dTopLobe);
  };

  const midSpan = model.xSpanZero(BASE_CENTER_Y);
  const leftX = midSpan?.[0] ?? model.leftMinX;
  const rightX = midSpan?.[1] ?? mirrorX(model.leftMinX);

  const contour = createSymmetricDistanceContour(
    {
      nw: { x: topBezier.x0, y: topBezier.y0 },
      ne: { x: topBezier.x3, y: topBezier.y3 },
      se: { x: rightWallX, y: bottomY },
      sw: { x: wallX, y: bottomY },
      top: { x: BASE_CENTER_X, y: model.topApexY },
      bottom: { x: BASE_CENTER_X, y: bottomY },
      left: { x: leftX, y: BASE_CENTER_Y },
      right: { x: rightX, y: BASE_CENTER_Y },
    },
    model.xSpanZero,
    model.ySpanZero,
    boundaryDistance,
  );
  return createSpecWithContour(
    {
      fillPath: `${strokePath} Z`,
      strokePath,
      isOpenFrame: true,
      isUnframed: false,
      frameBBox,
      hqAttachX: wallX,
      hqAttachY: bottomY,
      feintLeftX: BASE_CENTER_X - feintHalfSpan,
      feintRightX: BASE_CENTER_X + feintHalfSpan,
      feintBaseY: topBezier.y0,
    },
    contour,
  );
}

function buildSpaceUnknownFrameSpec(
  airSpec: ParametricFrameSpec,
  params: ArchUnknownParams,
): ParametricFrameSpec {
  const { wallX, bottomY, leftBezier, topBezier } = params;
  const model = getUnknownArchModel();
  const rightWallX = mirrorX(wallX);
  const capT0 = solveMonotonicCubic(
    topBezier.y0,
    topBezier.y1,
    topBezier.y2,
    topBezier.y3,
    SPACE_CAP_Y,
    0,
    0.5,
  );
  const capSub = sliceCubicBezier(topBezier, capT0, 1 - capT0);
  const spaceCapPath = `M ${formatSvgNumber(capSub.x0)} ${SPACE_CAP_Y} C ${formatSvgNumber(capSub.x1)} ${formatSvgNumber(capSub.y1)} ${formatSvgNumber(capSub.x2)} ${formatSvgNumber(capSub.y2)} ${formatSvgNumber(capSub.x3)} ${SPACE_CAP_Y} Z`;

  const xSpanZero = (y: number): readonly [number, number] | null => {
    if (y < SPACE_CAP_Y - EPS) return null;
    return model.xSpanZero(y);
  };

  const ySpanZero = (x: number): readonly [number, number] | null => {
    const span = model.ySpanZero(x);
    if (span === null) return null;
    const yMin = Math.max(span[0], SPACE_CAP_Y);
    if (yMin > span[1] + EPS) return null;
    return [yMin, Math.max(yMin, span[1])];
  };

  const boundaryDistance = (x: number, y: number): number => {
    const xLeft = BASE_CENTER_X - Math.abs(x - BASE_CENTER_X);
    const dLeftWall = distanceToSegment(xLeft, y, wallX, leftBezier.y0, wallX, bottomY);
    const dBottom = distanceToSegment(xLeft, y, wallX, bottomY, BASE_CENTER_X, bottomY);
    const dLeftLobe = distanceToCubicBezier(xLeft, y, leftBezier, 0, 1);
    const dTopLobe = distanceToCubicBezier(xLeft, y, topBezier, 0, capT0);
    const dCap = distanceToSegment(xLeft, y, capSub.x0, SPACE_CAP_Y, BASE_CENTER_X, SPACE_CAP_Y);
    return Math.min(dLeftWall, dBottom, dLeftLobe, dTopLobe, dCap);
  };

  const midSpan = xSpanZero(BASE_CENTER_Y);
  const leftX = midSpan?.[0] ?? model.leftMinX;
  const rightX = midSpan?.[1] ?? mirrorX(model.leftMinX);

  const contour = createSymmetricDistanceContour(
    {
      nw: { x: topBezier.x0, y: topBezier.y0 },
      ne: { x: topBezier.x3, y: topBezier.y3 },
      se: { x: rightWallX, y: bottomY },
      sw: { x: wallX, y: bottomY },
      top: { x: BASE_CENTER_X, y: SPACE_CAP_Y },
      bottom: { x: BASE_CENTER_X, y: bottomY },
      left: { x: leftX, y: BASE_CENTER_Y },
      right: { x: rightX, y: BASE_CENTER_Y },
    },
    xSpanZero,
    ySpanZero,
    boundaryDistance,
  );
  return withSpaceCap(airSpec, spaceCapPath, contour);
}

function buildSubUnknownFrameSpec(
  airSpec: ParametricFrameSpec,
  params: ArchUnknownParams,
): ParametricFrameSpec {
  const { wallX, bottomY, leftBezier } = params;
  return mirrorOpenArchSpec(airSpec, getUnknownArchModel().strokePath(true), {
    hqAttachX: wallX,
    hqAttachY: mirrorY(leftBezier.y3),
    feintLeftX: wallX,
    feintRightX: mirrorX(wallX),
    feintBaseY: mirrorY(bottomY),
  });
}

function buildInstallationBar(
  shape: AffiliationPaletteKey,
  frameBBox: BoundingBox,
): InstallationBarRect {
  const height = INSTALLATION_BAR_HEIGHT;
  switch (shape) {
    case 'friend':
    case 'neutral':
      return { x: 78, y: frameBBox.minY - height, width: 44, height };
    case 'hostile':
    case 'unknown':
      return { x: 80, y: frameBBox.minY - height + 2, width: 40, height };
  }
}

function withInstallationBar(
  base: ParametricFrameSpec,
  shape: AffiliationPaletteKey,
): ParametricFrameSpec {
  const installationBar = buildInstallationBar(shape, base.frameBBox);
  return {
    ...base,
    installationBar,
    bbox: {
      minX: Math.min(base.frameBBox.minX, installationBar.x),
      minY: Math.min(base.frameBBox.minY, installationBar.y),
      maxX: Math.max(base.frameBBox.maxX, installationBar.x + installationBar.width),
      maxY: base.frameBBox.maxY,
    },
  };
}

// --- Single canonical (BattleDimension, AffiliationPaletteKey) dispatch & lazy cache ---

type FrameSpecKey =
  | 'land-rect'
  | 'circle'
  | 'diamond'
  | 'square'
  | 'quatrefoil'
  | 'control-measure'
  | 'install-friend'
  | 'install-hostile'
  | 'install-neutral'
  | 'install-unknown'
  | 'activity-friend'
  | 'activity-hostile'
  | 'activity-neutral'
  | 'activity-unknown'
  | 'air-friend'
  | 'air-hostile'
  | 'air-neutral'
  | 'air-unknown'
  | 'space-friend'
  | 'space-hostile'
  | 'space-neutral'
  | 'space-unknown'
  | 'sub-friend'
  | 'sub-hostile'
  | 'sub-neutral'
  | 'sub-unknown';

const CLOSED_GROUND_SPECS: Readonly<Record<AffiliationPaletteKey, FrameSpecKey>> = {
  friend: 'land-rect',
  hostile: 'diamond',
  neutral: 'square',
  unknown: 'quatrefoil',
};

const CLOSED_ROUND_SPECS: Readonly<Record<AffiliationPaletteKey, FrameSpecKey>> = {
  friend: 'circle',
  hostile: 'diamond',
  neutral: 'square',
  unknown: 'quatrefoil',
};

const FRAME_SPEC_DISPATCH: Readonly<
  Record<BattleDimension, Readonly<Record<AffiliationPaletteKey, FrameSpecKey>>>
> = {
  air: {
    friend: 'air-friend',
    hostile: 'air-hostile',
    neutral: 'air-neutral',
    unknown: 'air-unknown',
  },
  space: {
    friend: 'space-friend',
    hostile: 'space-hostile',
    neutral: 'space-neutral',
    unknown: 'space-unknown',
  },
  'land-unit': CLOSED_GROUND_SPECS,
  'land-equipment': CLOSED_ROUND_SPECS,
  'land-installation': {
    friend: 'install-friend',
    hostile: 'install-hostile',
    neutral: 'install-neutral',
    unknown: 'install-unknown',
  },
  'sea-surface': CLOSED_ROUND_SPECS,
  'sea-subsurface': {
    friend: 'sub-friend',
    hostile: 'sub-hostile',
    neutral: 'sub-neutral',
    unknown: 'sub-unknown',
  },
  activity: {
    friend: 'activity-friend',
    hostile: 'activity-hostile',
    neutral: 'activity-neutral',
    unknown: 'activity-unknown',
  },
  cyberspace: CLOSED_GROUND_SPECS,
  'control-measure': {
    friend: 'control-measure',
    hostile: 'control-measure',
    neutral: 'control-measure',
    unknown: 'control-measure',
  },
};

const frameSpecCache = new Map<FrameSpecKey, ParametricFrameSpec>();

function getOrCreateFrameSpec(key: FrameSpecKey): ParametricFrameSpec {
  const cached = frameSpecCache.get(key);
  if (cached !== undefined) {
    return cached;
  }

  let created: ParametricFrameSpec;
  switch (key) {
    case 'land-rect':
      created = buildRectFrameSpec(LAND_RECT_PARAMS);
      break;
    case 'circle':
      created = buildCircleFrameSpec(CIRCLE_PARAMS);
      break;
    case 'diamond':
      created = buildDiamondFrameSpec(DIAMOND_PARAMS);
      break;
    case 'square':
      created = buildRectFrameSpec(SQUARE_PARAMS);
      break;
    case 'quatrefoil':
      created = buildQuatrefoilFrameSpec(QUATREFOIL_PARAMS);
      break;
    case 'control-measure':
      created = {
        ...getOrCreateFrameSpec('square'),
        isUnframed: true,
      };
      break;
    case 'install-friend':
      created = withInstallationBar(getOrCreateFrameSpec('land-rect'), 'friend');
      break;
    case 'install-hostile':
      created = withInstallationBar(getOrCreateFrameSpec('diamond'), 'hostile');
      break;
    case 'install-neutral':
      created = withInstallationBar(getOrCreateFrameSpec('square'), 'neutral');
      break;
    case 'install-unknown':
      created = withInstallationBar(getOrCreateFrameSpec('quatrefoil'), 'unknown');
      break;
    case 'activity-friend':
      created = {
        ...getOrCreateFrameSpec('land-rect'),
        activityCornerPaths: buildRectActivityCorners(LAND_RECT_PARAMS, ACTIVITY_RECT_CORNER),
      };
      break;
    case 'activity-hostile':
      created = {
        ...getOrCreateFrameSpec('diamond'),
        activityCornerPaths: buildDiamondActivityCorners(DIAMOND_PARAMS),
      };
      break;
    case 'activity-neutral':
      created = {
        ...getOrCreateFrameSpec('square'),
        activityCornerPaths: buildRectActivityCorners(SQUARE_PARAMS, ACTIVITY_SQUARE_CORNER),
      };
      break;
    case 'activity-unknown': {
      const base = getOrCreateFrameSpec('quatrefoil');
      created = {
        ...base,
        activityCornerPaths: buildQuatrefoilActivityCorners(QUATREFOIL_PARAMS, base.contour),
      };
      break;
    }
    case 'air-friend':
      created = buildAirFriendFrameSpec(ARCH_FRIEND_PARAMS);
      break;
    case 'air-hostile':
      created = buildAirHostileFrameSpec(ARCH_HOSTILE_PARAMS);
      break;
    case 'air-neutral': {
      const { minX, minY, maxX, maxY } = SQUARE_PARAMS;
      created = buildOpenNeutralFrameSpec(
        getOrCreateFrameSpec('square'),
        `M ${minX} ${maxY} V ${minY} H ${maxX} V ${maxY}`,
      );
      break;
    }
    case 'air-unknown':
      created = buildAirUnknownFrameSpec(ARCH_UNKNOWN_PARAMS);
      break;
    case 'space-friend':
      created = buildSpaceFriendFrameSpec(getOrCreateFrameSpec('air-friend'), ARCH_FRIEND_PARAMS);
      break;
    case 'space-hostile':
      created = buildSpaceHostileFrameSpec(
        getOrCreateFrameSpec('air-hostile'),
        ARCH_HOSTILE_PARAMS,
      );
      break;
    case 'space-neutral':
      created = buildSpaceNeutralFrameSpec(getOrCreateFrameSpec('air-neutral'), SQUARE_PARAMS);
      break;
    case 'space-unknown':
      created = buildSpaceUnknownFrameSpec(
        getOrCreateFrameSpec('air-unknown'),
        ARCH_UNKNOWN_PARAMS,
      );
      break;
    case 'sub-friend':
      created = buildSubFriendFrameSpec(getOrCreateFrameSpec('air-friend'), ARCH_FRIEND_PARAMS);
      break;
    case 'sub-hostile':
      created = buildSubHostileFrameSpec(getOrCreateFrameSpec('air-hostile'), ARCH_HOSTILE_PARAMS);
      break;
    case 'sub-neutral': {
      const { minX, minY, maxX, maxY } = SQUARE_PARAMS;
      created = buildOpenNeutralFrameSpec(
        getOrCreateFrameSpec('square'),
        `M ${minX} ${minY} V ${maxY} H ${maxX} V ${minY}`,
      );
      break;
    }
    case 'sub-unknown':
      created = buildSubUnknownFrameSpec(getOrCreateFrameSpec('air-unknown'), ARCH_UNKNOWN_PARAMS);
      break;
  }

  frameSpecCache.set(key, created);
  return created;
}

/**
 * Resolves the complete single-source `ParametricFrameSpec` (SVG paths, bounding boxes,
 * attachment anchors, auxiliary marks, analytical `FrameContour`, and `ConstructionOctagon`)
 * for any `(BattleDimension, AffiliationPaletteKey)` pair.
 */
export function resolveParametricFrameSpec(
  dimension: BattleDimension,
  shape: AffiliationPaletteKey,
): ParametricFrameSpec {
  return getOrCreateFrameSpec(FRAME_SPEC_DISPATCH[dimension][shape]);
}
