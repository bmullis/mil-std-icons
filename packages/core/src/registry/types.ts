import type { FrameGeometry } from '../renderer/frames.js';
import type {
  ConstructionOctagon,
  FrameContour,
  FrameSafeZone,
  Point2D,
} from '../renderer/geometry.js';
import type { DetailLevel, OpticalSizingMetrics } from '../renderer/optical.js';
import type { ParsedSidc, SidcSymbolSet } from '../sidc/index.js';
import type { SvgChildNode } from '../svg/index.js';
import type { ResolvedThemeTokens } from '../themes/index.js';

/** Contextual data passed to dynamic icon graphic builders during a render pass. */
export interface IconRenderContext {
  readonly parsed: ParsedSidc;
  readonly tokens: ResolvedThemeTokens;
  readonly frame: FrameGeometry;
  readonly contour: FrameContour;
  readonly octagon: ConstructionOctagon;
  readonly safeZone: FrameSafeZone;
  readonly detail: DetailLevel;
  readonly optical: OpticalSizingMetrics;
  /** Whether frame/shape fills are enabled for the active render pass (`options.fill`, default `true`). */
  readonly fill?: boolean;
}

/** Placement contract for a Main Icon inside or without a Tactical Symbol Frame. */
export type IconLayout = 'octagon' | 'full-frame' | 'unframed';

/**
 * Geospatial anchor specification for an `EntityIconDefinition`.
 * - `'center'` (default): geometric center of the symbol coordinate space `(100, 100)`
 * - `'bottom-tip'`: horizontal center (`x = 100`) at the bottom tip of the rendered graphic
 *   (or `frame.contour.bottom.y` when framed or when no geometry is emitted)
 * - `Point2D`: explicit `{ x, y }` anchor coordinate in base symbol coordinate space
 */
export type EntityAnchor = 'center' | 'bottom-tip' | Point2D;

/** Static SVG AST nodes or a pure function producing SVG AST nodes for an icon or modifier. */
export type IconGraphic =
  readonly SvgChildNode[] | ((ctx: IconRenderContext) => readonly SvgChildNode[]);

/** Main Icon definition mapped to a 6-digit MIL-STD-2525D/E Entity Code. */
export interface EntityIconDefinition {
  readonly code: string;
  readonly name: string;
  readonly render: IconGraphic;
  /**
   * Optional placement contract declaring whether this Main Icon targets the center
   * Construction Octagon (`'octagon'`, default), attaches to the inner Frame contour
   * (`'full-frame'`), or renders as an unframed point graphic (`'unframed'`).
   */
  readonly layout?: IconLayout;
  /**
   * When `true`, `renderSymbol` emits a deterministic `<defs><clipPath>` matching `frame.fillPath`
   * and clips the Main Icon layer to the inner Frame contour so curved or diagonal strokes never
   * bleed outside angled or lobed frames. Ignored for unframed symbols (`frame.isUnframed`).
   */
  readonly clipToFrame?: boolean;
  /**
   * Optional geospatial anchor override for this entity (`'center'`, `'bottom-tip'`, or an
   * explicit base-space `Point2D`). When an HQ staff is present and `hqAnchor === 'staff-tip'`,
   * the HQ staff tip takes precedence per MIL-STD-2525D/E.
   */
  readonly anchor?: EntityAnchor;
}

/** Sector 1 or Sector 2 Modifier graphic mapped to a 2-digit modifier code. */
export interface ModifierIconDefinition {
  readonly code: string;
  readonly name: string;
  readonly render: IconGraphic;
}

/** Tree-shakeable Symbol Set catalog exported by `@mil-std-icons/core/sets/*`. */
export interface SymbolSetDefinition {
  readonly code: SidcSymbolSet;
  readonly id: string;
  readonly name: string;
  readonly entities?: Readonly<Record<string, EntityIconDefinition>>;
  readonly modifiers1?: Readonly<Record<string, ModifierIconDefinition>>;
  readonly modifiers2?: Readonly<Record<string, ModifierIconDefinition>>;
}

/** Read-only, side-effect-free lookup registry for Symbol Set Main Icons and Modifiers. */
export interface IconRegistry {
  getSymbolSet(code: SidcSymbolSet): SymbolSetDefinition | undefined;
  getEntity(symbolSet: SidcSymbolSet, entityCode: string): EntityIconDefinition | undefined;
  getModifier1(symbolSet: SidcSymbolSet, code: string): ModifierIconDefinition | undefined;
  getModifier2(symbolSet: SidcSymbolSet, code: string): ModifierIconDefinition | undefined;
  getEntityName(symbolSet: SidcSymbolSet, entityCode: string): string | undefined;
}
