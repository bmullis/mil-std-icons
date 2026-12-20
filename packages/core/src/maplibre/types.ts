import type {
  CotToSidcOptions,
  RenderCotSymbolOptions,
  RenderCotSymbolResult,
} from '../cot/types.js';
import type { AnchorPoint, RenderSymbolResult } from '../renderer/render.js';
import type { ParsedSidc } from '../sidc/types.js';
import type { ThemeMode } from '../themes/types.js';

/** MapLibre `icon-offset` tuple `[dx, dy]` in logical pixels from image center to symbol anchor. */
export type MapLibreIconOffset = readonly [dx: number, dy: number];

/** Minimal MapLibre-compatible RGBA pixel buffer accepted by `map.addImage()`. */
export interface MapLibreStyleImageData {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8ClampedArray;
}

/** Options accepted by MapLibre's `map.addImage(id, image, options)`. */
export interface MapLibreAddImageOptions {
  readonly pixelRatio?: number;
  readonly sdf?: boolean;
}

/** Minimal shape returned by MapLibre's `map.getImage(id)` used to detect dimension changes. */
export interface MapLibreExistingImageLike {
  readonly data?: { readonly width: number; readonly height: number } | null;
}

/**
 * Minimal structural subset of a MapLibre GL `Map` instance required for symbol registration.
 * Keeps `@mil-std-icons/core` strictly zero-dependency (no `maplibre-gl` runtime or type dependency).
 */
export interface MapLibreMapLike {
  hasImage(id: string): boolean;
  addImage(id: string, image: MapLibreStyleImageData, options?: MapLibreAddImageOptions): void;
  getImage?(id: string): MapLibreExistingImageLike | undefined;
  removeImage?(id: string): void;
  updateImage?(id: string, image: MapLibreStyleImageData): void;
}

/** Pre-rendered symbol object accepted by MapLibre rasterization helpers. */
export interface PreRenderedSymbolInput {
  readonly svg: string;
  readonly width: number;
  readonly height: number;
  readonly anchor: AnchorPoint;
}

/** Cursor on Target (`CoT Type`) input accepted by MapLibre rasterization helpers. */
export interface CotSymbolInput {
  readonly cotType: string;
  readonly sidcOptions?: CotToSidcOptions;
}

/** Supported symbol inputs for `@mil-std-icons/core/maplibre` rasterization and registration. */
export type MapLibreSymbolInput = string | ParsedSidc | CotSymbolInput | PreRenderedSymbolInput;

/** Resolved symbol metadata preserved alongside rasterized MapLibre outputs. */
export type RenderedMapLibreSymbol =
  RenderSymbolResult | RenderCotSymbolResult | PreRenderedSymbolInput;

/** Custom hook for loading an SVG string into an `HTMLImageElement` (for tests or custom runtimes). */
export type SvgImageLoader = (
  svg: string,
  width: number,
  height: number,
) => Promise<HTMLImageElement> | HTMLImageElement;

/** Custom hook for rasterizing an SVG string into RGBA pixels (for tests or custom runtimes). */
export type SvgImageDataRasterizer = (
  svg: string,
  width: number,
  height: number,
) => Promise<MapLibreStyleImageData> | MapLibreStyleImageData;

/**
 * Options for rasterizing a symbol into an `HTMLImageElement` or `ImageData`-like RGBA buffer.
 *
 * Inherits all `RenderCotSymbolOptions` (including `size`, `theme`, `opticalSizing` default `true`,
 * `detail` default `'full'`, `halo`, `strokeWidth`, `idPrefix`, `sets`, `registry`, and `sidcOptions`).
 * When caching rasterized map sprites by ID, key caches by `(id/sidc, size, theme, opticalSizing, detail)`.
 */
export interface MapLibreRasterizeOptions extends Omit<RenderCotSymbolOptions, 'themeMode'> {
  /**
   * Accepted for call-site compatibility when forwarding `RenderSymbolOptions`,
   * but always coerced to `'resolved'` because standalone Canvas/WebGL SVGs cannot
   * inherit external CSS custom properties.
   */
  readonly themeMode?: ThemeMode;
  /**
   * Device pixel ratio used to scale the rasterized image for crisp HiDPI rendering.
   * Defaults to `window.devicePixelRatio || 1` in browsers and `1` in SSR/Node.
   * Non-positive or non-finite values normalize to `1`; positive finite values clamp to `[0.25, 8]`.
   */
  readonly pixelRatio?: number;
  /** Optional custom image loader hook (bypasses global `Image` for unit testing). */
  readonly loadImage?: SvgImageLoader;
  /** Optional custom RGBA rasterizer hook (bypasses global Canvas/Image for unit testing). */
  readonly rasterizeImageData?: SvgImageDataRasterizer;
}

/** Options for `addMilStdImage` / `registerSymbolImage`. */
export interface AddMilStdImageOptions extends MapLibreRasterizeOptions {
  /**
   * When `true` and `map.hasImage(id)` is already `true`, updates or replaces the existing image
   * (`map.updateImage` when supported, falling back to `map.removeImage` + `map.addImage`).
   * Defaults to `false` (skip already-registered IDs).
   */
  readonly overwrite?: boolean;
  /** MapLibre `sdf` flag forwarded to `map.addImage(id, image, { pixelRatio, sdf })` (default: `false`). */
  readonly sdf?: boolean;
}

/** Result returned by `renderSymbolToImage`. */
export interface RenderSymbolToImageResult {
  /** DPR-scaled `HTMLImageElement` loaded from the resolved-mode SVG. */
  readonly image: HTMLImageElement;
  /** Rasterized physical width in device pixels. */
  readonly width: number;
  /** Rasterized physical height in device pixels. */
  readonly height: number;
  /** Effective pixel ratio applied during rasterization. */
  readonly pixelRatio: number;
  /** Logical CSS-pixel anchor point relative to the symbol top-left corner. */
  readonly anchor: AnchorPoint;
  /** MapLibre `icon-offset` `[dx, dy]` in logical pixels to align `anchor` on the coordinate. */
  readonly iconOffset: MapLibreIconOffset;
  /** Underlying rendered symbol metadata (always rendered with `themeMode: 'resolved'`). */
  readonly rendered: RenderedMapLibreSymbol;
}

/** MapLibre-compatible RGBA pixel buffer with anchor, DPR, and rendered symbol metadata. */
export interface RenderSymbolToImageDataResult extends MapLibreStyleImageData {
  /** Effective pixel ratio applied during rasterization. */
  readonly pixelRatio: number;
  /** Logical CSS-pixel anchor point relative to the symbol top-left corner. */
  readonly anchor: AnchorPoint;
  /** MapLibre `icon-offset` `[dx, dy]` in logical pixels to align `anchor` on the coordinate. */
  readonly iconOffset: MapLibreIconOffset;
  /** Underlying rendered symbol metadata (always rendered with `themeMode: 'resolved'`). */
  readonly rendered: RenderedMapLibreSymbol;
}

/** Result returned by `addMilStdImage` / `registerSymbolImage`. */
export interface AddMilStdImageResult {
  /** MapLibre style image ID. */
  readonly id: string;
  /** `true` if the image was added or updated on the map; `false` if skipped because it already existed. */
  readonly added: boolean;
  /** Physical width in device pixels. */
  readonly width: number;
  /** Physical height in device pixels. */
  readonly height: number;
  /** Effective pixel ratio registered with MapLibre. */
  readonly pixelRatio: number;
  /** Logical CSS-pixel anchor point relative to the symbol top-left corner. */
  readonly anchor: AnchorPoint;
  /** MapLibre `icon-offset` `[dx, dy]` in logical pixels to align `anchor` on the coordinate. */
  readonly iconOffset: MapLibreIconOffset;
  /** Underlying rendered symbol metadata (always rendered with `themeMode: 'resolved'`). */
  readonly rendered: RenderedMapLibreSymbol;
}
