import type { AnchorPoint, RenderSymbolOptions, ViewBox } from '../renderer/render.js';
import type {
  ParsedSidc,
  SidcAmplifier,
  SidcHqTaskForceDummy,
  SidcStatus,
  SidcSymbolSet,
  SidcVersion,
} from '../sidc/types.js';
import type { SvgDocument, SvgElementNode } from '../svg/types.js';
import type { AffiliationPaletteKey, ResolvedThemeTokens } from '../themes/types.js';

/** Recognized top-level Cursor on Target (CoT) root categories. */
export const COT_ROOT_CATEGORIES = ['a', 'b', 't', 'r', 'y', 'c'] as const;

/** Top-level CoT category character (`'a'` Atom, `'b'` Bits, `'t'` Tasking, `'r'` Reply, `'y'` Ack/Capability, `'c'` Capability). */
export type CotRootCategory = (typeof COT_ROOT_CATEGORIES)[number];

/** Non-atom CoT root category character. */
export type CotNonAtomRootCategory = Exclude<CotRootCategory, 'a'>;

/** Recognized CoT Atom affiliation characters (2nd segment of `a-<affiliation>-...`). */
export const COT_AFFILIATIONS = [
  'p',
  'u',
  'a',
  'f',
  'n',
  's',
  'h',
  'j',
  'k',
  'd',
  'g',
  'o',
  'x',
] as const;

/** CoT Atom affiliation character. */
export type CotAffiliation = (typeof COT_AFFILIATIONS)[number];

/** Recognized CoT Atom battle dimension characters (3rd segment of `a-<affiliation>-<dimension>`). */
export const COT_BATTLE_DIMENSIONS = ['A', 'G', 'S', 'U', 'P', 'F', 'O', 'C', 'X', 'Z'] as const;

/** CoT Atom battle dimension character. */
export type CotBattleDimension = (typeof COT_BATTLE_DIMENSIONS)[number];

/** Parsed Cursor on Target Atom (`a-*`) classification. */
export interface ParsedCotAtom {
  readonly kind: 'atom';
  /** Original raw input string. */
  readonly raw: string;
  /** Canonical normalized CoT string (lowercase root & affiliation, uppercase battle dimension). */
  readonly normalized: string;
  readonly root: 'a';
  readonly affiliation: CotAffiliation;
  readonly battleDimension: CotBattleDimension;
  /** Function code segments following `<dimension>` (empty for bare dimension atoms such as `a-n-S`). */
  readonly functionSegments: readonly string[];
  /** Hyphen-joined `functionSegments` (empty string when none are present). */
  readonly functionPath: string;
  /** All normalized hyphen-delimited segments. */
  readonly segments: readonly string[];
}

/** Parsed non-atom Cursor on Target classification (`b-*`, `t-*`, `r-*`, `y-*`, `c-*`). */
export interface ParsedCotNonAtom {
  readonly kind: 'non-atom';
  /** Original raw input string. */
  readonly raw: string;
  /** Lowercase normalized CoT string. */
  readonly normalized: string;
  readonly root: CotNonAtomRootCategory;
  /** All normalized hyphen-delimited segments. */
  readonly segments: readonly string[];
  /** Segments following the root category character. */
  readonly subSegments: readonly string[];
}

/** Discriminated union of valid parsed CoT Type classifications. */
export type ParsedCotType = ParsedCotAtom | ParsedCotNonAtom;

/** Discriminated result returned by `parseCotType`. */
export type ParseCotTypeResult =
  | { readonly ok: true; readonly value: ParsedCotType }
  | { readonly ok: false; readonly raw: string; readonly reason: string };

/** Optional SIDC field overrides accepted by `cotToSidc`. */
export interface CotToSidcOptions {
  readonly version?: SidcVersion;
  readonly status?: SidcStatus;
  readonly hqTaskForceDummy?: SidcHqTaskForceDummy;
  readonly isHeadquarters?: boolean;
  readonly isTaskForce?: boolean;
  readonly isFeintDummy?: boolean;
  readonly amplifier?: SidcAmplifier;
  readonly modifier1?: string;
  readonly modifier2?: string;
}

/** Discriminated result returned by `cotToSidc`. */
export type CotToSidcResult =
  | {
      readonly ok: true;
      /** Generated 20-digit MIL-STD-2525D/E & APP-6D/E SIDC. */
      readonly sidc: string;
      /** `true` when the full CoT type matched a curated mapping; `false` when hierarchical prefix fallback occurred. */
      readonly exact: boolean;
      /** Most specific CoT prefix matched during translation (e.g. `'a-f-G-U-C-I-Z'`). */
      readonly matchedPrefix: string;
      /** Validated `ParsedSidc` representation of `sidc`. */
      readonly parsed: ParsedSidc;
      /** Parsed CoT Atom representation of the input CoT Type. */
      readonly parsedCot: ParsedCotAtom;
    }
  | {
      readonly ok: false;
      readonly reason: string;
    };

/** Discriminated result returned by `sidcToCot`. */
export type SidcToCotResult =
  | {
      readonly ok: true;
      /** Canonical CoT Atom type string (e.g. `'a-f-G-U-C-I'`). */
      readonly cotType: string;
      /** `true` when the SIDC entity matched a curated mapping or canonical root; `false` when an unmapped entity degraded to a symbol-set root. */
      readonly exact: boolean;
      /** Validated `ParsedSidc` representation of the input SIDC. */
      readonly parsed: ParsedSidc;
    }
  | {
      readonly ok: false;
      readonly reason: string;
    };

/** Semantic category of a non-atom CoT Tactical Marker. */
export type CotTacticalMarkerCategory = 'alert' | 'waypoint' | 'pin' | 'target' | 'medical';

/** Geospatial anchor convention for a non-atom Tactical Marker. */
export type CotMarkerAnchorMode = 'center' | 'tip';

/** Public metadata describing a curated non-atom CoT Tactical Marker. */
export interface CotTacticalMarkerMetadata {
  /** Canonical CoT Type code (e.g. `'b-a-o-tbl'`, `'b-m-p-w'`). */
  readonly code: string;
  /** Concise human-readable name used for accessible labels and catalogs. */
  readonly name: string;
  /** Detailed description of the marker's operational meaning. */
  readonly description: string;
  /** High-level operational category. */
  readonly category: CotTacticalMarkerCategory;
  /** Affiliation color bucket mapped through the active Theme palette. */
  readonly paletteKey: AffiliationPaletteKey;
  /** Whether the marker anchors at its geometric center or bottom pin tip. */
  readonly anchorMode: CotMarkerAnchorMode;
}

/** Internal renderable definition for a non-atom CoT Tactical Marker. */
export interface CotTacticalMarkerDefinition extends CotTacticalMarkerMetadata {
  readonly renderOuter: (tokens: ResolvedThemeTokens, isHalo: boolean) => readonly SvgElementNode[];
  readonly renderInner: (tokens: ResolvedThemeTokens) => readonly SvgElementNode[];
  readonly bounds: {
    readonly minX: number;
    readonly minY: number;
    readonly maxX: number;
    readonly maxY: number;
  };
  readonly anchorBase: {
    readonly x: number;
    readonly y: number;
  };
}

/** Internal mapping entry linking a CoT Atom hierarchy path to MIL-STD-2525D/E SIDC fields. */
export interface CotAtomSidcMapping {
  /** CoT dimension + function path (e.g. `'G-U-C-I'`, `'A-M-F-Q'`, `'S'`). */
  readonly path: string;
  readonly symbolSet: SidcSymbolSet;
  readonly entityCode: string;
  readonly modifier1?: string;
  readonly modifier2?: string;
  /** Whether this path is the canonical reverse target for `sidcToCot`. Defaults to `true`. */
  readonly canonical?: boolean;
}

/** Configuration options for `renderCotSymbol` and `createCotRenderer`. */
export interface RenderCotSymbolOptions extends RenderSymbolOptions {
  /** Optional SIDC field overrides applied when rendering an atom CoT Type (`a-*`). */
  readonly sidcOptions?: CotToSidcOptions;
}

/** Reusable scoped CoT renderer returned by `createCotRenderer`. */
export interface CotSymbolRenderer {
  renderCotSymbol(cotType: string, overrides?: RenderCotSymbolOptions): RenderCotSymbolResult;
}

/** Structured result returned by `renderCotSymbol`. */
export interface RenderCotSymbolResult {
  /** Serialized, XSS-safe SVG XML string. */
  readonly svg: string;
  /** Immutable root `<svg>` AST descriptor tree. */
  readonly ast: SvgDocument;
  /** Rendered SVG width in CSS pixels. */
  readonly width: number;
  /** Rendered SVG height in CSS pixels. */
  readonly height: number;
  /** Geospatial anchor point in rendered CSS pixels relative to `(0, 0)`. */
  readonly anchor: AnchorPoint;
  /** Computed SVG `viewBox` in base coordinate space. */
  readonly viewBox: ViewBox;
  /** Accessible label emitted in `aria-label` and `<title>`. */
  readonly ariaLabel: string;
  /**
   * `true` when rendering degraded to a frame-only Fallback Symbol or generic fallback marker
   * (e.g. bare dimension atom, unmapped non-atom CoT type, or malformed input).
   */
  readonly fallback: boolean;
  /** Original CoT Type string passed to `renderCotSymbol` (coerced to `''` for non-string input). */
  readonly cotType: string;
  /** Translated 20-digit SIDC when `cotType` was an atom (`a-*`). */
  readonly sidc?: string;
  /** Matched curated Tactical Marker code (or `'fallback'`) when `cotType` rendered as a non-atom marker. */
  readonly markerCode?: string;
  /** Validated `ParsedSidc` when `cotType` was an atom (`a-*`). */
  readonly parsed?: ParsedSidc;
  /** Parsed CoT structure when `cotType` was syntactically valid. */
  readonly parsedCot?: ParsedCotType;
}
