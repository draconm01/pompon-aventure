'use strict';
// 03 — Mon parcours : 4 domaines, 8 niveaux, 37 activités jouées en entier, scores et sortie propre.

const assert = require('node:assert/strict');
const { sleep } = require('../lib/app.cjs');

const expectedByDomain = {
  maths: ['ps_compte', 'ps_grandeur', 'ms_compte', 'ms_plus_moins', 'gs_calcule', 'gs_suite', 'cp_calcul', 'ce1_calcul', 'ce2_calcul', 'cm1_calcul', 'cm2_calcul'],
  langage: ['ps_repas', 'ms_syllabes', 'gs_lettres', 'gs_syllabes', 'gs_expressions', 'cp_lecture', 'ce1_grammaire', 'ce2_contraires', 'cm1_homophones', 'cm2_homophones'],
  logique: ['ps_formes', 'ms_intrus', 'gs_intrus', 'cp_suites', 'ce1_suites', 'ce2_intrus', 'cm1_mystere', 'cm2_suites'],
  decouverte: ['ps_couleurs', 'ms_formes', 'gs_jours', 'cp_saisons', 'ce1_sciences', 'ce2_espace', 'cm1_europe', 'cm2_sciences']
};
const DOMAINS = ['maths', 'langage', 'logique', 'decouverte'];

module.exports = {
  id: '03',
  title: 'Parcours : domaines, 37 activités, sessions, étoiles',
  browser: true,
  async run(t, ctx, app) {
    const played = [];

    await t('Parcours par domaines : 4 onglets, 37 activités sur 8 niveaux, onglet actif synchronisé (aria-pressed)', async () => {
      await app.freshSetup();
      await app.createProfile('Lou', 'cm2');
      await app.goSection();
      assert.equal(await app.eval('__pompon.sectionView'), 'maths', 'Le domaine Maths est sélectionné par défaut');
      let total = 0;
      for (const domain of DOMAINS) {
        await app.selectDomainTab(domain);
        const ids = await app.eval("[...document.querySelectorAll('.section-activity')].map(b => b.dataset.game)");
        assert.deepEqual(ids, expectedByDomain[domain], 'Activités du domaine ' + domain);
        total += ids.length;
        const tabs = await app.eval("[...document.querySelectorAll('[data-domain-tab]')].map(b => b.dataset.domainTab + ':' + b.getAttribute('aria-pressed'))");
        assert.deepEqual(tabs, DOMAINS.map(d => d + ':' + (d === domain)));
        const active = await app.eval("document.querySelector('.path-tab.active').dataset.domainTab");
        assert.equal(active, domain);
        await app.assertNoOverflow('parcours ' + domain);
      }
      assert.equal(total, 37, '37 activités dans le parcours');
      const levels = await app.eval("[...document.querySelectorAll('.path-level')].map(e => e.dataset.level)");
      assert.deepEqual(levels, ['ps', 'ms', 'gs', 'cp', 'ce1', 'ce2', 'cm1', 'cm2']);
    });

    await t('37 activités jouées en entier (5 manches), sessions et étoiles enregistrées', async () => {
      const wrongFirstFor = new Set(['ps_couleurs', 'ps_compte', 'gs_calcule', 'cp_calcul', 'ce1_grammaire', 'cm2_sciences']);
      for (const domain of DOMAINS) {
        await app.goSection();
        await app.selectDomainTab(domain);
        for (const id of expectedByDomain[domain]) {
          const result = await app.playSectionGame(id, { wrongFirst: wrongFirstFor.has(id) });
          played.push({ domain, ...result });
          assert.equal(await app.eval('__pompon.sectionView'), domain, 'Retour sur le même domaine après ' + id);
        }
      }
      assert.equal(played.length, 37);
      assert.equal(await app.eval('__pompon.state.sessions.length'), 37);
      assert.equal(await app.eval('Object.keys(__pompon.state.stars).filter(k => !k.startsWith("step-")).length'), 37);
      const stored = await app.store();
      assert.equal(stored.sessions.length, 37, 'Sessions persistées dans localStorage');
      for (const result of played) {
        const storedStars = stored.stars[result.id];
        assert.equal(storedStars, result.stars, 'Étoiles persistées pour ' + result.id);
      }
    });

    await t('Compétences des activités enregistrées (maternelle, élémentaire et domaines)', async () => {
      const skills = await app.eval("JSON.stringify([...new Set(__pompon.state.sessions.map(s => s.skill))].sort())");
      const list = JSON.parse(skills);
      for (const expected of ['couleurs', 'formes', 'nombres', 'animaux', 'grandeurs', 'phonologie', 'logique', 'calcul', 'lettres', 'langage', 'lecture', 'suites', 'sciences', 'tables', 'grammaire', 'vocabulaire', 'orthographe', 'géographie', 'pourcentages', 'temps']) {
        assert.ok(list.includes(expected), 'Compétence manquante : ' + expected + ' (' + list.join(', ') + ')');
      }
    });

    await t('Meilleur score affiché sur les cartes des 4 domaines (étoiles conformes à la progression)', async () => {
      for (const domain of DOMAINS) {
        await app.goSection();
        await app.selectDomainTab(domain);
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
      await app.selectDomainTab('maths');
      const before = await app.eval('__pompon.state.sessions.length');
      await app.eval("window.__savedTimeout = window.setTimeout; window.setTimeout = (fn, ms, ...rest) => window.__nativeSetTimeout(fn, ms >= 100 ? 600 : ms, ...rest); true");
      try {
        await app.openGame('cm1_calcul');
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
      await app.selectDomainTab('maths');
      const before = await app.eval('__pompon.state.sessions.length');
      const result = await app.playSectionGame('cp_calcul', { doubleClickLast: true });
      assert.equal(result.stars, 3);
      assert.equal(await app.eval('__pompon.state.sessions.length'), before + 1);
    });
  }
};
