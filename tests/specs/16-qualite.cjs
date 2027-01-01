'use strict';
// 16 — Qualité : poids maîtrisé, modale de résultat Recommencer / Quitter, voix de proposition.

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
  id: '16',
  title: 'Qualité : poids, modale Recommencer / Quitter et voix de proposition',
  browser: true,
  async run(t, ctx, app) {
    const finishGs = async () => {
      for (let i = 0; i < 3; i++) {
        await app.waitFor(`__pompon.game && __pompon.game.type === 'gs_calcule' && __pompon.game.round === ${i} && !!__pompon.game.data && !__pompon.game.locked`, { timeout: 9000 });
        const correct = await app.eval('__pompon.game.data.correct');
        await app.click(`[data-pick="${correct}"]`);
        if (i < 2) await app.waitFor(`__pompon.game && __pompon.game.round === ${i + 1} && !!__pompon.game.data`, { timeout: 9000 });
      }
      await app.waitFor("!!document.querySelector('.modal [data-modal-action=\"0\"]')", { timeout: 9000 });
    };

    await t('Poids maîtrisé et fondations de design system : durées compactes, tokens CSS, mouvement réduit, ARIA', async () => {
      const html = ctx.targetHtml();
      const bytes = Buffer.byteLength(html, 'utf8');
      assert.ok(bytes < 680000, 'HTML compact attendu (< 680 Ko) : ' + bytes);
      assert.match(html, /const AUDIO_DURATION_PACKED = "/);
      assert.doesNotMatch(html, /const AUDIO_DURATION_INDEX = \{"/, 'Pas de gros objet JSON de durées dans le HTML');
      assert.match(html, /--focus-ring:#1f5fbf/);
      assert.match(html, /--ease-out:cubic-bezier/);
      assert.match(html, /@media\(prefers-reduced-motion:no-preference\)\{\.modal-card\{animation:pomponModalIn/);
      assert.match(html, /@media\(prefers-reduced-motion:reduce\)\{/);
      assert.match(html, /aria-atomic="true"/);
      assert.match(html, /aria-describedby="resultModalBody"/);
    });

    await t('Fin de partie : « Recommencer » et « Quitter » s’affichent, sont annoncés et la proposition est dite', async () => {
      await app.freshSetup();
      await app.createProfile('Lou', 'gs');
      await app.eval('__pompon.state.settings.focus = true; true');
      await app.eval(STUB_AUDIO);
      await app.setViewport(360, 800);
      await app.eval("__pompon.startGame('gs_calcule'); true");
      await finishGs();
      await app.waitFor("window.__said.includes('Tu veux recommencer ou quitter ?')", { timeout: 9000 });
      const modal = JSON.parse(await app.eval(`JSON.stringify({
        actions: [...document.querySelectorAll('.modal [data-modal-action]')].map(b => b.textContent.trim()),
        active: (document.activeElement && document.activeElement.textContent || '').trim(),
        described: (document.getElementById(document.querySelector('.modal .modal-card').getAttribute('aria-describedby')) || {}).textContent || '',
        title: document.getElementById('resultModalTitle').textContent,
        said: window.__said.slice()
      })`));
      assert.deepEqual(modal.actions, ['Recommencer', 'Quitter']);
      assert.equal(modal.active, 'Recommencer', 'Focus initial sur Recommencer');
      assert.match(modal.title, /Bravo/);
      assert.ok(modal.described.length > 10, 'Description de la modale reliée');
      assert.ok(modal.said.includes('Bravo ! Tu as gagné !'), 'Bravo dit avant la modale');
      assert.ok(modal.said.includes('Tu veux recommencer ou quitter ?'), 'Proposition dite à la fin');
      assert.deepEqual(await app.unnamedButtons(), [], 'Boutons nommés dans la modale');
      await app.assertNoOverflow('modale de résultat 360 × 800');
      const before = await app.eval('__pompon.state.sessions.length');
      await app.click('.modal [data-modal-action="0"]');
      await app.waitFor("!document.querySelector('.modal') && __pompon.screen === 'game' && __pompon.game && __pompon.game.type === 'gs_calcule' && __pompon.game.round === 0 && !__pompon.game.finished && !!__pompon.game.data", { timeout: 9000 });
      assert.equal(await app.eval('__pompon.state.sessions.length'), before, 'Recommencer n’enregistre pas de session supplémentaire');
      await sleep(40);
    });

    await t('Quitter ramène au parcours ; Échap quitte aussi sans relancer le jeu', async () => {
      // La partie relancée par « Recommencer » est en cours.
      await finishGs();
      await app.click('.modal [data-modal-action="1"]');
      await app.waitFor("!document.querySelector('.modal') && __pompon.screen === 'section' && !!document.querySelector('.section-activity')");
      assert.equal(await app.eval('__pompon.sectionView'), 'maths');
      const sessions = await app.eval('__pompon.state.sessions.length');
      assert.equal(sessions, 2);

      await app.eval("__pompon.startGame('gs_calcule'); true");
      await finishGs();
      await app.pressEscape();
      await app.waitFor("!document.querySelector('.modal') && __pompon.screen === 'section' && !!document.querySelector('.section-activity')");
      assert.equal(await app.eval('__pompon.sectionView'), 'maths', 'Échap quitte vers le parcours');
      assert.equal(await app.eval('__pompon.state.sessions.length'), 3);
      await app.setViewport(390, 844);
    });
  }
};
