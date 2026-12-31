'use strict';
// 09 — Hygiène d’exécution : zéro exception/erreur console/CSP, zéro requête réseau, pas de fuite de globales.

const assert = require('node:assert/strict');

module.exports = {
  id: '09',
  title: 'Hygiène : console, CSP, réseau, globales',
  browser: true,
  async run(t, ctx, app) {
    await t('Parcours complet (profil, jeu, 15 jeux ouverts, portail, espace parent) : aucune exception, erreur console ou violation CSP', async () => {
      await app.freshSetup();
      await app.createProfile('Lou', 'gs');
      await app.goSection();
      await app.selectSectionTab('ps');
      await app.playSectionGame('ps_couleurs', { wrongFirst: true });
      for (const section of ['ps', 'ms', 'gs']) {
        await app.selectSectionTab(section);
        const ids = await app.eval("[...document.querySelectorAll('.section-activity')].map(b => b.dataset.game)");
        for (const id of ids) {
          await app.openGame(id);
          await app.waitFor("!!document.querySelector('.prompt') && document.querySelector('.prompt').textContent.length > 3");
          await app.backFromGame('section');
        }
      }
      await app.goHome();
      await app.click('#parentBtn');
      await app.waitFor("!!document.querySelector('#gateInput')");
      await app.pressEscape();
      await app.waitFor("!document.querySelector('#gateInput')");
      await app.openParentSpace();
      const issues = app.issues.slice();
      assert.deepEqual(issues, [], 'Exceptions / erreurs console / CSP : ' + JSON.stringify(issues));
    });

    await t('Aucune requête externe ni ressource hors de la banque locale autorisée', async () => {
      const allowed = ctx.target.baseUrl ? new URL(ctx.target.baseUrl) : null;
      const unexpected = app.netRequests.filter(raw => {
        if (!allowed) return true;
        let url;
        try { url = new URL(raw); } catch { return true; }
        if (url.origin !== allowed.origin) return true;
        if (url.pathname === allowed.pathname || url.pathname === allowed.pathname.replace(/\/?$/, '/') || url.pathname === allowed.pathname + 'index.html') return false;
        if (url.pathname === '/favicon.ico') return false;
        const root = allowed.pathname.replace(/index\.html$/, '').replace(/\/?$/, '/');
        if (!url.pathname.startsWith(root)) return true;
        const asset = url.pathname.slice(root.length);
        if (/^audio\/[A-Za-z0-9][A-Za-z0-9_-]{0,95}\.(mp3|wav)$/.test(asset)) return false;
        if (/^(sw\.js|manifest\.webmanifest|offline-manifest\.json|icon\.svg|icons\/[A-Za-z0-9_-]+\.(svg|png))$/.test(asset)) return false;
        return true;
      });
      assert.deepEqual(unexpected, [], 'Requêtes réseau inattendues : ' + JSON.stringify(unexpected));
    });

    await t('Sans drapeau de test : aucun hook ni globale applicative exposée', async () => {
      await app.setTestHook(false);
      await app.reload();
      assert.equal(await app.eval("!!document.querySelector('.worlds.v5')"), true, 'L’application fonctionne normalement sans le drapeau');
      // window.screen est un objet natif du navigateur : on ne teste que les noms propres à l'application.
      const globals = await app.eval("['__pompon','__POMPON_TEST__','state','game','sectionView','profileSection','startGame','go','render','shell','persist','loadState','saveState','sanitizeState','SECTION_ROUNDS','SECTION_GAMES','SECTIONS'].map(k => k + ':' + typeof window[k])");
      for (const entry of globals) {
        assert.match(entry, /^[A-Za-z_$][A-Za-z0-9_$]*:undefined$/, 'Globale exposée sans drapeau : ' + entry);
      }
      await app.setTestHook(true);
      await app.reload();
      assert.equal(await app.eval("typeof window.__pompon"), 'object');
      assert.equal(await app.eval('Object.isFrozen(window.__pompon)'), true, 'Le hook de test est figé');
    });
  }
};
