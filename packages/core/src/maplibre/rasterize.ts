import { renderCotSymbol } from '../cot/render.js';
import type { CotToSidcOptions } from '../cot/types.js';
import { type AnchorPoint, type RenderSymbolOptions, renderSymbol } from '../renderer/render.js';
import type { ParsedSidc } from '../sidc/types.js';
import type {
  CotSymbolInput,
  MapLibreIconOffset,
  MapLibreRasterizeOptions,
  MapLibreStyleImageData,
  MapLibreSymbolInput,
  PreRenderedSymbolInput,
  RenderedMapLibreSymbol,
  RenderSymbolToImageDataResult,
  RenderSymbolToImageResult,
} from './types.js';

const MIN_PIXEL_RATIO = 0.25;
const MAX_PIXEL_RATIO = 8;

function roundOffset(value: number): number {
  const rounded = Math.round(value * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

/**
 * Resolves and clamps the target device pixel ratio to a positive finite value.
 *
 * Defaults to `window.devicePixelRatio || 1` when running in a browser and `1` in SSR/Node.
 * Non-finite or non-positive values normalize to `1`; positive finite values clamp to `[0.25, 8]`.
 */
export function resolvePixelRatio(pixelRatio?: number): number {
  const raw =
    pixelRatio ??
    (typeof window !== 'undefined' && typeof window.devicePixelRatio === 'number'
      ? window.devicePixelRatio
      : 1);

  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw <= 0) {
    return 1;
  }

  return Math.min(MAX_PIXEL_RATIO, Math.max(MIN_PIXEL_RATIO, raw));
}

/**
 * Encodes an SVG markup string into a UTF-8 `data:image/svg+xml;charset=utf-8,...` URI.
 * Safe in both browser and SSR/Node environments with zero browser-global dependencies.
 */
export function svgToDataUri(svg: string): string {
  if (typeof svg !== 'string' || svg.trim().length === 0) {
    throw new RangeError('svgToDataUri expects a non-empty SVG string.');
  }

  const encoded = encodeURIComponent(svg).replace(
    /[!'()*]/g,
    (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`,
  );

  return `data:image/svg+xml;charset=utf-8,${encoded}`;
}

/**
 * Computes the MapLibre GL `icon-offset` `[dx, dy]` (in logical pixels) needed to align a
 * symbol's geospatial `anchor` point directly on its coordinate when `icon-anchor` is `'center'`.
 *
 * Because MapLibre places the image center `(width / 2, height / 2)` at the map coordinate,
 * shifting the icon by `[width / 2 - anchor.x, height / 2 - anchor.y]` positions `anchor`
 * (such as an HQ staff tip or pin tip) exactly over the coordinate.
 */
export function computeMapLibreIconOffset(
  width: number,
  height: number,
  anchor: AnchorPoint,
): MapLibreIconOffset {
  if (typeof width !== 'number' || !Number.isFinite(width) || width <= 0) {
    throw new RangeError(
      `computeMapLibreIconOffset expects a positive finite width; received ${String(width)}.`,
    );
  }
  if (typeof height !== 'number' || !Number.isFinite(height) || height <= 0) {
    throw new RangeError(
      `computeMapLibreIconOffset expects a positive finite height; received ${String(height)}.`,
    );
  }
  if (
    typeof anchor !== 'object' ||
    anchor === null ||
    typeof anchor.x !== 'number' ||
    !Number.isFinite(anchor.x) ||
    typeof anchor.y !== 'number' ||
    !Number.isFinite(anchor.y)
  ) {
    throw new RangeError(
      'computeMapLibreIconOffset expects an anchor with finite numeric x and y coordinates.',
    );
  }

  return [roundOffset(width / 2 - anchor.x), roundOffset(height / 2 - anchor.y)] as const;
}

function isPreRenderedInput(input: MapLibreSymbolInput): input is PreRenderedSymbolInput {
  return (
    typeof input === 'object' &&
    input !== null &&
    'svg' in input &&
    typeof (input as { svg?: unknown }).svg === 'string'
  );
}

function isCotSymbolInput(input: MapLibreSymbolInput): input is CotSymbolInput {
  return (
    typeof input === 'object' &&
    input !== null &&
    'cotType' in input &&
    typeof (input as { cotType?: unknown }).cotType === 'string'
  );
}

function isParsedSidcInput(input: MapLibreSymbolInput): input is ParsedSidc {
  return (
    typeof input === 'object' &&
    input !== null &&
    'raw' in input &&
    typeof (input as { raw?: unknown }).raw === 'string'
  );
}

function extractCoreRenderOptions(
  options?: MapLibreRasterizeOptions,
): Omit<RenderSymbolOptions, 'themeMode'> & { readonly sidcOptions?: CotToSidcOptions } {
  if (options === undefined) {
    return {};
  }

  const {
    themeMode: _ignoredThemeMode,
    pixelRatio: _pixelRatio,
    loadImage: _loadImage,
    rasterizeImageData: _rasterizeImageData,
    ...rest
  } = options;

  return rest;
}

/**
 * Resolves any supported `MapLibreSymbolInput` into a rendered symbol structure,
 * strictly enforcing `themeMode: 'resolved'` for Canvas/WebGL rasterization safety.
 */
export function resolveSymbolForMapLibre(
  input: MapLibreSymbolInput,
  options?: MapLibreRasterizeOptions,
): RenderedMapLibreSymbol {
  if (typeof input === 'string') {
    const { sidcOptions: _sidcOptions, ...renderOptions } = extractCoreRenderOptions(options);
    return renderSymbol(input, {
      ...renderOptions,
      themeMode: 'resolved',
    });
  }

  if (isPreRenderedInput(input)) {
    if (input.svg.trim().length === 0) {
      throw new RangeError('Pre-rendered symbol input requires a non-empty svg string.');
    }
    if (!Number.isFinite(input.width) || input.width <= 0) {
      throw new RangeError(
        `Pre-rendered symbol input requires a positive finite width; received ${String(input.width)}.`,
      );
    }
    if (!Number.isFinite(input.height) || input.height <= 0) {
      throw new RangeError(
        `Pre-rendered symbol input requires a positive finite height; received ${String(input.height)}.`,
      );
    }
    if (
      typeof input.anchor !== 'object' ||
      input.anchor === null ||
      !Number.isFinite(input.anchor.x) ||
      !Number.isFinite(input.anchor.y)
    ) {
      throw new RangeError('Pre-rendered symbol input requires a finite anchor { x, y }.');
    }
    return input;
  }

  if (isCotSymbolInput(input)) {
    const coreOptions = extractCoreRenderOptions(options);
    return renderCotSymbol(input.cotType, {
      ...coreOptions,
      sidcOptions: input.sidcOptions ?? coreOptions.sidcOptions,
      themeMode: 'resolved',
    });
  }

  if (isParsedSidcInput(input)) {
    const { sidcOptions: _sidcOptions, ...renderOptions } = extractCoreRenderOptions(options);
    return renderSymbol(input, {
      ...renderOptions,
      themeMode: 'resolved',
    });
  }

  throw new RangeError(
    'Expected a 20-digit SIDC string, ParsedSidc, { cotType }, or pre-rendered { svg, width, height, anchor } object.',
  );
}

/**
 * Computes physical pixel dimensions scaled cleanly by `pixelRatio`, clamped to at least 1x1 px.
 */
export function computeScaledDimensions(
  logicalWidth: number,
  logicalHeight: number,
  pixelRatio: number,
): { readonly width: number; readonly height: number } {
  return {
    width: Math.max(1, Math.round(logicalWidth * pixelRatio)),
    height: Math.max(1, Math.round(logicalHeight * pixelRatio)),
  };
}

/**
 * Updates only the opening `<svg ...>` tag's `width` and `height` attributes to match the target
 * physical pixel dimensions so browsers rasterize vector paths crisply at HiDPI scale.
 */
function scaleSvgRootDimensions(svg: string, width: number, height: number): string {
  const openTagMatch = /^(\s*(?:<\?xml[^>]*\?>\s*)?<svg\b)([^>]*?)(\/?>)/i.exec(svg);
  if (openTagMatch === null) {
    return svg;
  }

  const prefix = openTagMatch[1] ?? '';
  let attrs = openTagMatch[2] ?? '';
  const suffix = openTagMatch[3] ?? '';
  const rest = svg.slice(openTagMatch[0].length);

  if (!/\bxmlns\s*=/i.test(attrs)) {
    attrs += ' xmlns="http://www.w3.org/2000/svg"';
  }
  if (/\bwidth\s*=\s*(?:"[^"]*"|'[^']*')/i.test(attrs)) {
    attrs = attrs.replace(/\bwidth\s*=\s*(?:"[^"]*"|'[^']*')/i, `width="${width}"`);
  } else {
    attrs += ` width="${width}"`;
  }
  if (/\bheight\s*=\s*(?:"[^"]*"|'[^']*')/i.test(attrs)) {
    attrs = attrs.replace(/\bheight\s*=\s*(?:"[^"]*"|'[^']*')/i, `height="${height}"`);
  } else {
    attrs += ` height="${height}"`;
  }

  return `${prefix}${attrs}${suffix}${rest}`;
}

async function loadSvgImageInBrowser(
  svg: string,
  width: number,
  height: number,
): Promise<HTMLImageElement> {
  if (typeof Image === 'undefined') {
    throw new Error(
      'renderSymbolToImage requires a browser environment with Image support (or a custom loadImage hook).',
    );
  }

  const dataUri = svgToDataUri(svg);

  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image(width, height);
    img.decoding = 'async';
    img.onload = () => {
      resolve(img);
    };
    img.onerror = () => {
      reject(new Error('Failed to load MIL-STD SVG data URI into HTMLImageElement.'));
    };
    img.src = dataUri;
  });
}

function createCanvas2DContext(
  width: number,
  height: number,
): CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D {
  if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (ctx === null) {
      throw new Error('Unable to acquire 2D rendering context from HTMLCanvasElement.');
    }
    return ctx;
  }

  if (typeof OffscreenCanvas !== 'undefined') {
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext('2d');
    if (ctx === null) {
      throw new Error('Unable to acquire 2D rendering context from OffscreenCanvas.');
    }
    return ctx;
  }

  throw new Error(
    'renderSymbolToImageData requires a browser Canvas 2D environment (or a custom rasterizeImageData hook).',
  );
}

/**
 * Renders a SIDC, `ParsedSidc`, `{ cotType }`, or pre-rendered symbol into a DPR-scaled
 * `HTMLImageElement` alongside MapLibre alignment metadata (`anchor`, `iconOffset`, `pixelRatio`).
 *
 * Always renders with `themeMode: 'resolved'` so standalone SVG images display accurately on
 * Canvas and WebGL targets without depending on external CSS custom properties.
 */
export async function renderSymbolToImage(
  input: MapLibreSymbolInput,
  options?: MapLibreRasterizeOptions,
): Promise<RenderSymbolToImageResult> {
  const rendered = resolveSymbolForMapLibre(input, options);
  const pixelRatio = resolvePixelRatio(options?.pixelRatio);
  const { width, height } = computeScaledDimensions(rendered.width, rendered.height, pixelRatio);
  const iconOffset = computeMapLibreIconOffset(rendered.width, rendered.height, rendered.anchor);
  const scaledSvg = scaleSvgRootDimensions(rendered.svg, width, height);

  const image = options?.loadImage
    ? await options.loadImage(scaledSvg, width, height)
    : await loadSvgImageInBrowser(scaledSvg, width, height);

  return {
    image,
    width,
    height,
    pixelRatio,
    anchor: rendered.anchor,
    iconOffset,
    rendered,
  };
}

function validateStyleImageData(imageData: MapLibreStyleImageData): MapLibreStyleImageData {
  if (
    typeof imageData !== 'object' ||
    imageData === null ||
    typeof imageData.width !== 'number' ||
    !Number.isFinite(imageData.width) ||
    imageData.width <= 0 ||
    typeof imageData.height !== 'number' ||
    !Number.isFinite(imageData.height) ||
    imageData.height <= 0 ||
    !(imageData.data instanceof Uint8ClampedArray)
  ) {
    throw new Error(
      'Custom rasterizeImageData hook must return { width, height, data: Uint8ClampedArray } with positive finite dimensions.',
    );
  }
  return imageData;
}

/**
 * Renders a SIDC, `ParsedSidc`, `{ cotType }`, or pre-rendered symbol into a MapLibre-compatible
 * RGBA buffer (`{ width, height, data: Uint8ClampedArray }`) scaled by `pixelRatio`, together with
 * `anchor`, `iconOffset`, and `rendered` metadata.
 *
 * Always renders with `themeMode: 'resolved'` for Canvas/WebGL fidelity.
 */
export async function renderSymbolToImageData(
  input: MapLibreSymbolInput,
  options?: MapLibreRasterizeOptions,
): Promise<RenderSymbolToImageDataResult> {
  const rendered = resolveSymbolForMapLibre(input, options);
  const pixelRatio = resolvePixelRatio(options?.pixelRatio);
  const { width, height } = computeScaledDimensions(rendered.width, rendered.height, pixelRatio);
  const iconOffset = computeMapLibreIconOffset(rendered.width, rendered.height, rendered.anchor);
  const scaledSvg = scaleSvgRootDimensions(rendered.svg, width, height);

  if (options?.rasterizeImageData !== undefined) {
    const customImageData = validateStyleImageData(
      await options.rasterizeImageData(scaledSvg, width, height),
    );
    return {
      width: customImageData.width,
      height: customImageData.height,
      data: customImageData.data,
      pixelRatio,
      anchor: rendered.anchor,
      iconOffset,
      rendered,
    };
  }

  // Acquire the 2D context first so SSR/Node environments fail immediately with a clear error.
  const ctx = createCanvas2DContext(width, height);
  const image = options?.loadImage
    ? await options.loadImage(scaledSvg, width, height)
    : await loadSvgImageInBrowser(scaledSvg, width, height);

  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(image, 0, 0, width, height);
  const imageData = ctx.getImageData(0, 0, width, height);

  return {
    width: imageData.width,
    height: imageData.height,
    data: imageData.data,
    pixelRatio,
    anchor: rendered.anchor,
    iconOffset,
    rendered,
  };
}
