import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkBundleBudget, budgets } from './checkBundleBudget.mjs';

describe('bundle regression budgets', () => {
  it('counts static imports and preload modules, separates lazy modules and fails over budget', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'faith-budget-'));
    try {
      await mkdir(join(directory, 'assets'));
      await writeFile(join(directory, 'index.html'), '<script src="/taipei-faith-map/assets/main.js"></script><link rel="modulepreload" href="/taipei-faith-map/assets/pre.js">');
      for (const [name, content] of [['main.js', 'import "./shared.js"; import("./lazy.js");'], ['shared.js', 'export const a=1'], ['pre.js', 'export const p=2'], ['lazy.js', 'export const l=3']]) await writeFile(join(directory, 'assets', name), content);
      const actual = await checkBundleBudget(directory);
      expect(actual.initialJsGzip).toBeGreaterThan(actual.entryGzip);
      expect(actual.allJsGzip).toBeGreaterThan(actual.initialJsGzip);
      expect(actual.largestLazyBytes).toBe('export const l=3'.length);
      await expect(checkBundleBudget(directory, { ...budgets, entryBytes: 1 })).rejects.toThrow('entryBytes');
      await expect(checkBundleBudget(directory, { ...budgets, initialJsGzip: 1 })).rejects.toThrow('initialJsGzip');
      await expect(checkBundleBudget(directory, { ...budgets, largestLazyBytes: 1 })).rejects.toThrow('largestLazyBytes');
    } finally { await rm(directory, { recursive: true, force: true }); }
  });
});
