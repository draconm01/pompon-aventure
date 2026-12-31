'use strict';
// 05 — Espace parent : portail, classe, persistance, migration, code parental.

const assert = require('node:assert/strict');
const { STORE_KEY, sleep } = require('../lib/app.cjs');

module.exports = {
  id: '05',
  title: 'Espace parent : portail, classe, persistance, PIN',
  browser: true,
  async run(t, ctx, app) {
    await t('Portail parent : mauvaise réponse refusée (focus conservé), bonne réponse ouvre l’espace parent', async () => {
      await app.freshSetup();
      await app.createProfile('Lou', 'gs');
      await app.goHome();
      await app.click('#parentBtn');
      await app.waitFor("!!document.querySelector('#gateInput')");
      assert.equal(await app.eval("document.querySelector('.modal-card').getAttribute('role')"), 'dialog');
      assert.equal(await app.eval('document.activeElement && document.activeElement.id'), 'gateInput');
      const prompt = await app.text('.modal p');
      const match = /(\d+)\s*×\s*(\d+)/.exec(prompt);
      assert.ok(match, 'Énigme de multiplication attendue : ' + prompt);
      const answer = String(Number(match[1]) * Number(match[2]));
      const wrong = String(Number(answer) + 1);
      await app.fill('#gateInput', wrong);
      await app.click('#gateGo');
      await app.waitFor("document.querySelector('#gateError').textContent.includes('Réponse incorrecte')");
      assert.equal(await app.eval("!!document.querySelector('#gateInput')"), true, 'Le portail reste ouvert');
      assert.equal(await app.eval('__pompon.screen'), 'home');
      assert.equal(await app.eval('document.activeElement && document.activeElement.id'), 'gateInput', 'Focus remis dans le champ');
      assert.equal(await app.eval("document.querySelector('#gateInput').value"), '', 'Champ vidé');
      await app.fill('#gateInput', answer);
      await app.click('#gateGo');
      await app.waitFor("__pompon.screen === 'parent' && !!document.querySelector('#pSection')");
      assert.equal(await app.eval("!!document.querySelector('#gateInput')"), false);
      const attempts = await app.eval(`JSON.parse(localStorage.getItem(${JSON.stringify(STORE_KEY + ':parent-attempts')}) || 'null')`);
      assert.deepEqual(attempts, { failures: 0, until: 0 }, 'Compteur d’essais remis à zéro après succès');
    });

    await t('Échap ferme le portail parent et restaure le focus sur le bouton d’origine', async () => {
      await app.goHome();
      await app.eval("document.querySelector('#parentBtn').focus(); true");
      await app.click('#parentBtn');
      await app.waitFor("!!document.querySelector('#gateInput')");
      assert.equal(await app.eval('document.activeElement && document.activeElement.id'), 'gateInput');
      await app.pressEscape();
      await app.waitFor("!document.querySelector('#gateInput') && !document.querySelector('.modal')");
      assert.equal(await app.eval('__pompon.screen'), 'home');
      assert.equal(await app.eval('document.activeElement && document.activeElement.id'), 'parentBtn');
    });

    await t('Bouton Annuler : ferme le portail et restaure le focus', async () => {
      await app.eval("document.querySelector('#parentBtn').focus(); true");
      await app.click('#parentBtn');
      await app.waitFor("!!document.querySelector('#gateInput')");
      await app.click('#gateCancel');
      await app.waitFor("!document.querySelector('#gateInput') && !document.querySelector('.modal')");
      assert.equal(await app.eval('document.activeElement && document.activeElement.id'), 'parentBtn');
    });

    await t('Espace parent : champ Âge remplacé par Classe (8 classes, GS sélectionnée)', async () => {
      await app.openParentSpace();
      assert.equal(await app.eval("document.querySelector('#pAge')"), null);
      assert.match(await app.eval("document.querySelector('#pSection').closest('label').textContent"), /Classe/);
      const options = await app.eval("[...document.querySelectorAll('#pSection option')].map(o => o.value + ':' + o.selected)");
      assert.deepEqual(options, ['ps:false', 'ms:false', 'gs:true', 'cp:false', 'ce1:false', 'ce2:false', 'cm1:false', 'cm2:false']);
    });

    await t('Changement de classe enregistré (PS, âge 4) : modale confirmée, Échap la ferme', async () => {
      await app.fill('#pSection', 'ps');
      await app.click('#saveParent');
      await app.waitFor("!!document.querySelector('.modal[data-app-modal]') && /Réglages enregistrés/.test(document.querySelector('.modal').innerText)", { timeout: 15000 });
      assert.equal(await app.eval("document.querySelector('.modal-card').getAttribute('role')"), 'dialog');
      assert.equal((await app.activeElement()).text, 'Continuer', 'Focus placé sur Continuer');
      await app.pressEscape();
      await app.waitFor("!document.querySelector('.modal') && __pompon.screen === 'parent' && !!document.querySelector('#pSection')");
      const stored = await app.store();
      assert.equal(stored.profile.section, 'ps');
      assert.equal(stored.profile.age, 4);
    });

    await t('Accueil et parcours suivent la nouvelle classe ; rechargement conserve la progression', async () => {
      await app.goHome();
      assert.match(await app.text('.section-pill'), /Petite section/);
      await app.click('[data-world=section]');
      await app.waitFor("__pompon.screen === 'section' && !!document.querySelector('[data-domain-tab]')");
      assert.equal(await app.eval('__pompon.sectionView'), 'maths');
      assert.equal(await app.eval("document.querySelector('.section-activity').dataset.game"), 'ps_compte');
      await app.reload();
      await app.waitFor("!!document.querySelector('.worlds.v5')");
      assert.match(await app.text('.section-pill'), /Petite section/);
      assert.equal(await app.eval('__pompon.state.profile.section'), 'ps');
    });

    await t('Ancien profil sans classe : classe déduite de l’âge (4 ans → PS, 7 ans → CP, 10 ans → CM1)', async () => {
      const stored = await app.store();
      stored.profile = { name: 'Ancien', age: 4, character: 'boy' };
      await app.setStore(stored);
      await app.reload();
      await app.waitFor("!!document.querySelector('.worlds.v5')");
      assert.match(await app.text('.section-pill'), /Petite section/);
      assert.equal(await app.eval('__pompon.profileSection()'), 'ps');
      await app.click('[data-world=section]');
      await app.waitFor("__pompon.screen === 'section' && !!document.querySelector('[data-domain-tab]')");
      assert.equal(await app.eval("document.querySelector('.path-tab.active').dataset.domainTab"), 'maths');
      const stored2 = await app.store();
      stored2.profile = { name: 'Ancien', age: 7, character: 'boy' };
      await app.setStore(stored2);
      await app.reload();
      await app.waitFor("!!document.querySelector('.worlds.v5')");
      assert.match(await app.text('.section-pill'), /CP/);
      assert.equal(await app.eval('__pompon.profileSection()'), 'cp');
      const stored3 = await app.store();
      stored3.profile = { name: 'Ancien', age: 10, character: 'boy' };
      await app.setStore(stored3);
      await app.reload();
      await app.waitFor("!!document.querySelector('.worlds.v5')");
      assert.match(await app.text('.section-pill'), /CM1/);
      assert.equal(await app.eval('__pompon.profileSection()'), 'cm1');
    });

    await t('Code parental : PIN chiffré (PBKDF2) enregistré puis exigé à l’ouverture suivante', async () => {
      await app.eval('localStorage.removeItem(' + JSON.stringify(STORE_KEY + ':parent-attempts') + '); true');
      await app.openParentSpace();
      await app.fill('#pPin', '2580');
      await app.click('#saveParent');
      await app.waitFor("!!document.querySelector('.modal[data-app-modal]') && /Réglages enregistrés/.test(document.querySelector('.modal').innerText)", { timeout: 15000 });
      const stored = await app.store();
      assert.equal(stored.settings.parentPin, '');
      assert.equal(stored.settings.parentPinHash && stored.settings.parentPinHash.version, 1);
      assert.match(stored.settings.parentPinHash.salt, /^[0-9a-f]{32}$/);
      assert.match(stored.settings.parentPinHash.digest, /^[0-9a-f]{64}$/);
      assert.equal(JSON.stringify(stored).includes('2580'), false, 'Le PIN en clair n’est jamais stocké');
      await app.click('.modal button');
      await app.waitFor("!document.querySelector('.modal') && __pompon.screen === 'parent'");
      await app.goHome();
      await app.click('#parentBtn');
      await app.waitFor("!!document.querySelector('#gateInput')");
      assert.match(await app.text('.modal p'), /Entrez votre code parental/);
      assert.equal(await app.eval("document.querySelector('#gateInput').type"), 'password');
      await app.fill('#gateInput', '1111');
      await app.click('#gateGo');
      await app.waitFor("document.querySelector('#gateError').textContent.includes('Code parental incorrect')");
      assert.equal(await app.eval("!!document.querySelector('#gateInput')"), true);
      await app.fill('#gateInput', '2580');
      await app.click('#gateGo');
      await app.waitFor("__pompon.screen === 'parent' && !!document.querySelector('#pSection')", { timeout: 15000 });
    });

    await t('Échap dans l’espace parent reste sans effet sur les réglages (pas de fermeture intempestive)', async () => {
      await app.pressEscape();
      await sleep(80);
      assert.equal(await app.eval('__pompon.screen'), 'parent');
      assert.equal(await app.eval("!!document.querySelector('#pSection')"), true);
    });
  }
};
