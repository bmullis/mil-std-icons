import { readdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildSidc,
  parseSidc,
  SIDC_AMPLIFIERS,
  SIDC_CONTEXTS,
  SIDC_HQ_TASK_FORCE_DUMMY,
  SIDC_SYMBOL_SETS,
  type SymbolSetDefinition,
  svgDocument,
  svgGroup,
  svgPath,
  THEME_NAMES,
} from '@mil-std-icons/core';
import { landUnitSymbolSet } from '@mil-std-icons/core/sets/land-unit';
import { createElement, createRef } from 'react';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { renderSvgDocumentToReact } from '../src/ast-to-react.js';
import { CORE_PACKAGE_NAME, CotSymbol, PACKAGE_NAME, TacSymbol } from '../src/index.js';

interface PackageManifest {
  name: string;
  type: string;
  sideEffects: boolean;
  license: string;
  dependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  files: string[];
}

const packageDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = resolve(packageDir, 'src');
const manifest = JSON.parse(
  readFileSync(resolve(packageDir, 'package.json'), 'utf8'),
) as PackageManifest;

const INFANTRY_SIDC = '10031000001211000000';
const COMPLEX_HQ_SIDC = buildSidc({
  context: SIDC_CONTEXTS.EXERCISE,
  symbolSet: SIDC_SYMBOL_SETS.LAND_UNIT,
  hqTaskForceDummy: SIDC_HQ_TASK_FORCE_DUMMY.FEINT_DUMMY_TASK_FORCE_HEADQUARTERS,
  amplifier: SIDC_AMPLIFIERS.BATTALION_SQUADRON,
  entityCode: '121100',
});

function collectSourceFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = resolve(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectSourceFiles(fullPath));
    } else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) {
      files.push(fullPath);
    }
  }
  return files;
}

describe('@mil-std-icons/react package & security invariants', () => {
  it('declares react strictly as a peerDependency with dual licensing and sideEffects: false', () => {
    expect(PACKAGE_NAME).toBe('@mil-std-icons/react');
    expect(CORE_PACKAGE_NAME).toBe('@mil-std-icons/core');

    expect(manifest.name).toBe('@mil-std-icons/react');
    expect(manifest.type).toBe('module');
    expect(manifest.sideEffects).toBe(false);
    expect(manifest.license).toBe('MIT OR Apache-2.0');
    expect(manifest.peerDependencies?.react).toBe('>=18');
    expect(manifest.dependencies?.react).toBeUndefined();
    expect(manifest.dependencies?.['@mil-std-icons/core']).toBe('workspace:*');
    expect(manifest.files).toEqual(
      expect.arrayContaining(['dist', 'LICENSE-MIT', 'LICENSE-APACHE']),
    );
  });

  it('never uses dangerouslySetInnerHTML anywhere in packages/react/src', () => {
    const sourceFiles = collectSourceFiles(srcDir);
    expect(sourceFiles.length).toBeGreaterThan(0);

    for (const filePath of sourceFiles) {
      const contents = readFileSync(filePath, 'utf8');
      expect(contents, `${filePath} must not use dangerouslySetInnerHTML`).not.toContain(
        'dangerouslySetInnerHTML',
      );
    }
  });
});

describe('<TacSymbol />', () => {
  it('renders SSR-safe SVG via renderToStaticMarkup and renderToString with zero React warnings', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    try {
      const staticHtml = renderToStaticMarkup(
        createElement(TacSymbol, {
          sidc: COMPLEX_HQ_SIDC,
          size: 72,
          sets: [landUnitSymbolSet],
        }),
      );
      const hydratedHtml = renderToString(
        createElement(TacSymbol, {
          sidc: COMPLEX_HQ_SIDC,
          size: 72,
          sets: [landUnitSymbolSet],
        }),
      );

      expect(staticHtml.startsWith('<svg ')).toBe(true);
      expect(staticHtml).toContain('role="img"');
      expect(staticHtml).toContain('aria-label="');
      expect(staticHtml).toContain('<title>');
      expect(staticHtml).toContain('viewBox="');
      expect(staticHtml).toMatch(/\bwidth="\d+(?:\.\d+)?"/);
      expect(staticHtml).toMatch(/\bheight="\d+(?:\.\d+)?"/);
      expect(staticHtml).toContain(`data-sidc="${COMPLEX_HQ_SIDC}"`);
      expect(staticHtml).toContain('data-entity="121100"');
      expect(staticHtml).toContain('data-layer="hq-staff"');
      expect(staticHtml).toContain('stroke-width="');
      expect(staticHtml).toContain('stroke-dasharray="');
      expect(staticHtml).toContain('text-anchor="middle"');
      expect(hydratedHtml).toContain('role="img"');
      expect(hydratedHtml).toContain(`data-sidc="${COMPLEX_HQ_SIDC}"`);

      expect(errorSpy).not.toHaveBeenCalled();
      expect(warnSpy).not.toHaveBeenCalled();
    } finally {
      errorSpy.mockRestore();
      warnSpy.mockRestore();
    }
  });

  it('supports all 4 built-in themes in both resolved and css-vars modes (via themeMode and mode)', () => {
    for (const theme of THEME_NAMES) {
      const resolvedHtml = renderToStaticMarkup(
        createElement(TacSymbol, {
          sidc: INFANTRY_SIDC,
          theme,
          mode: 'resolved',
          sets: [landUnitSymbolSet],
        }),
      );
      expect(resolvedHtml).toContain(`data-theme="${theme}"`);
      expect(resolvedHtml).not.toContain('var(');

      const cssVarsViaMode = renderToStaticMarkup(
        createElement(TacSymbol, {
          sidc: INFANTRY_SIDC,
          theme,
          mode: 'css-vars',
          sets: [landUnitSymbolSet],
        }),
      );
      expect(cssVarsViaMode).toContain(`data-theme="${theme}"`);
      expect(cssVarsViaMode).toContain('--msi-');

      const cssVarsViaThemeMode = renderToStaticMarkup(
        createElement(TacSymbol, {
          sidc: INFANTRY_SIDC,
          theme,
          themeMode: 'css-vars',
          mode: 'resolved',
          sets: [landUnitSymbolSet],
        }),
      );
      // themeMode takes precedence over mode alias
      expect(cssVarsViaThemeMode).toContain('--msi-');
    }
  });

  it('supports ParsedSidc input, ariaLabel override, includeTitle opt-out, forwarded SVG props, and ref forwarding', () => {
    const parsed = parseSidc(INFANTRY_SIDC);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const svgRef = createRef<SVGSVGElement>();
    const html = renderToStaticMarkup(
      createElement(TacSymbol, {
        ref: svgRef,
        sidc: parsed.value,
        ariaLabel: 'Alpha Company 1st Platoon',
        includeTitle: false,
        className: 'tactical-icon',
        id: 'alpha-1',
        style: { display: 'block', opacity: 0.9 },
        'data-unit': '1-1-INF',
        sets: [landUnitSymbolSet],
      }),
    );

    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="Alpha Company 1st Platoon"');
    expect(html).not.toContain('<title>');
    expect(html).toContain('class="tactical-icon"');
    expect(html).toContain('id="alpha-1"');
    expect(html).toContain('style="display:block;opacity:0.9"');
    expect(html).toContain('data-unit="1-1-INF"');

    // Verify forwardRef structure and ref attachment on the returned <svg> React element
    expect((TacSymbol as { $$typeof?: symbol }).$$typeof).toBe(Symbol.for('react.forward_ref'));
    const renderFn = (
      TacSymbol as unknown as {
        render: (
          props: { sidc: string },
          ref: typeof svgRef,
        ) => { type: unknown; ref?: unknown; props?: { ref?: unknown } };
      }
    ).render;
    const element = renderFn({ sidc: INFANTRY_SIDC }, svgRef);
    expect(element.type).toBe('svg');
    expect(element.props?.ref ?? element.ref).toBe(svgRef);
  });

  it('escapes malicious ariaLabel payloads safely against XSS', () => {
    const payload = '<script>alert("xss")</script>" onmouseover="alert(1)';
    const html = renderToStaticMarkup(
      createElement(TacSymbol, {
        sidc: INFANTRY_SIDC,
        ariaLabel: payload,
      }),
    );

    expect(html).not.toContain('<script>');
    expect(html).not.toContain('onmouseover="alert(1)"');
    expect(html).toContain('&lt;script&gt;');
  });

  it('renders clipped full-frame symbols (<defs><clipPath> + clip-path) via SSR with zero warnings and rejects unsafe clip-path URLs', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const clippedSet: SymbolSetDefinition = {
      code: '10',
      id: 'clipped-test',
      name: 'Clipped Test',
      entities: {
        '120300': {
          code: '120300',
          name: 'Amphibious',
          layout: 'full-frame',
          clipToFrame: true,
          render: ({ contour, tokens }) => [
            svgPath(`M ${contour.left.x} 100 Q 64 86 100 100 Q 136 114 ${contour.right.x} 100`, {
              fill: 'none',
              stroke: tokens.iconColor,
              'stroke-width': 3.12,
            }),
          ],
        },
      },
    };

    try {
      const sidc = buildSidc({ symbolSet: '10', standardIdentity: '3', entityCode: '120300' });
      const html = renderToStaticMarkup(
        createElement(TacSymbol, {
          sidc,
          sets: [clippedSet],
        }),
      );

      expect(html).toContain('<defs><clipPath id="msi-fc-land-unit-friend-');
      expect(html).toContain('clip-path="url(#msi-fc-land-unit-friend-');
      expect(errorSpy).not.toHaveBeenCalled();
      expect(warnSpy).not.toHaveBeenCalled();
    } finally {
      errorSpy.mockRestore();
      warnSpy.mockRestore();
    }

    // AST-to-React rejects external or javascript: clip-path references
    const maliciousAst = svgDocument({ viewBox: '0 0 200 200' }, [
      svgGroup({ 'clip-path': 'url(https://evil.test/clip.svg#c)' }, []),
    ]);
    expect(() =>
      renderSvgDocumentToReact(maliciousAst, {
        includeTitle: false,
        svgProps: {},
        ref: null,
      }),
    ).toThrow(RangeError);
  });

  it('forwards opticalSizing, detail, and idPrefix without leaking them onto DOM <svg> attributes', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    try {
      const amphibSidc = buildSidc({
        symbolSet: SIDC_SYMBOL_SETS.LAND_UNIT,
        hqTaskForceDummy: SIDC_HQ_TASK_FORCE_DUMMY.TASK_FORCE_HEADQUARTERS,
        amplifier: SIDC_AMPLIFIERS.BATTALION_SQUADRON,
        entityCode: '121101',
        modifier2: '01',
      });

      const opticalOnFull = renderToStaticMarkup(
        createElement(TacSymbol, {
          sidc: amphibSidc,
          size: 20,
          opticalSizing: true,
          detail: 'full',
          idPrefix: 'map-unit-1',
          sets: [landUnitSymbolSet],
        }),
      );
      const opticalOffAuto = renderToStaticMarkup(
        createElement(TacSymbol, {
          sidc: amphibSidc,
          size: 20,
          opticalSizing: false,
          detail: 'auto',
          idPrefix: 'map-unit-2',
          sets: [landUnitSymbolSet],
        }),
      );

      // Verify optical sizing, LOD, and idPrefix took effect
      expect(opticalOnFull).toContain('stroke-width="10.14"');
      expect(opticalOnFull).toContain('data-layer="modifier-2"');
      expect(opticalOnFull).toContain('data-layer="task-force-bracket"');
      expect(opticalOnFull).toContain('id="msi-fc-map-unit-1-land-unit-friend-');

      expect(opticalOffAuto).toContain('stroke-width="4"');
      expect(opticalOffAuto).not.toContain('data-layer="modifier-2"');
      expect(opticalOffAuto).not.toContain('data-layer="task-force-bracket"');
      expect(opticalOffAuto).toContain('data-layer="hq-staff"');
      expect(opticalOffAuto).toContain('id="msi-fc-map-unit-2-land-unit-friend-');

      // Full ARIA description preserved under LOD
      const labelMatchFull = /aria-label="([^"]+)"/.exec(opticalOnFull);
      const labelMatchAuto = /aria-label="([^"]+)"/.exec(opticalOffAuto);
      expect(labelMatchAuto?.[1]).toBe(labelMatchFull?.[1]);

      // Non-SVG props must NOT leak onto the rendered <svg> element
      expect(opticalOnFull).not.toContain('opticalSizing');
      expect(opticalOnFull).not.toContain('idPrefix');
      expect(opticalOnFull).not.toMatch(/\bdetail="/);

      expect(errorSpy).not.toHaveBeenCalled();
      expect(warnSpy).not.toHaveBeenCalled();
    } finally {
      errorSpy.mockRestore();
      warnSpy.mockRestore();
    }
  });
});

describe('<CotSymbol />', () => {
  it('renders both CoT Atom symbols and non-atom Tactical Markers cleanly via SSR across all 4 themes', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    try {
      for (const theme of THEME_NAMES) {
        const atomResolved = renderToStaticMarkup(
          createElement(CotSymbol, {
            cotType: 'a-f-G-U-C-I',
            theme,
            mode: 'resolved',
          }),
        );
        expect(atomResolved.startsWith('<svg ')).toBe(true);
        expect(atomResolved).toContain('role="img"');
        expect(atomResolved).toContain(`data-theme="${theme}"`);
        expect(atomResolved).toContain('data-entity="121100"');
        expect(atomResolved).not.toContain('var(');

        const markerCssVars = renderToStaticMarkup(
          createElement(CotSymbol, {
            cotType: 'b-a-o-tbl',
            theme,
            themeMode: 'css-vars',
          }),
        );
        expect(markerCssVars.startsWith('<svg ')).toBe(true);
        expect(markerCssVars).toContain('role="img"');
        expect(markerCssVars).toContain('data-cot-type="b-a-o-tbl"');
        expect(markerCssVars).toContain(`data-theme="${theme}"`);
        expect(markerCssVars).toContain('--msi-');
      }

      const hydrated = renderToString(
        createElement(CotSymbol, {
          cotType: 'b-m-p-w',
          size: 48,
        }),
      );
      expect(hydrated).toContain('data-cot-type="b-m-p-w"');
      expect(hydrated).toMatch(/\bwidth="\d+(?:\.\d+)?"/);
      expect(hydrated).toMatch(/\bheight="\d+(?:\.\d+)?"/);

      expect(errorSpy).not.toHaveBeenCalled();
      expect(warnSpy).not.toHaveBeenCalled();
    } finally {
      errorSpy.mockRestore();
      warnSpy.mockRestore();
    }
  });

  it('supports ariaLabel override, includeTitle opt-out, forwarded SVG props, ref forwarding, and XSS safety', () => {
    const svgRef = createRef<SVGSVGElement>();
    const html = renderToStaticMarkup(
      createElement(CotSymbol, {
        ref: svgRef,
        cotType: 'b-a-o-tbl',
        ariaLabel: 'Emergency Beacon',
        includeTitle: false,
        className: 'cot-marker',
        style: { verticalAlign: 'middle' },
        'data-track-id': 'track-42',
      }),
    );

    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="Emergency Beacon"');
    expect(html).not.toContain('<title>');
    expect(html).toContain('class="cot-marker"');
    expect(html).toContain('style="vertical-align:middle"');
    expect(html).toContain('data-track-id="track-42"');

    // Verify forwardRef structure and ref attachment
    expect((CotSymbol as { $$typeof?: symbol }).$$typeof).toBe(Symbol.for('react.forward_ref'));
    const renderFn = (
      CotSymbol as unknown as {
        render: (
          props: { cotType: string },
          ref: typeof svgRef,
        ) => { type: unknown; ref?: unknown; props?: { ref?: unknown } };
      }
    ).render;
    const element = renderFn({ cotType: 'b-a-o-tbl' }, svgRef);
    expect(element.type).toBe('svg');
    expect(element.props?.ref ?? element.ref).toBe(svgRef);

    // XSS payload in cotType and ariaLabel never throws or injects raw HTML/scripts
    const xssHtml = renderToStaticMarkup(
      createElement(CotSymbol, {
        cotType: 'b-a-o-<script>alert(1)</script>',
        ariaLabel: '"><img src=x onerror=alert(1)>',
      }),
    );
    expect(xssHtml.startsWith('<svg ')).toBe(true);
    expect(xssHtml).toContain('role="img"');
    expect(xssHtml).not.toContain('<script>');
    expect(xssHtml).not.toContain('<img ');
  });

  it('forwards opticalSizing, detail, and idPrefix on <CotSymbol /> without leaking props', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    try {
      const markerOptical = renderToStaticMarkup(
        createElement(CotSymbol, {
          cotType: 'b-a-o-tbl',
          size: 20,
          opticalSizing: true,
        }),
      );
      const markerLinear = renderToStaticMarkup(
        createElement(CotSymbol, {
          cotType: 'b-a-o-tbl',
          size: 20,
          opticalSizing: false,
        }),
      );
      expect(markerOptical).toContain('stroke-width="10.14"');
      expect(markerLinear).toContain('stroke-width="4"');
      expect(markerOptical).not.toContain('opticalSizing');

      const atomCompact = renderToStaticMarkup(
        createElement(CotSymbol, {
          cotType: 'a-f-G-U-C-I',
          size: 48,
          detail: 'compact',
          idPrefix: 'cot-card-1',
          sidcOptions: {
            isHeadquarters: true,
            isTaskForce: true,
            amplifier: SIDC_AMPLIFIERS.BATTALION_SQUADRON,
            modifier2: '01',
          },
        }),
      );
      expect(atomCompact).not.toContain('data-layer="modifier-2"');
      expect(atomCompact).not.toContain('data-layer="task-force-bracket"');
      expect(atomCompact).toContain('data-layer="hq-staff"');
      expect(atomCompact).toContain('Battalion');
      expect(atomCompact).not.toContain('idPrefix');
      expect(atomCompact).not.toMatch(/\bdetail="/);

      expect(errorSpy).not.toHaveBeenCalled();
      expect(warnSpy).not.toHaveBeenCalled();
    } finally {
      errorSpy.mockRestore();
      warnSpy.mockRestore();
    }
  });

  it('forwards all derived RenderSymbolOptions cleanly on <TacSymbol /> and <CotSymbol /> without leaking non-SVG props', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    try {
      const destroyedHqSidc = buildSidc({
        symbolSet: SIDC_SYMBOL_SETS.LAND_UNIT,
        status: '4',
        hqTaskForceDummy: SIDC_HQ_TASK_FORCE_DUMMY.HEADQUARTERS,
        entityCode: '121100',
      });

      const tacHtml = renderToStaticMarkup(
        createElement(TacSymbol, {
          sidc: destroyedHqSidc,
          size: 48,
          theme: 'low-light',
          themeMode: 'resolved',
          fill: false,
          frame: true,
          halo: 5,
          strokeWidth: 4.5,
          opticalSizing: false,
          detail: 'compact',
          destroyedCrossOut: false,
          hqAnchor: 'center',
          idPrefix: 'tac-opt-1',
          sets: [landUnitSymbolSet],
          'aria-label': 'Forwarded Aria Label',
          className: 'forwarded-svg',
        }),
      );

      expect(tacHtml).toContain('aria-label="Forwarded Aria Label"');
      expect(tacHtml).toContain('class="forwarded-svg"');
      expect(tacHtml).not.toContain('data-layer="status-destroyed-cross"');
      expect(tacHtml).not.toContain('destroyedCrossOut');
      expect(tacHtml).not.toContain('hqAnchor');
      expect(tacHtml).not.toContain('themeMode');
      expect(tacHtml).not.toContain('halo=');
      expect(tacHtml).not.toContain('opticalSizing');
      expect(tacHtml).not.toContain('idPrefix');
      expect(tacHtml).not.toMatch(/\bsets=/);
      expect(tacHtml).not.toMatch(/\bframe=/);

      const cotHtml = renderToStaticMarkup(
        createElement(CotSymbol, {
          cotType: 'b-a-o-tbl',
          size: 48,
          theme: 'standard',
          mode: 'css-vars',
          halo: true,
          strokeWidth: 5,
          opticalSizing: false,
          detail: 'compact',
          idPrefix: 'cot-opt-1',
          'aria-label': 'Forwarded CoT Label',
        }),
      );

      expect(cotHtml).toContain('aria-label="Forwarded CoT Label"');
      expect(cotHtml).toContain('--msi-');
      expect(cotHtml).toContain('data-layer="marker-halo"');
      expect(cotHtml).not.toContain('mode=');
      expect(cotHtml).not.toContain('halo=');
      expect(cotHtml).not.toContain('idPrefix');
      expect(cotHtml).not.toContain('opticalSizing');

      expect(errorSpy).not.toHaveBeenCalled();
      expect(warnSpy).not.toHaveBeenCalled();
    } finally {
      errorSpy.mockRestore();
      warnSpy.mockRestore();
    }
  });
});
