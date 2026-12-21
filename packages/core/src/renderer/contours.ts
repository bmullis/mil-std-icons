import type { AffiliationPaletteKey } from '../themes/index.js';
import type { BattleDimension } from './frames.js';
import {
  BASE_CENTER_X,
  BASE_CENTER_Y,
  createSafeZoneRegion,
  type FrameContour,
  type Point2D,
  type SafeZoneRegion,
  SECTOR1_FALLBACK_BOUNDS,
  SECTOR2_FALLBACK_BOUNDS,
} from './geometry.js';

const EPS = 1e-9;
const INV_PHI = (Math.sqrt(5) - 1) / 2;
const AIR_HOSTILE_ROOF_NORM = Math.hypot(10, 11);
const SECTOR1_MIN_Y = 58;
const SECTOR1_MAX_Y = 68;
const SECTOR2_MIN_Y = 132;
const SECTOR2_MAX_Y = 142;
const SECTOR_INSET = 5;
const SECTOR_CAP_MIN_X = 64;
const SECTOR_CAP_MAX_X = 136;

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

const AIR_UNKNOWN_LEFT_BEZIER: CubicBezier2D = {
  x0: 52,
  y0: 132,
  x1: 24,
  y1: 128,
  x2: 24,
  y2: 74,
  x3: 58,
  y3: 68,
};

const AIR_UNKNOWN_TOP_BEZIER: CubicBezier2D = {
  x0: 58,
  y0: 68,
  x1: 64,
  y1: 34,
  x2: 136,
  y2: 34,
  x3: 142,
  y3: 68,
};

// Exact parameter t* where AIR_UNKNOWN_LEFT_BEZIER reaches its minimum x:
// x'(t) = 3 * (-28 * (1 - t)^2 + 34 * t^2) = 0 => t* = sqrt(14) / (sqrt(14) + sqrt(17))
const AIR_UNKNOWN_LEFT_XMIN_T = Math.sqrt(14) / (Math.sqrt(14) + Math.sqrt(17));
const AIR_UNKNOWN_LEFT_MIN_X = evalCubicCoord(
  AIR_UNKNOWN_LEFT_BEZIER.x0,
  AIR_UNKNOWN_LEFT_BEZIER.x1,
  AIR_UNKNOWN_LEFT_BEZIER.x2,
  AIR_UNKNOWN_LEFT_BEZIER.x3,
  AIR_UNKNOWN_LEFT_XMIN_T,
);

/** Bottom edge of the solid MIL-STD-2525D/E Space interior top cap (`5.0u` above Sector 1 `y = 58`). */
export const SPACE_CAP_Y = 53 as const;

// Exact parameter t0 on AIR_UNKNOWN_TOP_BEZIER where y(t) = 68 - 102 * t * (1 - t) = 53:
// t * (1 - t) = 15 / 102 = 5 / 34 => t0 = (1 - sqrt(7 / 17)) / 2
const SPACE_UNKNOWN_CAP_T0 = (1 - Math.sqrt(7 / 17)) / 2;
const SPACE_UNKNOWN_CAP_LEFT_X = evalCubicCoord(
  AIR_UNKNOWN_TOP_BEZIER.x0,
  AIR_UNKNOWN_TOP_BEZIER.x1,
  AIR_UNKNOWN_TOP_BEZIER.x2,
  AIR_UNKNOWN_TOP_BEZIER.x3,
  SPACE_UNKNOWN_CAP_T0,
);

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

function createCircleContour(radius: number): FrameContour {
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

  return finalizeContour(
    {
      nw: { x: BASE_CENTER_X - diag, y: BASE_CENTER_Y - diag },
      ne: { x: BASE_CENTER_X + diag, y: BASE_CENTER_Y - diag },
      se: { x: BASE_CENTER_X + diag, y: BASE_CENTER_Y + diag },
      sw: { x: BASE_CENTER_X - diag, y: BASE_CENTER_Y + diag },
      top: { x: BASE_CENTER_X, y: BASE_CENTER_Y - radius },
      bottom: { x: BASE_CENTER_X, y: BASE_CENTER_Y + radius },
      left: { x: BASE_CENTER_X - radius, y: BASE_CENTER_Y },
      right: { x: BASE_CENTER_X + radius, y: BASE_CENTER_Y },
    },
    xSpan,
    ySpan,
    containsPoint,
  );
}

function createDiamondContour(halfExtent: number): FrameContour {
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

  return finalizeContour(
    {
      nw: { x: BASE_CENTER_X - halfDiag, y: BASE_CENTER_Y - halfDiag },
      ne: { x: BASE_CENTER_X + halfDiag, y: BASE_CENTER_Y - halfDiag },
      se: { x: BASE_CENTER_X + halfDiag, y: BASE_CENTER_Y + halfDiag },
      sw: { x: BASE_CENTER_X - halfDiag, y: BASE_CENTER_Y + halfDiag },
      top: { x: BASE_CENTER_X, y: BASE_CENTER_Y - halfExtent },
      bottom: { x: BASE_CENTER_X, y: BASE_CENTER_Y + halfExtent },
      left: { x: BASE_CENTER_X - halfExtent, y: BASE_CENTER_Y },
      right: { x: BASE_CENTER_X + halfExtent, y: BASE_CENTER_Y },
    },
    xSpan,
    ySpan,
    containsPoint,
  );
}

function quatrefoilContainsRaw(x: number, y: number): boolean {
  const dx = Math.abs(x - BASE_CENTER_X);
  const dy = Math.abs(y - BASE_CENTER_Y);
  if (dx <= 36 + EPS && dy <= 36 + EPS) {
    return true;
  }
  if (dx <= 36 + EPS && dy > 36 && dy <= 66 + EPS) {
    const ux = dx / 36;
    const uy = (dy - 36) / 30;
    return ux * ux + uy * uy <= 1 + EPS;
  }
  if (dy <= 36 + EPS && dx > 36 && dx <= 66 + EPS) {
    const ux = (dx - 36) / 30;
    const uy = dy / 36;
    return ux * ux + uy * uy <= 1 + EPS;
  }
  return false;
}

function quatrefoilBoundaryDistance(x: number, y: number): number {
  // By 4-fold symmetry around (100, 100), fold into the first quadrant (dx >= 0, dy >= 0).
  const dx = Math.abs(x - BASE_CENTER_X);
  const dy = Math.abs(y - BASE_CENTER_Y);
  // Bottom lobe quarter-ellipse: (0 + 36 cos t, 36 + 30 sin t), t in [0, pi/2]
  const distBottomLobe = distanceToQuarterEllipse(dx, dy, 0, 36, 36, 30);
  // Right lobe quarter-ellipse: (36 + 30 cos t, 0 + 36 sin t), t in [0, pi/2]
  const distRightLobe = distanceToQuarterEllipse(dx, dy, 36, 0, 30, 36);
  return Math.min(distBottomLobe, distRightLobe);
}

function quatrefoilXSpanZero(y: number): readonly [number, number] | null {
  const dy = Math.abs(y - BASE_CENTER_Y);
  if (dy > 66 + EPS) return null;
  if (dy <= 36) {
    const t = dy / 36;
    const lobe = 30 * Math.sqrt(Math.max(0, 1 - t * t));
    const dx = 36 + lobe;
    return [BASE_CENTER_X - dx, BASE_CENTER_X + dx];
  }
  const t = Math.min(1, (dy - 36) / 30);
  const dx = 36 * Math.sqrt(Math.max(0, 1 - t * t));
  return [BASE_CENTER_X - dx, BASE_CENTER_X + dx];
}

function createQuatrefoilContour(): FrameContour {
  const containsPoint = (x: number, y: number, inset = 0): boolean => {
    assertValidInset(inset);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
    if (!quatrefoilContainsRaw(x, y)) return false;
    if (inset === 0) return true;
    return quatrefoilBoundaryDistance(x, y) >= inset - EPS;
  };

  const xSpan = (y: number, inset = 0): readonly [number, number] | null => {
    assertValidInset(inset);
    if (!Number.isFinite(y)) return null;
    const zeroSpan = quatrefoilXSpanZero(y);
    if (zeroSpan === null) return null;
    if (inset === 0) return zeroSpan;
    if (!containsPoint(BASE_CENTER_X, y, inset)) return null;

    let lo = 0;
    let hi = zeroSpan[1] - BASE_CENTER_X;
    for (let i = 0; i < 52; i += 1) {
      const mid = (lo + hi) * 0.5;
      if (quatrefoilBoundaryDistance(BASE_CENTER_X + mid, y) >= inset) {
        lo = mid;
      } else {
        hi = mid;
      }
    }
    return [BASE_CENTER_X - lo, BASE_CENTER_X + lo];
  };

  // Exact 90-degree rotational symmetry: ySpan(x, inset) === xSpan(x, inset)
  const ySpan = (x: number, inset = 0): readonly [number, number] | null => xSpan(x, inset);

  return finalizeContour(
    {
      nw: { x: 64, y: 64 },
      ne: { x: 136, y: 64 },
      se: { x: 136, y: 136 },
      sw: { x: 64, y: 136 },
      top: { x: 100, y: 34 },
      bottom: { x: 100, y: 166 },
      left: { x: 34, y: 100 },
      right: { x: 166, y: 100 },
    },
    xSpan,
    ySpan,
    containsPoint,
  );
}

function createAirFriendContour(): FrameContour {
  const radius = 55;
  const diag = radius / Math.SQRT2;

  const xSpan = (y: number, inset = 0): readonly [number, number] | null => {
    assertValidInset(inset);
    if (!Number.isFinite(y)) return null;
    const r = radius - inset;
    if (r < -EPS || y > 155 - inset + EPS) return null;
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
    const yMax = 155 - inset;
    if (yMin > yMax + EPS) return null;
    return [yMin, Math.max(yMin, yMax)];
  };

  const containsPoint = (x: number, y: number, inset = 0): boolean => {
    assertValidInset(inset);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
    const r = radius - inset;
    if (r < -EPS || y > 155 - inset + EPS) return false;
    if (y < BASE_CENTER_Y) {
      return Math.hypot(x - BASE_CENTER_X, y - BASE_CENTER_Y) <= r + EPS;
    }
    return Math.abs(x - BASE_CENTER_X) <= r + EPS;
  };

  return finalizeContour(
    {
      nw: { x: BASE_CENTER_X - diag, y: BASE_CENTER_Y - diag },
      ne: { x: BASE_CENTER_X + diag, y: BASE_CENTER_Y - diag },
      se: { x: 155, y: 155 },
      sw: { x: 45, y: 155 },
      top: { x: 100, y: 45 },
      bottom: { x: 100, y: 155 },
      left: { x: 45, y: 100 },
      right: { x: 155, y: 100 },
    },
    xSpan,
    ySpan,
    containsPoint,
  );
}

function createAirHostileContour(): FrameContour {
  // 45-degree NW/NE ray from (100, 100) intersecting roof y = 40 + (10/11)|x - 100|:
  // 100 - t = 40 + (10/11)t => t = 220 / 7
  const roofDiag = 220 / 7;

  const xSpan = (y: number, inset = 0): readonly [number, number] | null => {
    assertValidInset(inset);
    if (!Number.isFinite(y)) return null;
    const yMin = 40 + (inset * AIR_HOSTILE_ROOF_NORM) / 11;
    const yMax = 155 - inset;
    const dxWall = 55 - inset;
    if (dxWall < -EPS || y < yMin - EPS || y > yMax + EPS) return null;
    const dxRoof = (11 * (y - 40) - inset * AIR_HOSTILE_ROOF_NORM) / 10;
    const dx = Math.min(dxWall, dxRoof);
    if (dx < -EPS) return null;
    const clamped = Math.max(0, dx);
    return [BASE_CENTER_X - clamped, BASE_CENTER_X + clamped];
  };

  const ySpan = (x: number, inset = 0): readonly [number, number] | null => {
    assertValidInset(inset);
    if (!Number.isFinite(x)) return null;
    const dx = Math.abs(x - BASE_CENTER_X);
    if (dx > 55 - inset + EPS) return null;
    const yMin = 40 + (10 * dx + inset * AIR_HOSTILE_ROOF_NORM) / 11;
    const yMax = 155 - inset;
    if (yMin > yMax + EPS) return null;
    return [yMin, Math.max(yMin, yMax)];
  };

  const containsPoint = (x: number, y: number, inset = 0): boolean => {
    assertValidInset(inset);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
    const dx = Math.abs(x - BASE_CENTER_X);
    if (dx > 55 - inset + EPS || y > 155 - inset + EPS) return false;
    return 11 * (y - 40) - 10 * dx >= inset * AIR_HOSTILE_ROOF_NORM - EPS;
  };

  return finalizeContour(
    {
      nw: { x: BASE_CENTER_X - roofDiag, y: BASE_CENTER_Y - roofDiag },
      ne: { x: BASE_CENTER_X + roofDiag, y: BASE_CENTER_Y - roofDiag },
      se: { x: 155, y: 155 },
      sw: { x: 45, y: 155 },
      top: { x: 100, y: 40 },
      bottom: { x: 100, y: 155 },
      left: { x: 45, y: 100 },
      right: { x: 155, y: 100 },
    },
    xSpan,
    ySpan,
    containsPoint,
  );
}

function airUnknownXSpanZero(y: number): readonly [number, number] | null {
  if (y < 42.5 - EPS || y > 155 + EPS) return null;
  if (y <= 68) {
    const clampedY = Math.max(42.5, y);
    const t = solveMonotonicCubic(
      AIR_UNKNOWN_TOP_BEZIER.y0,
      AIR_UNKNOWN_TOP_BEZIER.y1,
      AIR_UNKNOWN_TOP_BEZIER.y2,
      AIR_UNKNOWN_TOP_BEZIER.y3,
      clampedY,
      0,
      0.5,
    );
    const xMin = evalCubicCoord(
      AIR_UNKNOWN_TOP_BEZIER.x0,
      AIR_UNKNOWN_TOP_BEZIER.x1,
      AIR_UNKNOWN_TOP_BEZIER.x2,
      AIR_UNKNOWN_TOP_BEZIER.x3,
      t,
    );
    return [xMin, 200 - xMin];
  }
  if (y <= 132) {
    const t = solveMonotonicCubic(
      AIR_UNKNOWN_LEFT_BEZIER.y0,
      AIR_UNKNOWN_LEFT_BEZIER.y1,
      AIR_UNKNOWN_LEFT_BEZIER.y2,
      AIR_UNKNOWN_LEFT_BEZIER.y3,
      y,
      0,
      1,
    );
    const xMin = evalCubicCoord(
      AIR_UNKNOWN_LEFT_BEZIER.x0,
      AIR_UNKNOWN_LEFT_BEZIER.x1,
      AIR_UNKNOWN_LEFT_BEZIER.x2,
      AIR_UNKNOWN_LEFT_BEZIER.x3,
      t,
    );
    return [xMin, 200 - xMin];
  }
  return [52, 148];
}

function airUnknownYSpanZero(x: number): readonly [number, number] | null {
  const xLeft = BASE_CENTER_X - Math.abs(x - BASE_CENTER_X);
  if (xLeft < AIR_UNKNOWN_LEFT_MIN_X - EPS) return null;
  const clampedX = Math.max(AIR_UNKNOWN_LEFT_MIN_X, xLeft);

  if (clampedX < 52) {
    const tLo = solveMonotonicCubic(
      AIR_UNKNOWN_LEFT_BEZIER.x0,
      AIR_UNKNOWN_LEFT_BEZIER.x1,
      AIR_UNKNOWN_LEFT_BEZIER.x2,
      AIR_UNKNOWN_LEFT_BEZIER.x3,
      clampedX,
      0,
      AIR_UNKNOWN_LEFT_XMIN_T,
    );
    const tHi = solveMonotonicCubic(
      AIR_UNKNOWN_LEFT_BEZIER.x0,
      AIR_UNKNOWN_LEFT_BEZIER.x1,
      AIR_UNKNOWN_LEFT_BEZIER.x2,
      AIR_UNKNOWN_LEFT_BEZIER.x3,
      clampedX,
      AIR_UNKNOWN_LEFT_XMIN_T,
      1,
    );
    const yMin = evalCubicCoord(
      AIR_UNKNOWN_LEFT_BEZIER.y0,
      AIR_UNKNOWN_LEFT_BEZIER.y1,
      AIR_UNKNOWN_LEFT_BEZIER.y2,
      AIR_UNKNOWN_LEFT_BEZIER.y3,
      tHi,
    );
    const yMax = evalCubicCoord(
      AIR_UNKNOWN_LEFT_BEZIER.y0,
      AIR_UNKNOWN_LEFT_BEZIER.y1,
      AIR_UNKNOWN_LEFT_BEZIER.y2,
      AIR_UNKNOWN_LEFT_BEZIER.y3,
      tLo,
    );
    return [yMin, yMax];
  }

  if (clampedX < 58) {
    const tHi = solveMonotonicCubic(
      AIR_UNKNOWN_LEFT_BEZIER.x0,
      AIR_UNKNOWN_LEFT_BEZIER.x1,
      AIR_UNKNOWN_LEFT_BEZIER.x2,
      AIR_UNKNOWN_LEFT_BEZIER.x3,
      clampedX,
      AIR_UNKNOWN_LEFT_XMIN_T,
      1,
    );
    const yMin = evalCubicCoord(
      AIR_UNKNOWN_LEFT_BEZIER.y0,
      AIR_UNKNOWN_LEFT_BEZIER.y1,
      AIR_UNKNOWN_LEFT_BEZIER.y2,
      AIR_UNKNOWN_LEFT_BEZIER.y3,
      tHi,
    );
    return [yMin, 155];
  }

  const t = solveMonotonicCubic(
    AIR_UNKNOWN_TOP_BEZIER.x0,
    AIR_UNKNOWN_TOP_BEZIER.x1,
    AIR_UNKNOWN_TOP_BEZIER.x2,
    AIR_UNKNOWN_TOP_BEZIER.x3,
    clampedX,
    0,
    0.5,
  );
  const yMin = evalCubicCoord(
    AIR_UNKNOWN_TOP_BEZIER.y0,
    AIR_UNKNOWN_TOP_BEZIER.y1,
    AIR_UNKNOWN_TOP_BEZIER.y2,
    AIR_UNKNOWN_TOP_BEZIER.y3,
    t,
  );
  return [yMin, 155];
}

function airUnknownBoundaryDistance(x: number, y: number): number {
  // Fold into left half (xLeft <= 100) by horizontal symmetry across x = 100.
  const xLeft = BASE_CENTER_X - Math.abs(x - BASE_CENTER_X);
  const dLeftWall = distanceToSegment(xLeft, y, 52, 132, 52, 155);
  const dBottom = distanceToSegment(xLeft, y, 52, 155, 100, 155);
  const dLeftLobe = distanceToCubicBezier(xLeft, y, AIR_UNKNOWN_LEFT_BEZIER, 0, 1);
  const dTopLobe = distanceToCubicBezier(xLeft, y, AIR_UNKNOWN_TOP_BEZIER, 0, 0.5);
  return Math.min(dLeftWall, dBottom, dLeftLobe, dTopLobe);
}

function createAirUnknownContour(): FrameContour {
  const containsPoint = (x: number, y: number, inset = 0): boolean => {
    assertValidInset(inset);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
    const span = airUnknownXSpanZero(y);
    if (span === null || x < span[0] - EPS || x > span[1] + EPS) return false;
    if (inset === 0) return true;
    return airUnknownBoundaryDistance(x, y) >= inset - EPS;
  };

  const xSpan = (y: number, inset = 0): readonly [number, number] | null => {
    assertValidInset(inset);
    if (!Number.isFinite(y)) return null;
    const zeroSpan = airUnknownXSpanZero(y);
    if (zeroSpan === null) return null;
    if (inset === 0) return zeroSpan;
    if (airUnknownBoundaryDistance(BASE_CENTER_X, y) < inset - EPS) return null;

    let lo = 0;
    let hi = zeroSpan[1] - BASE_CENTER_X;
    for (let i = 0; i < 52; i += 1) {
      const mid = (lo + hi) * 0.5;
      if (airUnknownBoundaryDistance(BASE_CENTER_X + mid, y) >= inset) {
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
    const zeroSpan = airUnknownYSpanZero(x);
    if (zeroSpan === null) return null;
    if (inset === 0) return zeroSpan;

    const [y0Min, y0Max] = zeroSpan;
    // Locate the interior vertical peak of boundary distance along x.
    const samples = 32;
    let bestY = (y0Min + y0Max) * 0.5;
    let bestDist = -1;
    let bestIndex = 0;
    for (let i = 0; i <= samples; i += 1) {
      const y = y0Min + ((y0Max - y0Min) * i) / samples;
      const dist = airUnknownBoundaryDistance(x, y);
      if (dist > bestDist) {
        bestDist = dist;
        bestY = y;
        bestIndex = i;
      }
    }

    // Refine peak with golden-section maximization in its local bracket.
    let a = y0Min + ((y0Max - y0Min) * Math.max(0, bestIndex - 1)) / samples;
    let b = y0Min + ((y0Max - y0Min) * Math.min(samples, bestIndex + 1)) / samples;
    let c = b - (b - a) * INV_PHI;
    let d = a + (b - a) * INV_PHI;
    let fc = airUnknownBoundaryDistance(x, c);
    let fd = airUnknownBoundaryDistance(x, d);
    for (let i = 0; i < 28; i += 1) {
      if (fc > fd) {
        b = d;
        d = c;
        fd = fc;
        c = b - (b - a) * INV_PHI;
        fc = airUnknownBoundaryDistance(x, c);
      } else {
        a = c;
        c = d;
        fc = fd;
        d = a + (b - a) * INV_PHI;
        fd = airUnknownBoundaryDistance(x, d);
      }
    }
    const refinedY = (a + b) * 0.5;
    const refinedDist = airUnknownBoundaryDistance(x, refinedY);
    if (refinedDist > bestDist) {
      bestDist = refinedDist;
      bestY = refinedY;
    }

    if (bestDist < inset - EPS) return null;

    let loMin = y0Min;
    let hiMin = bestY;
    for (let i = 0; i < 52; i += 1) {
      const mid = (loMin + hiMin) * 0.5;
      if (airUnknownBoundaryDistance(x, mid) >= inset) {
        hiMin = mid;
      } else {
        loMin = mid;
      }
    }

    let loMax = bestY;
    let hiMax = y0Max;
    for (let i = 0; i < 52; i += 1) {
      const mid = (loMax + hiMax) * 0.5;
      if (airUnknownBoundaryDistance(x, mid) >= inset) {
        loMax = mid;
      } else {
        hiMax = mid;
      }
    }

    return [hiMin, loMax];
  };

  const midSpan = airUnknownXSpanZero(BASE_CENTER_Y);
  const leftX = midSpan?.[0] ?? AIR_UNKNOWN_LEFT_MIN_X;
  const rightX = midSpan?.[1] ?? 200 - AIR_UNKNOWN_LEFT_MIN_X;

  return finalizeContour(
    {
      nw: { x: 58, y: 68 },
      ne: { x: 142, y: 68 },
      se: { x: 148, y: 155 },
      sw: { x: 52, y: 155 },
      top: { x: 100, y: 42.5 },
      bottom: { x: 100, y: 155 },
      left: { x: leftX, y: 100 },
      right: { x: rightX, y: 100 },
    },
    xSpan,
    ySpan,
    containsPoint,
  );
}

function mirrorContourVertically(source: FrameContour): FrameContour {
  const mirrorPoint = (pt: Point2D): Point2D => ({
    x: pt.x,
    y: 200 - pt.y,
  });

  const mirrorRegion = (region: SafeZoneRegion): SafeZoneRegion =>
    createSafeZoneRegion(region.minX, 200 - region.maxY, region.maxX, 200 - region.minY);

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
      return source.xSpan(200 - y, inset);
    },
    ySpan(x: number, inset = 0): readonly [number, number] | null {
      const span = source.ySpan(x, inset);
      return span === null ? null : [200 - span[1], 200 - span[0]];
    },
    containsPoint(x: number, y: number, inset = 0): boolean {
      return source.containsPoint(x, 200 - y, inset);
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

function spaceUnknownXSpanZero(y: number): readonly [number, number] | null {
  if (y < SPACE_CAP_Y - EPS) return null;
  return airUnknownXSpanZero(y);
}

function spaceUnknownYSpanZero(x: number): readonly [number, number] | null {
  const span = airUnknownYSpanZero(x);
  if (span === null) return null;
  const yMin = Math.max(span[0], SPACE_CAP_Y);
  if (yMin > span[1] + EPS) return null;
  return [yMin, Math.max(yMin, span[1])];
}

function spaceUnknownBoundaryDistance(x: number, y: number): number {
  const xLeft = BASE_CENTER_X - Math.abs(x - BASE_CENTER_X);
  const dLeftWall = distanceToSegment(xLeft, y, 52, 132, 52, 155);
  const dBottom = distanceToSegment(xLeft, y, 52, 155, 100, 155);
  const dLeftLobe = distanceToCubicBezier(xLeft, y, AIR_UNKNOWN_LEFT_BEZIER, 0, 1);
  const dTopLobe = distanceToCubicBezier(xLeft, y, AIR_UNKNOWN_TOP_BEZIER, 0, SPACE_UNKNOWN_CAP_T0);
  const dCap = distanceToSegment(
    xLeft,
    y,
    SPACE_UNKNOWN_CAP_LEFT_X,
    SPACE_CAP_Y,
    BASE_CENTER_X,
    SPACE_CAP_Y,
  );
  return Math.min(dLeftWall, dBottom, dLeftLobe, dTopLobe, dCap);
}

function createSpaceUnknownContour(): FrameContour {
  const containsPoint = (x: number, y: number, inset = 0): boolean => {
    assertValidInset(inset);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
    const span = spaceUnknownXSpanZero(y);
    if (span === null || x < span[0] - EPS || x > span[1] + EPS) return false;
    if (inset === 0) return true;
    return spaceUnknownBoundaryDistance(x, y) >= inset - EPS;
  };

  const xSpan = (y: number, inset = 0): readonly [number, number] | null => {
    assertValidInset(inset);
    if (!Number.isFinite(y)) return null;
    const zeroSpan = spaceUnknownXSpanZero(y);
    if (zeroSpan === null) return null;
    if (inset === 0) return zeroSpan;
    if (spaceUnknownBoundaryDistance(BASE_CENTER_X, y) < inset - EPS) return null;

    let lo = 0;
    let hi = zeroSpan[1] - BASE_CENTER_X;
    for (let i = 0; i < 52; i += 1) {
      const mid = (lo + hi) * 0.5;
      if (spaceUnknownBoundaryDistance(BASE_CENTER_X + mid, y) >= inset) {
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
    const zeroSpan = spaceUnknownYSpanZero(x);
    if (zeroSpan === null) return null;
    if (inset === 0) return zeroSpan;

    const [y0Min, y0Max] = zeroSpan;
    const samples = 32;
    let bestY = (y0Min + y0Max) * 0.5;
    let bestDist = -1;
    let bestIndex = 0;
    for (let i = 0; i <= samples; i += 1) {
      const y = y0Min + ((y0Max - y0Min) * i) / samples;
      const dist = spaceUnknownBoundaryDistance(x, y);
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
    let fc = spaceUnknownBoundaryDistance(x, c);
    let fd = spaceUnknownBoundaryDistance(x, d);
    for (let i = 0; i < 28; i += 1) {
      if (fc > fd) {
        b = d;
        d = c;
        fd = fc;
        c = b - (b - a) * INV_PHI;
        fc = spaceUnknownBoundaryDistance(x, c);
      } else {
        a = c;
        c = d;
        fc = fd;
        d = a + (b - a) * INV_PHI;
        fd = spaceUnknownBoundaryDistance(x, d);
      }
    }
    const refinedY = (a + b) * 0.5;
    const refinedDist = spaceUnknownBoundaryDistance(x, refinedY);
    if (refinedDist > bestDist) {
      bestDist = refinedDist;
      bestY = refinedY;
    }

    if (bestDist < inset - EPS) return null;

    let loMin = y0Min;
    let hiMin = bestY;
    for (let i = 0; i < 52; i += 1) {
      const mid = (loMin + hiMin) * 0.5;
      if (spaceUnknownBoundaryDistance(x, mid) >= inset) {
        hiMin = mid;
      } else {
        loMin = mid;
      }
    }

    let loMax = bestY;
    let hiMax = y0Max;
    for (let i = 0; i < 52; i += 1) {
      const mid = (loMax + hiMax) * 0.5;
      if (spaceUnknownBoundaryDistance(x, mid) >= inset) {
        loMax = mid;
      } else {
        hiMax = mid;
      }
    }

    return [hiMin, loMax];
  };

  const midSpan = spaceUnknownXSpanZero(BASE_CENTER_Y);
  const leftX = midSpan?.[0] ?? AIR_UNKNOWN_LEFT_MIN_X;
  const rightX = midSpan?.[1] ?? 200 - AIR_UNKNOWN_LEFT_MIN_X;

  return finalizeContour(
    {
      nw: { x: 58, y: 68 },
      ne: { x: 142, y: 68 },
      se: { x: 148, y: 155 },
      sw: { x: 52, y: 155 },
      top: { x: BASE_CENTER_X, y: SPACE_CAP_Y },
      bottom: { x: BASE_CENTER_X, y: 155 },
      left: { x: leftX, y: BASE_CENTER_Y },
      right: { x: rightX, y: BASE_CENTER_Y },
    },
    xSpan,
    ySpan,
    containsPoint,
  );
}

type ContourCacheKey =
  | 'land-rect'
  | 'circle'
  | 'diamond'
  | 'square'
  | 'quatrefoil'
  | 'air-friend'
  | 'air-hostile'
  | 'air-unknown'
  | 'space-friend'
  | 'space-hostile'
  | 'space-neutral'
  | 'space-unknown'
  | 'sub-friend'
  | 'sub-hostile'
  | 'sub-unknown';

const contourCache = new Map<ContourCacheKey, FrameContour>();

function getOrCreateContour(key: ContourCacheKey): FrameContour {
  const cached = contourCache.get(key);
  if (cached !== undefined) {
    return cached;
  }

  let created: FrameContour;
  switch (key) {
    case 'land-rect':
      created = createRectContour(28, 52, 172, 148);
      break;
    case 'circle':
      created = createCircleContour(56);
      break;
    case 'diamond':
      created = createDiamondContour(68);
      break;
    case 'square':
      created = createRectContour(45, 45, 155, 155);
      break;
    case 'quatrefoil':
      created = createQuatrefoilContour();
      break;
    case 'air-friend':
      created = createAirFriendContour();
      break;
    case 'air-hostile':
      created = createAirHostileContour();
      break;
    case 'air-unknown':
      created = createAirUnknownContour();
      break;
    case 'space-friend':
      created = createConvexCappedContour(getOrCreateContour('air-friend'), SPACE_CAP_Y);
      break;
    case 'space-hostile':
      created = createConvexCappedContour(getOrCreateContour('air-hostile'), SPACE_CAP_Y);
      break;
    case 'space-neutral':
      created = createRectContour(45, SPACE_CAP_Y, 155, 155);
      break;
    case 'space-unknown':
      created = createSpaceUnknownContour();
      break;
    case 'sub-friend':
      created = mirrorContourVertically(getOrCreateContour('air-friend'));
      break;
    case 'sub-hostile':
      created = mirrorContourVertically(getOrCreateContour('air-hostile'));
      break;
    case 'sub-unknown':
      created = mirrorContourVertically(getOrCreateContour('air-unknown'));
      break;
  }

  contourCache.set(key, created);
  return created;
}

/**
 * Resolves the exact analytical `FrameContour` for any MIL-STD-2525D/E battle dimension
 * and affiliation shape identity.
 */
export function resolveFrameContour(
  dimension: BattleDimension,
  shape: AffiliationPaletteKey,
): FrameContour {
  if (dimension === 'air') {
    switch (shape) {
      case 'friend':
        return getOrCreateContour('air-friend');
      case 'hostile':
        return getOrCreateContour('air-hostile');
      case 'neutral':
        return getOrCreateContour('square');
      case 'unknown':
        return getOrCreateContour('air-unknown');
    }
  }

  if (dimension === 'space') {
    switch (shape) {
      case 'friend':
        return getOrCreateContour('space-friend');
      case 'hostile':
        return getOrCreateContour('space-hostile');
      case 'neutral':
        return getOrCreateContour('space-neutral');
      case 'unknown':
        return getOrCreateContour('space-unknown');
    }
  }

  if (dimension === 'sea-subsurface') {
    switch (shape) {
      case 'friend':
        return getOrCreateContour('sub-friend');
      case 'hostile':
        return getOrCreateContour('sub-hostile');
      case 'neutral':
        return getOrCreateContour('square');
      case 'unknown':
        return getOrCreateContour('sub-unknown');
    }
  }

  if (dimension === 'control-measure') {
    return getOrCreateContour('square');
  }

  switch (shape) {
    case 'friend':
      return dimension === 'land-equipment' || dimension === 'sea-surface'
        ? getOrCreateContour('circle')
        : getOrCreateContour('land-rect');
    case 'hostile':
      return getOrCreateContour('diamond');
    case 'neutral':
      return getOrCreateContour('square');
    case 'unknown':
      return getOrCreateContour('quatrefoil');
  }
}
