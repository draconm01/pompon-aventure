'use strict';
// 07 — Accessibilité : dialogues modaux, focus, noms accessibles, images décrites, régions dynamiques.

const assert = require('node:assert/strict');
const { sleep } = require('../lib/app.cjs');

module.exports = {
  id: '07',
  title: 'Accessibilité : dialogues, focus, noms, images, annonces',
  browser: true,
  async run(t, ctx, app) {
    await t('Ouverture : dialogue modal titré, focus dans le prénom, Tab et Maj+Tab piégés, boutons nommés', async () => {
      assert.equal(await app.eval("document.querySelector('.modal-card').getAttribute('role')"), 'dialog');
      assert.equal(await app.eval("document.querySelector('.modal-card').getAttribute('aria-modal')"), 'true');
      const labelledBy = await app.eval("document.querySelector('.modal-card').getAttribute('aria-labelledby')");
      assert.ok(labelledBy && await app.eval(`!!document.getElementById(${JSON.stringify(labelledBy)})`), 'Titre du dialogue référencé');
      assert.equal(await app.eval('document.activeElement && document.activeElement.id'), 'setupName');
      assert.deepEqual(await app.unnamedButtons(), [], 'Boutons sans nom accessible sur l’ouverture');
      // PA-AUD-05 adds a recovery button; a visible PWA preparation button is also tabbable.
      assert.equal(await app.eval("!!document.querySelector('#setupRestore') && document.querySelector('#setupRestore').offsetParent !== null"), true, 'Restauration parent accessible');
      const last = await app.eval("document.querySelector('#offlineRetry').hidden ? 'setupRestore' : 'offlineRetry'");
      await app.pressTab(true);
      assert.equal(await app.eval('document.activeElement && document.activeElement.id'), last, 'Maj+Tab depuis le premier champ boucle vers le dernier bouton visible');
      await app.pressTab(false);
      assert.equal(await app.eval('document.activeElement && document.activeElement.id'), 'setupName', 'Tab depuis le dernier bouton boucle vers le premier champ');
    });

    await t('Tous les boutons visibles ont un nom accessible (accueil, parcours, 37 activités, portail, espace parent)', async () => {
      await app.createProfile('Lou', 'cm2');
      assert.deepEqual(await app.unnamedButtons(), [], 'Accueil');
      await app.goSection();
      for (const domain of ['maths', 'langage', 'logique', 'decouverte']) {
        await app.selectDomainTab(domain);
        assert.deepEqual(await app.unnamedButtons(), [], 'Parcours ' + domain);
        const ids = await app.eval("[...document.querySelectorAll('.section-activity')].map(b => b.dataset.game)");
        for (const id of ids) {
          await app.openGame(id);
          assert.deepEqual(await app.unnamedButtons(), [], 'Jeu ' + id);
          assert.ok(await app.eval("!!document.querySelector('#repeatPrompt').getAttribute('aria-label')"), 'Bouton Réécouter nommé dans ' + id);
          await app.backFromGame('section');
        }
      }
      await app.goHome();
      await app.click('#parentBtn');
      await app.waitFor("!!document.querySelector('#gateInput')");
      assert.deepEqual(await app.unnamedButtons(), [], 'Portail parent');
      await app.pressEscape();
      await app.waitFor("!document.querySelector('#gateInput')");
      await app.openParentSpace();
      assert.deepEqual(await app.unnamedButtons(), [], 'Espace parent');
    });

    await t('Progression : role=progressbar avec aria-valuenow et aria-valuemax à jour', async () => {
      await app.goSection();
      await app.selectDomainTab('maths');
      await app.openGame('gs_calcule');
      const read = () => app.eval("(() => { const el = document.querySelector('.progress-dots'); return { role: el.getAttribute('role'), min: el.getAttribute('aria-valuemin'), max: el.getAttribute('aria-valuemax'), now: el.getAttribute('aria-valuenow'), label: el.getAttribute('aria-label'), hiddenDots: [...el.children].every(d => d.getAttribute('aria-hidden') === 'true') }; })()");
      const initial = await read();
      assert.deepEqual(initial, { role: 'progressbar', min: '0', max: '5', now: '0', label: 'Progression de la partie', hiddenDots: true });
      const correct = await app.eval('__pompon.game.data.correct');
      await app.click('[data-pick="' + correct + '"]');
      await app.waitFor('__pompon.game.round === 1 && !__pompon.game.locked && !!__pompon.game.data');
      assert.equal((await read()).now, '1');
      await app.backFromGame('section');
    });

    await t('Choix d’images nommés : couleurs, comptage, comparaison', async () => {
      await app.selectDomainTab('decouverte');
      await app.openGame('ps_couleurs');
      const colors = await app.eval("[...document.querySelectorAll('[data-pick]')].map(b => b.getAttribute('aria-label'))");
      assert.equal(colors.length, 3);
      for (const label of colors) assert.match(label || '', /^Couleur (rouge|bleu|jaune|vert|orange|violet)$/);
      await app.backFromGame('section');
      await app.selectDomainTab('maths');

      await app.openGame('ps_compte');
      const countLabels = await app.eval("[...document.querySelectorAll('[data-count]')].map(b => b.getAttribute('aria-label'))");
      assert.equal(countLabels.length, 3);
      for (const label of countLabels) assert.match(label || '', /^Le nombre [1-3]$/);
      const grid = await app.eval("(() => { const el = document.querySelector('.count-grid'); return { role: el.getAttribute('role'), label: el.getAttribute('aria-label') }; })()");
      assert.equal(grid.role, 'img');
      assert.ok(grid.label && grid.label.length > 3);
      await app.backFromGame('section');

      await app.openGame('ps_grandeur');
      const compareLabels = await app.eval("[...document.querySelectorAll('[data-compare]')].map(b => b.getAttribute('aria-label')).sort()");
      assert.deepEqual(compareLabels, ['Image grande', 'Image petite']);
      await app.backFromGame('section');
    });

    await t('Modale de résultat : dialogue titré, focus sur Recommencer, Échap quitte et revient au parcours', async () => {
      await app.selectDomainTab('decouverte');
      const result = await app.playSectionGame('ps_couleurs', { keepModal: true });
      assert.equal(result.stars, 3);
      assert.equal(await app.eval("document.querySelector('.modal[data-app-modal] .modal-card').getAttribute('role')"), 'dialog');
      assert.equal(await app.eval("document.querySelector('.modal[data-app-modal] .modal-card').getAttribute('aria-modal')"), 'true');
      assert.match(await app.eval("document.getElementById(document.querySelector('.modal[data-app-modal] .modal-card').getAttribute('aria-labelledby')).textContent"), /Bravo/);
      assert.equal(await app.eval("getComputedStyle(document.getElementById('resultModalTitle')).textAlign"), 'center', 'Titre « Bravo » centré dans la modale de résultat');
      assert.equal((await app.activeElement()).text, 'Recommencer');
      assert.deepEqual(await app.eval("[...document.querySelectorAll('.modal [data-modal-action]')].map(b => b.textContent.trim())"), ['Recommencer', 'Quitter']);
      assert.ok(await app.eval("document.getElementById(document.querySelector('.modal[data-app-modal] .modal-card').getAttribute('aria-describedby')).textContent.length > 10"), 'Description de la modale référencée');
      assert.deepEqual(await app.unnamedButtons(), [], 'Modale de résultat');
      await app.pressEscape();
      await app.waitFor("!document.querySelector('.modal') && __pompon.screen === 'section' && !!document.querySelector('.section-activity')");
      assert.equal(await app.eval('__pompon.sectionView'), 'decouverte');
    });

    await t('Échap pendant une partie en cours ne quitte pas le jeu', async () => {
      await app.selectDomainTab('logique');
      await app.openGame('ps_formes');
      await app.pressEscape();
      await sleep(80);
      assert.equal(await app.eval('__pompon.screen'), 'game');
      assert.equal(await app.eval('__pompon.game.type'), 'ps_formes');
      await app.backFromGame('section');
    });

    await t('Régions dynamiques : feedback, notice de stockage et diagnostic audio en role=status', async () => {
      await app.openGame('ps_formes');
      const feedback = await app.eval("(() => { const el = document.querySelector('#feedback'); return { role: el.getAttribute('role'), live: el.getAttribute('aria-live') }; })()");
      assert.deepEqual(feedback, { role: 'status', live: 'polite' });
      const notice = await app.eval("(() => { const el = document.querySelector('#localStorageNotice'); return { role: el.getAttribute('role'), live: el.getAttribute('aria-live') }; })()");
      assert.equal(notice.role, 'status');
      await app.backFromGame('section');
      await app.openParentSpace();
      const diagnostic = await app.eval("(() => { const el = document.querySelector('#audioDiagnosticText'); return el ? { role: el.getAttribute('role'), live: el.getAttribute('aria-live') } : null; })()");
      assert.deepEqual(diagnostic, { role: 'status', live: 'polite' });
    });

    await t('Images décrites : mascotte, cartes mémoire, horloge, feu, visage, piano, zone de tracé', async () => {
      assert.equal(await app.eval("__pompon.emojiLabel('🍎')"), 'pomme');
      assert.equal(await app.eval("__pompon.emojiLabel('☂️')"), 'parapluie');
      assert.equal(await app.eval("__pompon.emojiLabel('🦄')"), 'image');
      await app.goHome();
      const mascot = await app.eval("(() => { const el = document.querySelector('.mascot'); return { role: el.getAttribute('role'), label: el.getAttribute('aria-label') }; })()");
      assert.deepEqual(mascot, { role: 'img', label: 'Pompon le lapin' });

      await app.eval("__pompon.startGame('memory'); true");
      await app.waitFor("__pompon.screen === 'game' && document.querySelectorAll('[data-card]').length === 8");
      const hidden = await app.eval("[...document.querySelectorAll('[data-card]')].map(b => b.getAttribute('aria-label'))");
      for (const label of hidden) assert.match(label || '', /^Carte [1-8] face cachée$/);
      const firstId = await app.eval("document.querySelector('[data-card]').dataset.card");
      await app.click('[data-card="' + firstId + '"]');
      const flipped = await app.eval("(() => { const b = document.querySelector('.memory-card.open'); return b ? b.getAttribute('aria-label') : null; })()");
      assert.ok(flipped && flipped !== 'image' && !/face cachée/.test(flipped), 'Carte retournée nommée : ' + flipped);
      assert.deepEqual(await app.unnamedButtons(), [], 'Jeu memory');

      await app.eval("__pompon.startGame('clock'); true");
      await app.waitFor("__pompon.screen === 'game' && !!document.querySelector('.clock')");
      const clock = await app.eval("(() => { const el = document.querySelector('.clock'); return { role: el.getAttribute('role'), label: el.getAttribute('aria-label') }; })()");
      assert.equal(clock.role, 'img');
      assert.match(clock.label || '', /^Horloge indiquant \d+ heures?$/);

      await app.eval("__pompon.startGame('super_stop'); true");
      await app.waitFor("__pompon.screen === 'game' && !!document.querySelector('.traffic-light')");
      const light = await app.eval("(() => { const el = document.querySelector('.traffic-light'); return { role: el.getAttribute('role'), label: el.getAttribute('aria-label') }; })()");
      assert.equal(light.role, 'img');
      assert.match(light.label || '', /^Feu (rouge|vert) allumé$/);
      assert.deepEqual(await app.unnamedButtons(), [], 'Jeu super_stop');

      await app.eval("__pompon.startGame('candies'); true");
      await app.waitFor("__pompon.screen === 'game' && document.querySelectorAll('[data-n]').length >= 2");
      const candyLabels = await app.eval("[...document.querySelectorAll('[data-n]')].map(b => b.getAttribute('aria-label'))");
      for (const label of candyLabels) assert.match(label || '', /^Le nombre \d+$/);
      const candies = await app.eval("(() => { const el = document.querySelector('[role=img][aria-label*=bonbon]'); return el ? el.getAttribute('aria-label') : null; })()");
      assert.match(candies || '', /^\d+ bonbons?$/);

      await app.eval("__pompon.startGame('emotions'); true");
      await app.waitFor("__pompon.screen === 'game' && !!document.querySelector('[aria-label=\"Visage à observer\"]')");

      await app.eval("__pompon.startGame('music'); true");
      await app.waitFor("__pompon.screen === 'game' && !!document.querySelector('.piano')");
      assert.equal(await app.eval("document.querySelector('.piano').getAttribute('role')"), 'group');

      await app.eval("__pompon.startGame('writing'); true");
      await app.waitFor("__pompon.screen === 'game' && !!document.querySelector('#traceCanvas')");
      assert.match(await app.eval("document.querySelector('#traceCanvas').getAttribute('aria-label')"), /^Zone de tracé de la lettre [A-Z]$/);
      await app.eval("__pompon.go('home'); true");
    });
  }
};
