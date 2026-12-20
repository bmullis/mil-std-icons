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

/**
 * Calibrated interior safe zones for Main Icons and Sector 1/2 Modifiers (Ticket 004 contract).
 * All three regions stay strictly inside every affiliation frame shape, including angled
 * Hostile diamond, Air Hostile pointed roof, and Sea Subsurface Hostile V-bottom edges.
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
