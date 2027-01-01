'use strict';
// Injecte l'index texte → fichier audio et les durées compactes dans le HTML.
// Les durées sont stockées en centièmes de seconde, dans l'ordre d'apparition des identifiants
// dans AUDIO_VOICE_INDEX : le HTML reste léger et AUDIO_DURATION_INDEX est reconstruit au démarrage.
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
const order = [];
const seen = new Set();
for (const id of Object.values(index)) {
  if (!seen.has(id)) { seen.add(id); order.push(id); }
}
if (order.length !== Object.keys(durations).length) throw new Error('Durées orphelines dans le manifeste audio');
const packed = order.map(id => Math.round(durations[id] * 100)).join(',');
const durationDeclaration = 'const AUDIO_DURATION_PACKED = "' + packed + '";\n' +
  'const AUDIO_DURATION_INDEX = (()=>{const out={},ids=Object.values(AUDIO_VOICE_INDEX),parts=AUDIO_DURATION_PACKED.split(",");let i=0;for(const id of ids){if(!(id in out))out[id]=Number(parts[i++]||0)/100;}return out;})();';
const html = fs.readFileSync(target, 'utf8');
const start = html.indexOf('const AUDIO_VOICE_INDEX = ');
if (start < 0) throw new Error('AUDIO_VOICE_INDEX introuvable dans ' + target);
const end = html.indexOf('\n', start);
if (end < 0) throw new Error('Fin de ligne AUDIO_VOICE_INDEX introuvable');
const voiceLine = 'const AUDIO_VOICE_INDEX = ' + JSON.stringify(index) + ';';
const afterVoice = html.slice(end);
const anchor = '\nfunction voiceOptions(){';
const voiceOptionsAt = afterVoice.indexOf(anchor);
if (voiceOptionsAt < 0) throw new Error('Ancre voiceOptions introuvable dans ' + target);
const rest = afterVoice.slice(voiceOptionsAt);
const out = html.slice(0, start) + voiceLine + '\n' + durationDeclaration + rest;
fs.writeFileSync(target, out, 'utf8');
console.log('AUDIO_INDEX', Object.keys(index).length, 'entrées;', order.length, 'durées compactes;', out.length, 'caractères;', target);
