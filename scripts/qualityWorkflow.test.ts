import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const workflow = readFileSync(new URL('../.github/workflows/quality.yml', import.meta.url), 'utf8');
describe('read-only PR quality workflow', () => {
  it('checks pull requests without deploying or referencing hosted credentials', () => {
    expect(workflow).toMatch(/^  pull_request:$/m);
    expect(workflow).toMatch(/^permissions:\n  contents: read$/m);
    expect(workflow).not.toMatch(/pull_request_target|secrets\.|vars\.|pages: write|id-token: write|actions\/deploy-pages|supabase db push/);
    expect(workflow).toContain("FAITH_BROWSER_MOCK_PASSIVE: 'true'");
    expect(workflow).toContain('https://faith-ci.supabase.co');
    for (const command of ['npm run lint','npm run typecheck:edge','npm test','npm run test:browser','npm run test:browser:audio','npm run test:browser:passive']) expect(workflow).toContain(command);
  });
  it('pins all external actions to full commit SHAs', () => {
    for (const filename of ['quality.yml','deploy.yml','monthly-content-review.yml','supabase-health-check.yml']) {
      const content = readFileSync(new URL('../.github/workflows/'+filename, import.meta.url),'utf8');
      const actions = [...content.matchAll(/^\s*(?:-\s*)?uses:\s+([^\s#]+)/gm)];
      expect(actions.length).toBeGreaterThan(0);
      for (const [,action] of actions) expect(action).toMatch(/^[\w.-]+\/[\w./-]+@[a-f0-9]{40}$/);
    }
  });
});
