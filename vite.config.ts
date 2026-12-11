import { defineConfig, loadEnv } from 'vite';
import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { validatePublicEnvironment } from './scripts/validatePublicEnvironment.js';

export default defineConfig(({ mode }) => {
  validatePublicEnvironment({ ...loadEnv(mode, process.cwd(), 'VITE_'), ...Object.fromEntries(Object.entries(process.env).filter(([name]) => name.startsWith('VITE_'))) });
  return {
    base: process.env.GITHUB_PAGES === 'true' ? '/taipei-faith-map/' : '/',
    plugins: [react(), {
      name: 'release-scoped-service-worker',
      apply: 'build',
      async writeBundle(output) {
        if (!output.dir) throw new Error('Expected a static Pages output directory.');
        const directory = resolve(output.dir);
        const worker = resolve(directory, 'sw.js');
        const source = await readFile(worker, 'utf8');
        const hash = createHash('sha256').update(source);
        for (const file of ['index.html', 'manifest.webmanifest', 'data/religious-organizations.json', 'data/religious-summary.json', 'icons/icon-192.svg', 'icons/icon-512.svg']) {
          hash.update(file).update(await readFile(resolve(directory, file)));
        }
        for (const name of (await readdir(resolve(directory, 'assets'))).sort()) hash.update(name).update('\n');
        if (!source.includes('v1.7-dev')) throw new Error('Service worker release marker is missing.');
        await writeFile(worker, source.replace('v1.7-dev', 'release-' + hash.digest('hex').slice(0, 16)));
      },
    }],
  };
});
