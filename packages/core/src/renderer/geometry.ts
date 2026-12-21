import type { SvgChildNode } from '../svg/types.js';

/** Immutable 2D coordinate in base symbol coordinate space. */
export interface Point2D {
  readonly x: number;
  readonly y: number;
}

/** Axis-aligned 2D bounding box in base symbol coordinate space. */
export interface BoundingBox {
  readonly minX: number;
  readonly minY: number;
  readonly maxX: number;
  readonly maxY: number;
}

/** Mutable bounding box accumulator used while composing symbol layers. */
export interface MutableBoundingBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

/** Rectangular region with center and dimensions in base symbol coordinates. */
export interface SafeZoneRegion extends BoundingBox {
  readonly centerX: number;
  readonly centerY: number;
  readonly width: number;
  readonly height: number;
}

/**
 * Calibrated interior safe zones guaranteed to fit inside all four affiliation frames
 * (Friend, Hostile diamond, Neutral square, Unknown quatrefoil, and open arches).
 */
export interface FrameSafeZone {
  readonly mainIcon: SafeZoneRegion;
  readonly modifier1: SafeZoneRegion;
  readonly modifier2: SafeZoneRegion;
}

/**
 * Analytical inner boundary model for a Tactical Symbol Frame.
 * Provides exact edge-to-edge full-frame attachment anchors, interior chord queries,
 * perpendicular-inset containment checks, and frame-contour-aware Sector 1/2 regions.
 */
export interface FrameContour {
  /** Northwest diagonal anchor on the inner frame contour. */
  readonly nw: Point2D;
  /** Northeast diagonal anchor on the inner frame contour. */
  readonly ne: Point2D;
  /** Southeast diagonal anchor on the inner frame contour. */
  readonly se: Point2D;
  /** Southwest diagonal anchor on the inner frame contour. */
  readonly sw: Point2D;
  /** North (top) apex anchor on the inner frame contour (`x = 100`). */
  readonly top: Point2D;
  /** South (bottom) apex anchor on the inner frame contour (`x = 100`). */
  readonly bottom: Point2D;
  /** West (left) apex anchor on the inner frame contour (`y = 100`). */
  readonly left: Point2D;
  /** East (right) apex anchor on the inner frame contour (`y = 100`). */
  readonly right: Point2D;
  /**
   * Returns the exact analytical interior horizontal chord `[xMin, xMax]` at vertical coordinate `y`,
   * inset perpendicularly inward from the frame contour by `inset` base units (default `0`),
   * or `null` when `y` lies outside the inset interior.
   */
  xSpan(y: number, inset?: number): readonly [number, number] | null;
  /**
   * Returns the exact analytical interior vertical chord `[yMin, yMax]` at horizontal coordinate `x`,
   * inset perpendicularly inward from the frame contour by `inset` base units (default `0`),
   * or `null` when `x` lies outside the inset interior.
   */
  ySpan(x: number, inset?: number): readonly [number, number] | null;
  /**
   * Returns `true` when `(x, y)` lies on or inside the frame contour inset perpendicularly
   * inward by `inset` base units (default `0`).
   */
  containsPoint(x: number, y: number, inset?: number): boolean;
  /**
   * Frame-contour-aware Sector 1 (`modifier1`) region (`y ∈ [58, 68]`),
   * horizontally derived from `xSpan(y, 5)` across the band and capped at `[64, 136]`.
   */
  readonly sector1Bounds: SafeZoneRegion;
  /**
   * Frame-contour-aware Sector 2 (`modifier2`) region (`y ∈ [132, 142]`),
   * horizontally derived from `xSpan(y, 5)` across the band and capped at `[64, 136]`.
   */
  readonly sector2Bounds: SafeZoneRegion;
}

/**
 * Standardized 8-vertex MIL-STD-2525D/E Construction Octagon for center-zone Main Icons,
 * paired with frame-contour-aware Sector 1/2 bounds and universal fallback sub-boxes.
 */
export interface ConstructionOctagon {
  /** Clockwise 8 vertices of the MIL-STD Construction Octagon in base coordinates. */
  readonly vertices: readonly [
    Point2D,
    Point2D,
    Point2D,
    Point2D,
    Point2D,
    Point2D,
    Point2D,
    Point2D,
  ];
  /** Axis-aligned bounding region of the octagon (`[56, 144] x [70, 130]`, `88 x 60`). */
  readonly bounds: SafeZoneRegion;
  /** Universal frame-agnostic Sector 1 fallback band (`[88, 112] x [58, 68]`). */
  readonly sector1Fallback: SafeZoneRegion;
  /** Universal frame-agnostic Sector 2 fallback band (`[88, 112] x [132, 142]`). */
  readonly sector2Fallback: SafeZoneRegion;
  /**
   * Sector 1 (`modifier1`) region (`y ∈ [58, 68]`).
   * On `CONSTRUCTION_OCTAGON`, matches `sector1Fallback`; on `frame.octagon`, matches `frame.contour.sector1Bounds`.
   */
  readonly sector1: SafeZoneRegion;
  /**
   * Sector 2 (`modifier2`) region (`y ∈ [132, 142]`).
   * On `CONSTRUCTION_OCTAGON`, matches `sector2Fallback`; on `frame.octagon`, matches `frame.contour.sector2Bounds`.
   */
  readonly sector2: SafeZoneRegion;
  /**
   * Returns `true` when `(x, y)` lies on or inside the 8-vertex Construction Octagon,
   * optionally inset perpendicularly inward by `inset` base units (default `0`).
   */
  containsPoint(x: number, y: number, inset?: number): boolean;
  /**
   * Returns the horizontal chord `[xMin, xMax]` inside the Construction Octagon at vertical
   * coordinate `y` (optionally inset perpendicularly inward by `inset` base units, default `0`),
   * or `null` when `y` lies outside the inset octagon.
   */
  xSpan(y: number, inset?: number): readonly [number, number] | null;
}

/** Normalized horizontal center of the base symbol coordinate space. */
export const BASE_CENTER_X = 100 as const;

/** Normalized vertical center of the base symbol coordinate space. */
export const BASE_CENTER_Y = 100 as const;

/**
 * Nominal base coordinate span mapped to `options.size` CSS pixels.
 * Keeping a fixed nominal reference preserves consistent frame scale across symbols
 * even when exterior amplifiers or HQ staffs expand the computed `viewBox`.
 */
export const BASE_NOMINAL_SIZE = 160 as const;

const GEOMETRY_EPSILON = 1e-9;
const OCTAGON_CHAMFER_NORM = Math.hypot(9, 10);

function assertValidInset(inset: number): void {
  if (typeof inset !== 'number' || !Number.isFinite(inset) || inset < 0) {
    throw new RangeError(`Invalid inset ${String(inset)}: expected a finite number >= 0.`);
  }
}

/** Creates an immutable `SafeZoneRegion` from explicit min/max bounds. */
export function createSafeZoneRegion(
  minX: number,
  minY: number,
  maxX: number,
  maxY: number,
): SafeZoneRegion {
  return {
    minX,
    minY,
    maxX,
    maxY,
    centerX: (minX + maxX) / 2,
    centerY: (minY + maxY) / 2,
    width: maxX - minX,
    height: maxY - minY,
  };
}

/**
 * Universal frame-agnostic Sector 1 (`modifier1`) fallback band (`[88, 112] x [58, 68]`).
 * Maintains `>= 5.25` base units perpendicular clearance across all 16 frame contours.
 */
export const SECTOR1_FALLBACK_BOUNDS: SafeZoneRegion = createSafeZoneRegion(88, 58, 112, 68);

/**
 * Universal frame-agnostic Sector 2 (`modifier2`) fallback band (`[88, 112] x [132, 142]`).
 * Maintains `>= 5.25` base units perpendicular clearance across all 16 frame contours.
 */
export const SECTOR2_FALLBACK_BOUNDS: SafeZoneRegion = createSafeZoneRegion(88, 132, 112, 142);

const OCTAGON_VERTICES: ConstructionOctagon['vertices'] = [
  { x: 76, y: 70 },
  { x: 124, y: 70 },
  { x: 144, y: 88 },
  { x: 144, y: 112 },
  { x: 124, y: 130 },
  { x: 76, y: 130 },
  { x: 56, y: 112 },
  { x: 56, y: 88 },
];

const OCTAGON_BOUNDS: SafeZoneRegion = createSafeZoneRegion(56, 70, 144, 130);

function octagonContainsPoint(x: number, y: number, inset = 0): boolean {
  assertValidInset(inset);
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    return false;
  }
  const dx = Math.abs(x - BASE_CENTER_X);
  const dy = Math.abs(y - BASE_CENTER_Y);
  const maxDx = 44 - inset;
  const maxDy = 30 - inset;
  if (maxDx < -GEOMETRY_EPSILON || maxDy < -GEOMETRY_EPSILON) {
    return false;
  }
  return (
    dx <= maxDx + GEOMETRY_EPSILON &&
    dy <= maxDy + GEOMETRY_EPSILON &&
    9 * dx + 10 * dy <= 516 - inset * OCTAGON_CHAMFER_NORM + GEOMETRY_EPSILON
  );
}

function octagonXSpan(y: number, inset = 0): readonly [number, number] | null {
  assertValidInset(inset);
  if (!Number.isFinite(y)) {
    return null;
  }
  const dy = Math.abs(y - BASE_CENTER_Y);
  const maxDy = 30 - inset;
  if (maxDy < -GEOMETRY_EPSILON || dy > maxDy + GEOMETRY_EPSILON) {
    return null;
  }
  const maxDxWall = 44 - inset;
  const maxDxChamfer = (516 - inset * OCTAGON_CHAMFER_NORM - 10 * dy) / 9;
  const dx = Math.min(maxDxWall, maxDxChamfer);
  if (dx < -GEOMETRY_EPSILON) {
    return null;
  }
  const clamped = Math.max(0, dx);
  return [BASE_CENTER_X - clamped, BASE_CENTER_X + clamped];
}

/**
 * Creates a `ConstructionOctagon` instance bound to frame-contour-aware Sector 1/2 regions.
 */
export function createConstructionOctagon(
  sector1: SafeZoneRegion = SECTOR1_FALLBACK_BOUNDS,
  sector2: SafeZoneRegion = SECTOR2_FALLBACK_BOUNDS,
): ConstructionOctagon {
  return {
    vertices: OCTAGON_VERTICES,
    bounds: OCTAGON_BOUNDS,
    sector1Fallback: SECTOR1_FALLBACK_BOUNDS,
    sector2Fallback: SECTOR2_FALLBACK_BOUNDS,
    sector1,
    sector2,
    containsPoint: octagonContainsPoint,
    xSpan: octagonXSpan,
  };
}

/**
 * Standardized 8-vertex MIL-STD-2525D/E Construction Octagon (`[56, 144] x [70, 130]`).
 * Every vertex maintains `>= 5.92` base units perpendicular clearance inside all 16 frame contours.
 */
export const CONSTRUCTION_OCTAGON: ConstructionOctagon = createConstructionOctagon(
  SECTOR1_FALLBACK_BOUNDS,
  SECTOR2_FALLBACK_BOUNDS,
);

/**
 * Calibrated interior safe zones for Main Icons and Sector 1/2 Modifiers (Ticket 004 contract).
 * Retained for backward compatibility alongside `CONSTRUCTION_OCTAGON` and `FrameContour`.
 */
export const FRAME_SAFE_ZONE: FrameSafeZone = {
  mainIcon: {
    minX: 68,
    minY: 74,
    maxX: 132,
    maxY: 126,
    centerX: 100,
    centerY: 100,
    width: 64,
    height: 52,
  },
  modifier1: {
    minX: 86,
    minY: 58,
    maxX: 114,
    maxY: 70,
    centerX: 100,
    centerY: 64,
    width: 28,
    height: 12,
  },
  modifier2: {
    minX: 86,
    minY: 130,
    maxX: 114,
    maxY: 142,
    centerX: 100,
    centerY: 136,
    width: 28,
    height: 12,
  },
};

/** Clones an immutable `BoundingBox` into a mutable accumulator. */
export function cloneBBox(box: BoundingBox): MutableBoundingBox {
  return {
    minX: box.minX,
    minY: box.minY,
    maxX: box.maxX,
    maxY: box.maxY,
  };
}

/** Expands `target` in-place to include `addition`. */
export function expandBBox(target: MutableBoundingBox, addition: BoundingBox): void {
  if (addition.minX < target.minX) target.minX = addition.minX;
  if (addition.minY < target.minY) target.minY = addition.minY;
  if (addition.maxX > target.maxX) target.maxX = addition.maxX;
  if (addition.maxY > target.maxY) target.maxY = addition.maxY;
}

/** Expands `target` in-place to include a single point `(x, y)`. */
export function expandBBoxPoint(target: MutableBoundingBox, x: number, y: number): void {
  if (x < target.minX) target.minX = x;
  if (y < target.minY) target.minY = y;
  if (x > target.maxX) target.maxX = x;
  if (y > target.maxY) target.maxY = y;
}

/** Returns a new `BoundingBox` expanded uniformly by `padding` on all sides. */
export function padBBox(box: BoundingBox, padding: number): BoundingBox {
  return {
    minX: Math.floor(box.minX - padding),
    minY: Math.floor(box.minY - padding),
    maxX: Math.ceil(box.maxX + padding),
    maxY: Math.ceil(box.maxY + padding),
  };
}

/** Exact geometric bounding box and maximum half-stroke measured from a list of SVG AST nodes. */
export interface MeasuredSvgBounds {
  readonly bbox: BoundingBox;
  readonly maxHalfStroke: number;
}

const SVG_PATH_TOKEN_RE = /[a-zA-Z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g;
const SVG_NUMBER_RE = /[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g;

function evalQuad1D(p0: number, p1: number, p2: number, t: number): number {
  const mt = 1 - t;
  return mt * mt * p0 + 2 * mt * t * p1 + t * t * p2;
}

function expandQuadBezier(
  bbox: MutableBoundingBox,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): void {
  expandBBoxPoint(bbox, x0, y0);
  expandBBoxPoint(bbox, x2, y2);
  const denX = x0 - 2 * x1 + x2;
  if (Math.abs(denX) > 1e-12) {
    const tx = (x0 - x1) / denX;
    if (tx > 0 && tx < 1) {
      expandBBoxPoint(bbox, evalQuad1D(x0, x1, x2, tx), evalQuad1D(y0, y1, y2, tx));
    }
  }
  const denY = y0 - 2 * y1 + y2;
  if (Math.abs(denY) > 1e-12) {
    const ty = (y0 - y1) / denY;
    if (ty > 0 && ty < 1) {
      expandBBoxPoint(bbox, evalQuad1D(x0, x1, x2, ty), evalQuad1D(y0, y1, y2, ty));
    }
  }
}

function evalCubic1D(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const mt = 1 - t;
  return mt * mt * mt * p0 + 3 * mt * mt * t * p1 + 3 * mt * t * t * p2 + t * t * t * p3;
}

function collectCubicExtremaT(p0: number, p1: number, p2: number, p3: number): readonly number[] {
  const a = -p0 + 3 * p1 - 3 * p2 + p3;
  const b = p0 - 2 * p1 + p2;
  const c = p1 - p0;
  const roots: number[] = [];
  if (Math.abs(a) < 1e-12) {
    if (Math.abs(b) > 1e-12) {
      const t = -c / (2 * b);
      if (t > 0 && t < 1) roots.push(t);
    }
    return roots;
  }
  const disc = b * b - a * c;
  if (disc < 0) return roots;
  const sqrtDisc = Math.sqrt(disc);
  const t1 = (-b + sqrtDisc) / a;
  const t2 = (-b - sqrtDisc) / a;
  if (t1 > 0 && t1 < 1) roots.push(t1);
  if (t2 > 0 && t2 < 1) roots.push(t2);
  return roots;
}

function expandCubicBezier(
  bbox: MutableBoundingBox,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  x3: number,
  y3: number,
): void {
  expandBBoxPoint(bbox, x0, y0);
  expandBBoxPoint(bbox, x3, y3);
  for (const t of collectCubicExtremaT(x0, x1, x2, x3)) {
    expandBBoxPoint(bbox, evalCubic1D(x0, x1, x2, x3, t), evalCubic1D(y0, y1, y2, y3, t));
  }
  for (const t of collectCubicExtremaT(y0, y1, y2, y3)) {
    expandBBoxPoint(bbox, evalCubic1D(x0, x1, x2, x3, t), evalCubic1D(y0, y1, y2, y3, t));
  }
}

function vectorAngle(ux: number, uy: number, vx: number, vy: number): number {
  const mag = Math.hypot(ux, uy) * Math.hypot(vx, vy);
  if (mag === 0) return 0;
  const cos = Math.max(-1, Math.min(1, (ux * vx + uy * vy) / mag));
  const sign = ux * vy - uy * vx < 0 ? -1 : 1;
  return sign * Math.acos(cos);
}

function isAngleInSweep(angle: number, start: number, delta: number): boolean {
  const twoPi = Math.PI * 2;
  if (delta >= 0) {
    let diff = (angle - start) % twoPi;
    if (diff < 0) diff += twoPi;
    return diff <= delta + 1e-9;
  }
  let diff = (start - angle) % twoPi;
  if (diff < 0) diff += twoPi;
  return diff <= -delta + 1e-9;
}

function expandEllipticalArc(
  bbox: MutableBoundingBox,
  x1: number,
  y1: number,
  rxIn: number,
  ryIn: number,
  xAxisRotationDeg: number,
  largeArcFlag: number,
  sweepFlag: number,
  x2: number,
  y2: number,
): void {
  expandBBoxPoint(bbox, x1, y1);
  expandBBoxPoint(bbox, x2, y2);
  let rx = Math.abs(rxIn);
  let ry = Math.abs(ryIn);
  if (rx === 0 || ry === 0 || (x1 === x2 && y1 === y2)) {
    return;
  }

  const phi = (xAxisRotationDeg * Math.PI) / 180;
  const cosPhi = Math.cos(phi);
  const sinPhi = Math.sin(phi);
  const dx2 = (x1 - x2) * 0.5;
  const dy2 = (y1 - y2) * 0.5;
  const x1p = cosPhi * dx2 + sinPhi * dy2;
  const y1p = -sinPhi * dx2 + cosPhi * dy2;

  const lambda = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry);
  if (lambda > 1) {
    const scale = Math.sqrt(lambda);
    rx *= scale;
    ry *= scale;
  }

  const rx2 = rx * rx;
  const ry2 = ry * ry;
  const x1p2 = x1p * x1p;
  const y1p2 = y1p * y1p;
  const den = rx2 * y1p2 + ry2 * x1p2;
  const num = Math.max(0, rx2 * ry2 - den);
  const coef = (largeArcFlag === sweepFlag ? -1 : 1) * Math.sqrt(den === 0 ? 0 : num / den);
  const cxp = coef * ((rx * y1p) / ry);
  const cyp = coef * (-(ry * x1p) / rx);

  const cx = cosPhi * cxp - sinPhi * cyp + (x1 + x2) * 0.5;
  const cy = sinPhi * cxp + cosPhi * cyp + (y1 + y2) * 0.5;

  const ux = (x1p - cxp) / rx;
  const uy = (y1p - cyp) / ry;
  const vx = (-x1p - cxp) / rx;
  const vy = (-y1p - cyp) / ry;

  const theta1 = vectorAngle(1, 0, ux, uy);
  let dTheta = vectorAngle(ux, uy, vx, vy);
  if (sweepFlag === 0 && dTheta > 0) {
    dTheta -= Math.PI * 2;
  } else if (sweepFlag !== 0 && dTheta < 0) {
    dTheta += Math.PI * 2;
  }

  const tX = Math.atan2(-ry * sinPhi, rx * cosPhi);
  const tY = Math.atan2(ry * cosPhi, rx * sinPhi);
  for (const angle of [tX, tX + Math.PI, tY, tY + Math.PI]) {
    if (isAngleInSweep(angle, theta1, dTheta)) {
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const px = cx + rx * cosA * cosPhi - ry * sinA * sinPhi;
      const py = cy + rx * cosA * sinPhi + ry * sinA * cosPhi;
      expandBBoxPoint(bbox, px, py);
    }
  }
}

function expandPathData(bbox: MutableBoundingBox, d: string): boolean {
  const tokens = d.match(SVG_PATH_TOKEN_RE);
  if (tokens === null || tokens.length === 0) return false;

  let hasPoint = false;
  let i = 0;
  let cmd = '';
  let cx = 0;
  let cy = 0;
  let startX = 0;
  let startY = 0;
  let prevCtrlX = 0;
  let prevCtrlY = 0;
  let prevCmd = '';

  const isCommandToken = (tok: string | undefined): boolean =>
    tok !== undefined && /^[a-zA-Z]$/.test(tok);

  const readNum = (): number => {
    const val = Number(tokens[i]);
    i += 1;
    return Number.isFinite(val) ? val : 0;
  };

  while (i < tokens.length) {
    const next = tokens[i];
    if (isCommandToken(next)) {
      cmd = next as string;
      i += 1;
    } else if (cmd === '') {
      break;
    }

    switch (cmd) {
      case 'M':
      case 'm': {
        const nx = readNum();
        const ny = readNum();
        cx = cmd === 'm' ? cx + nx : nx;
        cy = cmd === 'm' ? cy + ny : ny;
        startX = cx;
        startY = cy;
        expandBBoxPoint(bbox, cx, cy);
        hasPoint = true;
        prevCmd = cmd;
        cmd = cmd === 'm' ? 'l' : 'L';
        break;
      }
      case 'L':
      case 'l': {
        const nx = readNum();
        const ny = readNum();
        cx = cmd === 'l' ? cx + nx : nx;
        cy = cmd === 'l' ? cy + ny : ny;
        expandBBoxPoint(bbox, cx, cy);
        hasPoint = true;
        prevCmd = cmd;
        break;
      }
      case 'H':
      case 'h': {
        const nx = readNum();
        cx = cmd === 'h' ? cx + nx : nx;
        expandBBoxPoint(bbox, cx, cy);
        hasPoint = true;
        prevCmd = cmd;
        break;
      }
      case 'V':
      case 'v': {
        const ny = readNum();
        cy = cmd === 'v' ? cy + ny : ny;
        expandBBoxPoint(bbox, cx, cy);
        hasPoint = true;
        prevCmd = cmd;
        break;
      }
      case 'Q':
      case 'q': {
        const qx1 = readNum();
        const qy1 = readNum();
        const qx = readNum();
        const qy = readNum();
        const ctrlX = cmd === 'q' ? cx + qx1 : qx1;
        const ctrlY = cmd === 'q' ? cy + qy1 : qy1;
        const ex = cmd === 'q' ? cx + qx : qx;
        const ey = cmd === 'q' ? cy + qy : qy;
        expandQuadBezier(bbox, cx, cy, ctrlX, ctrlY, ex, ey);
        prevCtrlX = ctrlX;
        prevCtrlY = ctrlY;
        cx = ex;
        cy = ey;
        hasPoint = true;
        prevCmd = cmd;
        break;
      }
      case 'T':
      case 't': {
        const tx = readNum();
        const ty = readNum();
        const ctrlX =
          prevCmd === 'Q' || prevCmd === 'q' || prevCmd === 'T' || prevCmd === 't'
            ? 2 * cx - prevCtrlX
            : cx;
        const ctrlY =
          prevCmd === 'Q' || prevCmd === 'q' || prevCmd === 'T' || prevCmd === 't'
            ? 2 * cy - prevCtrlY
            : cy;
        const ex = cmd === 't' ? cx + tx : tx;
        const ey = cmd === 't' ? cy + ty : ty;
        expandQuadBezier(bbox, cx, cy, ctrlX, ctrlY, ex, ey);
        prevCtrlX = ctrlX;
        prevCtrlY = ctrlY;
        cx = ex;
        cy = ey;
        hasPoint = true;
        prevCmd = cmd;
        break;
      }
      case 'C':
      case 'c': {
        const c1x = readNum();
        const c1y = readNum();
        const c2x = readNum();
        const c2y = readNum();
        const exRaw = readNum();
        const eyRaw = readNum();
        const x1 = cmd === 'c' ? cx + c1x : c1x;
        const y1 = cmd === 'c' ? cy + c1y : c1y;
        const x2 = cmd === 'c' ? cx + c2x : c2x;
        const y2 = cmd === 'c' ? cy + c2y : c2y;
        const ex = cmd === 'c' ? cx + exRaw : exRaw;
        const ey = cmd === 'c' ? cy + eyRaw : eyRaw;
        expandCubicBezier(bbox, cx, cy, x1, y1, x2, y2, ex, ey);
        prevCtrlX = x2;
        prevCtrlY = y2;
        cx = ex;
        cy = ey;
        hasPoint = true;
        prevCmd = cmd;
        break;
      }
      case 'S':
      case 's': {
        const c2x = readNum();
        const c2y = readNum();
        const exRaw = readNum();
        const eyRaw = readNum();
        const x1 =
          prevCmd === 'C' || prevCmd === 'c' || prevCmd === 'S' || prevCmd === 's'
            ? 2 * cx - prevCtrlX
            : cx;
        const y1 =
          prevCmd === 'C' || prevCmd === 'c' || prevCmd === 'S' || prevCmd === 's'
            ? 2 * cy - prevCtrlY
            : cy;
        const x2 = cmd === 's' ? cx + c2x : c2x;
        const y2 = cmd === 's' ? cy + c2y : c2y;
        const ex = cmd === 's' ? cx + exRaw : exRaw;
        const ey = cmd === 's' ? cy + eyRaw : eyRaw;
        expandCubicBezier(bbox, cx, cy, x1, y1, x2, y2, ex, ey);
        prevCtrlX = x2;
        prevCtrlY = y2;
        cx = ex;
        cy = ey;
        hasPoint = true;
        prevCmd = cmd;
        break;
      }
      case 'A':
      case 'a': {
        const rx = readNum();
        const ry = readNum();
        const rot = readNum();
        const largeArc = readNum();
        const sweep = readNum();
        const exRaw = readNum();
        const eyRaw = readNum();
        const ex = cmd === 'a' ? cx + exRaw : exRaw;
        const ey = cmd === 'a' ? cy + eyRaw : eyRaw;
        expandEllipticalArc(bbox, cx, cy, rx, ry, rot, largeArc, sweep, ex, ey);
        cx = ex;
        cy = ey;
        hasPoint = true;
        prevCmd = cmd;
        break;
      }
      case 'Z':
      case 'z': {
        cx = startX;
        cy = startY;
        prevCmd = cmd;
        cmd = '';
        break;
      }
      default: {
        cmd = '';
        break;
      }
    }
  }

  return hasPoint;
}

/**
 * Measures the exact geometric bounding box and maximum half-stroke width across a list of
 * SVG AST nodes (supporting `rect`, `circle`, `line`, `polygon`, `polyline`, `path`, `text`, and `g`).
 * Returns `undefined` when no geometric primitives are present.
 */
export function measureSvgNodesBounds(
  nodes: readonly SvgChildNode[],
): MeasuredSvgBounds | undefined {
  const acc: MutableBoundingBox = {
    minX: Number.POSITIVE_INFINITY,
    minY: Number.POSITIVE_INFINITY,
    maxX: Number.NEGATIVE_INFINITY,
    maxY: Number.NEGATIVE_INFINITY,
  };
  let hasGeometry = false;
  let maxHalfStroke = 0;

  function visit(node: SvgChildNode): void {
    if (node.kind !== 'element') return;
    const attrs = node.attrs ?? {};

    if (attrs.stroke !== undefined && attrs.stroke !== 'none') {
      const sw = Number(attrs['stroke-width']);
      if (Number.isFinite(sw) && sw > 0) {
        const half = sw * 0.5;
        if (half > maxHalfStroke) maxHalfStroke = half;
      }
    }

    switch (node.tag) {
      case 'rect': {
        const x = Number(attrs.x ?? 0);
        const y = Number(attrs.y ?? 0);
        const w = Number(attrs.width ?? 0);
        const h = Number(attrs.height ?? 0);
        if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(w) && Number.isFinite(h)) {
          expandBBoxPoint(acc, x, y);
          expandBBoxPoint(acc, x + w, y + h);
          hasGeometry = true;
        }
        break;
      }
      case 'circle': {
        const cx = Number(attrs.cx ?? 0);
        const cy = Number(attrs.cy ?? 0);
        const r = Math.abs(Number(attrs.r ?? 0));
        if (Number.isFinite(cx) && Number.isFinite(cy) && Number.isFinite(r)) {
          expandBBoxPoint(acc, cx - r, cy - r);
          expandBBoxPoint(acc, cx + r, cy + r);
          hasGeometry = true;
        }
        break;
      }
      case 'line': {
        const x1 = Number(attrs.x1 ?? 0);
        const y1 = Number(attrs.y1 ?? 0);
        const x2 = Number(attrs.x2 ?? 0);
        const y2 = Number(attrs.y2 ?? 0);
        if (
          Number.isFinite(x1) &&
          Number.isFinite(y1) &&
          Number.isFinite(x2) &&
          Number.isFinite(y2)
        ) {
          expandBBoxPoint(acc, x1, y1);
          expandBBoxPoint(acc, x2, y2);
          hasGeometry = true;
        }
        break;
      }
      case 'polygon':
      case 'polyline': {
        if (typeof attrs.points === 'string') {
          const nums = attrs.points.match(SVG_NUMBER_RE);
          if (nums !== null) {
            for (let idx = 0; idx + 1 < nums.length; idx += 2) {
              const px = Number(nums[idx]);
              const py = Number(nums[idx + 1]);
              if (Number.isFinite(px) && Number.isFinite(py)) {
                expandBBoxPoint(acc, px, py);
                hasGeometry = true;
              }
            }
          }
        }
        break;
      }
      case 'path': {
        if (typeof attrs.d === 'string' && expandPathData(acc, attrs.d)) {
          hasGeometry = true;
        }
        break;
      }
      case 'text': {
        const x = Number(attrs.x ?? 0);
        const y = Number(attrs.y ?? 0);
        const fontSize = Number(attrs['font-size'] ?? 14);
        if (Number.isFinite(x) && Number.isFinite(y)) {
          const fs = Number.isFinite(fontSize) && fontSize > 0 ? fontSize : 14;
          const textLen = (node.children ?? []).reduce(
            (sum, child) => (child.kind === 'text' ? sum + child.text.length : sum),
            0,
          );
          const estHalfW = Math.max(fs * 0.4, textLen * fs * 0.32);
          const halfH = fs * 0.55;
          expandBBoxPoint(acc, x - estHalfW, y - halfH);
          expandBBoxPoint(acc, x + estHalfW, y + halfH);
          hasGeometry = true;
        }
        break;
      }
      default:
        break;
    }

    for (const child of node.children ?? []) {
      visit(child);
    }
  }

  for (const node of nodes) {
    visit(node);
  }

  if (!hasGeometry) {
    return undefined;
  }

  return {
    bbox: {
      minX: acc.minX,
      minY: acc.minY,
      maxX: acc.maxX,
      maxY: acc.maxY,
    },
    maxHalfStroke,
  };
}
