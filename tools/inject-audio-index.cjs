'use strict';
// Injecte l'index texte → fichier audio dans le HTML à partir du corpus généré.
// Usage : node tools/inject-audio-index.cjs [chemin/index.html]
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const target = process.argv[2] ? path.resolve(process.argv[2]) : path.join(root, 'docs', 'index.html');
const corpus = JSON.parse(fs.readFileSync(path.join(root, 'docs', 'audio', 'corpus.json'), 'utf8'));
const index = Object.create(null);
for (const entry of corpus) {
  const key = entry.role + '\0' + entry.text;
  if (index[key] && index[key] !== entry.id) throw new Error('Index audio ambigu : ' + key);
  index[key] = entry.id;
}
const html = fs.readFileSync(target, 'utf8');
const start = html.indexOf('const AUDIO_VOICE_INDEX = ');
if (start < 0) throw new Error('AUDIO_VOICE_INDEX introuvable dans ' + target);
const end = html.indexOf('\n', start);
if (end < 0) throw new Error('Fin de ligne AUDIO_VOICE_INDEX introuvable');
const line = 'const AUDIO_VOICE_INDEX = ' + JSON.stringify(index) + ';';
const out = html.slice(0, start) + line + html.slice(end);
fs.writeFileSync(target, out, 'utf8');
console.log('AUDIO_INDEX', Object.keys(index).length, 'entrées;', out.length, 'caractères;', target);
