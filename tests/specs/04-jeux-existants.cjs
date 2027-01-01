'use strict';
// 04 — Non-régression des univers existants : Clairière, Musique, Cahier, Académie.

const assert = require('node:assert/strict');
const { sleep } = require('../lib/app.cjs');

module.exports = {
  id: '04',
  title: 'Univers existants : Clairière, Musique, Cahier, Académie',
  browser: true,
  async run(t, ctx, app) {
    await t('Clairière : 19 activités, jeu existant accessible, Retour fonctionnel', async () => {
      await app.freshSetup();
      await app.createProfile('Lou', 'ms');
      await app.click('[data-world=clairiere]');
      await app.waitFor("__pompon.screen === 'clairiere' && document.querySelectorAll('.activity').length === 19");
      await app.click('[data-game=attention_find]');
      await app.waitFor("__pompon.screen === 'game' && !!__pompon.game && !!__pompon.game.data && document.querySelectorAll('[data-af]').length > 0");
      await app.backFromGame('clairiere');
      assert.equal(await app.eval("document.querySelectorAll('.activity').length"), 19);
    });

    await t('Jeu existant « Trouve-moi » (attention_find) joué en entier : session enregistrée', async () => {
      const before = await app.eval('__pompon.state.sessions.length');
      await app.openGame('attention_find');
      for (let guard = 0; guard < 10; guard++) {
        await app.waitFor("!!document.querySelector('.modal') || (__pompon.screen === 'game' && !!__pompon.game && !__pompon.game.locked && !!__pompon.game.data && document.querySelectorAll('[data-af]').length > 0)");
        if (await app.eval("!!document.querySelector('.modal')")) break;
        const indexes = await app.eval("(() => { const d = __pompon.game.data; return d.items.map((x, i) => x === d.target ? i : -1).filter(i => i >= 0); })()");
        assert.equal(indexes.length, 2, 'Deux cibles à trouver');
        for (const index of indexes) {
          const clicked = await app.eval(`(() => { const b = document.querySelector('[data-af="${index}"]'); if (!b || b.disabled) return false; b.click(); return true; })()`);
          assert.equal(clicked, true, 'Cible cliquable');
          await sleep(45);
        }
        await sleep(60);
      }
      await app.waitFor("!!document.querySelector('.modal')", { timeout: 9000 });
      const modal = await app.text('.modal');
      assert.match(modal, /Bravo/);
      assert.match(modal, /Séance enregistrée/);
      assert.equal(await app.eval('__pompon.state.sessions.length'), before + 1);
      const last = await app.eval('__pompon.state.sessions[__pompon.state.sessions.length - 1]');
      assert.equal(last.game, 'attention_find');
      assert.equal(last.correct, 6, '3 manches × 2 cibles trouvées au niveau 1');
      assert.equal(last.attempts, 6);
      assert.equal(last.stars, 3, 'Aucune erreur : 3 étoiles');
      await app.click('.modal [data-modal-action="1"]');
      await app.waitFor("__pompon.screen === 'clairiere'");
    });

    await t('Musique : 7 touches de piano, Retour vers l’Atelier', async () => {
      await app.goHome();
      await app.click('[data-world=musicworld]');
      await app.waitFor("__pompon.screen === 'musicworld'");
      await app.click('[data-game=music]');
      await app.waitFor("__pompon.screen === 'game' && document.querySelectorAll('.key').length === 7");
      await app.backFromGame('musicworld');
    });

    await t('Cahier : 13 étapes, jeux de sons accessibles, Retour vers cahier_sons', async () => {
      await app.goHome();
      await app.click('[data-world=cahier]');
      await app.waitFor("__pompon.screen === 'cahier'");
      await app.click('[data-chapter=sons]');
      await app.waitFor("__pompon.screen === 'cahier_sons' && document.querySelectorAll('.learning-step').length === 13");
      await app.click('[data-game=first_sound]');
      await app.waitFor("__pompon.screen === 'game' && !!__pompon.game && !!__pompon.game.data && document.querySelectorAll('[data-word]').length >= 2");
      await app.backFromGame('cahier_sons');
      await app.click('[data-game=atelier_mots]');
      await app.waitFor("__pompon.screen === 'game' && __pompon.game && __pompon.game.type === 'atelier_mots' && !!__pompon.game.data");
      await app.backFromGame('cahier_sons');
    });

    await t('Académie : 30 étapes, étape 1 accessible, Retour vers Académie', async () => {
      await app.goHome();
      await app.click('[data-world=academy]');
      await app.waitFor("__pompon.screen === 'academy' && document.querySelectorAll('[data-step]').length === 30");
      await app.click('[data-step="1"]');
      await app.waitFor("__pompon.screen === 'game' && !!__pompon.game && !!__pompon.game.data");
      assert.equal(await app.eval('__pompon.game.step'), 1);
      await app.backFromGame('academy');
    });

    await t('Mission du jour : écran accessible depuis l’accueil', async () => {
      await app.goHome();
      await app.click('#dailyMission');
      await app.waitFor("__pompon.screen === 'mission'");
      const missionGames = await app.eval("[...document.querySelectorAll('[data-mission-game]')].map(b => b.dataset.missionGame)");
      assert.ok(missionGames.length >= 3, 'Activités de mission attendues');
      await app.goHome();
    });
  }
};
