import { readFile, readdir } from 'node:fs/promises';
import { resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

// PR B CI baseline: 558.19 kB entry, 173.84 kB gzip; 216.01 kB largest lazy chunk.
// Budgets include modest headroom; keep Vite's own 500 kB warning unchanged.
export const budgets = { entryBytes: 610_000, entryGzip: 190_000, initialJsGzip: 200_000, allJsGzip: 340_000, largestLazyBytes: 250_000 };

export async function checkBundleBudget(directory = 'dist', limits = budgets) {
  const root = resolve(directory);
  const html = await readFile(resolve(root, 'index.html'), 'utf8');
  const assets = await readdir(resolve(root, 'assets'));
  const modules = new Map();
  for (const name of assets.filter(name => name.endsWith('.js'))) {
    const bytes = await readFile(resolve(root, 'assets', name));
    modules.set(name, { bytes: bytes.length, gzip: gzipSync(bytes).length, text: bytes.toString('utf8') });
  }
  const entries = [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+\.js)["']/gi)].map(match => basename(match[1]));
  if (entries.length !== 1 || !modules.has(entries[0])) throw new Error('Expected one built entry JavaScript bundle.');
  const initial = new Set();
  const visit = name => {
    if (initial.has(name)) return;
    const module = modules.get(name);
    if (!module) throw new Error('Missing initial module: ' + name);
    initial.add(name);
    // Static ES imports/re-exports only; dynamic import() is intentionally excluded.
    for (const match of module.text.matchAll(/(?:\bfrom\s*|\bimport\s*)["']\.\/([^"'\s]+\.js)["']/g)) visit(match[1]);
  };
  visit(entries[0]);
  for (const match of html.matchAll(/<link\b[^>]*>/gi)) {
    if (!/\brel=["']modulepreload["']/i.test(match[0])) continue;
    const href = match[0].match(/\bhref=["']([^"']+\.js)["']/i);
    if (href) visit(basename(href[1]));
  }
  const entry = modules.get(entries[0]);
  const actual = {
    entryBytes: entry.bytes,
    entryGzip: entry.gzip,
    initialJsGzip: [...initial].reduce((sum, name) => sum + modules.get(name).gzip, 0),
    allJsGzip: [...modules.values()].reduce((sum, module) => sum + module.gzip, 0),
    largestLazyBytes: Math.max(0, ...[...modules].filter(([name]) => !initial.has(name)).map(([, module]) => module.bytes)),
  };
  for (const [metric, value] of Object.entries(actual)) if (value > limits[metric]) throw new Error('Bundle budget exceeded: ' + metric + ' ' + value + ' > ' + limits[metric]);
  return actual;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { console.log('Bundle budgets passed:', JSON.stringify(await checkBundleBudget(process.argv[2]))); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
