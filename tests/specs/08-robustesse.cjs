'use strict';
// 08 — Robustesse : données locales hostiles ou illisibles, minuteries, stockage indisponible.

const assert = require('node:assert/strict');
const { STORE_KEY, sleep } = require('../lib/app.cjs');

module.exports = {
  id: '08',
  title: 'Robustesse : données hostiles, minuteries, stockage',
  browser: true,
  async run(t, ctx, app) {
    await t('Données locales illisibles : écran d’ouverture, notice affichée, données conservées telles quelles', async () => {
      await app.freshSetup();
      const garbage = '{ceci n’est pas du JSON';
      await app.setStore(garbage);
      await app.reload();
      await app.waitFor("!!document.querySelector('#setupName')");
      assert.equal(await app.eval('__pompon.state.profile.name'), '');
      const notice = await app.eval("(() => { const el = document.querySelector('#localStorageNotice'); return { hidden: el.hidden, text: el.textContent }; })()");
      assert.equal(notice.hidden, false, 'Notice de stockage visible');
      assert.match(notice.text, /illisibles/);
      assert.equal(await app.rawStore(), garbage, 'Les données illisibles ne sont pas écrasées');
    });

    await t('Données locales hostiles : types, bornes, clés et collections corrigés au chargement', async () => {
      const hostile = {
        profile: { name: 12345, age: 99, section: 'xx', character: '<img src=x onerror=window.__xss=1>' },
        settings: {
          focus: 'yes', maxSessionMinutes: 7, masterVolume: 5, voiceVolume: -3, effectsVolume: 'x', musicVolume: 0.9,
          parentPin: 'abc', parentPinHash: { version: 9, salt: 'zz', digest: 'nope' }, childVoiceId: 42,
          adultVoiceId: 'v'.repeat(500), faith: 1, voiceEnabled: 'oui'
        },
        sessions: [
          null,
          'x',
          { date: '2026-01-01', skill: '<img src=x onerror=window.__xss=2>', correct: -5, attempts: 'beaucoup', stars: 99, durationSeconds: -2, step: 999, game: { evil: true } },
          { date: 42, skill: 'ok' }
        ],
        stars: { ps_couleurs: -5, 'evil key!': 3, gs_lettres: '2', x: {} },
        academyUnlocked: 999,
        stickers: ['a', 'a', 42, 'b'],
        mastery: { attention_find: { level: 999, successes: 5, champion: 'yes' }, bad: 'x', 'bad key!': { level: 2 } }
      };
      await app.setStore(hostile);
      await app.reload();
      await app.waitFor("!!document.querySelector('#setupName')");
      const state = await app.eval('JSON.parse(JSON.stringify(__pompon.state))');
      assert.deepEqual(state.profile, { name: '', age: 11, section: '', character: 'girl' });
      assert.equal(state.settings.focus, false);
      assert.equal(state.settings.maxSessionMinutes, 5);
      assert.equal(state.settings.masterVolume, 1);
      assert.equal(state.settings.voiceVolume, 0);
      assert.equal(state.settings.effectsVolume, 0.7);
      assert.equal(state.settings.musicVolume, 0.5);
      assert.equal(state.settings.parentPin, '');
      assert.equal(state.settings.parentPinHash, null);
      assert.equal(state.settings.childVoiceId, '');
      assert.equal(state.settings.adultVoiceId.length, 200);
      assert.equal(state.settings.faith, true);
      assert.equal(state.settings.voiceEnabled, true);
      assert.deepEqual(state.sessions, [{
        id: 'session-2', date: '2026-01-01', game: '', skill: '<img src=x onerror=window.__xss=2>',
        correct: 0, attempts: 0, hints: 0, assistedCorrect: 0, maxHelpLevel: 0, durationSeconds: 0, stars: 3, step: null
      }]);
      assert.deepEqual(state.stars, { ps_couleurs: 0, gs_lettres: 2 });
      assert.equal(state.academyUnlocked, 30);
      assert.deepEqual(state.stickers, ['a', 'b']);
      assert.deepEqual(state.mastery, { attention_find: { level: 20, successes: 1, champion: false } });
      assert.equal(await app.eval('window.__xss === undefined'), true, 'Aucun script injecté exécuté');
    });

    await t('Compétence hostile échappée dans l’espace parent (aucune balise interprétée)', async () => {
      const sanitized = await app.eval('JSON.parse(JSON.stringify(__pompon.state))');
      sanitized.profile = { name: 'Test', age: 6, section: 'gs', character: 'girl' };
      await app.setStore(sanitized);
      await app.reload();
      await app.waitFor("!!document.querySelector('.worlds.v5')");
      await app.openParentSpace();
      const view = await app.eval("(() => { const row = document.querySelector('.skills .skill-row b'); return { text: row ? row.textContent : null, imgs: document.querySelectorAll('#app img').length }; })()");
      assert.equal(view.text, '<img src=x onerror=window.__xss=2>', 'La compétence s’affiche comme texte littéral');
      assert.equal(view.imgs, 0, 'Aucune balise img injectée');
      assert.equal(await app.eval('window.__xss === undefined'), true, 'Aucun gestionnaire onerror exécuté');
    });

    await t('Minuterie de session : « Petite pause » à l’échéance, Continuer ramène à l’accueil sans session', async () => {
      const current = await app.eval('JSON.parse(JSON.stringify(__pompon.state))');
      current.settings.maxSessionMinutes = 3;
      current.sessions = [];
      await app.setStore(current);
      await app.reload();
      await app.waitFor("!!document.querySelector('.worlds.v5')");
      await app.eval("window.__savedTimeout = window.setTimeout; window.setTimeout = (fn, ms, ...rest) => window.__nativeSetTimeout(fn, ms > 5000 ? 450 : ms, ...rest); true");
      try {
        await app.eval("__pompon.startGame('gs_calcule'); true");
        await app.waitFor("!!document.querySelector('.modal') && /Petite pause/.test(document.querySelector('.modal').innerText)", { timeout: 5000 });
        const modal = await app.text('.modal');
        assert.match(modal, /Le temps choisi par ton parent est terminé/);
        assert.equal(await app.eval("document.querySelector('.modal-card').getAttribute('role')"), 'dialog');
        assert.equal((await app.activeElement()).text, 'Continuer');
        await app.click('.modal button');
        await app.waitFor("__pompon.screen === 'home' && !!document.querySelector('.worlds.v5') && !document.querySelector('.modal')");
        assert.equal(await app.eval('__pompon.state.sessions.length'), 0, 'Aucune session pour une partie interrompue par la pause');
      } finally {
        await app.eval('if (window.__savedTimeout) window.setTimeout = window.__savedTimeout; true');
      }
    });

    await t('Minuterie de session annulée quand l’enfant quitte le jeu avant l’échéance', async () => {
      await app.eval("window.__savedTimeout = window.setTimeout; window.setTimeout = (fn, ms, ...rest) => window.__nativeSetTimeout(fn, ms > 5000 ? 450 : ms, ...rest); true");
      try {
        await app.eval("__pompon.startGame('gs_calcule'); true");
        await app.waitFor("__pompon.screen === 'game' && !!__pompon.game");
        await app.eval("__pompon.go('home'); true");
        await app.waitFor("__pompon.screen === 'home'");
        await sleep(750);
        assert.equal(await app.eval("!!document.querySelector('.modal')"), false, 'Aucune modale de pause après avoir quitté le jeu');
        assert.equal(await app.eval('__pompon.screen'), 'home');
      } finally {
        await app.eval('if (window.__savedTimeout) window.setTimeout = window.__savedTimeout; true');
      }
    });

    await t('Stockage saturé à l’écriture : l’application reste utilisable et affiche la notice', async () => {
      const storedBefore = (await app.store()).settings.masterVolume;
      assert.equal(storedBefore, 1);
      await app.eval("window.__origSetItem = Storage.prototype.setItem; Storage.prototype.setItem = function () { throw new DOMException('Quota dépassé', 'QuotaExceededError'); }; true");
      try {
        await app.click('#audioBtn');
        const notice = await app.eval("(() => { const el = document.querySelector('#localStorageNotice'); return { hidden: el.hidden, text: el.textContent }; })()");
        assert.equal(notice.hidden, false);
        assert.match(notice.text, /Enregistrement impossible/);
        assert.equal(await app.eval('__pompon.state.settings.masterVolume'), 0, 'Le réglage reste appliqué en mémoire');
        assert.equal(await app.eval("!!document.querySelector('.worlds.v5')"), true, 'L’accueil reste affiché');
        assert.equal((await app.store()).settings.masterVolume, storedBefore, 'Le stockage n’a pas été modifié');
      } finally {
        await app.eval("Storage.prototype.setItem = window.__origSetItem; true");
      }
      await app.click('#audioBtn');
      const after = await app.eval("(() => { const el = document.querySelector('#localStorageNotice'); return { hidden: el.hidden, text: el.textContent }; })()");
      assert.equal(after.hidden, true, 'La notice disparaît après un enregistrement réussi');
      assert.equal((await app.store()).settings.masterVolume, 0.9);
    });

    await t('Stockage indisponible à la lecture : l’application démarre, affiche la notice et continue en mode provisoire', async () => {
      const script = await app.addScript("Storage.prototype.getItem = function () { throw new DOMException('Accès refusé', 'SecurityError'); };");
      try {
        await app.reload();
        await app.waitFor("!!document.querySelector('#setupName')");
        const notice = await app.eval("(() => { const el = document.querySelector('#localStorageNotice'); return { hidden: el.hidden, text: el.textContent }; })()");
        assert.equal(notice.hidden, false);
        assert.match(notice.text, /Stockage local indisponible/);
        await app.fill('#setupName', 'Provisoire');
        await app.click('#setupGo');
        await app.waitFor("__pompon.screen === 'home' && !!document.querySelector('.worlds.v5')");
        const notice2 = await app.eval("(() => { const el = document.querySelector('#localStorageNotice'); return { hidden: el.hidden, text: el.textContent }; })()");
        assert.equal(notice2.hidden, false, 'La notice reste visible : la progression est provisoire');
      } finally {
        await app.removeScript(script);
        await app.reload();
        await app.waitFor("!!document.querySelector('.worlds.v5')");
      }
    });
  }
};
