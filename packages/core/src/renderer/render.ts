import {
  composeIconRegistry,
  type EntityAnchor,
  type IconGraphic,
  type IconRegistry,
  type IconRenderContext,
  type SymbolSetDefinition,
} from '../registry/index.js';
import { describeParsedSidc } from '../sidc/description.js';
import { resolveSidcInput } from '../sidc/engine.js';
import type { ParsedSidc } from '../sidc/index.js';
import {
  type SvgAttributes,
  type SvgChildNode,
  type SvgDocument,
  svgClipPath,
  svgGroup,
  svgPath,
} from '../svg/index.js';
import type { ThemeMode, ThemeName, ThemePalette } from '../themes/index.js';
import { composeExteriorFeatures } from './amplifiers.js';
import { type AnchorPoint, renderSvgEnvelope, type ViewBox } from './envelope.js';
import {
  buildFrameClipPathId,
  buildFrameGeometry,
  type FrameGeometry,
  renderControlMeasureFallbackNodes,
  renderFrameNodes,
} from './frames.js';
import {
  BASE_CENTER_X,
  BASE_CENTER_Y,
  type BoundingBox,
  cloneBBox,
  expandBBox,
  expandBBoxPoint,
  FRAME_SAFE_ZONE,
  measureSvgNodesBounds,
  type Point2D,
} from './geometry.js';
import type { DetailLevel } from './optical.js';

export type { AnchorPoint, ViewBox };

/** Configuration options for `renderSymbol` and `createRenderer`. */
export interface RenderSymbolOptions {
  /** Target pixel size for the nominal symbol frame (default: `64`). */
  readonly size?: number;
  /** Built-in theme name or custom `ThemePalette` (default: `'standard'`). */
  readonly theme?: ThemeName | ThemePalette;
  /** Color emission mode: `'resolved'` concrete inline colors (default) or `'css-vars'`. */
  readonly themeMode?: ThemeMode;
  /** Explicit accessible label override emitted in root `aria-label` and `<title>`. */
  readonly ariaLabel?: string;
  /** Whether to fill the affiliation frame interior (default: `true`). */
  readonly fill?: boolean;
  /** Whether to render the outer affiliation frame border (default: `true`). */
  readonly frame?: boolean;
  /**
   * Controls the outer contrast halo:
   * - `undefined`: uses the theme's default halo width
   * - `false`: disables the halo
   * - `true`: enables the theme halo (or a default width of `4` for themes with `haloWidth: 0`)
   * - `number`: sets an explicit halo width in base units (`>= 0`)
   */
  readonly halo?: boolean | number;
  /** Overrides the base frame stroke width in base coordinate units (`> 0`). */
  readonly strokeWidth?: number;
  /**
   * Enables smooth non-linear optical stroke, halo, and typography compensation below `64px`
   * so small-scale (`20px–36px`) map symbols remain crisp and legible while converging identically
   * to `1.0x` MIL-STD proportions at `size >= 64` (default: `true`).
   * Pass `false` for strictly linear proportional vector scaling.
   */
  readonly opticalSizing?: boolean;
  /**
   * Opt-in level-of-detail simplification mode (default: `'full'`).
   * - `'full'` (default): renders every Frame, Main Icon, Sector 1/2 Modifier, Status bar,
   *   HQ/TF/Dummy mark, Context badge, and Exterior Amplifier.
   * - `'auto'`: size-triggered LOD omitting Sector 1/2 modifiers below `32px`, lower mobility/towed-array
   *   below `28px`, and upper echelon/TF brackets below `24px`.
   * - `'compact'`: always omits Sector 1/2 modifiers and upper/lower echelon/mobility amplifiers while
   *   preserving Frame, Main Icon, Status bar, HQ staff, and Context badge.
   *
   * `ariaLabel` and `<title>` always emit the complete SIDC description regardless of `detail`.
   */
  readonly detail?: DetailLevel;
  /** Whether to draw the diagonal X cross-out on Destroyed (`status === '4'`) symbols (default: `true`). */
  readonly destroyedCrossOut?: boolean;
  /**
   * Anchor convention when an HQ staff is present:
   * - `'staff-tip'` (default, MIL-STD-2525D/E): bottom tip of the HQ staff
   * - `'center'`: geometric center of the symbol frame `(100, 100)`
   */
  readonly hqAnchor?: 'staff-tip' | 'center';
  /**
   * Optional ASCII prefix (`[a-zA-Z0-9_-]+`) scoped into generated `<clipPath>` IDs when
   * a full-frame icon opts into `clipToFrame`, enabling per-instance DOM ID scoping.
   */
  readonly idPrefix?: string;
  /** Pre-built `IconRegistry` for Main Icon and Sector 1/2 Modifier lookup. */
  readonly registry?: IconRegistry;
  /** Tree-shakeable `SymbolSetDefinition` list to resolve Main Icons and Modifiers from. */
  readonly sets?: readonly SymbolSetDefinition[];
}

/** Structured result returned by `renderSymbol`. */
export interface RenderSymbolResult {
  /** Serialized, XSS-safe SVG XML string ready for `<img>`, Canvas, MapLibre, or DOM rendering. */
  readonly svg: string;
  /** Immutable root `<svg>` AST descriptor tree. */
  readonly ast: SvgDocument;
  /** Rendered SVG width in CSS pixels scaled proportionally from `options.size`. */
  readonly width: number;
  /** Rendered SVG height in CSS pixels scaled proportionally from `options.size`. */
  readonly height: number;
  /**
   * Anchor coordinates in rendered CSS pixels relative to `(0, 0)` of the SVG.
   * Targets the center of the symbol frame, or the bottom tip of the HQ staff when HQ is present
   * (unless `options.hqAnchor === 'center'`).
   */
  readonly anchor: AnchorPoint;
  /** Computed SVG `viewBox` guaranteed to contain all frame strokes, halos, and exterior features. */
  readonly viewBox: ViewBox;
  /** Escaped-source accessible label string used for `aria-label` and `<title>`. */
  readonly ariaLabel: string;
  /**
   * `true` when no registered Main Icon matched `(parsed.symbolSet, parsed.entityCode)` and a
   * frame-only Fallback Symbol was rendered; `false` when a registered Main Icon was rendered.
   */
  readonly fallback: boolean;
  /** Validated, immutable `ParsedSidc` representation of the rendered symbol. */
  readonly parsed: ParsedSidc;
}

/** Reusable scoped renderer returned by `createRenderer`. */
export interface SymbolRenderer {
  renderSymbol(
    sidcOrParsed: string | ParsedSidc,
    overrides?: RenderSymbolOptions,
  ): RenderSymbolResult;
}

function resolveGraphicNodes(
  graphic: IconGraphic,
  ctx: IconRenderContext,
): readonly SvgChildNode[] {
  return typeof graphic === 'function' ? graphic(ctx) : graphic;
}

function resolveEntityAnchorBase(
  anchor: EntityAnchor | undefined,
  frame: FrameGeometry,
  graphicBBox: BoundingBox | undefined,
): Point2D {
  if (anchor === undefined || anchor === 'center') {
    return { x: BASE_CENTER_X, y: BASE_CENTER_Y };
  }
  if (anchor === 'bottom-tip') {
    return {
      x: BASE_CENTER_X,
      y: graphicBBox !== undefined ? graphicBBox.maxY : frame.contour.bottom.y,
    };
  }
  if (
    typeof anchor === 'object' &&
    anchor !== null &&
    typeof anchor.x === 'number' &&
    Number.isFinite(anchor.x) &&
    typeof anchor.y === 'number' &&
    Number.isFinite(anchor.y)
  ) {
    return { x: anchor.x, y: anchor.y };
  }
  throw new RangeError(
    `Invalid entity anchor ${JSON.stringify(anchor)}: expected "center", "bottom-tip", or finite { x, y }.`,
  );
}

/**
 * Renders a 20-digit MIL-STD-2525D/E & APP-6D/E SIDC (or `ParsedSidc`) into an immutable SVG AST
 * and XSS-safe serialized SVG string. Zero browser globals are required.
 *
 * Throws a descriptive `RangeError` if the input SIDC string is malformed or options are out of range.
 * Valid 20-digit SIDCs whose Entity Code is unregistered render a clean frame-only Fallback Symbol
 * with `fallback: true`.
 */
export function renderSymbol(
  sidcOrParsed: string | ParsedSidc,
  options: RenderSymbolOptions = {},
): RenderSymbolResult {
  const resolvedSidc = resolveSidcInput(sidcOrParsed);
  if (!resolvedSidc.ok) {
    const summary = resolvedSidc.errors.map((err) => err.message).join('; ');
    throw new RangeError(`Invalid SIDC: ${summary}`);
  }
  const parsed = resolvedSidc.value;

  const destroyedCrossOut = options.destroyedCrossOut ?? true;
  const hqAnchor = options.hqAnchor ?? 'staff-tip';

  const frame = buildFrameGeometry(parsed);
  const registry = composeIconRegistry(options.registry, options.sets);
  const entityDef = registry?.getEntity(parsed.symbolSet, parsed.entityCode);
  const fallback = entityDef === undefined;

  const ariaLabel = options.ariaLabel ?? describeParsedSidc(parsed, { registry });

  const envelope = renderSvgEnvelope({
    options,
    colorIdentity: frame.colorIdentity,
    build: (env) => {
      const { tokens, optical, visibility, fill: showFill, frame: showFrame, detail } = env;

      const bbox = cloneBBox(frame.bbox);
      const defsNodes: SvgChildNode[] = [];
      const layerNodes: SvgChildNode[] = [];

      // 1. Affiliation Frame layer.
      layerNodes.push(
        ...renderFrameNodes(frame, tokens, {
          fill: showFill,
          frame: showFrame,
        }),
      );

      // 2. Interior Main Icon & Sector 1/2 Modifiers (when registered), or unframed Control Measure fallback.
      const iconCtx: IconRenderContext = {
        parsed,
        tokens,
        frame,
        contour: frame.contour,
        octagon: frame.octagon,
        safeZone: FRAME_SAFE_ZONE,
        detail,
        optical,
        fill: showFill,
      };
      const interiorNodes: SvgChildNode[] = [];
      let entityGraphicBBox: BoundingBox | undefined;
      let maxUnframedHalfStroke = 0;
      const trackUnframedBounds = frame.isUnframed || entityDef?.layout === 'unframed';

      if (entityDef !== undefined) {
        const entityNodes = resolveGraphicNodes(entityDef.render, iconCtx);
        if (entityNodes.length > 0) {
          let clipAttrs: SvgAttributes | undefined;
          if (entityDef.clipToFrame && !frame.isUnframed) {
            const clipId = buildFrameClipPathId(frame, env.idPrefix);
            defsNodes.push(svgClipPath(clipId, [svgPath(frame.fillPath)]));
            clipAttrs = { 'clip-path': `url(#${clipId})` };
          }
          if (trackUnframedBounds) {
            const measured = measureSvgNodesBounds(entityNodes);
            if (measured !== undefined) {
              entityGraphicBBox = measured.bbox;
              expandBBox(bbox, measured.bbox);
              if (measured.maxHalfStroke > maxUnframedHalfStroke) {
                maxUnframedHalfStroke = measured.maxHalfStroke;
              }
            }
          }
          interiorNodes.push(
            svgGroup(
              {
                'data-layer': 'main-icon',
                'data-entity': entityDef.code,
                ...clipAttrs,
              },
              entityNodes,
            ),
          );
        }
      } else if (frame.isUnframed) {
        const fallbackNodes = renderControlMeasureFallbackNodes(frame, tokens, { fill: showFill });
        const measured = measureSvgNodesBounds(fallbackNodes);
        if (measured !== undefined) {
          expandBBox(bbox, measured.bbox);
          if (measured.maxHalfStroke > maxUnframedHalfStroke) {
            maxUnframedHalfStroke = measured.maxHalfStroke;
          }
        }
        layerNodes.push(...fallbackNodes);
      }

      if (visibility.showModifiers && registry !== undefined && parsed.modifier1 !== '00') {
        const mod1 = registry.getModifier1(parsed.symbolSet, parsed.modifier1);
        if (mod1 !== undefined) {
          const mod1Nodes = resolveGraphicNodes(mod1.render, iconCtx);
          if (mod1Nodes.length > 0) {
            if (trackUnframedBounds) {
              const measured = measureSvgNodesBounds(mod1Nodes);
              if (measured !== undefined) {
                expandBBox(bbox, measured.bbox);
                if (measured.maxHalfStroke > maxUnframedHalfStroke) {
                  maxUnframedHalfStroke = measured.maxHalfStroke;
                }
              }
            }
            interiorNodes.push(
              svgGroup(
                {
                  'data-layer': 'modifier-1',
                  'data-modifier': mod1.code,
                },
                mod1Nodes,
              ),
            );
          }
        }
      }

      if (visibility.showModifiers && registry !== undefined && parsed.modifier2 !== '00') {
        const mod2 = registry.getModifier2(parsed.symbolSet, parsed.modifier2);
        if (mod2 !== undefined) {
          const mod2Nodes = resolveGraphicNodes(mod2.render, iconCtx);
          if (mod2Nodes.length > 0) {
            if (trackUnframedBounds) {
              const measured = measureSvgNodesBounds(mod2Nodes);
              if (measured !== undefined) {
                expandBBox(bbox, measured.bbox);
                if (measured.maxHalfStroke > maxUnframedHalfStroke) {
                  maxUnframedHalfStroke = measured.maxHalfStroke;
                }
              }
            }
            interiorNodes.push(
              svgGroup(
                {
                  'data-layer': 'modifier-2',
                  'data-modifier': mod2.code,
                },
                mod2Nodes,
              ),
            );
          }
        }
      }

      if (interiorNodes.length > 0) {
        layerNodes.push(svgGroup({ 'data-layer': 'icon-group' }, interiorNodes));
      }

      // Validate any custom entity anchor before exterior/viewBox composition.
      const customAnchorBase = resolveEntityAnchorBase(entityDef?.anchor, frame, entityGraphicBBox);
      if (typeof entityDef?.anchor === 'object' && entityDef.anchor !== null) {
        expandBBoxPoint(bbox, customAnchorBase.x, customAnchorBase.y);
      }

      // 3. Exterior features: Destroyed cross-out, Mobility/Towed Array, Status bar, Echelon/TF/Dummy, HQ staff, Context badge.
      const exterior = composeExteriorFeatures(parsed, frame, tokens, bbox, {
        destroyedCrossOut,
        showLowerAmplifier: visibility.showLowerAmplifier,
        showUpperAmplifier: visibility.showUpperAmplifier,
        compactHqStaff: visibility.compactHqStaff,
      });
      layerNodes.push(...exterior.nodes);

      let anchorBase: Point2D;
      if (parsed.isHeadquarters && hqAnchor === 'staff-tip' && exterior.hqTip !== undefined) {
        anchorBase = exterior.hqTip;
      } else if (parsed.isHeadquarters && hqAnchor === 'center') {
        anchorBase = { x: BASE_CENTER_X, y: BASE_CENTER_Y };
      } else {
        anchorBase = customAnchorBase;
      }

      return {
        ariaLabel,
        bbox,
        anchorBase,
        layers: layerNodes,
        defs: defsNodes,
        extraHalfPadding: maxUnframedHalfStroke,
        rootAttrs: {
          'data-sidc': parsed.raw,
        },
      };
    },
  });

  return {
    ...envelope,
    fallback,
    parsed,
  };
}

/**
 * Creates a reusable, tree-shakeable symbol renderer pre-bound with default options
 * and a compiled `IconRegistry` (no global state).
 */
export function createRenderer(defaultOptions: RenderSymbolOptions = {}): SymbolRenderer {
  const prebuiltRegistry =
    defaultOptions.registry !== undefined || defaultOptions.sets !== undefined
      ? composeIconRegistry(defaultOptions.registry, defaultOptions.sets ?? createEmptySets())
      : undefined;

  return {
    renderSymbol(
      sidcOrParsed: string | ParsedSidc,
      overrides?: RenderSymbolOptions,
    ): RenderSymbolResult {
      if (overrides === undefined) {
        return renderSymbol(sidcOrParsed, {
          ...defaultOptions,
          registry: prebuiltRegistry,
          sets: undefined,
        });
      }
      const registry = composeIconRegistry(overrides.registry ?? prebuiltRegistry, overrides.sets);
      return renderSymbol(sidcOrParsed, {
        ...defaultOptions,
        ...overrides,
        registry,
        sets: undefined,
      });
    },
  };
}

function createEmptySets(): readonly SymbolSetDefinition[] {
  return [];
}
