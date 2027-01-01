'use strict';
// Injecte les index texte → fichier audio et fichier → durée dans le HTML à partir du corpus généré.
// Usage : node tools/inject-audio-index.cjs [chemin/index.html]
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const target = process.argv[2] ? path.resolve(process.argv[2]) : path.join(root, 'docs', 'index.html');
const corpus = JSON.parse(fs.readFileSync(path.join(root, 'docs', 'audio', 'corpus.json'), 'utf8'));
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'docs', 'audio', 'audio-build-manifest.json'), 'utf8'));
const durations = Object.create(null);
for (const clip of manifest.clips) {
  if (typeof clip.durationSec !== 'number' || !Number.isFinite(clip.durationSec) || clip.durationSec <= 0) throw new Error('Durée audio invalide : ' + clip.id);
  durations[clip.id] = clip.durationSec;
}
const index = Object.create(null);
for (const entry of corpus) {
  const key = entry.role + '\0' + entry.text;
  if (index[key] && index[key] !== entry.id) throw new Error('Index audio ambigu : ' + key);
  if (!(entry.id in durations)) throw new Error('Durée absente pour ' + entry.id);
  index[key] = entry.id;
}
const html = fs.readFileSync(target, 'utf8');
const start = html.indexOf('const AUDIO_VOICE_INDEX = ');
if (start < 0) throw new Error('AUDIO_VOICE_INDEX introuvable dans ' + target);
const end = html.indexOf('\n', start);
if (end < 0) throw new Error('Fin de ligne AUDIO_VOICE_INDEX introuvable');
const voiceLine = 'const AUDIO_VOICE_INDEX = ' + JSON.stringify(index) + ';';
const durationLine = 'const AUDIO_DURATION_INDEX = ' + JSON.stringify(durations) + ';';
let rest = html.slice(end);
if (rest.startsWith('\nconst AUDIO_DURATION_INDEX = ')) {
  const durationEnd = rest.indexOf('\n', 1);
  rest = '\n' + durationLine + rest.slice(durationEnd);
} else {
  rest = '\n' + durationLine + rest;
}
const out = html.slice(0, start) + voiceLine + rest;
fs.writeFileSync(target, out, 'utf8');
console.log('AUDIO_INDEX', Object.keys(index).length, 'entrées;', Object.keys(durations).length, 'durées;', out.length, 'caractères;', target);
