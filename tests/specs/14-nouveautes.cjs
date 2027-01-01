'use strict';
// 14 — Accès « Changer de classe » et lot d'activités attention, mémoire et compréhension.

const assert = require('node:assert/strict');
const { sleep } = require('../lib/app.cjs');

module.exports = {
  id: '14',
  title: 'Nouveautés : changement de classe, attention, mémoire, compréhension',
  browser: true,
  async run(t, ctx, app) {
    const start = async (type) => {
      await app.eval(`__pompon.startGame(${JSON.stringify(type)}); true`);
    };
    const waitData = async (type, round) => {
      await app.waitFor(`__pompon.screen === 'game' && __pompon.game && __pompon.game.type === ${JSON.stringify(type)} && __pompon.game.round === ${round} && !!__pompon.game.data`, { timeout: 9000 });
    };
    const finishAndCheck = async (type, skill, correct, attempts) => {
      await app.waitFor("!!document.querySelector('.modal .primary')", { timeout: 9000 });
      const session = JSON.parse(await app.eval('JSON.stringify(__pompon.state.sessions[__pompon.state.sessions.length - 1])'));
      assert.equal(session.game, type);
      assert.equal(session.skill, skill);
      assert.equal(session.correct, correct, 'bonnes réponses pour ' + type);
      assert.equal(session.attempts, attempts, 'tentatives pour ' + type);
      assert.ok(session.stars >= 1 && session.stars <= 3, 'étoiles pour ' + type);
      await app.click('.modal [data-modal-action="1"]');
      await app.waitFor("!document.querySelector('.modal')");
    };
    const playAtelier = async (type, skill, opts = {}) => {
      await start(type);
      const rounds = 4;
      let attempts = 0;
      for (let i = 0; i < rounds; i++) {
        await waitData(type, i);
        const info = JSON.parse(await app.eval(`JSON.stringify({ n: document.querySelectorAll('[data-atelier]').length, correct: __pompon.game.data.correct, prompt: document.querySelector('.prompt').textContent, reading: (document.querySelector('.reading-card') || {}).textContent || '' })`));
        assert.equal(info.n, 3, '3 choix pour ' + type + ' manche ' + i);
        assert.ok(info.prompt.length > 4, 'consigne présente pour ' + type);
        if (opts.reading) assert.ok(info.reading.trim().length > 8, 'texte affiché pour ' + type);
        if (i === 0) {
          const wrong = [0, 1, 2].find(x => x !== info.correct);
          await app.click(`[data-atelier="${wrong}"]`);
          attempts++;
          await sleep(60);
          assert.equal(await app.eval('__pompon.game.locked'), false, 'erreur non verrouillante pour ' + type);
        }
        await app.click(`[data-atelier="${info.correct}"]`);
        attempts++;
        await app.waitFor(`(__pompon.game && __pompon.game.round === ${i + 1} && !!__pompon.game.data) || !!document.querySelector('.modal .primary')`, { timeout: 9000 });
      }
      await finishAndCheck(type, skill, rounds, attempts);
    };

    await t('Accueil : le bouton « Changer de classe » ouvre le portail parent puis l’espace parent', async () => {
      await app.freshSetup();
      await app.createProfile('Lou', 'gs');
      assert.equal(await app.text('#changeClassBtn'), 'Changer de classe');
      assert.deepEqual(await app.unnamedButtons(), [], 'Boutons nommés sur l’accueil');
      await app.click('#changeClassBtn');
      await app.waitFor("!!document.querySelector('#gateInput')");
      const prompt = await app.text('.modal p');
      const match = /(\d+)\s*×\s*(\d+)/.exec(prompt);
      assert.ok(match, 'Énigme du portail attendue : ' + prompt);
      await app.fill('#gateInput', String(Number(match[1]) * Number(match[2])));
      await app.click('#gateGo');
      await app.waitFor("__pompon.screen === 'parent' && !!document.querySelector('#pSection')");
      assert.equal(await app.eval("document.querySelector('#pSection').value"), 'gs');
      await app.goHome();
    });

    await t('Clairière : 19 activités, les 4 nouveautés sont accessibles ; Cahier des sons : 13 étapes', async () => {
      await app.click('[data-world=clairiere]');
      await app.waitFor("__pompon.screen === 'clairiere' && document.querySelectorAll('.activity').length === 19");
      const clair = await app.eval("[...document.querySelectorAll('.activity')].map(b => b.dataset.game)");
      for (const id of ['difference_hunt', 'listen_noise', 'memory_places', 'simon_sons']) assert.ok(clair.includes(id), 'Activité Clairière absente : ' + id);
      await app.goHome();
      await app.click('[data-world=cahier]');
      await app.waitFor("__pompon.screen === 'cahier'");
      await app.click('[data-chapter=sons]');
      await app.waitFor("__pompon.screen === 'cahier_sons' && document.querySelectorAll('.learning-step').length === 13");
      const steps = await app.eval("[...document.querySelectorAll('.learning-step')].map(b => b.dataset.game)");
      for (const id of ['petite_histoire', 'devine_question', 'lecture_comprends', 'consignes_etapes']) assert.ok(steps.includes(id), 'Étape du Cahier absente : ' + id);
      await app.goHome();
    });

    await t('Chasse aux différences : 3 manches, erreur puis bonne image, session enregistrée', async () => {
      await start('difference_hunt');
      let attempts = 0;
      for (let i = 0; i < 3; i++) {
        await waitData('difference_hunt', i);
        const info = JSON.parse(await app.eval("JSON.stringify({ target: __pompon.game.data.targetPos, left: document.querySelectorAll('.diff-panel')[0].querySelectorAll('.diff-item').length, right: document.querySelectorAll('[data-diff]').length })"));
        assert.equal(info.left, 4);
        assert.equal(info.right, 4);
        if (i === 0) {
          await app.click(`[data-diff="${(info.target + 1) % 4}"]`);
          attempts++;
          await sleep(50);
          assert.equal(await app.eval('__pompon.game.locked'), false);
        }
        await app.click(`[data-diff="${info.target}"]`);
        attempts++;
        await app.waitFor(`(__pompon.game && __pompon.game.round === ${i + 1} && !!__pompon.game.data) || !!document.querySelector('.modal .primary')`, { timeout: 9000 });
      }
      await finishAndCheck('difference_hunt', 'attention visuelle', 3, attempts);
    });

    await t('Écoute dans le bruit : 3 manches, bouton Réécouter présent, session enregistrée', async () => {
      await start('listen_noise');
      let attempts = 0;
      for (let i = 0; i < 3; i++) {
        await waitData('listen_noise', i);
        const info = JSON.parse(await app.eval("JSON.stringify({ correct: __pompon.game.data.choices.findIndex(w => w.id === __pompon.game.data.target.id), n: __pompon.game.data.choices.length, replay: !!document.querySelector('#playNoisyWord') })"));
        assert.equal(info.n, 3);
        assert.equal(info.replay, true);
        await app.eval("document.querySelector('#playNoisyWord').click(); true");
        if (i === 0) {
          await app.click(`[data-noisy="${(info.correct + 1) % 3}"]`);
          attempts++;
          await sleep(50);
          assert.equal(await app.eval('__pompon.game.locked'), false);
        }
        await app.click(`[data-noisy="${info.correct}"]`);
        attempts++;
        await app.waitFor(`(__pompon.game && __pompon.game.round === ${i + 1} && !!__pompon.game.data) || !!document.querySelector('.modal .primary')`, { timeout: 9000 });
      }
      await finishAndCheck('listen_noise', 'attention auditive', 3, attempts);
    });

    await t('Où était chaque objet ? : grille affichée puis cachée, 3 manches réussies', async () => {
      await start('memory_places');
      let attempts = 0;
      for (let i = 0; i < 3; i++) {
        await waitData('memory_places', i);
        const show = JSON.parse(await app.eval("JSON.stringify({ phase: __pompon.game.data.phase, cells: document.querySelectorAll('.place-cell.shown').length })"));
        if (show.phase === 'show') assert.equal(show.cells, 6);
        await app.waitFor(`__pompon.game && __pompon.game.round === ${i} && __pompon.game.data && __pompon.game.data.phase === 'ask'`, { timeout: 9000 });
        const info = JSON.parse(await app.eval("JSON.stringify({ target: __pompon.game.data.targetPos, cells: document.querySelectorAll('[data-place]').length, prompt: document.querySelector('.prompt').textContent })"));
        assert.equal(info.cells, 6);
        assert.match(info.prompt, /^Où était /);
        if (i === 0) {
          await app.click(`[data-place="${(info.target + 1) % 6}"]`);
          attempts++;
          await sleep(50);
          assert.equal(await app.eval('__pompon.game.locked'), false);
        }
        await app.click(`[data-place="${info.target}"]`);
        attempts++;
        await app.waitFor(`(__pompon.game && __pompon.game.round === ${i + 1} && !!__pompon.game.data) || !!document.querySelector('.modal .primary')`, { timeout: 9000 });
      }
      await finishAndCheck('memory_places', 'mémoire visuelle', 3, attempts);
    });

    await t('Simon des sons : écoute puis reproduction, erreur rejouée, 3 manches réussies', async () => {
      await start('simon_sons');
      let attempts = 0;
      for (let i = 0; i < 3; i++) {
        await waitData('simon_sons', i);
        await app.waitFor(`__pompon.game && __pompon.game.round === ${i} && __pompon.game.data && __pompon.game.data.phase === 'play'`, { timeout: 9000 });
        const seq = JSON.parse(await app.eval('JSON.stringify(__pompon.game.data.seq)'));
        assert.ok(seq.length >= 3 && seq.length <= 4);
        if (i === 0) {
          const wrong = (seq[0] + 1) % 4;
          await app.click(`[data-simon="${wrong}"]`);
          attempts++;
          await app.waitFor(`__pompon.game && __pompon.game.round === ${i} && __pompon.game.data && __pompon.game.data.phase === 'play' && __pompon.game.data.seq.join(',') === '${seq.join(',')}'`, { timeout: 9000 });
        }
        for (const note of seq) {
          await app.click(`[data-simon="${note}"]`);
          await sleep(25);
        }
        attempts++;
        await app.waitFor(`(__pompon.game && __pompon.game.round === ${i + 1} && !!__pompon.game.data) || !!document.querySelector('.modal .primary')`, { timeout: 9000 });
      }
      await finishAndCheck('simon_sons', 'mémoire auditive', 3, attempts);
    });

    await t('La petite histoire : 4 manches avec choix d’images, session enregistrée', async () => {
      await playAtelier('petite_histoire', 'compréhension');
    });

    await t('Devine qui, où, pourquoi : 4 devinettes avec choix d’images, session enregistrée', async () => {
      await playAtelier('devine_question', 'compréhension');
    });

    await t('Je lis et je comprends : texte affiché, 4 manches, session enregistrée', async () => {
      await playAtelier('lecture_comprends', 'lecture', { reading: true });
    });

    await t('Consignes à étapes : erreur puis reprise, 4 manches dans l’ordre, session enregistrée', async () => {
      await start('consignes_etapes');
      let attempts = 0;
      for (let i = 0; i < 4; i++) {
        await waitData('consignes_etapes', i);
        const info = JSON.parse(await app.eval("JSON.stringify({ steps: __pompon.game.data.item.steps, choices: __pompon.game.data.choices.length, choiceList: __pompon.game.data.choices })"));
        assert.ok(info.steps.length >= 2 && info.steps.length <= 3);
        assert.equal(info.choices, 6);
        if (i === 0) {
          const bad = info.choiceList.find(e => e !== info.steps[0]);
          await app.click(`[data-cons="${bad}"]`);
          attempts++;
          await app.waitFor(`__pompon.game && __pompon.game.round === 0 && __pompon.game.data && __pompon.game.data.chosen === 0 && !document.querySelector('[data-cons="${bad}"].wrong')`, { timeout: 9000 });
        }
        for (const step of info.steps) {
          await app.click(`[data-cons="${step}"]`);
          await sleep(30);
        }
        attempts++;
        await app.waitFor(`(__pompon.game && __pompon.game.round === ${i + 1} && !!__pompon.game.data) || !!document.querySelector('.modal .primary')`, { timeout: 9000 });
      }
      await finishAndCheck('consignes_etapes', 'mémoire de consigne', 4, attempts);
    });

    await t('Mobile 360 × 800 : les 8 nouvelles activités et « Changer de classe » sans débordement', async () => {
      await app.setViewport(360, 800);
      await app.goHome();
      await app.assertNoOverflow('accueil mobile avec Changement de classe');
      for (const type of ['difference_hunt', 'listen_noise', 'memory_places', 'simon_sons', 'petite_histoire', 'devine_question', 'lecture_comprends', 'consignes_etapes']) {
        await start(type);
        await app.waitFor(`__pompon.screen === 'game' && __pompon.game && __pompon.game.type === ${JSON.stringify(type)} && !!__pompon.game.data`);
        await app.assertNoOverflow('mobile ' + type);
        await app.eval("__pompon.go('home'); true");
      }
      await app.setViewport(390, 844);
    });

    await t('Aucune exception ni erreur console pendant le lot', async () => {
      assert.deepEqual(app.issues, [], 'Exceptions / erreurs console : ' + JSON.stringify(app.issues));
      await app.goHome();
    });
  }
};
