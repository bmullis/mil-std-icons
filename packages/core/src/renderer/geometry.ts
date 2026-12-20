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
