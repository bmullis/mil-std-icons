import { describe, expect, it } from 'vitest';
import {
  ALLOWED_SVG_TAGS,
  assertSafeSvgAttrName,
  assertSafeSvgAttrValue,
  assertSafeSvgTag,
  escapeXmlAttr,
  escapeXmlText,
  formatSvgNumber,
  type SvgElementNode,
  serializeSvg,
  svgCircle,
  svgClipPath,
  svgDefs,
  svgDocument,
  svgElement,
  svgGroup,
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

  it('serializes safe <defs>/<clipPath> and local fragment clip-path="url(#...)" while rejecting external/script url() vectors', () => {
    const clippedDoc = svgDocument(
      {
        xmlns: 'http://www.w3.org/2000/svg',
        viewBox: '0 0 200 200',
      },
      [
        svgDefs([
          svgClipPath('msi-fc-land-unit-friend-1234abcd', [svgPath('M 28 52 H 172 V 148 H 28 Z')]),
        ]),
        svgGroup({ 'clip-path': 'url(#msi-fc-land-unit-friend-1234abcd)' }, [
          svgPath('M 28 100 H 172', { stroke: '#000000' }),
        ]),
        svgGroup({ 'clip-path': 'none' }, [svgCircle(100, 100, 5)]),
      ],
    );

    const xml = serializeSvg(clippedDoc);
    expect(xml).toContain(
      '<defs><clipPath id="msi-fc-land-unit-friend-1234abcd"><path d="M 28 52 H 172 V 148 H 28 Z"/></clipPath></defs>',
    );
    expect(xml).toContain('clip-path="url(#msi-fc-land-unit-friend-1234abcd)"');
    expect(xml).toContain('clip-path="none"');

    const unsafeClipValues = [
      'url(https://evil.test/clip.svg#c)',
      'url(http://evil.test/#x)',
      'url(//evil.test/#x)',
      'url(javascript:alert(1))',
      'url(JAVASCRIPT:alert(1))',
      'url(data:image/svg+xml,<svg/>)',
      'url("#msi-clip")',
      "url('#msi-clip')",
      'url(#bad id)',
      'url(#123-starts-with-digit)',
      'url(#a) url(https://evil.test/#b)',
      'javascript:alert(1)',
      'path("M 0 0")',
    ];

    for (const bad of unsafeClipValues) {
      expect(() => assertSafeSvgAttrValue('clip-path', bad)).toThrow(RangeError);
      expect(() => serializeSvg(svgGroup({ 'clip-path': bad }, []))).toThrow(RangeError);
      expect(() => serializeSvg(svgGroup({ mask: bad }, []))).toThrow(RangeError);
    }

    // External url(...) vectors on fill/stroke are also blocked
    expect(() =>
      serializeSvg(svgPath('M 0 0 H 10', { fill: 'url(https://evil.test/#g)' })),
    ).toThrow(RangeError);
    expect(() =>
      serializeSvg(svgPath('M 0 0 H 10', { stroke: 'url(javascript:alert(1))' })),
    ).toThrow(RangeError);
  });
});
