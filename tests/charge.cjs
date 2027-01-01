'use strict';
// Test de charge local, sans dépendance npm : lance des parties complètes en rafale,
// mesure le temps de chargement, le débit et l'empreinte mémoire (heap V8).
// Usage : node tests/charge.cjs [nbPartiesSansVoix=20] [nbPartiesAvecVoix=5]

const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { CDP } = require('./lib/cdp.cjs');
const { App } = require('./lib/app.cjs');

const ROOT = path.resolve(__dirname, '..');
const NO_VOICE_GAMES = Number(process.argv[2] || 20);
const VOICE_GAMES = Number(process.argv[3] || 5);

async function main() {
  const cdp = await CDP.launch({ headless: true });
  const app = new App(cdp, { factor: 0.05, minDelay: 8, timerCap: 5000 });
  await app.init();
  try {
    await app.setOffline(true);
    await app.setTestHook(true);
    const target = pathToFileURL(path.join(ROOT, 'app', 'www', 'index.html')).href;
    const loadStart = process.hrtime.bigint();
    await app.open(target);
    const loadMs = Number(process.hrtime.bigint() - loadStart) / 1e6;
    const nav = JSON.parse(await app.eval(`JSON.stringify((() => {
      const entries = performance.getEntriesByType('navigation');
      const n = entries && entries[0];
      return n ? { domContentLoadedMs: Math.round(n.domContentLoadedEventEnd), loadMs: Math.round(n.loadEventEnd), transferBytes: n.transferSize || 0 } : null;
    })())`));
    const htmlBytes = fs.statSync(path.join(ROOT, 'app', 'www', 'index.html')).size;
    const initialDom = await app.eval('document.querySelectorAll("*").length');

    await app.freshSetup();
    await app.createProfile('Charge QA', 'gs');
    await cdp.send('HeapProfiler.collectGarbage').catch(() => {});
    const heapBefore = await cdp.send('Runtime.getHeapUsage');

    const runBatch = async (count, voiceEnabled) => {
      await app.eval(`__pompon.state.settings.focus = true; __pompon.state.settings.voiceEnabled = ${voiceEnabled ? 'true' : 'false'}; __pompon.go('home'); true`);
      const sessionsBefore = await app.eval('__pompon.state.sessions.length');
      const started = Date.now();
      for (let g = 0; g < count; g++) {
        await app.eval("__pompon.startGame('gs_calcule'); true");
        for (let i = 0; i < 3; i++) {
          await app.waitFor(`__pompon.game && __pompon.game.type === 'gs_calcule' && __pompon.game.round === ${i} && !!__pompon.game.data && !__pompon.game.locked`, { timeout: 9000, interval: 5 });
          const correct = await app.eval('__pompon.game.data.correct');
          await app.click(`[data-pick="${correct}"]`);
          if (i < 2) await app.waitFor(`__pompon.game && __pompon.game.round === ${i + 1} && !!__pompon.game.data`, { timeout: 9000, interval: 5 });
        }
        await app.waitFor("!!document.querySelector('.modal [data-modal-action=\"1\"]')", { timeout: 9000, interval: 5 });
        await app.click('.modal [data-modal-action="1"]');
        await app.waitFor("!document.querySelector('.modal') && __pompon.screen === 'section'", { timeout: 5000, interval: 5 });
      }
      const elapsedMs = Date.now() - started;
      const sessionsAfter = await app.eval('__pompon.state.sessions.length');
      return { games: count, rounds: count * 3, voiceEnabled, elapsedMs, roundsPerSecond: Number(((count * 3) / (elapsedMs / 1000)).toFixed(1)), sessionsAdded: sessionsAfter - sessionsBefore };
    };

    const withoutVoice = await runBatch(NO_VOICE_GAMES, false);
    const withVoice = await runBatch(VOICE_GAMES, true);

    await cdp.send('HeapProfiler.collectGarbage').catch(() => {});
    const heapAfter = await cdp.send('Runtime.getHeapUsage');
    const storageBytes = await app.eval("(localStorage.getItem('pompon-aventure-v4-demo') || '').length");
    const report = {
      date: new Date().toISOString(),
      target: 'app/www/index.html',
      loadMs: Math.round(loadMs),
      navigation: nav,
      htmlBytes,
      initialDomNodes: initialDom,
      batches: { withoutVoice, withVoice },
      heap: {
        before: heapBefore,
        after: heapAfter,
        deltaUsedBytes: (heapAfter.usedSize || 0) - (heapBefore.usedSize || 0)
      },
      localStorageChars: storageBytes,
      issues: app.issues.slice()
    };
    const outDir = path.join(ROOT, 'tests', 'rapports');
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, 'charge.json'), JSON.stringify(report, null, 2) + '\n');
    console.log(JSON.stringify(report, null, 2));
    if (app.issues.length) process.exitCode = 1;
  } finally {
    await cdp.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
