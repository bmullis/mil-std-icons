import {
  type SvgAttributes,
  type SvgChildNode,
  type SvgDocument,
  serializeSvg,
  svgDefs,
  svgDocument,
  svgTitle,
} from '../svg/index.js';
import {
  type AffiliationPaletteKey,
  type ResolvedThemeTokens,
  resolveThemeTokens,
  type ThemeMode,
  type ThemeName,
  type ThemePalette,
} from '../themes/index.js';
import { assertValidIdPrefix } from './frames.js';
import { BASE_NOMINAL_SIZE, type BoundingBox, type Point2D, padBBox } from './geometry.js';
import {
  applyOpticalSizingToTokens,
  assertValidDetailLevel,
  assertValidOpticalSizing,
  computeOpticalSizing,
  type DetailLevel,
  type DetailVisibility,
  type OpticalSizingMetrics,
  resolveDetailVisibility,
} from './optical.js';

const DEFAULT_RENDER_SIZE = 64;
const SVG_XMLNS = 'http://www.w3.org/2000/svg';

/** Geospatial anchor point in rendered CSS pixel coordinates relative to the SVG top-left corner. */
export interface AnchorPoint {
  readonly x: number;
  readonly y: number;
}

/** Computed SVG `viewBox` rectangle in base coordinate space. */
export interface ViewBox {
  readonly minX: number;
  readonly minY: number;
  readonly width: number;
  readonly height: number;
}

/** Shared render options owned by the internal SVG render envelope. */
export interface RenderEnvelopeOptions {
  readonly size?: number;
  readonly theme?: ThemeName | ThemePalette;
  readonly themeMode?: ThemeMode;
  readonly ariaLabel?: string;
  readonly fill?: boolean;
  readonly frame?: boolean;
  readonly halo?: boolean | number;
  readonly strokeWidth?: number;
  readonly opticalSizing?: boolean;
  readonly detail?: DetailLevel;
  readonly idPrefix?: string;
}

/** Validated options, optically compensated theme tokens, and LOD visibility for a render pass. */
export interface RenderEnvelopeContext {
  readonly size: number;
  readonly theme: ThemeName | ThemePalette;
  readonly themeMode: ThemeMode;
  readonly fill: boolean;
  readonly frame: boolean;
  readonly opticalSizing: boolean;
  readonly detail: DetailLevel;
  readonly idPrefix: string | undefined;
  readonly optical: OpticalSizingMetrics;
  readonly tokens: ResolvedThemeTokens;
  readonly visibility: DetailVisibility;
}

/** Layer content and base-space geometry produced by a symbol or marker builder inside the envelope. */
export interface RenderEnvelopeBody {
  readonly ariaLabel: string;
  readonly bbox: BoundingBox;
  readonly anchorBase: Point2D;
  readonly layers: readonly SvgChildNode[];
  readonly defs?: readonly SvgChildNode[];
  readonly extraHalfPadding?: number;
  readonly rootAttrs?: SvgAttributes;
}

/** Final serialized SVG, immutable AST, pixel dimensions, projected anchor, viewBox, and ARIA label. */
export interface RenderEnvelopeResult {
  readonly svg: string;
  readonly ast: SvgDocument;
  readonly width: number;
  readonly height: number;
  readonly anchor: AnchorPoint;
  readonly viewBox: ViewBox;
  readonly ariaLabel: string;
}

function roundPixel(value: number): number {
  const rounded = Math.round(value * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

/**
 * Single internal deep render envelope shared by both `renderSymbol` (MIL-STD-2525D/E & APP-6D/E
 * Tactical Symbols) and `renderTacticalMarker` (non-atom CoT Tactical Markers).
 *
 * Centralizes option validation (`size`, `idPrefix`, `opticalSizing`, `detail`), theme + optical
 * sizing token resolution, dynamic `viewBox` padding, `BASE_NOMINAL_SIZE` pixel scaling,
 * geospatial `anchor` projection, `<svg>` AST assembly, and XSS-safe XML serialization.
 */
export function renderSvgEnvelope(input: {
  readonly options: RenderEnvelopeOptions;
  readonly colorIdentity: AffiliationPaletteKey;
  readonly build: (env: RenderEnvelopeContext) => RenderEnvelopeBody;
}): RenderEnvelopeResult {
  const { options, colorIdentity, build } = input;

  const size = options.size ?? DEFAULT_RENDER_SIZE;
  if (typeof size !== 'number' || !Number.isFinite(size) || size <= 0) {
    throw new RangeError(`Invalid size ${String(size)}: expected a finite number > 0.`);
  }
  assertValidIdPrefix(options.idPrefix);
  assertValidOpticalSizing(options.opticalSizing);
  assertValidDetailLevel(options.detail);

  const theme: ThemeName | ThemePalette = options.theme ?? 'standard';
  const themeMode: ThemeMode = options.themeMode ?? 'resolved';
  const fill = options.fill ?? true;
  const frame = options.frame ?? true;
  const opticalSizing = options.opticalSizing ?? true;
  const detail: DetailLevel = options.detail ?? 'full';

  const baseTokens = resolveThemeTokens(theme, themeMode, colorIdentity, {
    halo: options.halo,
    strokeWidth: options.strokeWidth,
  });
  const optical = computeOpticalSizing(
    size,
    baseTokens.strokeWidth,
    baseTokens.haloWidth,
    opticalSizing,
  );
  const tokens = applyOpticalSizingToTokens(baseTokens, optical);
  const visibility = resolveDetailVisibility(detail, size);

  const body = build({
    size,
    theme,
    themeMode,
    fill,
    frame,
    opticalSizing,
    detail,
    idPrefix: options.idPrefix,
    optical,
    tokens,
    visibility,
  });

  const baseHalfPadding = tokens.strokeWidth / 2 + tokens.haloWidth;
  const extraHalfPadding = body.extraHalfPadding ?? 0;
  const padding = Math.ceil(Math.max(baseHalfPadding, extraHalfPadding) + 4);
  const padded = padBBox(body.bbox, padding);
  const viewBox: ViewBox = {
    minX: padded.minX,
    minY: padded.minY,
    width: padded.maxX - padded.minX,
    height: padded.maxY - padded.minY,
  };

  const scale = size / BASE_NOMINAL_SIZE;
  const width = roundPixel(viewBox.width * scale);
  const height = roundPixel(viewBox.height * scale);
  const anchor: AnchorPoint = {
    x: roundPixel((body.anchorBase.x - viewBox.minX) * scale),
    y: roundPixel((body.anchorBase.y - viewBox.minY) * scale),
  };

  const children: SvgChildNode[] = [
    svgTitle(body.ariaLabel),
    ...(body.defs !== undefined && body.defs.length > 0 ? [svgDefs(body.defs)] : []),
    ...body.layers,
  ];

  const ast = svgDocument(
    {
      xmlns: SVG_XMLNS,
      viewBox: `${viewBox.minX} ${viewBox.minY} ${viewBox.width} ${viewBox.height}`,
      width,
      height,
      role: 'img',
      'aria-label': body.ariaLabel,
      ...body.rootAttrs,
      'data-theme': tokens.themeName,
    },
    children,
  );

  return {
    svg: serializeSvg(ast),
    ast,
    width,
    height,
    anchor,
    viewBox,
    ariaLabel: body.ariaLabel,
  };
}
