'use strict';
// Vérifie la syntaxe des scripts inline avec le parseur acorn embarqué dans Node.
// Usage : node --expose-internals tests/lib/syntax-check.cjs <fichier.html | -pour stdin>

const fs = require('node:fs');
const acorn = require('internal/deps/acorn/acorn/dist/acorn');

const arg = process.argv[2];
if (!arg) {
  console.error('Usage : node --expose-internals syntax-check.cjs <fichier.html>');
  process.exit(2);
}
const html = arg === '-' ? fs.readFileSync(0, 'utf8') : fs.readFileSync(arg, 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match => match[1]);
const results = scripts.map((js, index) => {
  const isBoot = index === 0;
  const ecmaVersion = isBoot ? 5 : 2020;
  try {
    acorn.parse(js, { ecmaVersion, sourceType: 'script' });
    return { index, ok: true, ecmaVersion, octets: Buffer.byteLength(js, 'utf8') };
  } catch (error) {
    return { index, ok: false, ecmaVersion, octets: Buffer.byteLength(js, 'utf8'), erreur: error.message };
  }
});
process.stdout.write(JSON.stringify(results));
