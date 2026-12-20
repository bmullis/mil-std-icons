import { formatSvgNumber } from './builders.js';
import {
  ALLOWED_SVG_TAGS,
  type SvgAttributeValue,
  type SvgNode,
  type SvgTagName,
} from './types.js';

const ALLOWED_TAG_SET = new Set<string>(ALLOWED_SVG_TAGS);
const SAFE_ATTR_NAME_RE = /^[a-zA-Z_][a-zA-Z0-9_.:-]*$/;
const EVENT_HANDLER_ATTR_RE = /(?:^|:)on/i;
const XMLNS_PREFIX_ATTR_RE = /^xmlns:/i;
const FORBIDDEN_LOCAL_ATTR_NAMES = new Set<string>([
  'style',
  'href',
  'src',
  'srcdoc',
  'action',
  'formaction',
  'event',
]);
const STRICT_FRAGMENT_URL_ATTR_NAMES = new Set<string>([
  'clip-path',
  'mask',
  'filter',
  'marker-start',
  'marker-mid',
  'marker-end',
]);
const SAFE_FRAGMENT_URL_RE = /^url\(#([a-zA-Z_][a-zA-Z0-9_-]*)\)$/;
const CONTAINS_URL_FUNC_RE = /url\s*\(/i;

// XML 1.0 forbids NUL and ASCII control chars except TAB (0x09), LF (0x0A), CR (0x0D), plus 0xFFFE/0xFFFF.
// biome-ignore lint/suspicious/noControlCharactersInRegex: Explicitly stripping disallowed XML 1.0 control characters.
const ILLEGAL_XML_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g;

/**
 * Escapes XML special characters (`&`, `<`, `>`, `"`, `'`) in text content
 * and strips characters forbidden in XML 1.0.
 */
export function escapeXmlText(value: string): string {
  return value
    .replace(ILLEGAL_XML_CHARS_RE, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Escapes XML special characters and whitespace control characters in attribute values.
 */
export function escapeXmlAttr(value: string): string {
  return escapeXmlText(value)
    .replace(/\r/g, '&#13;')
    .replace(/\n/g, '&#10;')
    .replace(/\t/g, '&#9;');
}

/** Validates that a tag name belongs to the safe SVG element allowlist. */
export function assertSafeSvgTag(tag: string): asserts tag is SvgTagName {
  if (typeof tag !== 'string' || !ALLOWED_TAG_SET.has(tag)) {
    throw new RangeError(`Disallowed or invalid SVG element tag ${JSON.stringify(tag)}.`);
  }
}

/** Validates that an SVG attribute name is a safe XML name and not an event handler or injection vector. */
export function assertSafeSvgAttrName(name: string): void {
  if (typeof name !== 'string' || !SAFE_ATTR_NAME_RE.test(name)) {
    throw new RangeError(`Invalid SVG attribute name ${JSON.stringify(name)}.`);
  }
  const lowered = name.toLowerCase();
  const colonIndex = lowered.lastIndexOf(':');
  const localName = colonIndex === -1 ? lowered : lowered.slice(colonIndex + 1);
  if (
    EVENT_HANDLER_ATTR_RE.test(lowered) ||
    XMLNS_PREFIX_ATTR_RE.test(lowered) ||
    FORBIDDEN_LOCAL_ATTR_NAMES.has(localName)
  ) {
    throw new RangeError(`Disallowed SVG attribute ${JSON.stringify(name)} for XSS safety.`);
  }
}

/**
 * Validates that an SVG attribute value does not contain unsafe external or script `url(...)` references.
 * For reference attributes (`clip-path`, `mask`, `filter`, `marker-*`), only `'none'` or a strict
 * local ASCII fragment reference `url(#<safe-id>)` is permitted.
 */
export function assertSafeSvgAttrValue(name: string, value: string): void {
  const lowered = name.toLowerCase();
  const colonIndex = lowered.lastIndexOf(':');
  const localName = colonIndex === -1 ? lowered : lowered.slice(colonIndex + 1);

  if (STRICT_FRAGMENT_URL_ATTR_NAMES.has(localName)) {
    const trimmed = value.trim();
    if (trimmed !== 'none' && !SAFE_FRAGMENT_URL_RE.test(trimmed)) {
      throw new RangeError(
        `Disallowed SVG "${name}" value ${JSON.stringify(value)}: expected "none" or a local ASCII fragment url(#id).`,
      );
    }
    return;
  }

  if (CONTAINS_URL_FUNC_RE.test(value) && !SAFE_FRAGMENT_URL_RE.test(value.trim())) {
    throw new RangeError(
      `Disallowed SVG "${name}" url(...) reference ${JSON.stringify(value)}: only local ASCII fragment url(#id) references are allowed.`,
    );
  }
}

function serializeAttributeValue(name: string, value: SvgAttributeValue): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (typeof value === 'string') {
    assertSafeSvgAttrValue(name, value);
    return escapeXmlAttr(value);
  }
  if (typeof value === 'number') {
    return formatSvgNumber(value);
  }
  if (typeof value === 'boolean') {
    return value ? 'true' : 'false';
  }
  throw new RangeError(`Unsupported SVG attribute value type for "${name}": ${typeof value}.`);
}

/**
 * Serializes an immutable `SvgNode` or `SvgDocument` AST into an XSS-safe, valid XML SVG string.
 * Rejects disallowed tags (such as `<script>` or `<foreignObject>`), event-handler attributes (`on*`),
 * and invalid XML names, while strictly escaping all text content and attribute values.
 */
export function serializeSvg(node: SvgNode): string {
  if (typeof node !== 'object' || node === null) {
    throw new RangeError('serializeSvg expects an SvgNode object.');
  }

  if (node.kind === 'text') {
    if (typeof node.text !== 'string') {
      throw new RangeError('SvgTextNode.text must be a string.');
    }
    return escapeXmlText(node.text);
  }

  if (node.kind !== 'element') {
    throw new RangeError(
      `Unknown SvgNode kind: ${JSON.stringify((node as { kind?: unknown }).kind)}.`,
    );
  }

  assertSafeSvgTag(node.tag);

  const attrParts: string[] = [];
  if (node.attrs !== undefined) {
    for (const [name, rawValue] of Object.entries(node.attrs)) {
      if (rawValue === undefined) {
        continue;
      }
      assertSafeSvgAttrName(name);
      const serializedValue = serializeAttributeValue(name, rawValue);
      if (serializedValue !== undefined) {
        attrParts.push(`${name}="${serializedValue}"`);
      }
    }
  }

  const openTag = attrParts.length > 0 ? `<${node.tag} ${attrParts.join(' ')}>` : `<${node.tag}>`;

  if (node.children === undefined || node.children.length === 0) {
    return attrParts.length > 0 ? `<${node.tag} ${attrParts.join(' ')}/>` : `<${node.tag}/>`;
  }

  const serializedChildren = node.children.map((child) => serializeSvg(child)).join('');
  return `${openTag}${serializedChildren}</${node.tag}>`;
}
