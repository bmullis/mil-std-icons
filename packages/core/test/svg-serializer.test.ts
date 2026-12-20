import { describe, expect, it } from 'vitest';
import {
  ALLOWED_SVG_TAGS,
  assertSafeSvgAttrName,
  assertSafeSvgTag,
  escapeXmlAttr,
  escapeXmlText,
  formatSvgNumber,
  type SvgElementNode,
  serializeSvg,
  svgCircle,
  svgDocument,
  svgElement,
  svgPath,
  svgText,
  svgTitle,
} from '../src/index.js';

describe('SVG AST and XSS-safe serializer', () => {
  it('serializes valid nested SVG AST documents deterministically', () => {
    const doc = svgDocument(
      {
        xmlns: 'http://www.w3.org/2000/svg',
        viewBox: '0 0 200 200',
        width: 64,
        height: 64,
        role: 'img',
        'aria-label': 'Friendly Unit',
      },
      [
        svgTitle('Friendly Unit'),
        svgPath('M 28 52 H 172 V 148 H 28 Z', {
          fill: '#80E0FF',
          stroke: '#000000',
          'stroke-width': 4,
          'data-ignored': undefined,
        }),
        svgCircle(100, 100, 12, { fill: '#000000' }),
      ],
    );

    const xml = serializeSvg(doc);
    expect(xml).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="64" height="64" role="img" aria-label="Friendly Unit">' +
        '<title>Friendly Unit</title>' +
        '<path d="M 28 52 H 172 V 148 H 28 Z" fill="#80E0FF" stroke="#000000" stroke-width="4"/>' +
        '<circle cx="100" cy="100" r="12" fill="#000000"/>' +
        '</svg>',
    );
  });

  it('strictly escapes XML metacharacters and control characters in text and attributes', () => {
    const payload = `<script>alert("xss" & '1')</script>\u0000\r\n\t`;
    expect(escapeXmlText(payload)).toBe(
      '&lt;script&gt;alert(&quot;xss&quot; &amp; &#39;1&#39;)&lt;/script&gt;\r\n\t',
    );
    expect(escapeXmlAttr(payload)).toBe(
      '&lt;script&gt;alert(&quot;xss&quot; &amp; &#39;1&#39;)&lt;/script&gt;&#13;&#10;&#9;',
    );

    const node = svgElement('g', { 'aria-label': '" onload="alert(1)' }, [
      svgTitle('<script>alert(1)</script>'),
    ]);
    const xml = serializeSvg(node);
    expect(xml).not.toContain('<script>');
    expect(xml).not.toContain('" onload="');
    expect(xml).toContain('aria-label="&quot; onload=&quot;alert(1)"');
    expect(xml).toContain('<title>&lt;script&gt;alert(1)&lt;/script&gt;</title>');
  });

  it('rejects disallowed or executable SVG tags', () => {
    const blockedTags = [
      'script',
      'foreignObject',
      'iframe',
      'style',
      'a',
      'use',
      'image',
      'animate',
      'set',
      'handler',
      'svg onload=1',
      '',
    ];

    for (const tag of blockedTags) {
      expect(() => assertSafeSvgTag(tag)).toThrow(RangeError);
      const crafted = { kind: 'element', tag } as unknown as SvgElementNode;
      expect(() => serializeSvg(crafted)).toThrow(RangeError);
    }

    for (const allowed of ALLOWED_SVG_TAGS) {
      expect(() => assertSafeSvgTag(allowed)).not.toThrow();
    }
  });

  it('rejects event-handler attributes, style/href/xmlns:* vectors, and invalid XML attribute names', () => {
    const blockedAttrs = [
      'onload',
      'ONLOAD',
      'onclick',
      'onmouseover',
      'onerror',
      'foo:onclick',
      'xml:onload',
      'style',
      'STYLE',
      'foo:style',
      'href',
      'xlink:href',
      'foo:href',
      'X:HREF',
      'xmlns:xlink',
      'xmlns:foo',
      'xmlns:ev',
      'ev:event',
      'src',
      'action',
      'formaction',
      '123bad',
      'bad attr',
      'bad="x"',
      '',
    ];

    for (const attr of blockedAttrs) {
      expect(() => assertSafeSvgAttrName(attr)).toThrow(RangeError);
      const crafted = svgElement('g', { [attr]: 'alert(1)' });
      expect(() => serializeSvg(crafted)).toThrow(RangeError);
    }

    // Explicit javascript: and data: URI injection attempts via href / namespaced *:href / xmlns:*
    const uriAttackAttrs: ReadonlyArray<readonly [string, string]> = [
      ['href', 'javascript:alert(1)'],
      ['href', 'data:text/html,<script>alert(1)</script>'],
      ['xlink:href', 'javascript:alert(1)'],
      ['xlink:href', 'data:image/svg+xml,<svg onload=alert(1)>'],
      ['foo:href', 'javascript:alert(1)'],
      ['foo:href', 'data:text/html;base64,PHNjcmlwdD4='],
      ['xmlns:xlink', 'http://www.w3.org/1999/xlink'],
      ['xmlns:foo', 'http://www.w3.org/1999/xlink'],
    ];

    for (const [attr, value] of uriAttackAttrs) {
      expect(() => serializeSvg(svgElement('g', { [attr]: value }))).toThrow(RangeError);
    }

    // Bare SVG namespace attribute remains allowed
    expect(() => assertSafeSvgAttrName('xmlns')).not.toThrow();
  });

  it('formats numbers safely and rejects non-finite coordinates', () => {
    expect(formatSvgNumber(-0)).toBe('0');
    expect(formatSvgNumber(12.3456)).toBe('12.35');
    expect(() => formatSvgNumber(Number.NaN)).toThrow(RangeError);
    expect(() => formatSvgNumber(Number.POSITIVE_INFINITY)).toThrow(RangeError);
    expect(() => serializeSvg(svgCircle(Number.NaN, 100, 10))).toThrow(RangeError);
  });

  it('serializes standalone text nodes and rejects malformed nodes', () => {
    expect(serializeSvg(svgText('A & B < C'))).toBe('A &amp; B &lt; C');
    expect(() => serializeSvg(null as unknown as SvgElementNode)).toThrow(RangeError);
    expect(() => serializeSvg({ kind: 'unknown' } as unknown as SvgElementNode)).toThrow(
      RangeError,
    );
  });
});
