'use strict';
// 06 — Responsive : matrice de 6 tailles, grille des univers, cibles tactiles.

const assert = require('node:assert/strict');
const { sleep } = require('../lib/app.cjs');

const VIEWPORTS = [[320, 640], [360, 800], [390, 844], [768, 1024], [1024, 600], [1280, 800]];
const DOMAINS = ['maths', 'langage', 'logique', 'decouverte'];
const DOMAIN_COUNTS = { maths: 11, langage: 10, logique: 8, decouverte: 8 };

module.exports = {
  id: '06',
  title: 'Responsive : 6 tailles d’écran, grille, cibles tactiles',
  browser: true,
  async run(t, ctx, app) {
    await t('Matrice 6 tailles × (ouverture, accueil, parcours, 37 activités) : aucun débordement horizontal', async () => {
      for (const [width, height] of VIEWPORTS) {
        await app.setViewport(width, height);
        await app.freshSetup();
        await app.assertNoOverflow('ouverture ' + width + 'x' + height);
        const choices = await app.eval("[...document.querySelectorAll('[data-section-choice]')].map(b => { const r = b.getBoundingClientRect(); return { id: b.dataset.sectionChoice, x: Math.round(r.x), w: Math.round(r.width), h: Math.round(r.height) }; })");
        assert.equal(choices.length, 8);
        for (const choice of choices) {
          assert.ok(choice.w >= 60 && choice.h >= 88, 'Choix de classe trop petit ' + width + 'x' + height + ' : ' + JSON.stringify(choice));
          assert.ok(choice.x >= 0 && choice.x + choice.w <= width + 1, 'Choix de classe hors écran ' + JSON.stringify(choice));
        }
        await app.createProfile('Test' + width, 'cm2');
        await app.assertNoOverflow('accueil ' + width + 'x' + height);
        const columns = await app.eval("getComputedStyle(document.querySelector('.worlds.v5')).gridTemplateColumns.split(' ').length");
        assert.equal(columns, width >= 900 ? 3 : width >= 600 ? 2 : 1, 'Colonnes de la grille ' + width);
        assert.equal(await app.eval("[...document.querySelectorAll('.world-card')].every(e => { const r = e.getBoundingClientRect(); return r.width >= 48 && r.height >= 48; })"), true, 'Cartes d’univers ≥ 48 px');
        await app.click('[data-world=section]');
        await app.waitFor("__pompon.screen === 'section' && !!document.querySelector('[data-domain-tab]')");
        await app.assertNoOverflow('défis ' + width + 'x' + height);
        assert.equal(await app.eval("[...document.querySelectorAll('.path-tab')].every(e => e.getBoundingClientRect().height >= 48)"), true, 'Onglets de domaine ≥ 48 px');
        for (const domain of DOMAINS) {
          await app.click('[data-domain-tab=' + domain + ']');
          await app.waitFor(`__pompon.sectionView === '${domain}'`);
          await sleep(50);
          await app.assertNoOverflow('parcours ' + domain + ' ' + width + 'x' + height);
          const ids = await app.eval("[...document.querySelectorAll('.section-activity')].map(b => b.dataset.game)");
          assert.equal(ids.length, DOMAIN_COUNTS[domain]);
          for (const id of ids) {
            await app.openGame(id);
            await app.assertNoOverflow('jeu ' + id + ' ' + width + 'x' + height);
            const counts = await app.eval("({ pick: document.querySelectorAll('[data-pick]').length, count: document.querySelectorAll('[data-count]').length, compare: document.querySelectorAll('[data-compare]').length, engine: __pompon.data.SECTION_GAMES[__pompon.game.type].engine })");
            assert.equal(counts[counts.engine], counts.engine === 'compare' ? counts.compare : counts.engine === 'count' ? counts.count : counts.pick, 'Boutons de réponse pour ' + id);
            assert.ok(counts.pick + counts.count + counts.compare >= 2, 'Au moins deux choix pour ' + id);
            const offscreen = await app.eval("[...document.querySelectorAll('[data-pick],[data-count],[data-compare],.calc-scene,.count-grid,.sequence,.letter-card')].filter(e => { const r = e.getBoundingClientRect(); return r.left < -1 || r.right > innerWidth + 1; }).map(e => e.className + ':' + Math.round(e.getBoundingClientRect().right))");
            assert.deepEqual(offscreen, [], 'Éléments hors écran pour ' + id + ' en ' + width + 'x' + height);
            await app.backFromGame('section');
          }
        }
      }
    });

    await t('Grille des univers : 3 colonnes (1024), 2 (768), 1 (390)', async () => {
      const columns = [];
      for (const [width, height] of [[1024, 768], [768, 1024], [390, 844]]) {
        await app.setViewport(width, height);
        await app.goHome();
        const info = await app.eval("({ iw: innerWidth, screen: __pompon.screen, cols: getComputedStyle(document.querySelector('.worlds.v5')).gridTemplateColumns, disp: getComputedStyle(document.querySelector('.worlds.v5')).display })");
        assert.equal(info.screen, 'home');
        assert.equal(info.disp, 'grid');
        columns.push(info.cols.split(' ').length);
      }
      assert.deepEqual(columns, [3, 2, 1]);
    });

    await t('Mobile 360 : cibles tactiles des choix de jeu ≥ 44 px de haut', async () => {
      await app.setViewport(360, 800);
      await app.goSection();
      await app.selectDomainTab('maths');
      await app.openGame('gs_calcule');
      const heights = await app.eval("[...document.querySelectorAll('[data-pick]')].map(b => Math.round(b.getBoundingClientRect().height))");
      assert.ok(heights.length >= 2);
      for (const h of heights) assert.ok(h >= 44, 'Bouton de réponse trop petit : ' + h + ' px');
      await app.backFromGame('section');
    });
  }
};
