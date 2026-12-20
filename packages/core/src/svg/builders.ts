import type {
  SvgAttributes,
  SvgChildNode,
  SvgDocument,
  SvgElementNode,
  SvgTagName,
  SvgTextNode,
} from './types.js';

/** Formats a coordinate or numeric measurement cleanly for compact, deterministic SVG output. */
export function formatSvgNumber(value: number): string {
  if (!Number.isFinite(value)) {
    throw new RangeError(`SVG numeric value must be finite; received ${String(value)}.`);
  }
  const normalized = Object.is(value, -0) ? 0 : Math.round(value * 100) / 100;
  return Object.is(normalized, -0) ? '0' : String(normalized);
}

/** Creates an immutable SVG text node. */
export function svgText(text: string): SvgTextNode {
  return { kind: 'text', text };
}

/** Creates an immutable SVG element node. */
export function svgElement(
  tag: SvgTagName,
  attrs?: SvgAttributes,
  children?: readonly SvgChildNode[],
): SvgElementNode {
  if (attrs !== undefined && children !== undefined && children.length > 0) {
    return { kind: 'element', tag, attrs, children };
  }
  if (attrs !== undefined) {
    return { kind: 'element', tag, attrs };
  }
  if (children !== undefined && children.length > 0) {
    return { kind: 'element', tag, children };
  }
  return { kind: 'element', tag };
}

/** Creates an immutable root `<svg>` document node. */
export function svgDocument(attrs: SvgAttributes, children: readonly SvgChildNode[]): SvgDocument {
  return {
    kind: 'element',
    tag: 'svg',
    attrs,
    children,
  };
}

/** Creates an immutable `<g>` group element node. */
export function svgGroup(
  attrs: SvgAttributes | undefined,
  children: readonly SvgChildNode[],
): SvgElementNode {
  return svgElement('g', attrs, children);
}

/** Creates an immutable `<defs>` container element node. */
export function svgDefs(children: readonly SvgChildNode[]): SvgElementNode {
  return svgElement('defs', undefined, children);
}

/** Creates an immutable `<clipPath>` element node with a safe fragment `id`. */
export function svgClipPath(
  id: string,
  children: readonly SvgChildNode[],
  attrs?: SvgAttributes,
): SvgElementNode {
  return svgElement('clipPath', { id, ...attrs }, children);
}

/** Creates an immutable `<path>` element node. */
export function svgPath(d: string, attrs?: SvgAttributes): SvgElementNode {
  return svgElement('path', { d, ...attrs });
}

/** Creates an immutable `<rect>` element node. */
export function svgRect(
  x: number,
  y: number,
  width: number,
  height: number,
  attrs?: SvgAttributes,
): SvgElementNode {
  return svgElement('rect', { x, y, width, height, ...attrs });
}

/** Creates an immutable `<circle>` element node. */
export function svgCircle(
  cx: number,
  cy: number,
  r: number,
  attrs?: SvgAttributes,
): SvgElementNode {
  return svgElement('circle', { cx, cy, r, ...attrs });
}

/** Creates an immutable `<line>` element node. */
export function svgLine(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  attrs?: SvgAttributes,
): SvgElementNode {
  return svgElement('line', { x1, y1, x2, y2, ...attrs });
}

/** Creates an immutable `<polygon>` element node. */
export function svgPolygon(points: string, attrs?: SvgAttributes): SvgElementNode {
  return svgElement('polygon', { points, ...attrs });
}

/** Creates an immutable `<polyline>` element node. */
export function svgPolyline(points: string, attrs?: SvgAttributes): SvgElementNode {
  return svgElement('polyline', { points, ...attrs });
}

/** Creates an immutable `<title>` element node with escaped text content. */
export function svgTitle(text: string): SvgElementNode {
  return svgElement('title', undefined, [svgText(text)]);
}

/** Creates an immutable `<text>` element node with escaped text content. */
export function svgTextElement(text: string, attrs?: SvgAttributes): SvgElementNode {
  return svgElement('text', attrs, [svgText(text)]);
}
