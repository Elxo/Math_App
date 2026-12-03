import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { contrast } from '../src/lib/contrast';
import { light, dark, contrastPairs, themeCss } from '../src/styles/theme';

describe('contrast()', () => {
  it('matches known WCAG values', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrast('#ffffff', '#ffffff')).toBeCloseTo(1, 5);
    expect(contrast('#767676', '#ffffff')).toBeCloseTo(4.54, 2);
  });
});

describe.each([
  ['light', light],
  ['dark', dark],
] as const)('%s theme meets WCAG AA', (_name, palette) => {
  it('defines the same tokens as the other theme', () => {
    expect(Object.keys(palette).sort()).toEqual(Object.keys(light).sort());
  });
  for (const p of contrastPairs) {
    it(`${p.what}: ${p.fg} on ${p.bg} ≥ ${p.min}`, () => {
      expect(palette[p.fg], p.fg).toBeDefined();
      expect(palette[p.bg], p.bg).toBeDefined();
      expect(contrast(palette[p.fg], palette[p.bg])).toBeGreaterThanOrEqual(p.min);
    });
  }
});

describe('theme CSS', () => {
  it('has light, explicit dark and system dark blocks', () => {
    const css = themeCss();
    expect(css).toMatch(/^:root\{color-scheme:light;/);
    expect(css).toContain(':root[data-theme="dark"]{color-scheme:dark;');
    expect(css).toContain('@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){color-scheme:dark;');
  });
});

describe('no hard-coded colours outside theme.ts', () => {
  const root = fileURLToPath(new URL('../src/', import.meta.url));
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const f of readdirSync(dir)) {
      const p = join(dir, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(css|astro|tsx?|mdx)$/.test(f)) files.push(p);
    }
  };
  walk(root);
  const allowed = new Set(['styles/theme.ts', 'lib/contrast.ts']);

  for (const file of files) {
    const rel = relative(root, file).replace(/\\/g, '/');
    if (allowed.has(rel)) continue;
    it(rel, () => {
      const text = readFileSync(file, 'utf8');
      const hits = text.match(/#[0-9a-fA-F]{3,8}\b(?![-\w])|\brgba?\(|\bhsla?\(|(?<![-\w])(white|black)(?![-\w])/g) ?? [];
      expect(hits, `colour literal in ${rel}`).toEqual([]);
    });
  }
});
