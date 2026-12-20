import { BASE_NOMINAL_SIZE, padBBox } from '../renderer/geometry.js';
import {
  applyOpticalSizingToTokens,
  assertValidDetailLevel,
  assertValidOpticalSizing,
  computeOpticalSizing,
  resolveOpticalFontSize,
  resolveOpticalFontWeight,
  resolveOpticalIconStrokeWidth,
} from '../renderer/optical.js';
import type { AnchorPoint, ViewBox } from '../renderer/render.js';
import {
  type SvgAttributes,
  type SvgChildNode,
  type SvgElementNode,
  serializeSvg,
  svgCircle,
  svgDocument,
  svgGroup,
  svgLine,
  svgPath,
  svgPolygon,
  svgRect,
  svgTextElement,
  svgTitle,
} from '../svg/index.js';
import {
  resolveThemeTokens,
  type ThemeMode,
  type ThemeName,
  type ThemePalette,
} from '../themes/index.js';
import type { ResolvedThemeTokens } from '../themes/types.js';
import type {
  CotTacticalMarkerDefinition,
  CotTacticalMarkerMetadata,
  ParsedCotNonAtom,
  RenderCotSymbolOptions,
  RenderCotSymbolResult,
} from './types.js';

const DEFAULT_RENDER_SIZE = 64;
const SVG_XMLNS = 'http://www.w3.org/2000/svg';

function roundPixel(value: number): number {
  const rounded = Math.round(value * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function roundStroke(value: number): number {
  return Math.round(value * 100) / 100;
}

function outerAttrs(
  tokens: ResolvedThemeTokens,
  isHalo: boolean,
  showFill: boolean,
  showFrame: boolean,
): SvgAttributes {
  if (isHalo) {
    return {
      fill: 'none',
      stroke: tokens.haloColor,
      'stroke-width': roundStroke(tokens.strokeWidth + tokens.haloWidth * 2),
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    };
  }
  return {
    fill: showFill ? tokens.frameFill : 'none',
    'fill-opacity': showFill && tokens.fillOpacity < 1 ? tokens.fillOpacity : undefined,
    stroke: showFrame ? tokens.frameStroke : 'none',
    'stroke-width': showFrame ? tokens.strokeWidth : undefined,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
  };
}

function glyphStroke(tokens: ResolvedThemeTokens, scale = 0.9): SvgAttributes {
  return {
    fill: 'none',
    stroke: tokens.iconColor,
    'stroke-width': resolveOpticalIconStrokeWidth(tokens, scale),
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
  };
}

function glyphFill(tokens: ResolvedThemeTokens): SvgAttributes {
  return {
    fill: tokens.iconColor,
    stroke: 'none',
  };
}

const OCTAGON_POINTS = '80,52 120,52 148,80 148,120 120,148 80,148 52,120 52,80';
const DIAMOND_POINTS = '100,48 152,100 100,152 48,100';
const HEXAGON_POINTS = '100,52 142,76 142,124 100,148 58,124 58,76';
const PIN_PATH =
  'M 100 52 C 76 52 60 69 60 91 C 60 116 100 148 100 148 C 100 148 140 116 140 91 C 140 69 124 52 100 52 Z';
const SPOT_PIN_PATH =
  'M 100 54 C 78 54 62 70 62 91 C 62 114 100 148 100 148 C 100 148 138 114 138 91 C 138 70 122 54 100 54 Z';
const TRIANGLE_PATH = 'M 100 50 L 148 138 H 52 Z';
const OP_TRIANGLE_PATH = 'M 100 52 L 146 136 H 54 Z';

function makeMarker(
  meta: CotTacticalMarkerMetadata,
  bounds: CotTacticalMarkerDefinition['bounds'],
  anchorBase: CotTacticalMarkerDefinition['anchorBase'],
  renderShape: (attrs: SvgAttributes) => readonly SvgElementNode[],
  renderInner: (tokens: ResolvedThemeTokens) => readonly SvgElementNode[],
): CotTacticalMarkerDefinition {
  return {
    ...meta,
    bounds,
    anchorBase,
    renderOuter: (tokens, isHalo) => renderShape(outerAttrs(tokens, isHalo, true, true)),
    renderInner,
  };
}

const MARKER_DEFINITIONS: readonly CotTacticalMarkerDefinition[] = [
  // ─── Emergency & Alert Beacons ──────────────────────────────────────────────
  makeMarker(
    {
      code: 'b-a-o-tbl',
      name: '911 / Emergency Alert',
      description: 'Active emergency alert beacon (TAK 911 / Alert).',
      category: 'alert',
      paletteKey: 'hostile',
      anchorMode: 'center',
    },
    { minX: 52, minY: 52, maxX: 148, maxY: 148 },
    { x: 100, y: 100 },
    (attrs) => [svgPolygon(OCTAGON_POINTS, attrs)],
    (tokens) => [
      svgLine(100, 72, 100, 108, glyphStroke(tokens, 1.3)),
      svgCircle(100, 123, 4.8, glyphFill(tokens)),
      svgPath('M 70 84 A 32 32 0 0 1 84 70', glyphStroke(tokens, 0.72)),
      svgPath('M 130 84 A 32 32 0 0 0 116 70', glyphStroke(tokens, 0.72)),
    ],
  ),

  makeMarker(
    {
      code: 'b-a-o-can',
      name: 'Cancel Alert',
      description: 'Alert cancellation / stand-down marker.',
      category: 'alert',
      paletteKey: 'neutral',
      anchorMode: 'center',
    },
    { minX: 52, minY: 52, maxX: 148, maxY: 148 },
    { x: 100, y: 100 },
    (attrs) => [svgPolygon(OCTAGON_POINTS, attrs)],
    (tokens) => [
      svgCircle(100, 100, 24, glyphStroke(tokens, 1.05)),
      svgLine(83, 83, 117, 117, glyphStroke(tokens, 1.1)),
    ],
  ),

  makeMarker(
    {
      code: 'b-a-o-pan',
      name: 'Ring the Bell / Panic Alert',
      description: 'Urgent panic / ring-the-bell alarm beacon.',
      category: 'alert',
      paletteKey: 'hostile',
      anchorMode: 'center',
    },
    { minX: 52, minY: 52, maxX: 148, maxY: 148 },
    { x: 100, y: 100 },
    (attrs) => [svgCircle(100, 100, 48, attrs)],
    (tokens) => [
      svgPath(
        'M 84 113 V 96 A 16 16 0 0 1 116 96 V 113 L 122 119 H 78 Z',
        glyphStroke(tokens, 0.95),
      ),
      svgPath('M 95 79 A 5 5 0 0 1 105 79', glyphStroke(tokens, 0.85)),
      svgCircle(100, 125, 4.2, glyphFill(tokens)),
      svgPath('M 71 86 A 26 26 0 0 0 71 110', glyphStroke(tokens, 0.72)),
      svgPath('M 129 86 A 26 26 0 0 1 129 110', glyphStroke(tokens, 0.72)),
    ],
  ),

  makeMarker(
    {
      code: 'b-a-o-opn',
      name: 'Troops in Contact / GeoFence Breach',
      description: 'Active contact or geofence breach alert marker.',
      category: 'alert',
      paletteKey: 'hostile',
      anchorMode: 'center',
    },
    { minX: 48, minY: 48, maxX: 152, maxY: 152 },
    { x: 100, y: 100 },
    (attrs) => [svgPolygon(DIAMOND_POINTS, attrs)],
    (tokens) => [
      svgLine(100, 74, 100, 106, glyphStroke(tokens, 1.25)),
      svgCircle(100, 120, 4.6, glyphFill(tokens)),
      svgPath('M 79 90 L 72 100 L 79 110', glyphStroke(tokens, 0.85)),
      svgPath('M 121 90 L 128 100 L 121 110', glyphStroke(tokens, 0.85)),
    ],
  ),

  makeMarker(
    {
      code: 'b-a-g',
      name: 'Generic Alarm',
      description: 'General warning alarm indicator.',
      category: 'alert',
      paletteKey: 'hostile',
      anchorMode: 'center',
    },
    { minX: 52, minY: 50, maxX: 148, maxY: 138 },
    { x: 100, y: 100 },
    (attrs) => [svgPath(TRIANGLE_PATH, attrs)],
    (tokens) => [
      svgLine(100, 80, 100, 111, glyphStroke(tokens, 1.2)),
      svgCircle(100, 124, 4.5, glyphFill(tokens)),
    ],
  ),

  // ─── Waypoints, Checkpoints, Targets, and Map Pins ──────────────────────────
  makeMarker(
    {
      code: 'b-m-p-w',
      name: 'Waypoint',
      description: 'Navigation waypoint marker anchored at the pin tip.',
      category: 'waypoint',
      paletteKey: 'friend',
      anchorMode: 'tip',
    },
    { minX: 60, minY: 52, maxX: 140, maxY: 148 },
    { x: 100, y: 148 },
    (attrs) => [svgPath(PIN_PATH, attrs)],
    (tokens) => [
      svgCircle(100, 90, 14, glyphStroke(tokens, 0.95)),
      svgCircle(100, 90, 4.8, glyphFill(tokens)),
    ],
  ),

  makeMarker(
    {
      code: 'b-m-p-s-p-i',
      name: 'Sensor Point of Interest (SPI)',
      description: 'Precision sensor point of interest reticle.',
      category: 'target',
      paletteKey: 'unknown',
      anchorMode: 'center',
    },
    { minX: 48, minY: 48, maxX: 152, maxY: 152 },
    { x: 100, y: 100 },
    (attrs) => [svgCircle(100, 100, 40, attrs)],
    (tokens) => [
      svgCircle(100, 100, 16, glyphStroke(tokens, 0.85)),
      svgLine(100, 48, 100, 74, glyphStroke(tokens, 0.95)),
      svgLine(100, 126, 100, 152, glyphStroke(tokens, 0.95)),
      svgLine(48, 100, 74, 100, glyphStroke(tokens, 0.95)),
      svgLine(126, 100, 152, 100, glyphStroke(tokens, 0.95)),
      svgCircle(100, 100, 4.2, glyphFill(tokens)),
    ],
  ),

  makeMarker(
    {
      code: 'b-m-p-s-m',
      name: 'Spot Map Pin',
      description: 'Spot map colored point pin anchored at the tip.',
      category: 'pin',
      paletteKey: 'neutral',
      anchorMode: 'tip',
    },
    { minX: 62, minY: 54, maxX: 138, maxY: 148 },
    { x: 100, y: 148 },
    (attrs) => [svgPath(SPOT_PIN_PATH, attrs)],
    (tokens) => [svgCircle(100, 90, 12, glyphFill(tokens))],
  ),

  makeMarker(
    {
      code: 'b-m-p-c',
      name: 'Checkpoint / Contact Point',
      description: 'Tactical checkpoint or contact point marker.',
      category: 'waypoint',
      paletteKey: 'neutral',
      anchorMode: 'center',
    },
    { minX: 56, minY: 56, maxX: 144, maxY: 144 },
    { x: 100, y: 100 },
    (attrs) => [svgRect(56, 56, 88, 88, { rx: 8, ry: 8, ...attrs })],
    (tokens) => [
      svgTextElement('CP', {
        x: 100,
        y: 101,
        'text-anchor': 'middle',
        'dominant-baseline': 'central',
        'font-family': 'sans-serif',
        'font-size': resolveOpticalFontSize(28, tokens),
        'font-weight': resolveOpticalFontWeight(700, tokens),
        fill: tokens.iconColor,
      }),
    ],
  ),

  makeMarker(
    {
      code: 'b-m-p-t',
      name: 'Target / Objective',
      description: 'Designated target or objective reticle marker.',
      category: 'target',
      paletteKey: 'hostile',
      anchorMode: 'center',
    },
    { minX: 48, minY: 48, maxX: 152, maxY: 152 },
    { x: 100, y: 100 },
    (attrs) => [svgCircle(100, 100, 42, attrs)],
    (tokens) => [
      svgCircle(100, 100, 22, glyphStroke(tokens, 0.85)),
      svgLine(100, 48, 100, 82, glyphStroke(tokens, 0.95)),
      svgLine(100, 118, 100, 152, glyphStroke(tokens, 0.95)),
      svgLine(48, 100, 82, 100, glyphStroke(tokens, 0.95)),
      svgLine(118, 100, 152, 100, glyphStroke(tokens, 0.95)),
      svgCircle(100, 100, 4.5, glyphFill(tokens)),
    ],
  ),

  makeMarker(
    {
      code: 'b-m-p-s-p-op',
      name: 'Observation Post',
      description: 'Tactical observation post triangle marker.',
      category: 'waypoint',
      paletteKey: 'friend',
      anchorMode: 'center',
    },
    { minX: 54, minY: 52, maxX: 146, maxY: 136 },
    { x: 100, y: 100 },
    (attrs) => [svgPath(OP_TRIANGLE_PATH, attrs)],
    (tokens) => [
      svgCircle(100, 107, 10, glyphStroke(tokens, 0.9)),
      svgCircle(100, 107, 4, glyphFill(tokens)),
    ],
  ),

  makeMarker(
    {
      code: 'b-r-f-h-c',
      name: 'MEDEVAC / CASEVAC Request',
      description: 'Medical evacuation / casualty evacuation request marker.',
      category: 'medical',
      paletteKey: 'friend',
      anchorMode: 'center',
    },
    { minX: 54, minY: 54, maxX: 146, maxY: 146 },
    { x: 100, y: 100 },
    (attrs) => [svgRect(54, 54, 92, 92, { rx: 14, ry: 14, ...attrs })],
    (tokens) => [
      svgRect(92, 72, 16, 56, glyphFill(tokens)),
      svgRect(72, 92, 56, 16, glyphFill(tokens)),
    ],
  ),
];

const FALLBACK_MARKER_DEFINITION: CotTacticalMarkerDefinition = makeMarker(
  {
    code: 'fallback',
    name: 'Tactical Marker',
    description: 'Generic fallback marker for unrecognized non-atom or malformed CoT types.',
    category: 'pin',
    paletteKey: 'unknown',
    anchorMode: 'center',
  },
  { minX: 58, minY: 52, maxX: 142, maxY: 148 },
  { x: 100, y: 100 },
  (attrs) => [svgPolygon(HEXAGON_POINTS, attrs)],
  (tokens) => [
    svgPolygon('100,82 118,100 100,118 82,100', glyphStroke(tokens, 0.95)),
    svgCircle(100, 100, 4.2, glyphFill(tokens)),
  ],
);

const MARKER_BY_CODE = new Map<string, CotTacticalMarkerDefinition>();
const METADATA_RECORD: Record<string, CotTacticalMarkerMetadata> = {};

for (const def of MARKER_DEFINITIONS) {
  MARKER_BY_CODE.set(def.code, def);
  METADATA_RECORD[def.code] = {
    code: def.code,
    name: def.name,
    description: def.description,
    category: def.category,
    paletteKey: def.paletteKey,
    anchorMode: def.anchorMode,
  };
}

/** Immutable catalog of curated non-atom CoT Tactical Marker metadata keyed by CoT Type code. */
export const COT_TACTICAL_MARKERS: Readonly<Record<string, CotTacticalMarkerMetadata>> =
  METADATA_RECORD;

/** Returns an immutable list of all curated non-atom CoT Tactical Marker metadata entries. */
export function listCotTacticalMarkers(): readonly CotTacticalMarkerMetadata[] {
  return Object.values(COT_TACTICAL_MARKERS);
}

/** Looks up metadata for a specific curated non-atom CoT Tactical Marker code. */
export function getCotTacticalMarker(code: string): CotTacticalMarkerMetadata | undefined {
  if (typeof code !== 'string') {
    return undefined;
  }
  return COT_TACTICAL_MARKERS[code.toLowerCase()];
}

/** Resolves a curated Tactical Marker definition via exact match or hierarchical prefix walk-up. */
export function resolveTacticalMarkerDefinition(normalizedCotType: string): {
  readonly definition: CotTacticalMarkerDefinition;
  readonly isFallback: boolean;
} {
  const segments = normalizedCotType.toLowerCase().split('-');
  for (let depth = segments.length; depth >= 2; depth -= 1) {
    const candidate = segments.slice(0, depth).join('-');
    const match = MARKER_BY_CODE.get(candidate);
    if (match !== undefined) {
      return { definition: match, isFallback: false };
    }
  }
  return { definition: FALLBACK_MARKER_DEFINITION, isFallback: true };
}

function renderMarkerOuterLayer(
  definition: CotTacticalMarkerDefinition,
  tokens: ResolvedThemeTokens,
  showFill: boolean,
  showFrame: boolean,
): readonly SvgChildNode[] {
  const layers: SvgChildNode[] = [];

  if (tokens.haloWidth > 0 && showFrame) {
    layers.push(svgGroup({ 'data-layer': 'marker-halo' }, definition.renderOuter(tokens, true)));
  }

  // Re-evaluate outer shape with explicit fill/frame toggles when non-default.
  const baseNodes = definition.renderOuter(tokens, false);
  const adjustedNodes =
    showFill && showFrame
      ? baseNodes
      : baseNodes.map((node) => ({
          ...node,
          attrs: {
            ...node.attrs,
            ...outerAttrs(tokens, false, showFill, showFrame),
          },
        }));

  layers.push(svgGroup({ 'data-layer': 'marker-frame' }, adjustedNodes));
  return layers;
}

/**
 * Renders a non-atom Tactical Marker (or generic fallback marker) through the same XSS-safe SVG AST
 * and dual-mode Theme pipeline used by `renderSymbol`.
 */
export function renderTacticalMarker(
  rawCotType: string,
  parsedCot: ParsedCotNonAtom | undefined,
  options: RenderCotSymbolOptions = {},
  explicitFallback = false,
): RenderCotSymbolResult {
  const size = options.size ?? DEFAULT_RENDER_SIZE;
  if (typeof size !== 'number' || !Number.isFinite(size) || size <= 0) {
    throw new RangeError(`Invalid size ${String(size)}: expected a finite number > 0.`);
  }
  assertValidOpticalSizing(options.opticalSizing);
  assertValidDetailLevel(options.detail);

  const theme: ThemeName | ThemePalette = options.theme ?? 'standard';
  const themeMode: ThemeMode = options.themeMode ?? 'resolved';
  const opticalSizing = options.opticalSizing ?? true;
  const showFill = options.fill ?? true;
  const showFrame = options.frame ?? true;

  const resolved =
    explicitFallback || parsedCot === undefined
      ? { definition: FALLBACK_MARKER_DEFINITION, isFallback: true }
      : resolveTacticalMarkerDefinition(parsedCot.normalized);

  const { definition, isFallback } = resolved;
  const baseTokens = resolveThemeTokens(theme, themeMode, definition.paletteKey, {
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

  const defaultLabel = isFallback
    ? parsedCot !== undefined
      ? `Unknown CoT Tactical Marker (${parsedCot.normalized})`
      : 'Unknown CoT Symbol'
    : definition.name;
  const ariaLabel = options.ariaLabel ?? defaultLabel;

  const padding = Math.ceil(tokens.strokeWidth / 2 + tokens.haloWidth + 4);
  const padded = padBBox(definition.bounds, padding);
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
    x: roundPixel((definition.anchorBase.x - viewBox.minX) * scale),
    y: roundPixel((definition.anchorBase.y - viewBox.minY) * scale),
  };

  const children: SvgChildNode[] = [
    svgTitle(ariaLabel),
    ...renderMarkerOuterLayer(definition, tokens, showFill, showFrame),
    svgGroup(
      {
        'data-layer': 'marker-icon',
        'data-marker': definition.code,
      },
      definition.renderInner(tokens),
    ),
  ];

  const ast = svgDocument(
    {
      xmlns: SVG_XMLNS,
      viewBox: `${viewBox.minX} ${viewBox.minY} ${viewBox.width} ${viewBox.height}`,
      width,
      height,
      role: 'img',
      'aria-label': ariaLabel,
      'data-cot-type': parsedCot?.normalized ?? 'unknown',
      'data-marker': definition.code,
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
    ariaLabel,
    fallback: isFallback,
    cotType: rawCotType,
    markerCode: definition.code,
    parsedCot,
  };
}
