'use strict';
// 03 — Mes défis de classe : onglets PS/MS/GS, 16 jeux joués en entier, scores et sortie propre.

const assert = require('node:assert/strict');
const { sleep } = require('../lib/app.cjs');

module.exports = {
  id: '03',
  title: 'Défis de classe : onglets, 16 jeux, sessions, étoiles',
  browser: true,
  async run(t, ctx, app) {
    const played = [];
    const expectedBySection = {
      ps: ['ps_couleurs', 'ps_formes', 'ps_compte', 'ps_repas', 'ps_grandeur'],
      ms: ['ms_compte', 'ms_formes', 'ms_plus_moins', 'ms_syllabes', 'ms_intrus'],
      gs: ['gs_calcule', 'gs_lettres', 'gs_syllabes', 'gs_suite', 'gs_intrus', 'gs_expressions']
    };

    await t('Onglets PS/MS/GS : 5 jeux en PS/MS, 6 en GS, onglet actif synchronisé (aria-pressed)', async () => {
      await app.freshSetup();
      await app.createProfile('Lou', 'gs');
      await app.goSection();
      assert.equal(await app.eval('__pompon.sectionView'), 'gs', 'La section du profil est sélectionnée par défaut');
      for (const section of ['ps', 'ms', 'gs']) {
        await app.selectSectionTab(section);
        const ids = await app.eval("[...document.querySelectorAll('.section-activity')].map(b => b.dataset.game)");
        assert.deepEqual(ids, expectedBySection[section], 'Jeux de la section ' + section);
        assert.equal(ids.length, section === 'gs' ? 6 : 5);
        const tabs = await app.eval("[...document.querySelectorAll('[data-section-tab]')].map(b => b.dataset.sectionTab + ':' + b.getAttribute('aria-pressed'))");
        assert.deepEqual(tabs, ['ps', 'ms', 'gs'].map(s => s + ':' + (s === section)));
        const active = await app.eval("document.querySelector('.section-tab.active').dataset.sectionTab");
        assert.equal(active, section);
        await app.assertNoOverflow('défis ' + section);
      }
    });

    await t('16 jeux joués en entier (5 manches), sessions et étoiles enregistrées', async () => {
      for (const section of ['ps', 'ms', 'gs']) {
        await app.goSection();
        await app.selectSectionTab(section);
        for (const id of expectedBySection[section]) {
          const wrongFirst = ['ps_couleurs', 'ms_compte', 'gs_calcule'].includes(id);
          const result = await app.playSectionGame(id, { wrongFirst });
          played.push({ section, ...result });
          assert.equal(await app.eval('__pompon.sectionView'), section, 'Retour sur la même section après ' + id);
        }
      }
      assert.equal(played.length, 16);
      assert.equal(await app.eval('__pompon.state.sessions.length'), 16);
      assert.equal(await app.eval('Object.keys(__pompon.state.stars).length'), 16);
      const stored = await app.store();
      assert.equal(stored.sessions.length, 16, 'Sessions persistées dans localStorage');
      for (const result of played) {
        const storedStars = stored.stars[result.id];
        assert.equal(storedStars, result.stars, 'Étoiles persistées pour ' + result.id);
      }
    });

    await t('Compétences des défis enregistrées (10 compétences distinctes, dont langage)', async () => {
      const skills = await app.eval("JSON.stringify([...new Set(__pompon.state.sessions.map(s => s.skill))].sort())");
      const list = JSON.parse(skills);
      for (const expected of ['couleurs', 'formes', 'nombres', 'animaux', 'grandeurs', 'phonologie', 'logique', 'calcul', 'lettres', 'langage']) {
        assert.ok(list.includes(expected), 'Compétence manquante : ' + expected + ' (' + list.join(', ') + ')');
      }
    });

    await t('Meilleur score affiché sur les cartes de jeux (étoiles conformes à la progression)', async () => {
      for (const section of ['ps', 'ms', 'gs']) {
        await app.goSection();
        await app.selectSectionTab(section);
        const cards = await app.eval("[...document.querySelectorAll('.section-activity')].map(b => ({ id: b.dataset.game, texte: b.querySelector('.section-stars').textContent.trim() }))");
        for (const card of cards) {
          const stars = await app.eval(`__pompon.state.stars[${JSON.stringify(card.id)}] || 0`);
          assert.ok(stars >= 1 && stars <= 3, 'Étoiles attendues entre 1 et 3 pour ' + card.id);
          assert.equal(card.texte, '⭐'.repeat(stars) + '☆'.repeat(3 - stars) + ' Meilleur score', 'Meilleur score affiché pour ' + card.id);
        }
      }
    });

    await t('Quitter une manche en cours : aucune session enregistrée, aucun retardataire après retour', async () => {
      await app.goSection();
      await app.selectSectionTab('gs');
      const before = await app.eval('__pompon.state.sessions.length');
      await app.eval("window.__savedTimeout = window.setTimeout; window.setTimeout = (fn, ms, ...rest) => window.__nativeSetTimeout(fn, ms >= 100 ? 600 : ms, ...rest); true");
      try {
        await app.openGame('gs_calcule');
        const correct = await app.eval('__pompon.game.data.correct');
        await app.click('[data-pick="' + correct + '"]');
        assert.equal(await app.eval('__pompon.game.locked'), true, 'La bonne réponse verrouille la manche');
        await app.backFromGame('section');
        await sleep(800);
        assert.equal(await app.eval('__pompon.screen'), 'section');
        assert.equal(await app.eval('__pompon.game'), null);
        assert.equal(await app.eval("!!document.querySelector('.modal')"), false);
        assert.equal(await app.eval('__pompon.state.sessions.length'), before, 'Aucune session pour une manche abandonnée');
      } finally {
        await app.eval('if (window.__savedTimeout) window.setTimeout = window.__savedTimeout; true');
      }
    });

    await t('Partie terminée : un double clic sur la dernière réponse n’enregistre qu’une session', async () => {
      await app.goSection();
      await app.selectSectionTab('ps');
      const result = await app.playSectionGame('ps_formes', { doubleClickLast: true });
      assert.equal(result.stars, 3);
      assert.equal(await app.eval('__pompon.state.sessions.length'), 17);
    });
  }
};
