import {
  assertSafeSvgAttrName,
  assertSafeSvgAttrValue,
  assertSafeSvgTag,
  type SvgAttributes,
  type SvgChildNode,
  type SvgDocument,
  type SvgElementNode,
} from '@mil-std-icons/core';
import {
  createElement,
  type ForwardedRef,
  type ReactElement,
  type ReactNode,
  type SVGProps,
} from 'react';

/**
 * Explicit SVG attribute -> React DOM camelCase prop lookup table.
 * Hyphenated `aria-*` and `data-*` attributes are preserved verbatim.
 */
const SVG_ATTR_TO_REACT_PROP: Readonly<Record<string, string>> = {
  class: 'className',
  'alignment-baseline': 'alignmentBaseline',
  'baseline-shift': 'baselineShift',
  'clip-path': 'clipPath',
  'clip-rule': 'clipRule',
  'color-interpolation': 'colorInterpolation',
  'color-interpolation-filters': 'colorInterpolationFilters',
  'dominant-baseline': 'dominantBaseline',
  'fill-opacity': 'fillOpacity',
  'fill-rule': 'fillRule',
  'font-family': 'fontFamily',
  'font-size': 'fontSize',
  'font-style': 'fontStyle',
  'font-variant': 'fontVariant',
  'font-weight': 'fontWeight',
  'letter-spacing': 'letterSpacing',
  'marker-end': 'markerEnd',
  'marker-mid': 'markerMid',
  'marker-start': 'markerStart',
  'paint-order': 'paintOrder',
  'pointer-events': 'pointerEvents',
  'shape-rendering': 'shapeRendering',
  'stop-color': 'stopColor',
  'stop-opacity': 'stopOpacity',
  'stroke-dasharray': 'strokeDasharray',
  'stroke-dashoffset': 'strokeDashoffset',
  'stroke-linecap': 'strokeLinecap',
  'stroke-linejoin': 'strokeLinejoin',
  'stroke-miterlimit': 'strokeMiterlimit',
  'stroke-opacity': 'strokeOpacity',
  'stroke-width': 'strokeWidth',
  'text-anchor': 'textAnchor',
  'text-decoration': 'textDecoration',
  'vector-effect': 'vectorEffect',
  'word-spacing': 'wordSpacing',
  'xml:lang': 'xmlLang',
  'xml:space': 'xmlSpace',
};

/** Maps a single SVG attribute name from the core AST into its React SVG prop name. */
export function mapSvgAttrToReactProp(name: string): string {
  if (name.startsWith('aria-') || name.startsWith('data-')) {
    return name;
  }

  const mapped = SVG_ATTR_TO_REACT_PROP[name];
  if (mapped !== undefined) {
    return mapped;
  }

  if (name.includes('-')) {
    return name.replace(/-([a-z])/g, (_match, char: string) => char.toUpperCase());
  }

  return name;
}

function convertAstAttributes(attrs: SvgAttributes | undefined): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  if (attrs === undefined) {
    return result;
  }

  for (const [name, value] of Object.entries(attrs)) {
    if (value === undefined) {
      continue;
    }
    assertSafeSvgAttrName(name);
    if (typeof value === 'string') {
      assertSafeSvgAttrValue(name, value);
    }
    const reactProp = mapSvgAttrToReactProp(name);
    result[reactProp] = value;
  }

  return result;
}

function renderChildNode(node: SvgChildNode, index: number): ReactNode {
  if (node.kind === 'text') {
    return node.text;
  }

  return renderElementNode(node, index);
}

function renderElementNode(node: SvgElementNode, key: number): ReactElement {
  assertSafeSvgTag(node.tag);
  const props = convertAstAttributes(node.attrs);
  props.key = key;

  if (node.children === undefined || node.children.length === 0) {
    return createElement(node.tag, props);
  }

  const children = node.children.map((child, idx) => renderChildNode(child, idx));
  return createElement(node.tag, props, ...children);
}

export interface RenderSvgDocumentToReactOptions {
  readonly includeTitle: boolean;
  readonly svgProps: Omit<SVGProps<SVGSVGElement>, 'children' | 'fill' | 'strokeWidth'>;
  readonly ref: ForwardedRef<SVGSVGElement>;
}

/**
 * Walks an immutable `@mil-std-icons/core` `SvgDocument` AST and produces a React `<svg>` element
 * directly via `React.createElement` without raw HTML injection.
 */
export function renderSvgDocumentToReact(
  documentAst: SvgDocument,
  options: RenderSvgDocumentToReactOptions,
): ReactElement<SVGProps<SVGSVGElement>> {
  assertSafeSvgTag(documentAst.tag);

  const rootProps = convertAstAttributes(documentAst.attrs);
  if (rootProps.role === undefined) {
    rootProps.role = 'img';
  }

  for (const [key, value] of Object.entries(options.svgProps)) {
    if (value !== undefined) {
      rootProps[key] = value;
    }
  }

  if (options.ref !== null) {
    rootProps.ref = options.ref;
  }

  const rawChildren = documentAst.children ?? [];
  const filteredChildren = options.includeTitle
    ? rawChildren
    : rawChildren.filter((child) => !(child.kind === 'element' && child.tag === 'title'));

  if (filteredChildren.length === 0) {
    return createElement('svg', rootProps as SVGProps<SVGSVGElement>);
  }

  const renderedChildren = filteredChildren.map((child, index) => renderChildNode(child, index));
  return createElement('svg', rootProps as SVGProps<SVGSVGElement>, ...renderedChildren);
}
