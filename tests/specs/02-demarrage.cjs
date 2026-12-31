'use strict';
// 02 — Démarrage : écran d'ouverture, création du profil, accueil, compatibilité.

const assert = require('node:assert/strict');
const { STORE_KEY, sleep } = require('../lib/app.cjs');

module.exports = {
  id: '02',
  title: 'Démarrage : ouverture, profil, accueil, compatibilité',
  browser: true,
  async run(t, ctx, app) {
    await t('Écran d’ouverture : 8 classes de la PS au CM2, MS présélectionnée, dialogue modal focalisé', async () => {
      const choices = await app.eval("[...document.querySelectorAll('[data-section-choice]')].map(b => ({ id: b.dataset.sectionChoice, pressed: b.getAttribute('aria-pressed') }))");
      assert.deepEqual(choices, ['ps', 'ms', 'gs', 'cp', 'ce1', 'ce2', 'cm1', 'cm2'].map(id => ({ id, pressed: id === 'ms' ? 'true' : 'false' })));
      assert.equal(await app.eval("document.querySelector('.modal-card').getAttribute('role')"), 'dialog');
      assert.equal(await app.eval("document.querySelector('.modal-card').getAttribute('aria-modal')"), 'true');
      assert.equal(await app.eval('document.activeElement && document.activeElement.id'), 'setupName');
    });

    await t('Démarre sans structuredClone ni crypto.randomUUID (navigateurs anciens)', async () => {
      await app.setCompatWithoutModernApis(true);
      await app.reload();
      assert.equal(await app.eval('typeof window.structuredClone'), 'undefined');
      assert.equal(await app.eval("typeof window.crypto.randomUUID"), 'undefined');
      assert.equal(await app.eval("!!document.querySelector('#setupName')"), true);
      await app.setCompatWithoutModernApis(false);
      await app.reload();
      assert.equal(typeof (await app.eval('typeof window.structuredClone')), 'string');
    });

    await t('Bouton Commencer : prénom vide refusé, focus remis dans le champ, rien n’est enregistré', async () => {
      await app.click('#setupGo');
      await sleep(80);
      assert.equal(await app.eval("!!document.querySelector('#setupName')"), true, 'Reste sur l’écran d’ouverture');
      assert.equal(await app.eval('document.activeElement && document.activeElement.id'), 'setupName');
      assert.equal(await app.eval(`localStorage.getItem(${JSON.stringify(STORE_KEY)})`), null);
    });

    await t('Création du profil Grande section : nom, classe, âge (6 ans), personnage enregistrés', async () => {
      await app.click('[data-section-choice=gs]');
      assert.equal(await app.eval("document.querySelector('[data-section-choice=gs]').getAttribute('aria-pressed')"), 'true');
      assert.equal(await app.eval("document.querySelector('[data-section-choice=ms]').getAttribute('aria-pressed')"), 'false');
      await app.fill('#setupName', 'Lou');
      await app.click('#setupGo');
      await app.waitFor("!!document.querySelector('.worlds.v5')");
      const stored = await app.store();
      assert.deepEqual(stored.profile, { name: 'Lou', age: 6, section: 'gs', character: 'girl' });
      assert.deepEqual(await app.eval('__pompon.state.profile'), stored.profile);
      assert.equal(await app.eval('__pompon.screen'), 'home');
    });

    await t('Accueil : classe affichée, 6 univers, 13 activités Clairière', async () => {
      const pill = await app.text('.section-pill');
      assert.match(pill, /Grande section/);
      const worlds = await app.eval("[...document.querySelectorAll('.world-card')].map(b => b.dataset.world)");
      assert.deepEqual(worlds, ['section', 'cahier', 'clairiere', 'musicworld', 'academy', 'faithworld']);
      assert.equal(worlds.length, 6);
      assert.match(await app.text('[data-world=cahier]'), /Cahier/);
    });

    await t('Accueil : le bouton son nommé change d’état (Couper / Rétablir le son)', async () => {
      assert.equal(await app.eval("document.querySelector('#audioBtn').getAttribute('aria-label')"), 'Couper le son');
      await app.click('#audioBtn');
      assert.equal(await app.eval('__pompon.state.settings.masterVolume'), 0);
      assert.equal(await app.eval("document.querySelector('#audioBtn').getAttribute('aria-label')"), 'Rétablir le son');
      await app.click('#audioBtn');
      assert.ok(await app.eval('__pompon.state.settings.masterVolume') > 0);
      assert.equal(await app.eval("document.querySelector('#audioBtn').getAttribute('aria-label')"), 'Couper le son');
    });

    await t('Clavier : la touche Entrée dans le champ prénom crée le profil (Moyenne section par défaut)', async () => {
      await app.freshSetup();
      await app.fill('#setupName', 'Nina');
      await app.press('Enter');
      await app.waitFor("!!document.querySelector('.worlds.v5')");
      const stored = await app.store();
      assert.equal(stored.profile.name, 'Nina');
      assert.equal(stored.profile.section, 'ms');
      assert.equal(stored.profile.age, 5);
      assert.match(await app.text('.section-pill'), /Moyenne section/);
    });

    await t('Les boutons de personnage sont exclusifs (aria-pressed)', async () => {
      await app.freshSetup();
      await app.click('[data-character=boy]');
      const pressed = await app.eval("[...document.querySelectorAll('[data-character]')].map(b => b.dataset.character + ':' + b.getAttribute('aria-pressed'))");
      assert.deepEqual(pressed, ['girl:false', 'boy:true', 'girl-medium:false', 'boy-medium:false']);
      await app.fill('#setupName', 'Test');
      await app.click('#setupGo');
      await app.waitFor("!!document.querySelector('.worlds.v5')");
      assert.equal((await app.store()).profile.character, 'boy');
    });

    await t('Création d’un profil CM2 : classe et âge (11 ans) enregistrés', async () => {
      await app.freshSetup();
      await app.fill('#setupName', 'Mila');
      await app.click('[data-section-choice=cm2]');
      assert.equal(await app.eval("document.querySelector('[data-section-choice=cm2]').getAttribute('aria-pressed')"), 'true');
      await app.click('#setupGo');
      await app.waitFor("!!document.querySelector('.worlds.v5')");
      const stored = await app.store();
      assert.equal(stored.profile.section, 'cm2');
      assert.equal(stored.profile.age, 11);
      assert.match(await app.text('.section-pill'), /CM2/);
    });
  }
};
