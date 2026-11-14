import { readdirSync, readFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import ts from 'typescript';
import { expect, it } from 'vitest';
const sourceRoot = resolve(process.cwd(), 'src');
function files(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? files(resolve(directory, entry.name))
      : /\.tsx?$/.test(entry.name)
        ? [resolve(directory, entry.name)]
        : [],
  );
}
it('enforces MVVM boundaries, public module imports, exact path casing, and acyclic dependencies', () => {
  const violations: string[] = [];
  const productionFiles = files(sourceRoot).filter(
    (file) => !file.includes('.test.') && !file.includes(`${resolve(sourceRoot, 'test')}`),
  );
  const knownPaths = new Set(
    productionFiles.map((file) => relative(sourceRoot, file).replaceAll('\\', '/')),
  );
  const graph = new Map<string, string[]>();
  for (const file of productionFiles) {
    const origin = relative(sourceRoot, file).replaceAll('\\', '/');
    const dependencies: string[] = [];
    graph.set(origin, dependencies);
    const ast = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
    for (const node of ast.statements) {
      if (
        !(ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) ||
        !node.moduleSpecifier ||
        !ts.isStringLiteral(node.moduleSpecifier)
      )
        continue;
      const specifier = node.moduleSpecifier.text;
      const target = specifier.startsWith('@/')
        ? specifier.slice(2)
        : specifier.startsWith('.')
          ? relative(sourceRoot, resolve(dirname(file), specifier)).replaceAll('\\', '/')
          : specifier;
      const feature = origin.match(/^UIModules\/([^/]+)\//)?.[1];
      const targetFeature = target.match(/^UIModules\/([^/]+)(?:\/|$)/)?.[1];
      if (specifier.startsWith('@/') || specifier.startsWith('.')) {
        const resolved = [
          target,
          `${target}.ts`,
          `${target}.tsx`,
          `${target}/index.ts`,
          `${target}/index.tsx`,
        ].find((candidate) => knownPaths.has(candidate));
        if (resolved) dependencies.push(resolved);
        else if (!target.endsWith('.css'))
          violations.push(`${origin}: unresolved or incorrectly cased import ${specifier}`);
      }
      if (
        /\/(model|Models)\//.test(origin) &&
        /^(react|react-dom|react-router-dom|react-hook-form|lucide-react|cmdk|@radix-ui\/|@hookform\/|@tanstack\/react-query)/.test(
          target,
        )
      )
        violations.push(`${origin}: model depends on ${target}`);
      if (/^(UIModules|shared|core)\//.test(origin) && /^(infrastructure|app)\//.test(target))
        violations.push(`${origin}: outward dependency ${target}`);
      if (/\/(Models|Services)\//.test(origin) && /\/(Views|ViewModels|Components)\//.test(target))
        violations.push(`${origin}: inner layer depends on UI layer ${target}`);
      if (
        targetFeature &&
        targetFeature !== feature &&
        target.split('/').length > 2 &&
        !target.endsWith('/index')
      )
        violations.push(`${origin}: deep feature import ${target}`);
    }
  }
  const visited = new Set<string>();
  const visiting = new Set<string>();
  function visit(source: string, path: string[]) {
    if (visiting.has(source)) {
      violations.push(`Circular dependency: ${[...path, source].join(' -> ')}`);
      return;
    }
    if (visited.has(source)) return;
    visiting.add(source);
    for (const dependency of graph.get(source) ?? []) visit(dependency, [...path, source]);
    visiting.delete(source);
    visited.add(source);
  }
  for (const source of graph.keys()) visit(source, []);
  expect(violations).toEqual([]);
});
