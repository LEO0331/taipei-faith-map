import assert from 'node:assert/strict';
import test from 'node:test';
import { ESLint } from 'eslint';

const eslint = new ESLint({ overrideConfigFile: 'tools/lint/eslint.config.mjs' });
async function rules(code, filePath) {
  const [result] = await eslint.lintText(code, { filePath });
  assert.equal(result.fatalErrorCount, 0, JSON.stringify(result.messages));
  return result.messages.map(message => message.ruleId);
}
test('runtime SDK and adapter imports stay within optional boundaries', async () => {
  for (const source of [
    "import { createClient } from '@supabase/supabase-js';",
    "export * from '../services/supabaseClient';",
    "void import('../services/supabaseClient');",
    "import { getGuestSession } from '../services/supabaseClient.js';",
  ]) assert.ok((await rules(source, 'src/components/Map.tsx')).includes('architecture/optional-services'), source);
  assert.deepEqual(await rules("import type { SupabaseClient } from '@supabase/supabase-js';", 'src/components/Map.tsx'), []);
  assert.deepEqual(await rules("void import('@supabase/supabase-js');", 'src/services/supabaseClient.ts'), []);
  assert.deepEqual(await rules("import { getGuestSession } from '../../services/supabaseClient';", 'src/features/quiet-presence/presenceClient.ts'), []);
});
test('raw HTML and explicit session persistence are rejected', async () => {
  assert.ok((await rules('const view = <div dangerouslySetInnerHTML={{__html: value}} />;', 'src/components/View.tsx')).includes('no-restricted-syntax'));
  assert.ok((await rules('element["innerHTML"] = value;', 'src/components/View.tsx')).includes('no-restricted-syntax'));
  assert.ok((await rules('const config = {auth: {persistSession: true}};', 'src/services/supabaseClient.ts')).includes('no-restricted-syntax'));
  assert.deepEqual(await rules('const config = {auth: {persistSession: false}};', 'src/services/supabaseClient.ts'), []);
});
test('React conditional hooks are caught', async () => {
  assert.ok((await rules("function Widget({ enabled }: { enabled: boolean }) { if (enabled) useState(0); return null; }", 'src/components/Widget.tsx')).includes('react-hooks/rules-of-hooks'));
});
