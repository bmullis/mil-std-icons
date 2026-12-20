import type { FrameGeometry } from '../renderer/frames.js';
import type { ConstructionOctagon, FrameContour, FrameSafeZone } from '../renderer/geometry.js';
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
}

/** Placement contract for a Main Icon inside a Tactical Symbol Frame. */
export type IconLayout = 'octagon' | 'full-frame';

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
   * Construction Octagon (`'octagon'`, default) or attaches to the inner Frame contour (`'full-frame'`).
   */
  readonly layout?: IconLayout;
  /**
   * When `true`, `renderSymbol` emits a deterministic `<defs><clipPath>` matching `frame.fillPath`
   * and clips the Main Icon layer to the inner Frame contour so curved or diagonal strokes never
   * bleed outside angled or lobed frames.
   */
  readonly clipToFrame?: boolean;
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
