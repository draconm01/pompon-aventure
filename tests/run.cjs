#!/usr/bin/env node
'use strict';
// Batterie de tests Pompon Aventure — aucune dépendance npm.
// Usage : node tests/run.cjs [--url <url|fichier>] [--only 03,05] [--headed] [--real-timers] [--no-report]

const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { CDP } = require('./lib/cdp.cjs');
const { App } = require('./lib/app.cjs');

const TESTS_DIR = __dirname;
const ROOT = path.resolve(TESTS_DIR, '..');
const PATHS = {
  html: path.join(ROOT, 'app', 'www', 'index.html'),
  docs: path.join(ROOT, 'docs', 'index.html'),
  android: path.join(ROOT, 'app', 'android', 'app', 'src', 'main', 'assets', 'public', 'index.html'),
  specs: path.join(TESTS_DIR, 'specs')
};

function parseArgs(argv) {
  const options = {
    url: null,
    only: null,
    headed: false,
    realTimers: false,
    report: true,
    reportDir: path.join(TESTS_DIR, 'rapports'),
    help: false
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--url') options.url = argv[++i];
    else if (arg.startsWith('--url=')) options.url = arg.slice(6);
    else if (arg === '--only') options.only = argv[++i];
    else if (arg.startsWith('--only=')) options.only = arg.slice(7);
    else if (arg === '--headed') options.headed = true;
    else if (arg === '--real-timers') options.realTimers = true;
    else if (arg === '--no-report') options.report = false;
    else if (arg === '--report') options.reportDir = argv[++i];
    else if (arg.startsWith('--report=')) options.reportDir = arg.slice(9);
    else if (arg === '--help' || arg === '-h') options.help = true;
    else throw new Error('Option inconnue : ' + arg);
  }
  return options;
}

function printHelp() {
  console.log([
    'Batterie de tests Pompon Aventure',
    '',
    'Usage : node tests/run.cjs [options]',
    '',
    '  --url <url|fichier>   Cible testée (défaut : app/www/index.html).',
    '                        Ex. : https://draconm01.github.io/pompon-aventure/',
    '  --only <ids>          Ne lancer que certaines specs (ex. --only 03,05).',
    '  --headed              Affiche une fenêtre Chrome au lieu du mode headless.',
    '  --real-timers         Désactive l’accélération des délais de jeu.',
    '  --no-report           N’écrit pas de rapport JSON/Markdown.',
    '  --report <dossier>    Dossier des rapports (défaut : tests/rapports).',
    '  --help                Affiche cette aide.'
  ].join('\n'));
}

function resolveTarget(options) {
  const raw = options.url;
  if (!raw) {
    return { isLocal: true, localFile: PATHS.html, label: 'app/www/index.html (fichier local)', fileUrl: pathToFileURL(PATHS.html).href, httpUrl: null };
  }
  if (/^https?:\/\//i.test(raw)) {
    let url;
    try { url = new URL(raw); } catch { throw new Error('URL invalide : ' + raw); }
    const requested = new URL(url.href);
    requested.searchParams.set('recette', String(Date.now()));
    return { isLocal: false, label: raw, fileUrl: null, httpUrl: requested.href, baseUrl: url.href };
  }
  const file = path.resolve(raw);
  if (!fs.existsSync(file)) throw new Error('Fichier introuvable : ' + file);
  return { isLocal: true, localFile: file, label: path.relative(ROOT, file) || file, fileUrl: pathToFileURL(file).href, httpUrl: null };
}

function slugify(value) {
  return String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '').toLowerCase().slice(0, 48) || 'test';
}

function formatError(error) {
  if (!error) return 'Erreur inconnue';
  const message = error.message || String(error);
  return message.split('\n').slice(0, 4).join('\n');
}

function mdEscape(value) {
  return String(value).replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) { printHelp(); return 0; }
  const target = resolveTarget(options);
  const capturesDir = path.join(options.reportDir, 'captures');
  const startedAll = Date.now();

  let targetHtml = null;
  let targetError = null;
  if (target.isLocal) {
    targetHtml = fs.readFileSync(target.localFile, 'utf8');
  } else {
    try {
      const response = await fetch(target.baseUrl, { cache: 'no-store' });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      targetHtml = await response.text();
    } catch (error) {
      targetError = 'Téléchargement de la cible impossible : ' + formatError(error);
    }
  }

  const only = options.only ? options.only.split(',').map(x => x.trim()).filter(Boolean) : null;
  const specFiles = fs.readdirSync(PATHS.specs).filter(file => file.endsWith('.cjs')).sort()
    .filter(file => !only || only.some(prefix => file.startsWith(prefix)));

  if (!specFiles.length) throw new Error('Aucune spec à exécuter' + (only ? ' pour --only ' + only.join(',') : ''));

  console.log('Pompon Aventure — batterie de tests');
  console.log('Cible : ' + target.label + (target.isLocal ? '' : ' (téléchargée : ' + (targetHtml ? targetHtml.length + ' caractères' : 'échec') + ')'));
  console.log('Node ' + process.version + ' • mode ' + (options.headed ? 'fenêtre visible' : 'headless') + ' • délais de jeu ' + (options.realTimers ? 'réels' : 'accélérés'));
  console.log('');

  const reports = [];
  let totalPass = 0;
  let totalFail = 0;

  for (const file of specFiles) {
    const spec = require(path.join(PATHS.specs, file));
    const specResult = { id: spec.id, titre: spec.title, fichier: file, tests: [], capture: null };
    reports.push(specResult);
    console.log('── ' + spec.id + ' · ' + spec.title + ' — ' + file);

    let cdp = null;
    let app = null;
    try {
      if (spec.browser) {
        cdp = await CDP.launch({ headed: options.headed });
        app = new App(cdp, {
          capturesDir,
          factor: options.realTimers ? 1 : 0.05,
          minDelay: options.realTimers ? 0 : 8,
          timerCap: options.realTimers ? 0 : 5000
        });
        await app.init();
        await app.setOffline(target.isLocal);
        await app.setTestHook(true);
        await app.open(target.httpUrl || target.fileUrl);
      }
    } catch (error) {
      specResult.tests.push({ nom: 'Lancement de la spec', statut: 'FAIL', ms: 0, erreur: formatError(error) });
      totalFail++;
      console.log('  FAIL Lancement de la spec\n       ' + formatError(error).replace(/\n/g, '\n       '));
      if (cdp) { try { await cdp.close(); } catch { /* ignore */ } }
      console.log('');
      continue;
    }

    const t = async (name, fn) => {
      const started = Date.now();
      try {
        await fn();
        specResult.tests.push({ nom: name, statut: 'PASS', ms: Date.now() - started });
        totalPass++;
        console.log('  PASS ' + name);
      } catch (error) {
        const ms = Date.now() - started;
        const message = formatError(error);
        specResult.tests.push({ nom: name, statut: 'FAIL', ms, erreur: message });
        totalFail++;
        console.log('  FAIL ' + name);
        console.log('       ' + message.replace(/\n/g, '\n       '));
        if (app && spec.browser) {
          try {
            const file = 'capture-' + spec.id + '-' + slugify(name) + '.png';
            specResult.capture = await app.screenshot(file);
          } catch { /* ignore */ }
        }
      }
    };

    const context = {
      root: ROOT,
      htmlPath: PATHS.html,
      docsPath: PATHS.docs,
      androidPath: PATHS.android,
      target: {
        isLocal: target.isLocal,
        label: target.label,
        baseUrl: target.baseUrl || null,
        httpUrl: target.httpUrl || null,
        fileUrl: target.fileUrl || null
      },
      targetHtml: () => {
        if (targetError) throw new Error(targetError);
        if (targetHtml === null) throw new Error('HTML de la cible indisponible');
        return targetHtml;
      }
    };

    try {
      await spec.run(t, context, app);
    } catch (error) {
      // Une spec ne devrait jamais laisser échapper d'erreur : on l'enregistre comme échec.
      specResult.tests.push({ nom: 'Exécution de la spec', statut: 'FAIL', ms: 0, erreur: formatError(error) });
      totalFail++;
      console.log('  FAIL Exécution de la spec\n       ' + formatError(error).replace(/\n/g, '\n       '));
    } finally {
      if (cdp) { try { await cdp.close(); } catch { /* ignore */ } }
    }
    console.log('');
  }

  const durationMs = Date.now() - startedAll;
  const total = totalPass + totalFail;
  console.log('Résultat : ' + (totalFail === 0 ? 'ALL PASS ' + totalPass : 'FAILED ' + totalFail + ' / ' + total));

  if (options.report) {
    fs.mkdirSync(options.reportDir, { recursive: true });
    const json = {
      generateLe: new Date().toISOString(),
      dureeMs: durationMs,
      cible: target.label,
      node: process.version,
      totaux: { pass: totalPass, fail: totalFail, total },
      specs: reports
    };
    const jsonFile = path.join(options.reportDir, 'rapport.json');
    fs.writeFileSync(jsonFile, JSON.stringify(json, null, 2) + '\n', 'utf8');

    const lines = [];
    lines.push('# Rapport de recette — Pompon Aventure');
    lines.push('');
    lines.push('- Date : ' + json.generateLe);
    lines.push('- Cible : ' + target.label);
    lines.push('- Résultat : **' + totalPass + ' / ' + total + ' tests réussis**' + (totalFail ? ' — **' + totalFail + ' échec(s)**' : ''));
    lines.push('- Durée : ' + (durationMs / 1000).toFixed(1) + ' s');
    lines.push('');
    for (const spec of reports) {
      const pass = spec.tests.filter(test => test.statut === 'PASS').length;
      lines.push('## ' + spec.id + ' · ' + spec.titre + ' — ' + pass + '/' + spec.tests.length);
      lines.push('');
      lines.push('| Statut | Test | Durée |');
      lines.push('|---|---|---|');
      for (const test of spec.tests) {
        lines.push('| ' + (test.statut === 'PASS' ? '✅' : '❌') + ' | ' + mdEscape(test.nom) + (test.erreur ? ' — ' + mdEscape(test.erreur) : '') + ' | ' + test.ms + ' ms |');
      }
      lines.push('');
    }
    fs.writeFileSync(path.join(options.reportDir, 'rapport.md'), lines.join('\n'), 'utf8');
    console.log('Rapports : ' + path.relative(ROOT, jsonFile) + ' et ' + path.relative(ROOT, path.join(options.reportDir, 'rapport.md')));
  }

  return totalFail === 0 ? 0 : 1;
}

main().then(code => { process.exitCode = code; }).catch(error => {
  console.error('Erreur fatale : ' + (error && error.stack || error));
  process.exitCode = 2;
});
