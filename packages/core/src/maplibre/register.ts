import {
  computeMapLibreIconOffset,
  computeScaledDimensions,
  renderSymbolToImageData,
  resolvePixelRatio,
  resolveSymbolForMapLibre,
} from './rasterize.js';
import type {
  AddMilStdImageOptions,
  AddMilStdImageResult,
  MapLibreMapLike,
  MapLibreStyleImageData,
  MapLibreSymbolInput,
} from './types.js';

/**
 * Rasterizes a MIL-STD tactical symbol (20-digit SIDC string, `ParsedSidc`, or pre-rendered
 * `{ svg, width, height, anchor }` object such as a `renderCotSymbol()` result) at the active
 * `pixelRatio` (with `themeMode: 'resolved'` enforced for SIDC inputs) and registers it on a
 * MapLibre GL `Map` via `map.addImage()`.
 *
 * - If `map.hasImage(id)` is already `true` and `options.overwrite` is not enabled, skips
 *   rasterization and returns `{ added: false, ... }` with the symbol's alignment metadata.
 * - When `options.overwrite` is `true` and `map.hasImage(id)` is `true`, calls `map.updateImage()`
 *   if available (falling back to `map.removeImage()` + `map.addImage()` if `updateImage` is absent
 *   or rejects a dimension change).
 */
export async function addMilStdImage(
  map: MapLibreMapLike,
  id: string,
  input: MapLibreSymbolInput,
  options?: AddMilStdImageOptions,
): Promise<AddMilStdImageResult> {
  if (
    typeof map !== 'object' ||
    map === null ||
    typeof map.hasImage !== 'function' ||
    typeof map.addImage !== 'function'
  ) {
    throw new TypeError(
      'addMilStdImage expects a MapLibre-compatible map implementing hasImage() and addImage().',
    );
  }
  if (typeof id !== 'string' || id.trim().length === 0) {
    throw new RangeError('addMilStdImage expects a non-empty image id string.');
  }

  const overwrite = options?.overwrite ?? false;
  const sdf = options?.sdf ?? false;
  const pixelRatio = resolvePixelRatio(options?.pixelRatio);
  const rendered = resolveSymbolForMapLibre(input, options);
  const iconOffset = computeMapLibreIconOffset(rendered.width, rendered.height, rendered.anchor);

  const alreadyExists = map.hasImage(id);
  if (alreadyExists && !overwrite) {
    const { width, height } = computeScaledDimensions(rendered.width, rendered.height, pixelRatio);
    return {
      id,
      added: false,
      width,
      height,
      pixelRatio,
      anchor: rendered.anchor,
      iconOffset,
      rendered,
    };
  }

  const rasterized = await renderSymbolToImageData(rendered, {
    ...options,
    pixelRatio,
  });

  const imagePayload: MapLibreStyleImageData = {
    width: rasterized.width,
    height: rasterized.height,
    data: rasterized.data,
  };

  if (alreadyExists) {
    const existing = typeof map.getImage === 'function' ? map.getImage(id) : undefined;
    const dimensionsMatch =
      existing?.data == null ||
      (existing.data.width === imagePayload.width && existing.data.height === imagePayload.height);

    if (typeof map.updateImage === 'function' && dimensionsMatch) {
      try {
        map.updateImage(id, imagePayload);
      } catch (error) {
        if (typeof map.removeImage === 'function') {
          map.removeImage(id);
          map.addImage(id, imagePayload, { pixelRatio, sdf });
        } else {
          throw error;
        }
      }
    } else if (typeof map.removeImage === 'function') {
      map.removeImage(id);
      map.addImage(id, imagePayload, { pixelRatio, sdf });
    } else if (typeof map.updateImage === 'function') {
      map.updateImage(id, imagePayload);
    } else {
      throw new Error(
        `Cannot overwrite MapLibre image "${id}": map provides neither updateImage() nor removeImage().`,
      );
    }
  } else {
    map.addImage(id, imagePayload, { pixelRatio, sdf });
  }

  return {
    id,
    added: true,
    width: rasterized.width,
    height: rasterized.height,
    pixelRatio,
    anchor: rasterized.anchor,
    iconOffset: rasterized.iconOffset,
    rendered,
  };
}

/** Alias for `addMilStdImage` matching Ticket 006 registration ergonomics. */
export const registerSymbolImage = addMilStdImage;
