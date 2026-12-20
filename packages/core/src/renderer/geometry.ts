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
 */
export const FRAME_SAFE_ZONE: FrameSafeZone = {
  mainIcon: {
    minX: 66,
    minY: 72,
    maxX: 134,
    maxY: 128,
    centerX: 100,
    centerY: 100,
    width: 68,
    height: 56,
  },
  modifier1: {
    minX: 76,
    minY: 54,
    maxX: 124,
    maxY: 70,
    centerX: 100,
    centerY: 62,
    width: 48,
    height: 16,
  },
  modifier2: {
    minX: 76,
    minY: 130,
    maxX: 124,
    maxY: 146,
    centerX: 100,
    centerY: 138,
    width: 48,
    height: 16,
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
