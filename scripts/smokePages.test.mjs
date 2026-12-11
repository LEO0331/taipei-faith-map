import { createHash } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { smokePages } from './smokePages.mjs';

const worker = 'const cache = "release-0123456789abcdef";';
const hash = createHash('sha256').update(worker).digest('hex');
const data = {
  '': ['<script src="/taipei-faith-map/assets/main.js"></script><link href="/taipei-faith-map/assets/main.css">', 'text/html'],
  'assets/main.js': ['export {}', 'text/javascript'],
  'assets/main.css': ['body{}', 'text/css'],
  'manifest.webmanifest': [JSON.stringify({ id: './', start_url: './', scope: './', icons: [{ src: 'icons/icon.svg' }] }), 'application/manifest+json'],
  'icons/icon.svg': ['<svg/>', 'image/svg+xml'],
  'sw.js': [worker, 'text/javascript'],
  'data/religious-organizations.json': ['[{"id":"test"}]', 'application/json'],
  'data/religious-summary.json': ['{"total":1}', 'application/json'],
};
const fixture = (changes = {}) => vi.fn(async url => {
  const row = { ...data, ...changes }[url.pathname.slice('/taipei-faith-map/'.length)];
  return row ? new Response(row[0], { headers: { 'Content-Type': row[1] } }) : new Response('missing', { status: 404 });
});

describe('public deployment smoke', () => {
  it('verifies a matching release and uses only credential-free same-scope GETs', async () => {
    const fetcher = fixture();
    expect(await smokePages(hash, fetcher)).toMatchObject({ organizations: 1, releaseVerified: true });
    expect(fetcher.mock.calls.every(([url, options]) => url.href.startsWith('https://leo0331.github.io/taipei-faith-map/') && options.method === 'GET' && options.credentials === 'omit' && options.redirect === 'error')).toBe(true);
  });
  it('rejects a stale worker, a wrong MIME, missing assets and mismatched counts', async () => {
    await expect(smokePages('a'.repeat(64), fixture())).rejects.toThrow('expected release');
    await expect(smokePages(hash, fixture({ 'assets/main.js': ['<html/>', 'text/html'] }))).rejects.toThrow('MIME');
    await expect(smokePages(hash, fixture({ 'assets/main.js': undefined }))).rejects.toThrow('response failed');
    await expect(smokePages(hash, fixture({ 'data/religious-summary.json': ['{"total":2}', 'application/json'] }))).rejects.toThrow('counts disagree');
  });
  it('rejects external assets before making any external request', async () => {
    const fetcher = fixture({ '': ['<script src="https://third.test/main.js"></script><link href="/taipei-faith-map/assets/main.css">', 'text/html'] });
    await expect(smokePages(hash, fetcher)).rejects.toThrow('outside');
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});
