'use strict';
// 13 — Décloisonnement par progression : 8 niveaux, 4 domaines, déblocage par réussites.

const assert = require('node:assert/strict');

module.exports = {
  id: '13',
  title: 'Décloisonnement : 8 niveaux, 4 domaines, déblocage par étoiles',
  browser: true,
  async run(t, ctx, app) {
    await t('8 niveaux (PS → CM2) et 4 domaines : chaque case a au moins une activité, 37 au total', async () => {
      await app.freshSetup();
      await app.createProfile('Lou', 'cm2');
      const data = JSON.parse(await app.eval(`JSON.stringify({
        levels: __pompon.data.LEVEL_IDS,
        domains: __pompon.data.DOMAIN_IDS,
        games: Object.entries(__pompon.data.SECTION_GAMES).map(([id, g]) => ({ id, section: g.section, domain: g.domain, title: g.title })),
        sections: Object.values(__pompon.data.SECTIONS).map(s => ({ id: s.id, label: s.label, range: s.range, age: s.age }))
      })`));
      assert.deepEqual(data.levels, ['ps', 'ms', 'gs', 'cp', 'ce1', 'ce2', 'cm1', 'cm2']);
      assert.deepEqual(data.domains, ['maths', 'langage', 'logique', 'decouverte']);
      assert.deepEqual(data.sections.map(s => s.age), [4, 5, 6, 7, 8, 9, 10, 11]);
      assert.deepEqual(data.sections.map(s => s.id), data.levels);
      assert.equal(data.games.length, 37);
      for (const level of data.levels) {
        for (const domain of data.domains) {
          const count = data.games.filter(g => g.section === level && g.domain === domain).length;
          assert.ok(count >= 1, `Aucune activité en ${domain} pour ${level}`);
        }
      }
      const setup = await app.eval("JSON.parse(localStorage.getItem('pompon-aventure-v4-demo')).profile");
      assert.equal(setup.section, 'cm2');
    });

    await t('PS : la classe et les niveaux précédents sont ouverts ; une étoile en PS Langage ouvre le MS Langage seulement', async () => {
      await app.freshSetup();
      await app.createProfile('Petit', 'ps');
      await app.goSection();
      assert.equal(await app.eval('__pompon.sectionView'), 'maths');
      assert.equal(await app.eval("__pompon.gameUnlocked('ps_compte')"), true);
      assert.equal(await app.eval("__pompon.gameUnlocked('ms_compte')"), false);
      assert.equal(await app.eval("__pompon.gameUnlocked('ps_repas')"), true);
      assert.equal(await app.eval("__pompon.gameUnlocked('ms_syllabes')"), false);
      assert.equal(await app.eval("__pompon.domainLevelUnlocked('langage', 'ms')"), false);
      const maths = await app.eval("JSON.stringify({ ps: [...document.querySelectorAll('.path-level[data-level=ps] .section-activity')].map(b => b.dataset.game + ':' + b.disabled), ms: [...document.querySelectorAll('.path-level[data-level=ms] .section-activity')].map(b => b.dataset.game + ':' + b.disabled), lockedMs: document.querySelector('.path-level[data-level=ms]').classList.contains('locked'), note: document.querySelector('.path-level[data-level=ms] .level-note').textContent })");
      const m = JSON.parse(maths);
      assert.deepEqual(m.ps, ['ps_compte:false', 'ps_grandeur:false']);
      assert.deepEqual(m.ms, ['ms_compte:true', 'ms_plus_moins:true']);
      assert.equal(m.lockedMs, true);
      assert.match(m.note, /Petite section en Maths/);

      // Une seule activité PS de Langage terminée avec étoile : le MS Langage s'ouvre, pas les autres domaines.
      await app.selectDomainTab('langage');
      await app.playSectionGame('ps_repas');
      assert.equal(await app.eval("__pompon.domainLevelUnlocked('langage', 'ms')"), true);
      assert.equal(await app.eval("__pompon.gameUnlocked('ms_syllabes')"), true);
      assert.equal(await app.eval("__pompon.gameUnlocked('ms_compte')"), false);
      assert.equal(await app.eval("__pompon.gameUnlocked('ms_formes')"), false);
      await app.selectDomainTab('langage');
      const langage = JSON.parse(await app.eval("JSON.stringify({ msLocked: document.querySelector('.path-level[data-level=ms]').classList.contains('locked'), msDisabled: document.querySelector('[data-game=ms_syllabes]').disabled, status: document.querySelector('.path-level[data-level=ms] .level-status').textContent })"));
      assert.equal(langage.msLocked, false);
      assert.equal(langage.msDisabled, false);
      assert.match(langage.status, /Ouvert/);
      await app.selectDomainTab('maths');
      assert.equal(await app.eval("document.querySelector('[data-game=ms_compte]').disabled"), true, 'MS Maths reste verrouillé sans les réussites PS Maths');
    });

    await t('GS : CP Maths s’ouvre après gs_calcule + gs_suite, puis CE1 Maths après le CP Maths', async () => {
      await app.freshSetup();
      await app.createProfile('Lou', 'gs');
      await app.goSection();
      assert.equal(await app.eval("__pompon.gameUnlocked('cp_calcul')"), false);
      assert.equal(await app.eval("__pompon.gameUnlocked('cp_lecture')"), false);
      assert.equal(await app.eval("__pompon.gameUnlocked('gs_calcule')"), true);
      await app.eval("__pompon.state.stars.gs_calcule = 1; __pompon.go('section'); true");
      assert.equal(await app.eval("__pompon.gameUnlocked('cp_calcul')"), false, 'Il manque gs_suite');
      assert.equal(await app.eval("__pompon.gameUnlocked('cp_lecture')"), false, 'Le Langage GS n’est pas terminé');
      await app.eval("__pompon.state.stars.gs_suite = 1; __pompon.go('section'); true");
      assert.equal(await app.eval("__pompon.gameUnlocked('cp_calcul')"), true);
      assert.equal(await app.eval("__pompon.gameUnlocked('ce1_calcul')"), false);
      assert.equal(await app.eval("__pompon.gameUnlocked('cp_lecture')"), false);
      await app.selectDomainTab('maths');
      const cards = JSON.parse(await app.eval("JSON.stringify({ cp: document.querySelector('[data-game=cp_calcul]').disabled, ce1: document.querySelector('[data-game=ce1_calcul]').disabled, cpLocked: document.querySelector('.path-level[data-level=cp]').classList.contains('locked'), status: document.querySelector('.path-level[data-level=cp] .level-status').textContent })"));
      assert.equal(cards.cp, false);
      assert.equal(cards.ce1, true);
      assert.equal(cards.cpLocked, false);
      assert.match(cards.status, /Ouvert/);

      await app.eval("__pompon.state.stars.cp_calcul = 1; __pompon.go('section'); true");
      assert.equal(await app.eval("__pompon.gameUnlocked('ce1_calcul')"), true);
      assert.equal(await app.eval("__pompon.gameUnlocked('ce2_calcul')"), false);
      await app.selectDomainTab('maths');
      assert.equal(await app.eval("document.querySelector('[data-game=ce1_calcul]').disabled"), false);
      assert.equal(await app.eval("document.querySelector('[data-game=ce2_calcul]').disabled"), true);
    });

    await t('CM2 : les 37 activités et les 8 niveaux des 4 domaines sont ouverts', async () => {
      await app.freshSetup();
      await app.createProfile('Mila', 'cm2');
      await app.goSection();
      let total = 0;
      for (const domain of ['maths', 'langage', 'logique', 'decouverte']) {
        await app.selectDomainTab(domain);
        const info = JSON.parse(await app.eval(`JSON.stringify({
          levels: [...document.querySelectorAll('.path-level')].map(e => e.dataset.level),
          locked: document.querySelectorAll('.path-level.locked').length,
          enabled: document.querySelectorAll('.section-activity:not([disabled])').length,
          all: document.querySelectorAll('.section-activity').length
        })`));
        assert.deepEqual(info.levels, ['ps', 'ms', 'gs', 'cp', 'ce1', 'ce2', 'cm1', 'cm2']);
        assert.equal(info.locked, 0);
        assert.equal(info.enabled, info.all);
        total += info.all;
      }
      assert.equal(total, 37);
    });
  }
};
