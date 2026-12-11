import ts from 'typescript';
import path from 'node:path';
import { readdirSync, readFileSync } from 'node:fs';

// Advisory only: dynamic/namespace consumers are conservatively counted as
// using all exports. An unused export is not proof that a declaration is dead.
const root = process.cwd();
const options = { moduleResolution: ts.ModuleResolutionKind.Bundler, module: ts.ModuleKind.ESNext, jsx: ts.JsxEmit.ReactJSX };
function files(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const filename = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'node_modules' ? [] : files(filename);
    return /\.(?:tsx?|mjs)$/.test(entry.name) && !entry.name.endsWith('.d.ts') ? [filename] : [];
  });
}
const sources = [...files(path.join(root, 'src')), ...files(path.join(root, 'scripts')), ...files(path.join(root, 'supabase'))];
const program = ts.createProgram(sources, { ...options, allowJs: true, noEmit: true, skipLibCheck: true });
const checker = program.getTypeChecker();
const used = new Map();
function mark(from, specifier, names) {
  if (!specifier.startsWith('.')) return;
  const target = ts.resolveModuleName(specifier, from, options, ts.sys).resolvedModule?.resolvedFileName;
  if (!target) return;
  const key = path.resolve(target);
  const set = used.get(key) ?? new Set();
  for (const name of names) set.add(name);
  used.set(key, set);
}
for (const filename of sources) {
  const source = program.getSourceFile(filename) ?? ts.createSourceFile(filename, readFileSync(filename, 'utf8'), ts.ScriptTarget.Latest, true);
  function visit(node) {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      const clause = node.importClause;
      const bindings = clause?.namedBindings;
      const names = clause?.name ? ['default'] : [];
      if (bindings && ts.isNamedImports(bindings)) names.push(...bindings.elements.map(item => (item.propertyName ?? item.name).text));
      if (bindings && ts.isNamespaceImport(bindings)) names.push('*');
      mark(filename, node.moduleSpecifier.text, names);
    } else if (ts.isExportDeclaration(node) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
      const clause = node.exportClause;
      mark(filename, node.moduleSpecifier.text, clause && ts.isNamedExports(clause) ? clause.elements.map(item => (item.propertyName ?? item.name).text) : ['*']);
    } else if (ts.isCallExpression(node) && node.arguments[0] && ts.isStringLiteral(node.arguments[0]) &&
      (node.expression.kind === ts.SyntaxKind.ImportKeyword || (ts.isPropertyAccessExpression(node.expression) && node.expression.name.text === 'mock'))) {
      mark(filename, node.arguments[0].text, ['*']);
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
}
let candidates = 0;
for (const filename of sources.filter(name => name.startsWith(path.join(root, 'src') + path.sep) && !/\.test\.tsx?$|[/\\]__tests__[/\\]/.test(name))) {
  const source = program.getSourceFile(filename);
  const symbol = source && checker.getSymbolAtLocation(source);
  if (!symbol) continue;
  const consumers = used.get(filename) ?? new Set();
  if (consumers.has('*')) continue;
  for (const exported of checker.getExportsOfModule(symbol)) {
    if (exported.name === 'default' || consumers.has(exported.name)) continue;
    console.log('Review export: ' + path.relative(root, filename) + ' :: ' + exported.name);
    candidates++;
  }
}
console.log('Advisory unused-export candidates: ' + candidates + ' (review before deletion; not a failing gate).');
