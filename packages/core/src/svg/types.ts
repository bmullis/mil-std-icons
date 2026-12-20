/**
 * Strict allowlist of safe SVG element tag names supported by the pure-TS AST renderer.
 * Excludes executable, scripting, navigation, and foreign-content elements by design.
 */
export const ALLOWED_SVG_TAGS = [
  'svg',
  'g',
  'path',
  'rect',
  'circle',
  'ellipse',
  'line',
  'polyline',
  'polygon',
  'text',
  'tspan',
  'title',
  'desc',
  'defs',
  'clipPath',
  'mask',
] as const;

/** Safe SVG element tag name. */
export type SvgTagName = (typeof ALLOWED_SVG_TAGS)[number];

/** Allowed value types for SVG element attributes (`undefined` attributes are omitted). */
export type SvgAttributeValue = string | number | boolean | undefined;

/** Immutable map of SVG element attributes. */
export type SvgAttributes = Readonly<Record<string, SvgAttributeValue>>;

/** Immutable SVG text node. */
export interface SvgTextNode {
  readonly kind: 'text';
  readonly text: string;
}

/** Immutable SVG element node. */
export interface SvgElementNode {
  readonly kind: 'element';
  readonly tag: SvgTagName;
  readonly attrs?: SvgAttributes;
  readonly children?: readonly SvgChildNode[];
}

/** Any valid child node inside an SVG element. */
export type SvgChildNode = SvgElementNode | SvgTextNode;

/** Any immutable SVG AST node. */
export type SvgNode = SvgElementNode | SvgTextNode;

/** Immutable root `<svg>` document AST node. */
export interface SvgDocument extends SvgElementNode {
  readonly tag: 'svg';
}
