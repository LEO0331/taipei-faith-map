import path from 'node:path';
import globals from 'globals';
import parser from '@typescript-eslint/parser';
import tsPlugin from '@typescript-eslint/eslint-plugin';
import hooks from 'eslint-plugin-react-hooks';

const correctness = {
  'no-dupe-keys': 'error',
  'no-duplicate-case': 'error',
  'no-unreachable': 'error',
  'no-unsafe-finally': 'error',
  'no-const-assign': 'error',
  'no-eval': 'error',
  'no-implied-eval': 'error',
};

function isOptionalFeature(filename) {
  return /^src\/features\/quiet-(presence|corner)\//.test(filename);
}
function sourceName(context) {
  return path.relative(context.cwd, context.filename).split(path.sep).join('/');
}
function isTypeOnly(node) {
  return node.importKind === 'type' || node.exportKind === 'type' ||
    (node.type === 'ImportDeclaration' && node.specifiers.length > 0 &&
      node.specifiers.every(item => item.importKind === 'type'));
}
const architecture = {
  rules: {
    'optional-services': {
      meta: { type: 'problem', schema: [], messages: {
        sdk: 'Only the optional service adapter may import the runtime Supabase SDK.',
        adapter: 'Only Quiet Presence and Quiet Corner may access the optional Supabase service adapter.',
      } },
      create(context) {
        const filename = sourceName(context);
        if (!filename.startsWith('src/') || /(?:\.test\.[tj]sx?$|\/__tests__\/)/.test(filename)) return {};
        const adapter = filename === 'src/services/supabaseClient.ts';
        function inspect(node, source) {
          if (!source || typeof source.value !== 'string' || isTypeOnly(node)) return;
          const value = source.value;
          if ((value === '@supabase/supabase-js' || value.startsWith('@supabase/supabase-js/')) && !adapter) {
            context.report({ node, messageId: 'sdk' });
          }
          if (!value.startsWith('.')) return;
          const target = path.posix.normalize(path.posix.join(path.posix.dirname(filename), value)).replace(/\.[cm]?[jt]sx?$/, '');
          if (target === 'src/services/supabaseClient' && !adapter && !isOptionalFeature(filename)) {
            context.report({ node, messageId: 'adapter' });
          }
        }
        return {
          ImportDeclaration(node) { inspect(node, node.source); },
          ExportNamedDeclaration(node) { inspect(node, node.source); },
          ExportAllDeclaration(node) { inspect(node, node.source); },
          ImportExpression(node) { inspect(node, node.source); },
        };
      },
    },
  },
};

export default [
  { ignores: ['**/node_modules/**', 'dist/**', '.supabase-test/**', 'tools/lint/**'] },
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: { parser, parserOptions: { ecmaFeatures: { jsx: true } }, globals: { ...globals.browser, ...globals.node, Deno: 'readonly' } },
    plugins: { '@typescript-eslint': tsPlugin, 'react-hooks': hooks },
    // tsc handles names, unused variables and TS semantics. Avoid duplicating
    // type-only names with the JavaScript no-undef rule.
    rules: {
      ...correctness,
      '@typescript-eslint/no-namespace': 'error',
      'react-hooks/rules-of-hooks': 'error',
      // Existing effect dependencies require behavioral review, not mass fixes.
      'react-hooks/exhaustive-deps': 'warn',
    },
  },
  {
    files: ['src/**/*.ts', 'src/**/*.tsx'],
    ignores: ['src/**/*.test.ts', 'src/**/*.test.tsx', 'src/**/__tests__/**'],
    plugins: { architecture },
    rules: {
      'architecture/optional-services': 'error',
      'no-restricted-syntax': ['error',
        { selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']", message: 'Render sourced content as text, not raw HTML.' },
        { selector: "AssignmentExpression[left.property.name='innerHTML']", message: 'Do not insert raw HTML into browser elements.' },
        { selector: "AssignmentExpression[left.property.value='innerHTML']", message: 'Do not insert raw HTML into browser elements.' },
      ],
    },
  },
  {
    files: ['src/services/supabaseClient.ts'],
    rules: {
      'no-restricted-syntax': ['error',
        { selector: "Property[key.name=/^(persistSession|autoRefreshToken|detectSessionInUrl)$/][value.value=true]", message: 'Anonymous sessions must stay ephemeral; do not enable persistence, URL detection or automatic refresh.' },
        { selector: "Property[key.value=/^(persistSession|autoRefreshToken|detectSessionInUrl)$/][value.value=true]", message: 'Anonymous sessions must stay ephemeral.' },
      ],
    },
  },
  {
    files: ['scripts/**/*.mjs', 'public/sw.js'],
    languageOptions: { globals: { ...globals.node, ...globals.browser, ...globals.serviceworker } },
    rules: { ...correctness, 'no-undef': 'error' },
  },
];
