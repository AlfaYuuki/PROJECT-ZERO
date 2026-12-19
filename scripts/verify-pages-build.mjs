import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';

const basePath = '/PROJECT-ZERO/';
const outputDirectory = resolve('dist');
const htmlPath = join(outputDirectory, 'index.html');
assert.ok(existsSync(htmlPath), 'Production build is missing dist/index.html');

const html = readFileSync(htmlPath, 'utf8');
assert.ok(!html.includes('/src/main.ts'), 'Production HTML still points to the TypeScript development entry point');

const references = [...html.matchAll(/\b(?:src|href)="([^"]+)"/g)]
  .map((match) => match[1])
  .filter((reference) => !/^(?:[a-z]+:|#)/i.test(reference));
assert.ok(references.length > 0, 'Production HTML contains no local built assets');

for (const reference of references) {
  assert.ok(reference.startsWith(basePath), `Local production URL must use ${basePath}: ${reference}`);
  const relativePath = decodeURIComponent(reference.slice(basePath.length).split(/[?#]/, 1)[0]);
  const filePath = resolve(outputDirectory, relativePath);
  assert.ok(filePath.startsWith(`${outputDirectory}${sep}`), `Asset escapes dist/: ${reference}`);
  assert.ok(existsSync(filePath), `Production HTML references a missing file: ${reference}`);
}

const glbPath = join(outputDirectory, 'assets', 'characters', 'alfa-yuuki.glb');
assert.ok(existsSync(glbPath), 'Production character GLB is missing from dist/assets');

console.log(`GitHub Pages output verified: ${references.length} local HTML asset(s), base ${basePath}, GLB present.`);
