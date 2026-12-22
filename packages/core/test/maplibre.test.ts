import { describe, expect, it, vi } from 'vitest';
import { createCotRenderer, renderCotSymbol } from '../src/cot.js';
import {
  buildSidc,
  parseSidc,
  renderSymbol,
  SIDC_HQ_TASK_FORCE_DUMMY,
  SIDC_SYMBOL_SETS,
  type SymbolSetDefinition,
  svgCircle,
  svgLine,
  svgPath,
  THEME_NAMES,
} from '../src/index.js';
import {
  addMilStdImage,
  computeMapLibreIconOffset,
  MAPLIBRE_MODULE,
  type MapLibreAddImageOptions,
  type MapLibreMapLike,
  type MapLibreStyleImageData,
  registerSymbolImage,
  renderSymbolToImage,
  renderSymbolToImageData,
  resolvePixelRatio,
  svgToDataUri,
} from '../src/maplibre.js';
import { landUnitSymbolSet } from '../src/sets/land-unit.js';
import { entity, unframedFill, unframedHaloStroke, unframedStroke } from '../src/sets-helpers.js';

const INFANTRY_SIDC = '10031000001211000000';
const HQ_INFANTRY_SIDC = buildSidc({
  symbolSet: SIDC_SYMBOL_SETS.LAND_UNIT,
  hqTaskForceDummy: SIDC_HQ_TASK_FORCE_DUMMY.HEADQUARTERS,
  entityCode: '121100',
});

function createMockRasterizer() {
  const calls: Array<{ svg: string; width: number; height: number }> = [];
  const rasterizeImageData = vi.fn((svg: string, width: number, height: number) => {
    calls.push({ svg, width, height });
    const data = new Uint8ClampedArray(width * height * 4);
    data.fill(255);
    return { width, height, data };
  });
  return { calls, rasterizeImageData };
}

function createMockImageLoader() {
  const calls: Array<{ svg: string; width: number; height: number }> = [];
  const loadImage = vi.fn((svg: string, width: number, height: number) => {
    calls.push({ svg, width, height });
    return {
      width,
      height,
      naturalWidth: width,
      naturalHeight: height,
      src: svgToDataUri(svg),
    } as unknown as HTMLImageElement;
  });
  return { calls, loadImage };
}

describe('@mil-std-icons/core/maplibre', () => {
  it('imports cleanly in Node/SSR without browser globals and exposes registration alias', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
    expect(MAPLIBRE_MODULE).toBe('@mil-std-icons/core/maplibre');
    expect(registerSymbolImage).toBe(addMilStdImage);
  });

  it('throws clear errors when browser rasterizers are invoked in Node without custom hooks', async () => {
    await expect(renderSymbolToImage(INFANTRY_SIDC)).rejects.toThrow(/Image support|loadImage/);
    await expect(renderSymbolToImageData(INFANTRY_SIDC)).rejects.toThrow(
      /Canvas 2D|rasterizeImageData/,
    );
  });

  describe('svgToDataUri', () => {
    it('encodes UTF-8 SVG strings safely and round-trips via decodeURIComponent', () => {
      const svg =
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><title>Alpha ★ (1st) &amp; "Bravo"</title></svg>';
      const uri = svgToDataUri(svg);

      expect(uri.startsWith('data:image/svg+xml;charset=utf-8,')).toBe(true);
      expect(uri).not.toContain('<');
      expect(uri).not.toContain('>');
      expect(uri).not.toContain('#');
      expect(uri).not.toContain("'");
      expect(uri).not.toContain('(');
      expect(uri).not.toContain(')');

      const decoded = decodeURIComponent(uri.slice('data:image/svg+xml;charset=utf-8,'.length));
      expect(decoded).toBe(svg);
    });

    it('throws RangeError for empty or blank input', () => {
      expect(() => svgToDataUri('')).toThrow(RangeError);
      expect(() => svgToDataUri('   ')).toThrow(RangeError);
    });
  });

  describe('computeMapLibreIconOffset', () => {
    it('returns [0, 0] (with no -0) when anchor is centered', () => {
      const offset = computeMapLibreIconOffset(64, 48, { x: 32, y: 24 });
      expect(offset).toEqual([0, 0]);
      expect(Object.is(offset[0], -0)).toBe(false);
      expect(Object.is(offset[1], -0)).toBe(false);
    });

    it('computes logical [dx, dy] shifting asymmetric HQ staff tip onto coordinate', () => {
      const hq = renderSymbol(HQ_INFANTRY_SIDC, { size: 64, sets: [landUnitSymbolSet] });
      const [dx, dy] = computeMapLibreIconOffset(hq.width, hq.height, hq.anchor);

      // HQ staff tip is bottom-left of the frame, so the image shifts right (+dx) and up (-dy)
      expect(dx).toBeGreaterThan(0);
      expect(dy).toBeLessThan(0);
      expect(dx).toBeCloseTo(hq.width / 2 - hq.anchor.x, 1);
      expect(dy).toBeCloseTo(hq.height / 2 - hq.anchor.y, 1);
    });

    it('computes vertical upward offset for tip-anchored CoT pins', () => {
      const pin = renderCotSymbol('b-m-p-w', { size: 64 });
      const [dx, dy] = computeMapLibreIconOffset(pin.width, pin.height, pin.anchor);

      expect(Math.abs(dx)).toBeLessThanOrEqual(0.5);
      expect(dy).toBeLessThan(0);
    });

    it('computes exact MapLibre pixel offsets for bottom-tip, center, and custom Point2D Control Measure (25) anchors across optical sizes', async () => {
      const mockControlMeasures: SymbolSetDefinition = {
        code: '25',
        id: 'cm-maplibre-test',
        name: 'Control Measures MapLibre Test',
        entities: {
          '130100': entity(
            '130100',
            'Checkpoint Pin',
            (ctx) => {
              const d = 'M 100 50 L 130 96 L 100 155 L 70 96 Z';
              const halo = unframedHaloStroke(ctx);
              return [
                ...(halo !== undefined ? [svgPath(d, halo)] : []),
                svgPath(d, unframedFill(ctx)),
              ];
            },
            { layout: 'unframed', anchor: 'bottom-tip' },
          ),
          '130200': entity(
            '130200',
            'Target Reference Point',
            (ctx) => [
              svgPath('M 100 60 V 140 M 60 100 H 140', unframedStroke(ctx)),
              svgCircle(100, 100, 5, { fill: ctx.tokens.frameStroke }),
            ],
            { layout: 'unframed', anchor: 'center' },
          ),
          '130300': entity(
            '130300',
            'Offset Flag',
            (ctx) => [
              svgLine(76, 48, 76, 152, unframedStroke(ctx)),
              svgPath('M 76 48 L 132 68 L 76 88 Z', unframedFill(ctx)),
            ],
            { layout: 'unframed', anchor: { x: 76, y: 152 } },
          ),
        },
      };

      const pinSidc = buildSidc({
        symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE,
        entityCode: '130100',
      });
      const trpSidc = buildSidc({
        symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE,
        entityCode: '130200',
      });
      const flagSidc = buildSidc({
        symbolSet: SIDC_SYMBOL_SETS.CONTROL_MEASURE,
        entityCode: '130300',
      });

      for (const size of [20, 32, 64] as const) {
        const scale = size / 160;

        // bottom-tip pin shifts strictly upward by 55 base units (155 - 100) * scale
        const pin = renderSymbol(pinSidc, {
          size,
          theme: 'low-light',
          sets: [mockControlMeasures],
        });
        const [pinDx, pinDy] = computeMapLibreIconOffset(pin.width, pin.height, pin.anchor);
        expect(Math.abs(pinDx)).toBeLessThanOrEqual(0.05);
        expect(pinDy).toBeCloseTo(-55 * scale, 1);

        // center-anchored TRP produces near-zero [0, 0] offset (exact [0, 0] at 64px)
        const trp = renderSymbol(trpSidc, {
          size,
          theme: 'low-light',
          sets: [mockControlMeasures],
        });
        const [trpDx, trpDy] = computeMapLibreIconOffset(trp.width, trp.height, trp.anchor);
        expect(Math.abs(trpDx)).toBeLessThanOrEqual(0.05);
        expect(Math.abs(trpDy)).toBeLessThanOrEqual(0.05);
        if (size === 64) {
          expect([trpDx, trpDy]).toEqual([0, 0]);
        }

        // off-center Point2D anchor shifts right (+24 * scale) and upward (-52 * scale)
        const flag = renderSymbol(flagSidc, { size, sets: [mockControlMeasures] });
        const [flagDx, flagDy] = computeMapLibreIconOffset(flag.width, flag.height, flag.anchor);
        expect(flagDx).toBeCloseTo(24 * scale, 1);
        expect(flagDy).toBeCloseTo(-52 * scale, 1);
      }

      // End-to-end MapLibre rasterization preserves exact logical iconOffset at pixelRatio: 2
      const { rasterizeImageData } = createMockRasterizer();
      const rasterized = await renderSymbolToImageData(pinSidc, {
        size: 64,
        pixelRatio: 2,
        theme: 'low-light',
        sets: [mockControlMeasures],
        rasterizeImageData,
      });
      expect(rasterized.iconOffset).toEqual([0, -22]);
      expect(rasterized.rendered.svg).not.toContain('data-layer="frame-group"');
    });

    it('rejects non-positive or non-finite inputs', () => {
      expect(() => computeMapLibreIconOffset(0, 64, { x: 0, y: 0 })).toThrow(RangeError);
      expect(() => computeMapLibreIconOffset(64, -10, { x: 0, y: 0 })).toThrow(RangeError);
      expect(() => computeMapLibreIconOffset(64, 64, { x: Number.NaN, y: 0 })).toThrow(RangeError);
    });
  });

  describe('resolvePixelRatio', () => {
    it('defaults to 1 in Node and clamps/normalizes edge values cleanly', () => {
      expect(resolvePixelRatio()).toBe(1);
      expect(resolvePixelRatio(2)).toBe(2);
      expect(resolvePixelRatio(1.5)).toBe(1.5);
      expect(resolvePixelRatio(0)).toBe(1);
      expect(resolvePixelRatio(-3)).toBe(1);
      expect(resolvePixelRatio(Number.NaN)).toBe(1);
      expect(resolvePixelRatio(Number.POSITIVE_INFINITY)).toBe(1);
      expect(resolvePixelRatio(0.05)).toBe(0.25);
      expect(resolvePixelRatio(32)).toBe(8);
    });

    it('uses window.devicePixelRatio when available and pixelRatio is omitted', () => {
      vi.stubGlobal('window', { devicePixelRatio: 2.5 });
      try {
        expect(resolvePixelRatio()).toBe(2.5);
        expect(resolvePixelRatio(1)).toBe(1);
      } finally {
        vi.unstubAllGlobals();
      }

      vi.stubGlobal('window', { devicePixelRatio: 0 });
      try {
        expect(resolvePixelRatio()).toBe(1);
      } finally {
        vi.unstubAllGlobals();
      }
    });
  });

  describe('browser global rasterization path (simulated DOM globals)', () => {
    it('loads SVG data URI via global Image and draws onto HTMLCanvasElement 2D context', async () => {
      const drawImage = vi.fn();
      const clearRect = vi.fn();
      const fakeCtx = {
        clearRect,
        drawImage,
        getImageData: vi.fn((_x: number, _y: number, width: number, height: number) => ({
          width,
          height,
          data: new Uint8ClampedArray(width * height * 4),
        })),
      };
      const fakeDocument = {
        createElement: vi.fn((tag: string) => {
          expect(tag).toBe('canvas');
          return {
            width: 0,
            height: 0,
            getContext: vi.fn(() => fakeCtx),
          };
        }),
      };

      class FakeImage {
        width: number;
        height: number;
        decoding = '';
        onload: (() => void) | null = null;
        onerror: (() => void) | null = null;
        #src = '';

        constructor(width = 0, height = 0) {
          this.width = width;
          this.height = height;
        }

        get src(): string {
          return this.#src;
        }

        set src(value: string) {
          this.#src = value;
          queueMicrotask(() => {
            this.onload?.();
          });
        }
      }

      vi.stubGlobal('window', { devicePixelRatio: 2 });
      vi.stubGlobal('document', fakeDocument);
      vi.stubGlobal('Image', FakeImage);

      try {
        const result = await renderSymbolToImageData(INFANTRY_SIDC, {
          size: 40,
          sets: [landUnitSymbolSet],
          themeMode: 'css-vars',
        });

        expect(result.pixelRatio).toBe(2);
        expect(result.data).toBeInstanceOf(Uint8ClampedArray);
        expect(result.data.length).toBe(result.width * result.height * 4);
        expect(result.rendered.svg).not.toContain('var(--msi-');
        expect(clearRect).toHaveBeenCalledWith(0, 0, result.width, result.height);
        expect(drawImage).toHaveBeenCalledWith(
          expect.any(FakeImage),
          0,
          0,
          result.width,
          result.height,
        );
      } finally {
        vi.unstubAllGlobals();
      }
    });
  });

  describe('renderSymbolToImage & renderSymbolToImageData', () => {
    it('scales physical pixel dimensions by pixelRatio while keeping anchor and iconOffset logical', async () => {
      const { calls, rasterizeImageData } = createMockRasterizer();
      const base = renderSymbol(HQ_INFANTRY_SIDC, { size: 64, sets: [landUnitSymbolSet] });

      const result = await renderSymbolToImageData(HQ_INFANTRY_SIDC, {
        size: 64,
        sets: [landUnitSymbolSet],
        pixelRatio: 2,
        rasterizeImageData,
      });

      const expectedWidth = Math.round(base.width * 2);
      const expectedHeight = Math.round(base.height * 2);

      expect(result.pixelRatio).toBe(2);
      expect(result.width).toBe(expectedWidth);
      expect(result.height).toBe(expectedHeight);
      expect(result.data).toBeInstanceOf(Uint8ClampedArray);
      expect(result.data.length).toBe(expectedWidth * expectedHeight * 4);
      expect(result.anchor).toEqual(base.anchor);
      expect(result.iconOffset).toEqual(
        computeMapLibreIconOffset(base.width, base.height, base.anchor),
      );

      // SVG passed to rasterizer has its root width/height scaled for crisp vector rasterization
      expect(calls).toHaveLength(1);
      expect(calls[0]?.svg).toContain(`width="${expectedWidth}"`);
      expect(calls[0]?.svg).toContain(`height="${expectedHeight}"`);
      expect(result.rendered.width).toBe(base.width);
      expect(result.rendered.height).toBe(base.height);
    });

    it('enforces themeMode: resolved for SIDC inputs even when caller passes themeMode: css-vars', async () => {
      const { calls: imgCalls, loadImage } = createMockImageLoader();
      const { calls: dataCalls, rasterizeImageData } = createMockRasterizer();
      const parsedResult = parseSidc(INFANTRY_SIDC);
      expect(parsedResult.ok).toBe(true);
      if (!parsedResult.ok) return;

      for (const theme of THEME_NAMES) {
        const imgResult = await renderSymbolToImage(INFANTRY_SIDC, {
          theme,
          themeMode: 'css-vars',
          sets: [landUnitSymbolSet],
          loadImage,
        });
        expect(imgResult.rendered.svg).not.toContain('var(--msi-');

        const dataResult = await renderSymbolToImageData(parsedResult.value, {
          theme,
          themeMode: 'css-vars',
          sets: [landUnitSymbolSet],
          rasterizeImageData,
        });
        expect(dataResult.rendered.svg).not.toContain('var(--msi-');
      }

      expect(imgCalls).toHaveLength(THEME_NAMES.length);
      expect(dataCalls).toHaveLength(THEME_NAMES.length);
      for (const call of [...imgCalls, ...dataCalls]) {
        expect(call.svg).not.toContain('var(--msi-');
      }
    });

    it('supports SIDC string, ParsedSidc, and pre-rendered inputs including renderCotSymbol() and createCotRenderer()', async () => {
      const { rasterizeImageData } = createMockRasterizer();
      const parsedResult = parseSidc(INFANTRY_SIDC);
      expect(parsedResult.ok).toBe(true);
      if (!parsedResult.ok) return;

      const fromParsed = await renderSymbolToImageData(parsedResult.value, {
        sets: [landUnitSymbolSet],
        themeMode: 'css-vars',
        rasterizeImageData,
      });
      expect(fromParsed.rendered.svg).not.toContain('var(--msi-');
      expect(fromParsed.rendered.svg).toContain('data-entity="121100"');

      const scopedCot = createCotRenderer({ sets: [landUnitSymbolSet], themeMode: 'resolved' });
      const preRenderedCotAtom = scopedCot.renderCotSymbol('a-f-G-U-C-I', { size: 48 });
      const fromCotAtom = await renderSymbolToImageData(preRenderedCotAtom, {
        rasterizeImageData,
      });
      expect(fromCotAtom.rendered).toBe(preRenderedCotAtom);
      expect(fromCotAtom.rendered.svg).toContain('data-sidc="10031000001211000000"');

      const preRenderedCotMarker = renderCotSymbol('b-a-o-tbl', {
        size: 48,
        themeMode: 'resolved',
      });
      const fromPreRendered = await renderSymbolToImageData(preRenderedCotMarker, {
        rasterizeImageData,
      });
      expect(fromPreRendered.rendered).toBe(preRenderedCotMarker);
      expect(fromPreRendered.width).toBe(Math.round(preRenderedCotMarker.width));

      const { calls, loadImage } = createMockImageLoader();
      const imgFromCot = await renderSymbolToImage(preRenderedCotMarker, {
        pixelRatio: 2,
        loadImage,
      });
      expect(imgFromCot.rendered).toBe(preRenderedCotMarker);
      expect(imgFromCot.pixelRatio).toBe(2);
      expect(imgFromCot.width).toBe(Math.round(preRenderedCotMarker.width * 2));

      const map: MapLibreMapLike = {
        hasImage: vi.fn(() => false),
        addImage: vi.fn(),
      };
      const addedCot = await addMilStdImage(map, 'cot-infantry', preRenderedCotAtom, {
        pixelRatio: 2,
        rasterizeImageData,
      });
      expect(addedCot.added).toBe(true);
      expect(addedCot.rendered).toBe(preRenderedCotAtom);
      expect(map.addImage).toHaveBeenCalledWith(
        'cot-infantry',
        expect.objectContaining({
          width: addedCot.width,
          height: addedCot.height,
          data: expect.any(Uint8ClampedArray),
        }),
        { pixelRatio: 2, sdf: false },
      );

      const minimalPreRendered = {
        svg: '<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="8" fill="#000"/></svg>',
        width: 20,
        height: 20,
        anchor: { x: 10, y: 10 },
      };
      const fromMinimal = await renderSymbolToImage(minimalPreRendered, {
        pixelRatio: 2,
        loadImage,
      });
      expect(fromMinimal.width).toBe(40);
      expect(fromMinimal.height).toBe(40);
      expect(fromMinimal.iconOffset).toEqual([0, 0]);
      expect(calls[1]?.svg).toContain('xmlns="http://www.w3.org/2000/svg"');
      expect(calls[1]?.svg).toContain('width="40"');
      expect(calls[1]?.svg).toContain('height="40"');

      // Legacy { cotType } objects are no longer accepted directly by maplibre helpers
      await expect(
        renderSymbolToImageData({ cotType: 'a-f-G-U-C-I' } as never, { rasterizeImageData }),
      ).rejects.toThrow(RangeError);
    });

    it('forwards opticalSizing and detail options cleanly through renderSymbolToImage, renderSymbolToImageData, and addMilStdImage', async () => {
      const amplifiedSidc = buildSidc({
        symbolSet: SIDC_SYMBOL_SETS.LAND_UNIT,
        hqTaskForceDummy: SIDC_HQ_TASK_FORCE_DUMMY.TASK_FORCE_HEADQUARTERS,
        amplifier: '16',
        entityCode: '121100',
        modifier2: '01',
      });

      const { loadImage } = createMockImageLoader();
      const { rasterizeImageData } = createMockRasterizer();

      const imgOpticalOn = await renderSymbolToImage(amplifiedSidc, {
        size: 20,
        detail: 'full',
        sets: [landUnitSymbolSet],
        loadImage,
      });
      const imgOpticalOff = await renderSymbolToImage(amplifiedSidc, {
        size: 20,
        opticalSizing: false,
        detail: 'auto',
        sets: [landUnitSymbolSet],
        loadImage,
      });

      expect(imgOpticalOn.rendered.svg).toContain('stroke-width="10.14"');
      expect(imgOpticalOn.rendered.svg).toContain('data-layer="modifier-2"');
      expect(imgOpticalOn.rendered.svg).toContain('data-layer="task-force-bracket"');
      expect(imgOpticalOff.rendered.svg).toContain('stroke-width="4"');
      expect(imgOpticalOff.rendered.svg).not.toContain('data-layer="modifier-2"');
      expect(imgOpticalOff.rendered.svg).not.toContain('data-layer="task-force-bracket"');
      expect(imgOpticalOff.rendered.svg).toContain('data-layer="hq-staff"');

      const dataCompact = await renderSymbolToImageData(amplifiedSidc, {
        size: 48,
        detail: 'compact',
        sets: [landUnitSymbolSet],
        rasterizeImageData,
      });
      expect(dataCompact.rendered.svg).not.toContain('data-layer="modifier-2"');
      expect(dataCompact.rendered.svg).not.toContain('data-layer="task-force-bracket"');
      expect(dataCompact.rendered.svg).toContain('data-layer="hq-staff"');

      const map: MapLibreMapLike = {
        hasImage: vi.fn(() => false),
        addImage: vi.fn(),
      };
      const added = await addMilStdImage(map, 'compact-bn-20', amplifiedSidc, {
        size: 20,
        opticalSizing: true,
        detail: 'auto',
        pixelRatio: 2,
        sets: [landUnitSymbolSet],
        rasterizeImageData,
      });
      expect(added.added).toBe(true);
      expect(added.rendered.svg).toContain('stroke-width="10.14"');
      expect(added.rendered.svg).not.toContain('data-layer="modifier-2"');
      expect(added.rendered.svg).not.toContain('data-layer="task-force-bracket"');
    });
  });

  describe('addMilStdImage / registerSymbolImage', () => {
    it('adds a new image with { pixelRatio, sdf: false } and skips when already present', async () => {
      const store = new Map<
        string,
        { image: MapLibreStyleImageData; options?: MapLibreAddImageOptions }
      >();
      const map: MapLibreMapLike = {
        hasImage: vi.fn((id: string) => store.has(id)),
        addImage: vi.fn((id, image, options) => {
          store.set(id, { image, options });
        }),
      };
      const { rasterizeImageData } = createMockRasterizer();

      const first = await addMilStdImage(map, 'friendly-infantry', INFANTRY_SIDC, {
        size: 64,
        pixelRatio: 2,
        sets: [landUnitSymbolSet],
        themeMode: 'css-vars',
        rasterizeImageData,
      });

      expect(first.id).toBe('friendly-infantry');
      expect(first.added).toBe(true);
      expect(first.pixelRatio).toBe(2);
      expect(first.rendered.svg).not.toContain('var(--msi-');
      expect(map.addImage).toHaveBeenCalledTimes(1);
      expect(map.addImage).toHaveBeenCalledWith(
        'friendly-infantry',
        expect.objectContaining({
          width: first.width,
          height: first.height,
          data: expect.any(Uint8ClampedArray),
        }),
        { pixelRatio: 2, sdf: false },
      );
      expect(rasterizeImageData).toHaveBeenCalledTimes(1);

      // Second call without overwrite skips rasterization and map mutation
      const second = await registerSymbolImage(map, 'friendly-infantry', INFANTRY_SIDC, {
        size: 64,
        pixelRatio: 2,
        sets: [landUnitSymbolSet],
        rasterizeImageData,
      });

      expect(second.added).toBe(false);
      expect(second.width).toBe(first.width);
      expect(second.height).toBe(first.height);
      expect(second.iconOffset).toEqual(first.iconOffset);
      expect(map.addImage).toHaveBeenCalledTimes(1);
      expect(rasterizeImageData).toHaveBeenCalledTimes(1);
    });

    it('uses updateImage when overwrite: true and map implements updateImage', async () => {
      const store = new Set<string>(['unit-1']);
      const map: MapLibreMapLike = {
        hasImage: vi.fn((id: string) => store.has(id)),
        addImage: vi.fn((id: string) => {
          store.add(id);
        }),
        updateImage: vi.fn(),
        removeImage: vi.fn((id: string) => {
          store.delete(id);
        }),
      };
      const { rasterizeImageData } = createMockRasterizer();

      const result = await addMilStdImage(map, 'unit-1', INFANTRY_SIDC, {
        overwrite: true,
        pixelRatio: 2,
        sets: [landUnitSymbolSet],
        rasterizeImageData,
      });

      expect(result.added).toBe(true);
      expect(map.updateImage).toHaveBeenCalledTimes(1);
      expect(map.updateImage).toHaveBeenCalledWith(
        'unit-1',
        expect.objectContaining({
          width: result.width,
          height: result.height,
          data: expect.any(Uint8ClampedArray),
        }),
      );
      expect(map.removeImage).not.toHaveBeenCalled();
      expect(map.addImage).not.toHaveBeenCalled();
    });

    it('falls back to removeImage + addImage when overwrite: true and updateImage is absent or throws', async () => {
      const { rasterizeImageData } = createMockRasterizer();

      // Case 1: map has removeImage but no updateImage
      const mapWithoutUpdate: MapLibreMapLike = {
        hasImage: vi.fn(() => true),
        removeImage: vi.fn(),
        addImage: vi.fn(),
      };

      const res1 = await addMilStdImage(mapWithoutUpdate, 'unit-2', INFANTRY_SIDC, {
        overwrite: true,
        pixelRatio: 2,
        rasterizeImageData,
      });

      expect(res1.added).toBe(true);
      expect(mapWithoutUpdate.removeImage).toHaveBeenCalledWith('unit-2');
      expect(mapWithoutUpdate.addImage).toHaveBeenCalledWith(
        'unit-2',
        expect.objectContaining({ width: res1.width, height: res1.height }),
        { pixelRatio: 2, sdf: false },
      );

      // Case 2: updateImage throws due to changed dimensions -> falls back to removeImage + addImage
      const mapWithThrowingUpdate: MapLibreMapLike = {
        hasImage: vi.fn(() => true),
        updateImage: vi.fn(() => {
          throw new Error('The size of the image has changed');
        }),
        removeImage: vi.fn(),
        addImage: vi.fn(),
      };

      const res2 = await addMilStdImage(mapWithThrowingUpdate, 'unit-3', HQ_INFANTRY_SIDC, {
        overwrite: true,
        pixelRatio: 1,
        rasterizeImageData,
      });

      expect(res2.added).toBe(true);
      expect(mapWithThrowingUpdate.updateImage).toHaveBeenCalledTimes(1);
      expect(mapWithThrowingUpdate.removeImage).toHaveBeenCalledWith('unit-3');
      expect(mapWithThrowingUpdate.addImage).toHaveBeenCalledWith(
        'unit-3',
        expect.objectContaining({ width: res2.width, height: res2.height }),
        { pixelRatio: 1, sdf: false },
      );

      // Case 3: map implements getImage() and dimensions changed (e.g. theme halo width change) ->
      // skips updateImage() to avoid MapLibre emitting an ErrorEvent and uses removeImage + addImage
      const mapWithDifferentSizeImage: MapLibreMapLike = {
        hasImage: vi.fn(() => true),
        getImage: vi.fn(() => ({ data: { width: 12, height: 12 } })),
        updateImage: vi.fn(),
        removeImage: vi.fn(),
        addImage: vi.fn(),
      };

      const res3 = await addMilStdImage(mapWithDifferentSizeImage, 'unit-4', INFANTRY_SIDC, {
        overwrite: true,
        theme: 'high-contrast',
        pixelRatio: 1,
        rasterizeImageData,
      });

      expect(res3.added).toBe(true);
      expect(mapWithDifferentSizeImage.updateImage).not.toHaveBeenCalled();
      expect(mapWithDifferentSizeImage.removeImage).toHaveBeenCalledWith('unit-4');
      expect(mapWithDifferentSizeImage.addImage).toHaveBeenCalledWith(
        'unit-4',
        expect.objectContaining({ width: res3.width, height: res3.height }),
        { pixelRatio: 1, sdf: false },
      );
    });

    it('throws clearly when overwrite: true cannot update or remove, or when map/id is invalid', async () => {
      const { rasterizeImageData } = createMockRasterizer();
      const readOnlyMap: MapLibreMapLike = {
        hasImage: () => true,
        addImage: vi.fn(),
      };

      await expect(
        addMilStdImage(readOnlyMap, 'existing-id', INFANTRY_SIDC, {
          overwrite: true,
          rasterizeImageData,
        }),
      ).rejects.toThrow(/neither updateImage\(\) nor removeImage\(\)/);

      await expect(addMilStdImage(readOnlyMap, '   ', INFANTRY_SIDC)).rejects.toThrow(RangeError);
    });
  });
});
