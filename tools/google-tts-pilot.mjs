#!/usr/bin/env node
// Pilote de pré-génération vocale avec Google Cloud Text-to-Speech.
// Node 18+ (fetch natif), aucune dépendance npm.
//
// Usage :
//   node tools/google-tts-pilot.mjs --dry-run
//   set GOOGLE_TTS_API_KEY=...   (PowerShell : $env:GOOGLE_TTS_API_KEY="...")
//   node tools/google-tts-pilot.mjs --out=voice-pilot --voice=fr-FR-Chirp3-HD-Zephyr
//
// La clé reste dans l'environnement du poste : ne jamais la mettre dans le HTML,
// dans le dépôt ou dans une application cliente. Le pilote n'est pas appelé au runtime.

import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ENDPOINT = 'https://texttospeech.googleapis.com/v1/text:synthesize';
const args = Object.fromEntries(
  process.argv.slice(2).map(a => {
    const m = a.match(/^--([^=]+)(?:=(.*))?$/);
    return m ? [m[1], m[2] === undefined ? true : m[2]] : [a, true];
  })
);
const dryRun = args['dry-run'] === true;
const force = args.force === true;
const voice = String(args.voice || 'fr-FR-Chirp3-HD-Zephyr');
const languageCode = 'fr-FR';
const speakingRate = args.rate ? Number(args.rate) : 0.92;
const outDir = path.resolve(process.cwd(), String(args.out || 'voice-pilot'));
const textsUrl = new URL('./voice-pilot-texts.json', import.meta.url);
const items = JSON.parse(await fs.readFile(textsUrl, 'utf8'));

const totalChars = items.reduce((n, it) => n + [...it.text].length, 0);
if (dryRun) {
  console.log(`Pilote Google TTS — ${items.length} phrases, ${totalChars} caractères`);
  console.log(`Voix : ${voice} (${languageCode}), débit ${speakingRate}`);
  for (const it of items) console.log(`- ${it.id} (${[...it.text].length} car.) : ${it.text}`);
  console.log('Mode dry-run : aucune requête réseau, aucune clé requise.');
  process.exit(0);
}

const key = process.env.GOOGLE_TTS_API_KEY;
if (!key) {
  console.error('Variable GOOGLE_TTS_API_KEY absente. Utilise --dry-run pour vérifier les textes.');
  console.error('Ne mets jamais cette clé dans le HTML ou dans le dépôt.');
  process.exit(2);
}

await fs.mkdir(outDir, { recursive: true });
const manifestPath = path.join(outDir, 'manifest.json');
let manifest = { voice, languageCode, audioEncoding: 'MP3', speakingRate, generatedAt: null, items: [] };
try { manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8')); } catch {}
manifest.voice = voice;
manifest.languageCode = languageCode;
manifest.audioEncoding = 'MP3';
manifest.speakingRate = speakingRate;
manifest.generatedAt = new Date().toISOString();

const results = [];
for (const [index, item] of items.entries()) {
  const file = `${String(index + 1).padStart(2, '0')}-${item.id}.mp3`;
  const target = path.join(outDir, file);
  const digest = crypto.createHash('sha256').update(`${voice}|${speakingRate}|${item.text}`).digest('hex').slice(0, 16);
  const existing = manifest.items.find(x => x.id === item.id);
  if (!force && existing && existing.digest === digest && existing.file === file) {
    try { await fs.access(target); results.push({ ...existing, cached: true }); continue; } catch {}
  }
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key },
    body: JSON.stringify({
      input: { text: item.text },
      voice: { languageCode, name: voice },
      audioConfig: { audioEncoding: 'MP3', speakingRate, pitch: 0 }
    })
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.audioContent) {
    console.error(`Échec pour ${item.id} : HTTP ${res.status} ${body.error?.message || ''}`);
    process.exitCode = 1;
    break;
  }
  const audio = Buffer.from(body.audioContent, 'base64');
  if (!audio.length) { console.error(`Audio vide pour ${item.id}`); process.exitCode = 1; break; }
  await fs.writeFile(target, audio);
  const entry = { id: item.id, text: item.text, file, bytes: audio.length, chars: [...item.text].length, digest };
  results.push(entry);
  manifest.items = [...manifest.items.filter(x => x.id !== item.id), entry];
  console.log(`OK ${file} (${audio.length} octets)`);
}
manifest.items.sort((a, b) => items.findIndex(i => i.id === a.id) - items.findIndex(i => i.id === b.id));
await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
if (!process.exitCode) {
  const fresh = results.filter(r => !r.cached).length;
  console.log(`Terminé : ${results.length} phrases (${fresh} générées, ${results.length - fresh} en cache) dans ${outDir}`);
  console.log('Vérifie l’écoute sur téléphone, puis seulement ensuite intègre les fichiers dans le HTML.');
}
