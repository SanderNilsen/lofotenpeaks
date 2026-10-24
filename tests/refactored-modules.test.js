import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from '@babel/parser';
import traverseModule from '@babel/traverse';

const traverse = traverseModule.default;
const browserGlobals = new Set(['window', 'document', 'console', 'File', 'URL', 'FormData', 'fetch']);
const modules = [
  'src/features/admin/AdminPage.jsx',
  'src/features/admin/AdminPlanningFields.jsx',
  'src/features/admin/adminForms.js',
  'src/features/admin/adminStyles.js',
  'src/features/auth/ProfileDashboard.jsx',
  'src/features/auth/ProfileIdentityHeader.jsx',
  'src/features/auth/profileForms.js',
  'src/features/auth/profileStyles.js',
];

for (const file of modules) {
  test(`${file} has no undefined references after extraction`, () => {
    const ast = parse(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'), {
      sourceType: 'module', plugins: ['jsx'],
    });
    const missing = new Set();
    traverse(ast, {
      ReferencedIdentifier(path) {
        const name = path.node.name;
        if (!path.scope.hasBinding(name) && !browserGlobals.has(name)) missing.add(name);
      },
    });
    assert.deepEqual([...missing], [], `Undefined references in ${file}: ${[...missing].join(', ')}`);
  });
}
