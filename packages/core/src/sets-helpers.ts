import type {
  EntityAnchor,
  EntityIconDefinition,
  IconGraphic,
  IconLayout,
  IconRenderContext,
  ModifierIconDefinition,
} from './registry/types.js';
import { FRAME_DASH_ARRAY } from './renderer/frames.js';
import { BASE_CENTER_X, BASE_CENTER_Y } from './renderer/geometry.js';
import {
  resolveOpticalFineStrokeWidth,
  resolveOpticalFontSize,
  resolveOpticalFontWeight,
  resolveOpticalIconStrokeWidth,
} from './renderer/optical.js';
import { formatSvgNumber, svgLine, svgPath, svgTextElement } from './svg/builders.js';
import type { SvgAttributes, SvgElementNode } from './svg/types.js';
import type { ResolvedThemeTokens } from './themes/types.js';

function roundCoord(value: number): number {
  const rounded = Math.round(value * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

/** Stroke attributes for edge-attached full-frame paths (`stroke-linecap: butt`). */
export function fullFrameStroke(tokens: ResolvedThemeTokens, strokeWidth?: number): SvgAttributes {
  if (strokeWidth !== undefined) {
    if (typeof strokeWidth !== 'number' || !Number.isFinite(strokeWidth) || strokeWidth <= 0) {
      throw new RangeError(
        `Invalid strokeWidth ${String(strokeWidth)}: expected a finite number > 0.`,
      );
    }
  }
  return {
    fill: 'none',
    stroke: tokens.iconColor,
    'stroke-width': resolveOpticalIconStrokeWidth(tokens, 0.78, strokeWidth),
    'stroke-linecap': 'butt',
    'stroke-linejoin': 'round',
  };
}

/** Standard interior stroke attributes scaled from the active theme's base `strokeWidth`. */
export function mainStroke(tokens: ResolvedThemeTokens, scale = 0.75): SvgAttributes {
  return {
    fill: 'none',
    stroke: tokens.iconColor,
    'stroke-width': resolveOpticalIconStrokeWidth(tokens, scale),
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
  };
}

/** Fine interior stroke attributes for detailed glyphs and Sector 1/2 modifiers. */
export function fineStroke(tokens: ResolvedThemeTokens, scale = 0.58): SvgAttributes {
  return {
    fill: 'none',
    stroke: tokens.iconColor,
    'stroke-width': resolveOpticalFineStrokeWidth(tokens, scale),
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
  };
}

/** Solid fill attributes using the active theme's contrast-verified `iconColor`. */
export function solidFill(tokens: ResolvedThemeTokens): SvgAttributes {
  return {
    fill: tokens.iconColor,
    stroke: 'none',
  };
}

/** Solid fill with matching rounded stroke for crisp silhouettes at small sizes. */
export function solidStroked(tokens: ResolvedThemeTokens, scale = 0.45): SvgAttributes {
  return {
    fill: tokens.iconColor,
    stroke: tokens.iconColor,
    'stroke-width': resolveOpticalIconStrokeWidth(tokens, scale),
    'stroke-linejoin': 'round',
  };
}

/** Centered uppercase military lettering inside the Construction Octagon. */
export function mainText(
  text: string,
  tokens: ResolvedThemeTokens,
  y = 100,
  fontSize = 15,
  extraAttrs?: SvgAttributes,
): SvgElementNode {
  return svgTextElement(text, {
    x: 100,
    y,
    'text-anchor': 'middle',
    'dominant-baseline': 'central',
    'font-family': 'sans-serif',
    'font-size': resolveOpticalFontSize(fontSize, tokens),
    'font-weight': resolveOpticalFontWeight(800, tokens),
    ...(text.length >= 3 ? { 'letter-spacing': -0.5 } : {}),
    fill: tokens.iconColor,
    ...extraAttrs,
  });
}

function resolveSectorFontSize(label: string, regionWidth: number, explicit?: number): number {
  if (explicit !== undefined) {
    return explicit;
  }
  if (label.length <= 1) return 12;
  if (label.length === 2) return regionWidth >= 30 ? 11.5 : 11;
  if (label.length === 3) return regionWidth >= 30 ? 11 : 10.5;
  return 10.5;
}

function resolveSectorLetterSpacing(label: string, regionWidth: number): number | undefined {
  if (label.length >= 4) return -0.6;
  if (label.length === 3) return regionWidth >= 30 ? -0.3 : -0.45;
  return undefined;
}

/** Centered Sector 1 Modifier text inside `contour.sector1Bounds` (`y ∈ [58, 68]`, `centerY = 63`). */
export function mod1Text(
  text: string,
  tokens: ResolvedThemeTokens,
  fontSize = 11.5,
  extraAttrs?: SvgAttributes,
): SvgElementNode {
  return svgTextElement(text, {
    x: 100,
    y: 63,
    'text-anchor': 'middle',
    'dominant-baseline': 'central',
    'font-family': 'sans-serif',
    'font-size': resolveOpticalFontSize(fontSize, tokens),
    'font-weight': resolveOpticalFontWeight(800, tokens),
    fill: tokens.iconColor,
    ...extraAttrs,
  });
}

/** Centered Sector 2 Modifier text inside `contour.sector2Bounds` (`y ∈ [132, 142]`, `centerY = 137`). */
export function mod2Text(
  text: string,
  tokens: ResolvedThemeTokens,
  fontSize = 11.5,
  extraAttrs?: SvgAttributes,
): SvgElementNode {
  return svgTextElement(text, {
    x: 100,
    y: 137,
    'text-anchor': 'middle',
    'dominant-baseline': 'central',
    'font-family': 'sans-serif',
    'font-size': resolveOpticalFontSize(fontSize, tokens),
    'font-weight': resolveOpticalFontWeight(800, tokens),
    fill: tokens.iconColor,
    ...extraAttrs,
  });
}

/** Direction for a full-frame diagonal stroke (`sw-ne` = `/`, `nw-se` = `\`). */
export type FullFrameDiagonalDirection = 'sw-ne' | 'nw-se';

/**
 * Full-frame crossed bandoliers (`X`, e.g., Infantry) spanning `nw ↔ se` and `ne ↔ sw`
 * on the active Frame's analytical inner contour.
 */
export function fullFrameCross(
  ctx: IconRenderContext,
  strokeWidth?: number,
): readonly SvgElementNode[] {
  const { nw, ne, se, sw } = ctx.contour;
  const stroke = fullFrameStroke(ctx.tokens, strokeWidth);
  return [
    svgLine(roundCoord(nw.x), roundCoord(nw.y), roundCoord(se.x), roundCoord(se.y), stroke),
    svgLine(roundCoord(ne.x), roundCoord(ne.y), roundCoord(sw.x), roundCoord(sw.y), stroke),
  ];
}

/**
 * Full-frame diagonal slash (`/` by default for Reconnaissance, or `\`) spanning
 * `sw ↔ ne` (or `nw ↔ se`) on the active Frame's analytical inner contour.
 */
export function fullFrameDiagonal(
  ctx: IconRenderContext,
  direction: FullFrameDiagonalDirection = 'sw-ne',
  strokeWidth?: number,
): SvgElementNode {
  const { nw, ne, se, sw } = ctx.contour;
  const stroke = fullFrameStroke(ctx.tokens, strokeWidth);
  const start = direction === 'sw-ne' ? sw : nw;
  const end = direction === 'sw-ne' ? ne : se;
  return svgLine(
    roundCoord(start.x),
    roundCoord(start.y),
    roundCoord(end.x),
    roundCoord(end.y),
    stroke,
  );
}

/**
 * Full-frame horizontal bar (e.g., Supply or Medical cross horizontal arm) spanning the exact
 * analytical `xSpan(y)` chord across the active Frame contour.
 */
export function fullFrameHorizontalBar(
  ctx: IconRenderContext,
  y: number = BASE_CENTER_Y,
  strokeWidth?: number,
): SvgElementNode {
  const span = ctx.contour.xSpan(y);
  if (span === null) {
    throw new RangeError(
      `Vertical coordinate y=${String(y)} lies outside the active frame contour (${ctx.frame.dimension}/${ctx.frame.shapeIdentity}).`,
    );
  }
  const stroke = fullFrameStroke(ctx.tokens, strokeWidth);
  return svgLine(roundCoord(span[0]), roundCoord(y), roundCoord(span[1]), roundCoord(y), stroke);
}

/**
 * Full-frame vertical bar (e.g., Motorized Infantry centerline or Medical cross vertical arm)
 * spanning the exact analytical `ySpan(x)` chord across the active Frame contour.
 */
export function fullFrameVerticalBar(
  ctx: IconRenderContext,
  x: number = BASE_CENTER_X,
  strokeWidth?: number,
): SvgElementNode {
  const span = ctx.contour.ySpan(x);
  if (span === null) {
    throw new RangeError(
      `Horizontal coordinate x=${String(x)} lies outside the active frame contour (${ctx.frame.dimension}/${ctx.frame.shapeIdentity}).`,
    );
  }
  const stroke = fullFrameStroke(ctx.tokens, strokeWidth);
  return svgLine(roundCoord(x), roundCoord(span[0]), roundCoord(x), roundCoord(span[1]), stroke);
}

/**
 * Full-frame inverted-V chevron (`^`, e.g., Anti-Tank) spanning `sw → (100, apexY) → se`
 * on the active Frame contour (default `apexY = contour.top.y`).
 */
export function fullFrameChevron(
  ctx: IconRenderContext,
  apexY: number = ctx.contour.top.y,
  strokeWidth?: number,
): SvgElementNode {
  if (typeof apexY !== 'number' || !Number.isFinite(apexY)) {
    throw new RangeError(`Invalid apexY ${String(apexY)}: expected a finite number.`);
  }
  const { sw, se } = ctx.contour;
  const stroke = fullFrameStroke(ctx.tokens, strokeWidth);
  return svgPath(
    `M ${formatSvgNumber(sw.x)} ${formatSvgNumber(sw.y)} L ${formatSvgNumber(BASE_CENTER_X)} ${formatSvgNumber(apexY)} L ${formatSvgNumber(se.x)} ${formatSvgNumber(se.y)}`,
    stroke,
  );
}

/**
 * Full-frame lower dome (e.g., Air Defense) anchored at `sw` and `se` on the lower Frame contour
 * and arching cleanly through `(100, topY)` (default `topY = 94`).
 */
export function fullFrameBottomDome(
  ctx: IconRenderContext,
  topY = 94,
  strokeWidth?: number,
): SvgElementNode {
  if (typeof topY !== 'number' || !Number.isFinite(topY)) {
    throw new RangeError(`Invalid topY ${String(topY)}: expected a finite number.`);
  }
  const { sw, se } = ctx.contour;
  const baseY = (sw.y + se.y) * 0.5;
  const rx = Math.max(1, (se.x - sw.x) * 0.5);
  const ry = Math.max(4, baseY - topY);
  const stroke = fullFrameStroke(ctx.tokens, strokeWidth);
  return svgPath(
    `M ${formatSvgNumber(sw.x)} ${formatSvgNumber(baseY)} A ${formatSvgNumber(rx)} ${formatSvgNumber(ry)} 0 0 1 ${formatSvgNumber(se.x)} ${formatSvgNumber(baseY)}`,
    stroke,
  );
}

/**
 * Full-frame horizontal sinusoidal wave (e.g., Amphibious) spanning `xSpan(y)` cleanly edge-to-edge
 * with `cycles` full oscillations (default `2`, passing through `(100, y)`) and peak excursion `amplitude` (default `7`).
 */
export function fullFrameWave(
  ctx: IconRenderContext,
  y: number = BASE_CENTER_Y,
  amplitude = 7,
  cycles = 2,
  strokeWidth?: number,
): SvgElementNode {
  if (typeof amplitude !== 'number' || !Number.isFinite(amplitude) || amplitude < 0) {
    throw new RangeError(`Invalid amplitude ${String(amplitude)}: expected a finite number >= 0.`);
  }
  if (typeof cycles !== 'number' || !Number.isFinite(cycles) || cycles <= 0) {
    throw new RangeError(`Invalid cycles ${String(cycles)}: expected a finite number > 0.`);
  }
  const span = ctx.contour.xSpan(y);
  if (span === null) {
    throw new RangeError(
      `Vertical coordinate y=${String(y)} lies outside the active frame contour (${ctx.frame.dimension}/${ctx.frame.shapeIdentity}).`,
    );
  }

  const [xMin, xMax] = span;
  const halfCycles = Math.max(1, Math.round(cycles * 2));
  const halfW = (xMax - xMin) / halfCycles;
  // A quadratic Bezier peak equals half of its control point vertical offset.
  const controlOffset = amplitude * 2;
  const segments: string[] = [`M ${formatSvgNumber(xMin)} ${formatSvgNumber(y)}`];

  for (let i = 0; i < halfCycles; i += 1) {
    const xStart = xMin + i * halfW;
    const xEnd = i === halfCycles - 1 ? xMax : xMin + (i + 1) * halfW;
    const xMid = (xStart + xEnd) * 0.5;
    const yCtrl = y + (i % 2 === 0 ? -controlOffset : controlOffset);
    segments.push(
      `Q ${formatSvgNumber(xMid)} ${formatSvgNumber(yCtrl)} ${formatSvgNumber(xEnd)} ${formatSvgNumber(y)}`,
    );
  }

  const stroke = fullFrameStroke(ctx.tokens, strokeWidth);
  return svgPath(segments.join(' '), stroke);
}

/** Stroke attributes for unframed point Control Measure line/open graphics with Planned dashed support. */
export function unframedStroke(ctx: IconRenderContext, scale = 1): SvgAttributes {
  const strokeWidth =
    scale === 1 ? ctx.tokens.strokeWidth : resolveOpticalIconStrokeWidth(ctx.tokens, scale);
  return {
    fill: 'none',
    stroke: ctx.tokens.frameStroke,
    'stroke-width': strokeWidth,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    ...(ctx.frame.dashed ? { 'stroke-dasharray': FRAME_DASH_ARRAY } : {}),
  };
}

/** Filled & stroked attributes for unframed point Control Measure closed graphics respecting `options.fill` and Planned dashes. */
export function unframedFill(ctx: IconRenderContext, scale = 1): SvgAttributes {
  const showFill = ctx.fill !== false;
  const effectiveFill = showFill ? ctx.tokens.frameFill : 'none';
  const fillOpacity =
    showFill && ctx.tokens.frameFill !== 'none' && ctx.tokens.fillOpacity < 1
      ? ctx.tokens.fillOpacity
      : undefined;
  const strokeWidth =
    scale === 1 ? ctx.tokens.strokeWidth : resolveOpticalIconStrokeWidth(ctx.tokens, scale);
  return {
    fill: effectiveFill,
    ...(fillOpacity !== undefined ? { 'fill-opacity': fillOpacity } : {}),
    stroke: ctx.tokens.frameStroke,
    'stroke-width': strokeWidth,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    ...(ctx.frame.dashed ? { 'stroke-dasharray': FRAME_DASH_ARRAY } : {}),
  };
}

/** Halo underlay attributes for an unframed point Control Measure graphic (`undefined` when `tokens.haloWidth === 0`). */
export function unframedHaloStroke(ctx: IconRenderContext, scale = 1): SvgAttributes | undefined {
  if (ctx.tokens.haloWidth <= 0) {
    return undefined;
  }
  const strokeWidth =
    scale === 1 ? ctx.tokens.strokeWidth : resolveOpticalIconStrokeWidth(ctx.tokens, scale);
  return {
    fill: 'none',
    stroke: ctx.tokens.haloColor,
    'stroke-width': roundCoord(strokeWidth + ctx.tokens.haloWidth * 2),
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    ...(ctx.frame.dashed ? { 'stroke-dasharray': FRAME_DASH_ARRAY } : {}),
    'data-layer': 'control-measure-halo',
  };
}

/** Optional placement, clipping, and geospatial anchor metadata for `entity()`. */
export interface EntityDefinitionOptions {
  readonly layout?: IconLayout;
  readonly clipToFrame?: boolean;
  readonly anchor?: EntityAnchor;
}

/** Defines an immutable `EntityIconDefinition` entry. */
export function entity(
  code: string,
  name: string,
  render: IconGraphic,
  options?: EntityDefinitionOptions,
): EntityIconDefinition {
  if (options === undefined) {
    return { code, name, render };
  }
  return {
    code,
    name,
    render,
    ...(options.layout !== undefined ? { layout: options.layout } : {}),
    ...(options.clipToFrame !== undefined ? { clipToFrame: options.clipToFrame } : {}),
    ...(options.anchor !== undefined ? { anchor: options.anchor } : {}),
  };
}

/** Defines an immutable `ModifierIconDefinition` entry. */
export function modifier(code: string, name: string, render: IconGraphic): ModifierIconDefinition {
  return { code, name, render };
}

/** Shorthand for a contour-aware Sector 1 text Modifier inside `contour.sector1Bounds`. */
export function mod1Label(
  code: string,
  name: string,
  label: string,
  fontSize?: number,
): ModifierIconDefinition {
  return {
    code,
    name,
    render: ({ tokens, contour }) => {
      const region = contour.sector1Bounds;
      const resolvedSize = resolveSectorFontSize(label, region.width, fontSize);
      const letterSpacing = resolveSectorLetterSpacing(label, region.width);
      return [
        mod1Text(label, tokens, resolvedSize, {
          x: roundCoord(region.centerX),
          y: roundCoord(region.centerY),
          ...(letterSpacing !== undefined ? { 'letter-spacing': letterSpacing } : {}),
        }),
      ];
    },
  };
}

/** Shorthand for a contour-aware Sector 2 text Modifier inside `contour.sector2Bounds`. */
export function mod2Label(
  code: string,
  name: string,
  label: string,
  fontSize?: number,
): ModifierIconDefinition {
  return {
    code,
    name,
    render: ({ tokens, contour }) => {
      const region = contour.sector2Bounds;
      const resolvedSize = resolveSectorFontSize(label, region.width, fontSize);
      const letterSpacing = resolveSectorLetterSpacing(label, region.width);
      return [
        mod2Text(label, tokens, resolvedSize, {
          x: roundCoord(region.centerX),
          y: roundCoord(region.centerY),
          ...(letterSpacing !== undefined ? { 'letter-spacing': letterSpacing } : {}),
        }),
      ];
    },
  };
}
