import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium, expect } from '@playwright/test';

// Run after GITHUB_PAGES=true npm run build. Real Web Audio, local assets only.
const root = path.resolve('dist');
const artifacts = path.resolve('.supabase-test/browser-results');
await mkdir(artifacts, { recursive: true });
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.wav': 'audio/wav' };
const server = http.createServer(async (request, response) => {
  const pathname = new URL(request.url, 'http://localhost').pathname;
  if (!pathname.startsWith('/taipei-faith-map/')) { response.writeHead(404).end(); return; }
  const file = path.resolve(root, decodeURIComponent(pathname.slice('/taipei-faith-map/'.length)) || 'index.html');
  if (path.relative(root, file).startsWith('..')) { response.writeHead(403).end(); return; }
  try { response.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' }); response.end(await readFile(file)); }
  catch { response.writeHead(404).end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ headless: true, chromiumSandbox: true, ...(process.env.FAITH_BROWSER_CHANNEL ? { channel: process.env.FAITH_BROWSER_CHANNEL } : {}) });
  const site = `http://127.0.0.1:${server.address().port}/taipei-faith-map/`;
  for (const width of [320, 390, 768, 1280]) for (const language of ['en', 'zh']) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    try {
      // Prevent map tiles or optional external services from affecting this check.
      await context.route('**/*', route => new URL(route.request().url()).origin === new URL(site).origin ? route.continue() : route.abort());
      await context.addInitScript(language => {
        localStorage.setItem('taipei-faith-map-language', language);
        const NativeContext = window.AudioContext;
        window.__audioProbe = { contexts: [], sources: [] };
        window.AudioContext = class extends NativeContext {
          constructor(...args) { super(...args); window.__audioProbe.contexts.push(this); }
          createBufferSource() {
            const source = super.createBufferSource();
            window.__audioProbe.sources.push(source);
            return source;
          }
        };
      }, language);
      const page = await context.newPage();
      const requests = [], errors = [];
      page.on('request', request => { if (request.url().includes('/audio/')) requests.push(request.url()); });
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(site);
      const zh = language === 'zh';
      const summary = page.locator('.app > .soundscape-player > summary');
      await expect(summary).toBeVisible();
      assert.equal(requests.length, 0);
      assert.equal(await page.evaluate(() => window.__audioProbe.contexts.length), 0);
      await summary.click();
      const mainPlayer = page.locator('.app > .soundscape-player');
      await mainPlayer.getByRole('combobox').selectOption('rain');
      assert.equal(requests.length, 0);
      await mainPlayer.getByRole('button', { name: zh ? '播放聲景' : 'Play soundscape', exact: true }).click();
      await expect(summary).toContainText(zh ? '播放中' : 'Playing');
      assert.equal(requests.length, 1);
      const audio = await page.evaluate(() => ({
        count: window.__audioProbe.contexts.length,
        state: window.__audioProbe.contexts[0].state,
        duration: window.__audioProbe.sources[0].buffer.duration,
        loop: window.__audioProbe.sources[0].loop,
      }));
      assert.deepEqual(audio, { count: 1, state: 'running', duration: 24, loop: true });
      await mainPlayer.locator('.soundscape-credits > summary').click();
      await page.addScriptTag({ path: path.resolve('node_modules/axe-core/axe.min.js') });
      const audit = async selector => {
        const violations = await page.evaluate(async selector => (await window.axe.run(document.querySelector(selector), { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] } })).violations.map(v => ({ id: v.id, targets: v.nodes.map(n => n.target) })), selector);
        assert.deepEqual(violations, []);
      };
      await audit('.app > .soundscape-player');
      assert.equal(await mainPlayer.evaluate(element => element.scrollWidth <= element.clientWidth), true);
      await page.screenshot({ path: path.join(artifacts, `audio-home-${width}-${language}.png`) });
      await page.getByRole('button', { name: zh ? '探索一處信仰空間' : 'Explore a Faith Space', exact: true }).click();
      const dialog = page.getByRole('dialog');
      const modalPlayer = dialog.locator('.soundscape-player');
      await expect(modalPlayer.locator(':scope > summary')).toContainText(zh ? '播放中' : 'Playing');
      await modalPlayer.locator(':scope > summary').click();
      await modalPlayer.getByRole('combobox').selectOption('water');
      await expect(modalPlayer.locator(':scope > summary')).toContainText(zh ? '播放中' : 'Playing');
      assert.equal(requests.length, 2);
      await expect.poll(() => page.evaluate(() => window.__audioProbe.sources.length)).toBe(2);
      assert.equal(await page.evaluate(() => window.__audioProbe.contexts.length), 1);
      await audit('.faith-dialog > .soundscape-player');
      assert.equal(await modalPlayer.evaluate(element => element.scrollWidth <= element.clientWidth), true);
      await page.screenshot({ path: path.join(artifacts, `audio-scene-${width}-${language}.png`) });
      await modalPlayer.getByRole('button', { name: zh ? '暫停聲景' : 'Pause soundscape', exact: true }).click();
      await expect(modalPlayer.locator(':scope > summary')).toContainText(zh ? '靜音' : 'Silent');
      await page.keyboard.press('Escape');
      await page.reload();
      await summary.click();
      await expect(mainPlayer.getByRole('combobox')).toHaveValue('water');
      assert.equal(requests.length, 2, 'Reload must not fetch or autoplay audio');
      assert.equal(await page.evaluate(() => window.__audioProbe.contexts.length), 0);
      if (width === 320 && language === 'en') {
        await page.route('**/audio/water.wav', route => route.abort());
        await mainPlayer.getByRole('button', { name: 'Play soundscape', exact: true }).click();
        await expect(mainPlayer).toContainText('Soundscape unavailable. Please try playing again.');
      }
      assert.deepEqual(errors, []);
      console.log(JSON.stringify({ width, language, playback: 'passed', sharedContext: 'passed', reloadSilent: 'passed', accessibility: 'passed' }));
    } finally { await context.close(); }
  }
} finally { await browser?.close(); await new Promise(resolve => server.close(resolve)); }
