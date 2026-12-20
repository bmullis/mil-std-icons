import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const packageDir = dirname(fileURLToPath(import.meta.url));
const coreSrcDir = resolve(packageDir, '../core/src');

export default defineConfig({
  resolve: {
    alias: [
      {
        find: /^@mil-std-icons\/core$/,
        replacement: resolve(coreSrcDir, 'index.ts'),
      },
      {
        find: /^@mil-std-icons\/core\/cot$/,
        replacement: resolve(coreSrcDir, 'cot.ts'),
      },
      {
        find: /^@mil-std-icons\/core\/maplibre$/,
        replacement: resolve(coreSrcDir, 'maplibre.ts'),
      },
      {
        find: /^@mil-std-icons\/core\/sets\/(.+)$/,
        replacement: resolve(coreSrcDir, 'sets/$1.ts'),
      },
    ],
  },
});
