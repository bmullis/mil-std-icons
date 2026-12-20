import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CORE_PACKAGE_NAME, PACKAGE_NAME, PlaceholderSymbol } from '../src/index.js';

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
const manifest = JSON.parse(
  readFileSync(resolve(packageDir, 'package.json'), 'utf8'),
) as PackageManifest;

describe('@mil-std-icons/react skeleton', () => {
  it('re-exports core linkage and renders SSR-safe markup', () => {
    expect(PACKAGE_NAME).toBe('@mil-std-icons/react');
    expect(CORE_PACKAGE_NAME).toBe('@mil-std-icons/core');

    const html = renderToStaticMarkup(
      createElement(PlaceholderSymbol, { label: 'Friendly Land Unit' }),
    );
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="Friendly Land Unit"');
  });

  it('declares react as a peerDependency rather than a runtime dependency', () => {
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
});
