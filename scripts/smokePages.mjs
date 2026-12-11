import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';

const site = new URL('https://leo0331.github.io/taipei-faith-map/');
export async function smokePages(expectedWorkerHash, fetcher = fetch) {
  if (!/^[a-f0-9]{64}$/.test(expectedWorkerHash)) throw new Error('Expected the deployed worker SHA-256.');
  async function get(path, types) {
    const url = new URL(path, site);
    if (url.origin !== site.origin || !url.pathname.startsWith(site.pathname) || url.search || url.hash) throw new Error('Public smoke asset outside the Pages scope.');
    const response = await fetcher(url, { method: 'GET', redirect: 'error', credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(10_000) });
    if (!response.ok) throw new Error('Public Pages response failed: ' + url.pathname + ' (' + response.status + ')');
    const mime = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!types.includes(mime)) throw new Error('Unexpected Pages MIME type: ' + url.pathname);
    return await response.text();
  }
  const html = await get('', ['text/html']);
  const entries = [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+\.js)["']/gi)].map(match => match[1]);
  const styles = [...html.matchAll(/<link\b[^>]*\bhref=["']([^"']+\.css)["']/gi)].map(match => match[1]);
  if (entries.length !== 1 || styles.length < 1) throw new Error('Public HTML is missing its entry assets.');
  for (const entry of entries) await get(entry, ['text/javascript', 'application/javascript', 'application/x-javascript']);
  for (const style of styles) await get(style, ['text/css']);
  const manifest = JSON.parse(await get('manifest.webmanifest', ['application/manifest+json', 'application/json']));
  const manifestUrl = new URL('manifest.webmanifest', site);
  for (const field of ['id', 'start_url', 'scope']) if (typeof manifest[field] !== 'string' || new URL(manifest[field], manifestUrl).href !== site.href) throw new Error('Public manifest scope mismatch.');
  if (!Array.isArray(manifest.icons) || !manifest.icons.length) throw new Error('Public manifest missing icons.');
  for (const icon of manifest.icons) {
    if (typeof icon.src !== 'string') throw new Error('Public manifest icon missing source.');
    await get(new URL(icon.src, manifestUrl).href, ['image/svg+xml', 'image/png']);
  }
  const worker = await get('sw.js', ['text/javascript', 'application/javascript', 'application/x-javascript']);
  if (createHash('sha256').update(worker).digest('hex') !== expectedWorkerHash || !/release-[a-f0-9]{16}/.test(worker)) throw new Error('Public worker has not reached the expected release.');
  const organizations = JSON.parse(await get('data/religious-organizations.json', ['application/json']));
  const summary = JSON.parse(await get('data/religious-summary.json', ['application/json']));
  if (!Array.isArray(organizations) || !organizations.length || summary.total !== organizations.length) throw new Error('Public snapshot and summary counts disagree.');
  return { organizations: organizations.length, entryAssets: entries.length + styles.length, releaseVerified: true };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  for (let attempt = 1; attempt <= 5; attempt++) {
    try { console.log('Public Pages smoke passed:', JSON.stringify(await smokePages(process.argv[2]))); break; }
    catch (error) {
      console.error('Smoke attempt ' + attempt + ': ' + error.message);
      if (attempt === 5) process.exitCode = 1;
      else await sleep(10_000);
    }
  }
}
