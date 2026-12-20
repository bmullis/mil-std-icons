export {
  formatSvgNumber,
  svgCircle,
  svgDocument,
  svgElement,
  svgGroup,
  svgLine,
  svgPath,
  svgPolygon,
  svgPolyline,
  svgRect,
  svgText,
  svgTextElement,
  svgTitle,
} from './builders.js';
export {
  assertSafeSvgAttrName,
  assertSafeSvgTag,
  escapeXmlAttr,
  escapeXmlText,
  serializeSvg,
} from './serializer.js';
export {
  ALLOWED_SVG_TAGS,
  type SvgAttributes,
  type SvgAttributeValue,
  type SvgChildNode,
  type SvgDocument,
  type SvgElementNode,
  type SvgNode,
  type SvgTagName,
  type SvgTextNode,
} from './types.js';
