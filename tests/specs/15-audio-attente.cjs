'use strict';
// 15 — Audio : les transitions attendent la fin de la parole et la victoire dit « Bravo ! Tu as gagné ! ».

const assert = require('node:assert/strict');
const { sleep } = require('../lib/app.cjs');

const STUB_AUDIO = `(() => {
  window.__said = [];
  const reverse = Object.fromEntries(Object.entries(__pompon.data.AUDIO_VOICE_INDEX).map(([k, v]) => [v, k.split(String.fromCharCode(0))[1]]));
  window.Audio = function (path) {
    this.path = path;
    this.play = () => {
      const id = path.split('/').pop().replace('.mp3', '');
      if (reverse[id]) window.__said.push(reverse[id]);
      return Promise.resolve();
    };
    this.pause = () => {};
  };
})()`;

module.exports = {
  id: '15',
  title: 'Audio : attente de fin de parole et Bravo de victoire',
  browser: true,
  async run(t, ctx, app) {
    await t('Chaque fichier audio du corpus possède une durée connue et « Bravo ! Tu as gagné ! » est disponible', async () => {
      await app.freshSetup();
      await app.createProfile('Lou', 'gs');
      const info = JSON.parse(await app.eval(`JSON.stringify((() => {
        const ids = new Set(Object.values(__pompon.data.AUDIO_VOICE_INDEX));
        const durations = __pompon.data.AUDIO_DURATION_INDEX;
        return { count: Object.keys(durations).length, ids: ids.size, missing: [...ids].filter(id => !(Number(durations[id]) > 0)).length };
      })())`));
      assert.ok(info.ids > 4000);
      assert.equal(info.count, info.ids, 'Une durée par fichier audio');
      assert.equal(info.missing, 0, 'Aucune durée audio manquante');
      const bravo = await app.eval("__pompon.voiceParts('Bravo ! Tu as gagné !', 'child')");
      assert.equal(bravo.length, 1, 'Clip de victoire présent dans le catalogue');
      assert.match(bravo[0], /^v-[a-f0-9]{20}$/);
      const duration = await app.eval(`__pompon.data.AUDIO_DURATION_INDEX[${JSON.stringify(bravo[0])}]`);
      assert.ok(duration > 0.5 && duration < 5, 'Durée du Bravo valide : ' + duration);
    });

    await t('Une bonne réponse attend la fin du clip avant de passer à la manche suivante', async () => {
      await app.freshSetup();
      await app.createProfile('Lou', 'gs');
      await app.eval(STUB_AUDIO);
      await app.goSection();
      await app.selectDomainTab('maths');
      await app.openGame('gs_calcule');
      const info = JSON.parse(await app.eval(`JSON.stringify({
        correct: __pompon.game.data.correct,
        success: __pompon.game.data.success,
        id: __pompon.voiceParts(__pompon.game.data.success, 'child')[0]
      })`));
      assert.ok(info.id, 'Clip de réussite trouvé');
      // Durée artificielle de 4 s : le délai ordinaire (1,5 s × accélération) passerait avant la fin du clip.
      await app.eval(`__pompon.data.AUDIO_DURATION_INDEX[${JSON.stringify(info.id)}] = 4; true`);
      await app.eval(`document.querySelector('[data-pick="${info.correct}"]').click(); true`);
      assert.equal(await app.eval('__pompon.speechBusy'), true, 'La parole de réussite est en cours');
      // Observe en continu : la manche ne doit jamais avancer tant que la parole est en cours.
      const advance = JSON.parse(await app.eval(`new Promise(resolve => {
        const started = performance.now();
        const tick = () => {
          if (__pompon.game && __pompon.game.round >= 1) return resolve(JSON.stringify({ advanced: true, early: __pompon.speechBusy, round: __pompon.game.round }));
          if (performance.now() - started > 8500) return resolve(JSON.stringify({ advanced: false, busy: __pompon.speechBusy, round: __pompon.game && __pompon.game.round }));
          setTimeout(tick, 8);
        };
        tick();
      })`));
      assert.equal(advance.advanced, true, 'La manche suivante finit par s’ouvrir : ' + JSON.stringify(advance));
      assert.equal(advance.early, false, 'La manche n’a pas avancé pendant que la parole était encore en cours');
      assert.equal(advance.round, 1);
      assert.equal(await app.eval('__pompon.game.locked'), false, 'La manche suivante est prête');
    });

    await t('Fin de partie : « Bravo ! Tu as gagné ! » est dit avant l’apparition de la modale', async () => {
      await app.freshSetup();
      await app.createProfile('Lou', 'gs');
      await app.eval('__pompon.state.settings.focus = true; true');
      await app.eval(STUB_AUDIO);
      const bravoId = await app.eval("__pompon.voiceParts('Bravo ! Tu as gagné !', 'child')[0]");
      // Durée artificielle de 4,8 s : le minuteur accéléré laisse une fenêtre observable avant la modale.
      await app.eval(`__pompon.data.AUDIO_DURATION_INDEX[${JSON.stringify(bravoId)}] = 4.8; true`);
      await app.eval("__pompon.startGame('gs_calcule'); true");
      for (let i = 0; i < 3; i++) {
        await app.waitFor(`__pompon.screen === 'game' && __pompon.game && __pompon.game.type === 'gs_calcule' && __pompon.game.round === ${i} && !!__pompon.game.data && !__pompon.game.locked`, { timeout: 9000 });
        const correct = await app.eval('__pompon.game.data.correct');
        await app.click(`[data-pick="${correct}"]`);
        if (i < 2) await app.waitFor(`__pompon.game && __pompon.game.round === ${i + 1} && !!__pompon.game.data`, { timeout: 9000 });
      }
      await app.waitFor("__pompon.game && __pompon.game.finished === true && __pompon.speechBusy === true", { timeout: 9000 });
      const state = JSON.parse(await app.eval("JSON.stringify({ said: window.__said, modal: !!document.querySelector('.modal'), finished: __pompon.game.finished })"));
      assert.equal(state.finished, true);
      assert.ok(state.said.includes('Bravo ! Tu as gagné !'), 'Le jeu dit Bravo à la victoire : ' + JSON.stringify(state.said.slice(-5)));
      assert.equal(state.modal, false, 'La modale attend la fin du Bravo');
      await app.waitFor("!!document.querySelector('.modal .primary')", { timeout: 9000 });
      assert.match(await app.text('.modal'), /Bravo/);
      assert.deepEqual(await app.eval("[...document.querySelectorAll('.modal [data-modal-action]')].map(b => b.textContent.trim())"), ['Recommencer', 'Quitter']);
      await app.waitFor("window.__said.includes('Tu veux recommencer ou quitter ?')", { timeout: 9000 });
      await app.click('.modal [data-modal-action="1"]');
      await app.waitFor("!document.querySelector('.modal')");
    });
  }
};
