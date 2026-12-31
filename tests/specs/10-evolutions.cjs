'use strict';
// 10 — Évolutions : sortie de page propre, voix naturelle avec repli local, annonce des boutons, plein écran, syllabes prononcées.

const assert = require('node:assert/strict');
const { STORE_KEY, sleep } = require('../lib/app.cjs');

const SOURCE_VOICES = [
  { name: 'Microsoft Paul - French (France)', lang: 'fr-FR', voiceURI: 'paul', localService: true },
  { name: 'Microsoft Julie - French (France)', lang: 'fr-FR', voiceURI: 'julie', localService: true },
  { name: 'Microsoft Hortense - French (France)', lang: 'fr-FR', voiceURI: 'hortense', localService: true },
  { name: 'Google français', lang: 'fr-FR', voiceURI: 'google', localService: false },
  { name: 'Microsoft Denise Online (Natural) - French (France)', lang: 'fr-FR', voiceURI: 'denise', localService: false }
];

const STUB_SPEECH = `(() => {
  window.__voiceSpy = { said: [], last: null, cancel: 0 };
  window.SpeechSynthesisUtterance = function (text) {
    this.text = text; this.lang = ''; this.voice = null; this.rate = 1; this.pitch = 1; this.volume = 1;
    this.onstart = null; this.onend = null; this.onerror = null;
  };
  speechSynthesis.getVoices = () => window.__voiceList || [];
  speechSynthesis.cancel = () => { window.__voiceSpy.cancel++; };
  speechSynthesis.speak = u => {
    const entry = { text: u.text, voice: u.voice && u.voice.name, uri: u.voice && u.voice.voiceURI, pitch: u.pitch, rate: u.rate, onerror: u.onerror };
    window.__voiceSpy.said.push(entry.text);
    window.__voiceSpy.last = entry;
  };
  return true;
})()`;

function setOnline(app, value) {
  return app.eval(`Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => ${value ? 'true' : 'false'} }); true`);
}

module.exports = {
  id: '10',
  title: 'Évolutions : sortie de page, voix naturelle, annonce des boutons, plein écran',
  browser: true,
  async run(t, ctx, app) {
    await t('Sortie de page : la lecture vocale est coupée et les minuteries de jeu sont annulées (rechargement immédiat)', async () => {
      await app.freshSetup();
      await app.createProfile('Lou', 'gs');
      await app.eval(`(() => {
        window.__cancelCalls = 0; window.__origCancel = speechSynthesis.cancel;
        speechSynthesis.cancel = function () { window.__cancelCalls++; };
        window.__savedTimeout = window.setTimeout;
        window.setTimeout = (fn, ms, ...rest) => (ms >= 100 && ms < 5000) ? window.__nativeSetTimeout(fn, 450, ...rest) : window.__savedTimeout(fn, ms, ...rest);
      })(); true`);
      try {
        await app.goSection();
        await app.selectSectionTab('gs');
        await app.openGame('gs_calcule');
        const correct = await app.eval('__pompon.game.data.correct');
        const before = await app.eval('window.__cancelCalls');
        const ctxBefore = await app.eval(`(() => {
          document.querySelector('[data-pick="${correct}"]').click();
          const etat = __pompon.audioDiagnostics.contextState;
          window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: false }));
          return etat;
        })()`);
        assert.equal(await app.eval('__pompon.game.locked'), true);
        assert.notEqual(ctxBefore, 'non initialisé', 'AudioContext créé pendant l’exercice');
        assert.ok(await app.eval('window.__cancelCalls') > before, 'speechSynthesis.cancel() appelé sur pagehide');
        assert.equal(await app.eval('__pompon.audioDiagnostics.contextState'), 'non initialisé', 'AudioContext libéré sur pagehide');
        await sleep(650);
        assert.equal(await app.eval('__pompon.game.round'), 0, 'La manche suivante programmée ne se déclenche plus après pagehide');
        assert.equal(await app.eval("!!document.querySelector('.modal')"), false);
        const afterHide = await app.eval('window.__cancelCalls');
        await app.eval("window.dispatchEvent(new Event('beforeunload')); true");
        assert.ok(await app.eval('window.__cancelCalls') > afterHide, 'speechSynthesis.cancel() appelé aussi sur beforeunload');
      } finally {
        await app.eval('speechSynthesis.cancel = window.__origCancel; true');
        await app.reload();
        await app.waitFor("!!document.querySelector('.worlds.v5')");
      }
    });

    await t('Voix automatique : la plus naturelle en ligne, repli sur une voix locale hors ligne, hauteur adoucie', async () => {
      await app.goHome();
      await app.eval(`window.__voiceList = ${JSON.stringify(SOURCE_VOICES)}; ${STUB_SPEECH}; true`);
      await setOnline(app, true);
      try {
        await app.click('#repeatWelcome');
        const online = await app.eval('window.__voiceSpy.last');
        assert.equal(online.voice, 'Microsoft Denise Online (Natural) - French (France)', 'Voix naturelle prioritaire en ligne');
        assert.equal(online.pitch, 1.06, 'Hauteur adoucie pour la voix de Pompon');
        assert.equal(online.rate, 0.96);
        assert.match(online.text, /Bonjour/);

        await setOnline(app, false);
        await app.click('#repeatWelcome');
        const offline = await app.eval('window.__voiceSpy.last');
        assert.equal(offline.voice, 'Microsoft Julie - French (France)', 'Hors ligne : meilleure voix locale féminine');
        assert.equal(offline.uri, 'julie');

        await setOnline(app, true);
        await app.eval("__pompon.state.settings.childVoiceId = 'google'; true");
        await app.click('#repeatWelcome');
        assert.equal((await app.eval('window.__voiceSpy.last')).voice, 'Google français', 'Choix explicite du parent respecté en ligne');

        await setOnline(app, false);
        await app.click('#repeatWelcome');
        assert.equal((await app.eval('window.__voiceSpy.last')).voice, 'Microsoft Julie - French (France)', 'Choix en ligne indisponible hors ligne : repli local');

        await setOnline(app, true);
        await app.eval("__pompon.state.settings.childVoiceId = ''; window.__voiceSpy.last = null; true");
        // Repli local après échec de la voix en ligne
        await app.eval(`(() => {
          const originalSpeak = speechSynthesis.speak;
          speechSynthesis.speak = u => {
            window.__voiceSpy.said.push(u.text);
            window.__voiceSpy.last = { text: u.text, voice: u.voice && u.voice.name, uri: u.voice && u.voice.voiceURI, pitch: u.pitch, rate: u.rate };
            if (u.voice && u.voice.localService !== true) { if (u.onerror) u.onerror({ error: 'synthesis-failed' }); }
          };
          window.__restoreSpeak = () => { speechSynthesis.speak = originalSpeak; };
        })(); true`);
        await app.click('#repeatWelcome');
        const fallback = await app.eval('window.__voiceSpy.last');
        assert.equal(fallback.voice, 'Microsoft Julie - French (France)', 'Échec de la voix en ligne : nouvelle tentative avec la voix locale');
        await app.eval('window.__restoreSpeak(); window.__restoreSpeak = null; true');
      } finally {
        await app.reload();
        await app.waitFor("!!document.querySelector('.worlds.v5')");
      }
    });

    await t('Espace parent : voix françaises en ligne et hors ligne listées, réglage « Annoncer les boutons » coché par défaut', async () => {
      await app.eval(`window.__voiceList = ${JSON.stringify(SOURCE_VOICES)}; ${STUB_SPEECH}; true`);
      await app.openParentSpace();
      const options = await app.eval("[...document.querySelectorAll('#pChildVoice option')].map(o => o.value + '|' + o.textContent)");
      assert.match(options[0], /^\|Automatique/, 'Option automatique en premier');
      assert.ok(options.some(o => o.startsWith('denise|') && /en ligne/.test(o)), 'Voix naturelle en ligne proposée');
      assert.ok(options.some(o => o.startsWith('google|') && /en ligne/.test(o)), 'Voix Google proposée');
      assert.ok(options.some(o => o.startsWith('julie|') && /hors ligne/.test(o)), 'Voix locale marquée hors ligne');
      assert.equal(options.length, 6);
      assert.equal(await app.eval("document.querySelector('#pAnnounce').checked"), true);
      assert.match(await app.text("label.switch:has(#pAnnounce)"), /Annoncer les boutons/);
      await app.reload();
      await app.waitFor("!!document.querySelector('.worlds.v5')");
    });

    await t('Annonce vocale : le focus clavier lit le nom du bouton, sauf Réécouter, espace parent, et après un appui tactile', async () => {
      await app.eval(`window.__voiceList = ${JSON.stringify(SOURCE_VOICES.filter(v => v.localService))}; ${STUB_SPEECH}; true`);
      await app.goHome();
      await app.eval('window.__voiceSpy.said = []; document.querySelector("#dailyMission").focus(); true');
      assert.deepEqual(await app.eval('window.__voiceSpy.said'), ['Commencer'], 'Bouton de l’accueil annoncé');
      await app.eval('window.__voiceSpy.said = []; document.querySelector("[data-world=cahier]").focus(); true');
      assert.match((await app.eval('window.__voiceSpy.said[0]')) || '', /Le Cahier magnifique/, 'Carte d’univers annoncée');

      await app.eval('window.__voiceSpy.said = []; document.dispatchEvent(new Event("pointerdown", { bubbles: true })); document.querySelector("#audioBtn").focus(); true');
      assert.deepEqual(await app.eval('window.__voiceSpy.said'), [], 'Pas d’annonce juste après un appui tactile');
      await sleep(750);
      await app.eval('document.querySelector("#dailyMission").focus(); true');
      assert.deepEqual(await app.eval('window.__voiceSpy.said'), ['Commencer'], 'L’annonce revient après le délai tactile');

      // Exclusions : Réécouter et Accueil/Espace parent
      await app.eval('window.__voiceSpy.said = []; document.querySelector("#parentBtn").focus(); true');
      assert.deepEqual(await app.eval('window.__voiceSpy.said'), [], 'Bouton Espace parent non annoncé');

      await app.goSection();
      await app.selectSectionTab('gs');
      await app.openGame('gs_calcule');
      await sleep(80);
      await app.eval('window.__voiceSpy.said = []; document.querySelector("#repeatPrompt").focus(); true');
      assert.deepEqual(await app.eval('window.__voiceSpy.said'), [], 'Bouton Réécouter non annoncé');
      await app.eval('window.__voiceSpy.said = []; document.querySelector("#backFromGame").focus(); true');
      assert.deepEqual(await app.eval('window.__voiceSpy.said'), ['← Retour'], 'Bouton Retour annoncé');
      await app.backFromGame('section');

      // Portail parent exclu
      await app.goHome();
      await app.click('#parentBtn');
      await app.waitFor("!!document.querySelector('#gateInput')");
      await app.eval('window.__voiceSpy.said = []; document.querySelector("#gateCancel").focus(); document.querySelector("#gateGo").focus(); true');
      assert.deepEqual(await app.eval('window.__voiceSpy.said'), [], 'Boutons du portail parent non annoncés');
      await app.pressEscape();
      await app.waitFor("!document.querySelector('#gateInput')");

      // Espace parent exclu
      await app.openParentSpace();
      await app.eval('window.__voiceSpy.said = []; document.querySelector("#saveParent").focus(); document.querySelector("#testChildVoice").focus(); document.querySelector("#resetAll").focus(); true');
      assert.deepEqual(await app.eval('window.__voiceSpy.said'), [], 'Boutons de l’espace parent non annoncés');
    });

    await t('Réglage « Annoncer les boutons » décoché : plus d’annonce, réglage enregistré', async () => {
      await app.eval('window.__voiceSpy.said = []; true');
      await app.click('#pAnnounce');
      assert.equal(await app.eval("document.querySelector('#pAnnounce').checked"), false);
      await app.click('#saveParent');
      await app.waitFor("!!document.querySelector('.modal[data-app-modal]') && /Réglages enregistrés/.test(document.querySelector('.modal').innerText)", { timeout: 15000 });
      await app.click('.modal button');
      await app.waitFor("!document.querySelector('.modal') && __pompon.screen === 'parent'");
      assert.equal((await app.store()).settings.announceButtons, false, 'Réglage persisté');
      await app.goHome();
      await app.eval('window.__voiceSpy.said = []; document.querySelector("#dailyMission").focus(); true');
      assert.deepEqual(await app.eval('window.__voiceSpy.said'), [], 'Aucune annonce quand le réglage est désactivé');
      const stored = await app.store();
      stored.settings.announceButtons = true;
      await app.setStore(stored);
      await app.eval("__pompon.state.settings.announceButtons = true; true");
    });

    await t('Plein écran : bouton nommé, bascule immersive de repli et aria-pressed synchronisé', async () => {
      await app.goHome();
      assert.equal(await app.eval("document.querySelector('#fullscreenBtn').getAttribute('aria-label')"), 'Passer en plein écran');
      assert.equal(await app.eval("document.querySelector('#fullscreenBtn').getAttribute('aria-pressed')"), 'false');
      assert.equal(await app.eval("document.querySelector('#fullscreenBtn').textContent.trim()"), '⛶');

      // API indisponible : repli sur le mode immersif
      await app.eval("Object.defineProperty(document.documentElement, 'requestFullscreen', { configurable: true, value: undefined }); Object.defineProperty(document.documentElement, 'webkitRequestFullscreen', { configurable: true, value: undefined }); true");
      await app.click('#fullscreenBtn');
      assert.equal(await app.eval("document.querySelector('#app').classList.contains('immersive')"), true, 'Mode immersif activé');
      assert.equal(await app.eval("document.querySelector('#fullscreenBtn').getAttribute('aria-label')"), 'Quitter le plein écran');
      assert.equal(await app.eval("document.querySelector('#fullscreenBtn').getAttribute('aria-pressed')"), 'true');
      assert.equal(await app.eval("getComputedStyle(document.querySelector('.footer-note')).display"), 'none', 'Pied de page masqué en immersion');
      assert.equal(await app.eval("getComputedStyle(document.querySelector('.brand')).display"), 'none', 'Titre masqué en immersion');

      // Le mode immersif survit à un changement d’écran
      await app.eval("__pompon.go('mission'); true");
      await app.waitFor("__pompon.screen === 'mission'");
      assert.equal(await app.eval("document.querySelector('#app').classList.contains('immersive')"), true);
      assert.equal(await app.eval("document.querySelector('#fullscreenBtn').getAttribute('aria-pressed')"), 'true');

      await app.click('#fullscreenBtn');
      assert.equal(await app.eval("document.querySelector('#app').classList.contains('immersive')"), false);
      assert.equal(await app.eval("document.querySelector('#fullscreenBtn').getAttribute('aria-label')"), 'Passer en plein écran');
      assert.equal(await app.eval("document.querySelector('#fullscreenBtn').getAttribute('aria-pressed')"), 'false');
      assert.notEqual(await app.eval("getComputedStyle(document.querySelector('.footer-note')).display"), 'none', 'Pied de page visible hors immersion');

      // API disponible : plein écran natif simulé
      await app.reload();
      await app.waitFor("!!document.querySelector('.worlds.v5')");
      await app.eval(`(() => {
        window.__fs = { requested: 0, exited: 0, fake: false };
        document.documentElement.requestFullscreen = function () { window.__fs.requested++; window.__fs.fake = true; return Promise.resolve(); };
        document.exitFullscreen = function () { window.__fs.exited++; window.__fs.fake = false; return Promise.resolve(); };
        Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => window.__fs.fake ? document.documentElement : null });
      })(); true`);
      await app.click('#fullscreenBtn');
      await sleep(30);
      await app.eval("document.dispatchEvent(new Event('fullscreenchange')); true");
      assert.equal(await app.eval('window.__fs.requested'), 1);
      assert.equal(await app.eval("document.querySelector('#fullscreenBtn').getAttribute('aria-pressed')"), 'true');
      assert.equal(await app.eval("document.querySelector('#fullscreenBtn').getAttribute('aria-label')"), 'Quitter le plein écran');
      assert.equal(await app.eval("document.querySelector('#app').classList.contains('immersive')"), false, 'Pas de mode immersif quand le plein écran natif fonctionne');
      await app.click('#fullscreenBtn');
      await sleep(30);
      await app.eval("document.dispatchEvent(new Event('fullscreenchange')); true");
      assert.equal(await app.eval('window.__fs.exited'), 1);
      assert.equal(await app.eval("document.querySelector('#fullscreenBtn').getAttribute('aria-pressed')"), 'false');
      assert.equal(await app.eval("document.querySelector('#fullscreenBtn').getAttribute('aria-label')"), 'Passer en plein écran');
      await app.reload();
      await app.waitFor("!!document.querySelector('.worlds.v5')");
    });

    await t('Syllabes : le vocal prononce le son de la syllabe au lieu de l’épeler en lettres', async () => {
      await app.eval(`window.__voiceList = ${JSON.stringify(SOURCE_VOICES)}; ${STUB_SPEECH}; true`);
      await app.eval('__pompon.startGame("letters"); true');
      await app.waitFor("__pompon.screen === 'game' && __pompon.game && __pompon.game.type === 'letters' && !!__pompon.game.data");
      const info = JSON.parse(await app.eval('JSON.stringify({ syl: __pompon.game.data.syllable, multi: __pompon.game.data.correctIds.size > 1, say: (__pompon.data.SPOKEN_SYLLABLES[__pompon.game.data.syllable] || __pompon.game.data.syllable) })'));
      assert.ok(info.syl && info.syl.length >= 2, 'Syllabe de la première manche');
      assert.equal(await app.eval("document.querySelector('.target-word').textContent"), info.syl, 'Écriture de la syllabe inchangée à l’écran');

      await app.waitFor('window.__voiceSpy.said.length > 0');
      const autoPrompt = await app.eval('window.__voiceSpy.said[0]');
      const expected = info.multi
        ? `Écoute : « ${info.say} ». Trouve toutes les images dont le mot commence par « ${info.say} ».`
        : `Écoute : « ${info.say} ». Touche l’image dont le mot commence par « ${info.say} ».`;
      assert.equal(autoPrompt, expected, 'Consigne : la syllabe est prononcée comme un son, pas épelée');
      assert.equal(/(?:^|\s)[Bb]\s*[-–]\s*[Aa](?:\s|$)/.test(autoPrompt), false, 'Aucun épelage « B-A » dans la consigne');

      await app.eval('window.__voiceSpy.said = []; true');
      await app.click('#hearSyllable');
      assert.deepEqual(await app.eval('window.__voiceSpy.said'), [`${info.say}… ${info.say}.`], 'Bouton Réécouter : syllabe prononcée, jamais épelée');
      await app.reload();
      await app.waitFor("!!document.querySelector('.worlds.v5')");
    });

    await t('Choix d’une image : le vocal dit le nom de l’image sans répéter la consigne', async () => {
      await app.eval(`window.__voiceList = ${JSON.stringify(SOURCE_VOICES)}; ${STUB_SPEECH}; true`);
      await app.eval('__pompon.startGame("letters"); true');
      await app.waitFor("__pompon.screen === 'game' && __pompon.game && __pompon.game.type === 'letters' && !!__pompon.game.data");
      assert.equal(await app.eval("document.querySelectorAll('[data-id]').length"), 3, 'Trois images proposées au premier défi');
      await app.waitFor('window.__voiceSpy.said.length > 0');
      await app.eval('window.__voiceSpy.said = []; true');

      const round = JSON.parse(await app.eval('JSON.stringify({ choices: __pompon.game.data.choices.map(c => ({ id: c.id, label: c.label })), correct: [...__pompon.game.data.correctIds] })'));
      const correctChoice = round.choices.find(c => round.correct.includes(c.id));
      const wrongChoice = round.choices.find(c => !round.correct.includes(c.id));
      assert.ok(correctChoice && wrongChoice, 'Un choix correct et un choix incorrect sont proposés');

      await app.click(`[data-id="${wrongChoice.id}"]`);
      assert.deepEqual(await app.eval('window.__voiceSpy.said'), [wrongChoice.label], 'Mauvaise image : le vocal dit son nom');
      await sleep(220);
      assert.deepEqual(await app.eval('window.__voiceSpy.said'), [wrongChoice.label], 'Aucun énoncé relu après une mauvaise image');

      await app.click(`[data-id="${correctChoice.id}"]`);
      await app.waitFor('window.__voiceSpy.said.length >= 2');
      assert.deepEqual((await app.eval('window.__voiceSpy.said')).slice(0, 2), [wrongChoice.label, correctChoice.label], 'Bonne image : le vocal dit son nom');
      if (round.correct.length > 1) {
        await sleep(260);
        assert.deepEqual(await app.eval('window.__voiceSpy.said'), [wrongChoice.label, correctChoice.label], 'La consigne n’est pas répétée après le choix d’une image');
      }

      await app.eval('window.__voiceSpy.said = []; true');
      await app.eval('__pompon.startGame("first_sound"); true');
      await app.waitFor("__pompon.screen === 'game' && __pompon.game && __pompon.game.type === 'first_sound' && !!__pompon.game.data");
      await app.waitFor('window.__voiceSpy.said.length > 0');
      const target = JSON.parse(await app.eval('JSON.stringify({ id: __pompon.game.data.target.id, label: __pompon.game.data.target.label })'));
      await app.eval('window.__voiceSpy.said = []; true');
      await app.click(`[data-word="${target.id}"]`);
      assert.equal(await app.eval('window.__voiceSpy.said[0]'), target.label, 'Jeu du premier son : le nom de l’image choisie est dit');
      await app.reload();
      await app.waitFor("!!document.querySelector('.worlds.v5')");
    });

    await t('Mauvaise réponse : son d’erreur et image en surbrillance rouge', async () => {
      const fakeAudio = `(() => {
        window.__fxSpy = { tones: [] };
        window.__fxReady = false;
        function Param() { this.value = 0; }
        Param.prototype.setValueAtTime = function () {};
        Param.prototype.exponentialRampToValueAtTime = function () {};
        function Gain() { this.gain = new Param(); }
        Gain.prototype.connect = function (n) { return n; };
        function Osc() { this.frequency = new Param(); this.type = 'sine'; }
        Osc.prototype.connect = function (n) { return n; };
        Osc.prototype.start = function () { window.__fxSpy.tones.push({ freq: this.frequency.value, type: this.type }); };
        Osc.prototype.stop = function () {};
        window.AudioContext = function () {
          this.currentTime = 0; this.destination = {};
          Object.defineProperty(this, 'state', { get: () => window.__fxReady ? 'running' : 'suspended' });
          this.createOscillator = () => new Osc();
          this.createGain = () => new Gain();
          this.resume = () => Promise.resolve();
          this.close = () => Promise.resolve();
        };
        window.webkitAudioContext = window.AudioContext;
      })();`;
      const scriptId = await app.addScript(fakeAudio);
      try {
        await app.reload();
        await app.waitFor("!!document.querySelector('.worlds.v5')");
        await app.eval(`window.__voiceList = ${JSON.stringify(SOURCE_VOICES)}; ${STUB_SPEECH}; window.__fxReady = true; __pompon.state.settings.effectsEnabled = true; __pompon.state.settings.musicEnabled = false; __pompon.state.settings.masterVolume = 0.9; __pompon.state.settings.effectsVolume = 0.7; true`);

        await app.eval('__pompon.startGame("letters"); true');
        await app.waitFor("__pompon.screen === 'game' && __pompon.game && __pompon.game.type === 'letters' && !!__pompon.game.data");
        await app.waitFor('window.__voiceSpy.said.length > 0');
        await app.eval('window.__voiceSpy.said = []; window.__fxSpy.tones = []; true');

        const wrongInfo = JSON.parse(await app.eval(`(() => {
          const d = __pompon.game.data;
          const id = d.choices.map(c => c.id).find(x => !d.correctIds.has(x));
          return JSON.stringify({ id, label: d.choices.find(c => c.id === id).label });
        })()`));
        assert.ok(wrongInfo.id, 'Une mauvaise image est disponible');
        await app.click(`[data-id="${wrongInfo.id}"]`);
        assert.equal(await app.eval('window.__voiceSpy.said[0]'), wrongInfo.label, 'Le nom de la mauvaise image est dit');
        await sleep(220);
        const wrong = JSON.parse(await app.eval(`(() => {
          const b = document.querySelector('[data-id="' + ${JSON.stringify(wrongInfo.id)} + '"]');
          const cs = getComputedStyle(b);
          return JSON.stringify({ cls: b.className, dim: b.classList.contains('dim'), border: cs.borderTopColor, bg: cs.backgroundImage });
        })()`));
        assert.match(wrong.cls, /\bwrong\b/, 'La mauvaise image porte la classe wrong');
        assert.equal(wrong.dim, false, 'La mauvaise image n’est plus atténuée');
        assert.equal(wrong.border, 'rgb(229, 72, 77)', 'Bordure rouge');
        assert.match(wrong.bg, /255, 245, 244|255, 224, 222/, 'Fond rouge clair');
        const tones = await app.eval('window.__fxSpy.tones.slice()');
        assert.deepEqual(tones, [{ freq: 233, type: 'sawtooth' }, { freq: 185, type: 'sawtooth' }], 'Deux notes d’erreur, une seule fois');
        assert.equal(await app.eval('__pompon.audioDiagnostics.lastEffectStatus'), 'OK');

        await app.eval('window.__fxSpy.tones = []; __pompon.startGame("visual_detective"); true');
        await app.waitFor("__pompon.screen === 'game' && __pompon.game && __pompon.game.type === 'visual_detective' && !!__pompon.game.data");
        await app.waitFor('window.__voiceSpy.said.length > 0');
        const wrongIdx = await app.eval('(() => { const d = __pompon.game.data; return d.items.findIndex(x => x !== d.target); })()');
        assert.ok(wrongIdx >= 0, 'Une mauvaise image est disponible');
        await app.eval('window.__voiceSpy.said = []; window.__fxSpy.tones = []; true');
        await app.click(`[data-detect="${wrongIdx}"]`);
        assert.equal(await app.eval(`document.querySelector('[data-detect="${wrongIdx}"]').classList.contains('wrong')`), true, 'Mauvaise image du jeu Détective en rouge');
        assert.equal((await app.eval('window.__fxSpy.tones.slice()')).length, 2, 'Son d’erreur joué aussi pour answer()');
      } finally {
        await app.removeScript(scriptId);
        await app.reload();
        await app.waitFor("!!document.querySelector('.worlds.v5')");
      }
    });

    await t('Lexique enrichi : manches de syllabes cohérentes et jeu « Sens propre, sens figuré » joué en entier', async () => {
      await app.reload();
      await app.waitFor("!!document.querySelector('.worlds.v5')");
      const data = JSON.parse(await app.eval('JSON.stringify({ rounds: __pompon.data.syllableRounds, words: __pompon.data.wordBank, expanded: __pompon.data.SENSE_EXPRESSIONS })'));
      const byId = new Map(data.words.map(w => [w.id, w]));
      assert.equal(byId.size, data.words.length, 'Identifiants de mots uniques');
      assert.ok(data.words.length >= 120, 'Vocabulaire enrichi (' + data.words.length + ' mots)');
      assert.ok(data.rounds.length >= 85, 'Manches de syllabes enrichies (' + data.rounds.length + ')');
      const syllables = new Set(data.rounds.map(r => r.syllable));
      assert.ok(syllables.size >= 80, 'Syllabes distinctes couvertes (' + syllables.size + ')');
      for (const round of data.rounds) {
        assert.equal(new Set(round.choices).size, 3, '3 choix distincts pour « ' + round.syllable + ' »');
        for (const id of round.choices) assert.ok(byId.has(id), 'Mot inconnu ' + id + ' dans la manche « ' + round.syllable + ' »');
        assert.ok(round.correct.length >= 1, 'Au moins une bonne réponse pour « ' + round.syllable + ' »');
        for (const id of round.correct) assert.ok(round.choices.includes(id), 'Bonne réponse absente des choix : ' + id);
        const expected = round.choices.filter(id => byId.get(id).syllable === round.syllable).sort();
        assert.deepEqual(round.correct.slice().sort(), expected, 'Bonnes réponses = mots de la syllabe « ' + round.syllable + ' »');
      }
      assert.ok(data.expanded.length >= 16, 'Banque d’expressions suffisante (' + data.expanded.length + ')');
      assert.equal(new Set(data.expanded.map(e => e.say)).size, data.expanded.length, 'Expressions uniques');
      for (const e of data.expanded) {
        for (const key of ['say', 'meaning', 'icon', 'hint']) assert.ok(typeof e[key] === 'string' && e[key].length > 1, 'Champ ' + key + ' de ' + e.say);
        assert.ok(e.literal && e.literal.icon && e.literal.label && e.other && e.other.icon && e.other.label, 'Options de ' + e.say);
        assert.notEqual(e.meaning, e.literal.label, 'Sens figuré distinct du sens propre : ' + e.say);
      }

      await app.eval('__pompon.startGame("letters"); true');
      await app.waitFor("__pompon.screen === 'game' && __pompon.game && __pompon.game.type === 'letters' && !!__pompon.game.data");
      const deck = JSON.parse(await app.eval('JSON.stringify({ order: __pompon.game.syllableDeck.map(r => r.syllable), current: __pompon.game.data.syllable })'));
      assert.ok(deck.order.length >= 80, 'Paquet de syllabes (' + deck.order.length + ')');
      assert.equal(new Set(deck.order).size, deck.order.length, 'Une seule manche par syllabe dans le paquet');
      assert.equal(deck.current, deck.order[0], 'La première manche suit le paquet mélangé');
      assert.notEqual(deck.order.join('|'), [...syllables].join('|'), 'Le paquet n’est pas dans l’ordre alphabétique du lexique');
      await app.reload();
      await app.waitFor("!!document.querySelector('.worlds.v5')");

      await app.goSection();
      await app.selectSectionTab('gs');
      const before = await app.eval('__pompon.state.sessions.length');
      const result = await app.playSectionGame('gs_expressions');
      assert.equal(result.stars, 3, 'Jeu d’expressions terminé avec 3 étoiles');
      const session = JSON.parse(await app.eval('JSON.stringify(__pompon.state.sessions[__pompon.state.sessions.length - 1])'));
      assert.equal(session.game, 'gs_expressions');
      assert.equal(session.skill, 'langage');
      assert.equal(session.correct, 5, '5 expressions réussies');
      assert.equal(await app.eval('__pompon.state.sessions.length'), before + 1);
    });

    await t('Atelier des mots : 4 ateliers (son, graphème, syllabes, phonème) joués en entier', async () => {
      await app.reload();
      await app.waitFor("!!document.querySelector('.worlds.v5')");
      await app.eval(`window.__voiceList = ${JSON.stringify(SOURCE_VOICES)}; ${STUB_SPEECH}; true`);
      const data = JSON.parse(await app.eval('JSON.stringify({ sounds: __pompon.data.ATELIER_SOUNDS, graphemes: __pompon.data.ATELIER_GRAPHEMES, syllableWords: __pompon.data.ATELIER_SYLLABLE_WORDS, pairs: __pompon.data.PHONEME_PAIRS })'));
      assert.ok(data.sounds.length >= 6, 'Sons de l’atelier (' + data.sounds.length + ')');
      assert.ok(data.graphemes.length >= 8, 'Graphèmes de l’atelier (' + data.graphemes.length + ')');
      assert.ok(data.syllableWords.length >= 20, 'Mots à syllabes (' + data.syllableWords.length + ')');
      assert.ok(data.pairs.length >= 5, 'Paires de phonèmes (' + data.pairs.length + ')');
      for (const g of data.graphemes) assert.equal(g.before + g.answer + g.after, g.word, 'Graphème cohérent pour ' + g.word);
      for (const w of data.syllableWords) assert.equal(w.syllables.join(''), w.label, 'Découpage syllabique cohérent pour ' + w.label);
      for (const snd of data.sounds) assert.ok([snd.correct, ...snd.wrongs].every(o => o.label && o.emoji), 'Options du son ' + snd.sound);
      for (const pair of data.pairs) assert.ok(pair.source.label && pair.target.label && pair.swapWord, 'Paire de phonèmes valide');

      await app.eval('__pompon.startGame("atelier_mots"); true');
      const kinds = ['sound', 'grapheme', 'syllables', 'phoneme'];
      for (let i = 0; i < 4; i++) {
        await app.waitFor(`__pompon.screen === 'game' && __pompon.game && __pompon.game.type === 'atelier_mots' && __pompon.game.round === ${i} && !!__pompon.game.data && __pompon.game.data.kind === '${kinds[i]}'`);
        const d = JSON.parse(await app.eval('JSON.stringify({ kind: __pompon.game.data.kind, correct: __pompon.game.data.correct, syllables: __pompon.game.data.syllables || null })'));
        if (d.kind === 'syllables') {
          assert.ok(Array.isArray(d.syllables) && d.syllables.length >= 2, 'Syllabes du mot à assembler');
          for (const syl of d.syllables) {
            await app.eval(`(() => { const b = [...document.querySelectorAll('.syllable-tile')].find(x => x.dataset.syllable === ${JSON.stringify(syl)} && !x.disabled); if (b) b.click(); return !!b; })()`);
            await sleep(40);
          }
        } else {
          assert.equal(await app.eval("document.querySelectorAll('[data-atelier]').length"), 3, '3 options pour l’atelier ' + d.kind);
          await app.click(`[data-atelier="${d.correct}"]`);
        }
        await app.waitFor(`(__pompon.game && __pompon.game.round === ${i + 1} && !!__pompon.game.data) || !!document.querySelector('.modal[data-app-modal]')`);
      }
      await app.waitFor("!!document.querySelector('.modal[data-app-modal]') && /Bravo/.test(document.getElementById('resultModalTitle').textContent)");
      const session = JSON.parse(await app.eval('JSON.stringify(__pompon.state.sessions[__pompon.state.sessions.length - 1])'));
      assert.equal(session.game, 'atelier_mots');
      assert.equal(session.skill, 'lecture');
      assert.equal(session.correct, 4, '4 ateliers réussis');
      assert.equal(session.attempts, 4, 'Une tentative par atelier sans erreur');
      assert.equal(session.stars, 3);
      await app.click('.modal[data-app-modal] .primary');
      await app.waitFor("!document.querySelector('.modal')");
      await app.reload();
      await app.waitFor("!!document.querySelector('.worlds.v5')");
    });

    await t('Charte de sobriété : accueil, Cahier, jeu de syllabes et sens propre sans blocs de texte superflus', async () => {
      await app.reload();
      await app.waitFor("!!document.querySelector('.worlds.v5')");
      const home = JSON.parse(await app.eval(`JSON.stringify({
        note: !!document.querySelector('.prototype-note'),
        hero: [...document.querySelectorAll('.hero p')].map(p => p.textContent.trim()).filter(Boolean),
        mission: (document.querySelector('.mission-banner p') || {}).textContent || '',
        footer: (document.querySelector('.footer-note') || {}).textContent || ''
      })`));
      assert.equal(home.note, false, 'Plus de note de maquette sur l’accueil');
      assert.equal(home.hero.some(t => /t’accompagne/.test(t)), false, 'Plus de paragraphe adulte dans le héros');
      assert.ok(home.mission.trim().length <= 75, 'Mission courte (' + home.mission.trim().length + ' caractères)');
      assert.ok(home.footer.trim().length <= 60, 'Pied de page sobre (' + home.footer.trim().length + ' caractères)');

      await app.eval(`window.__voiceList = ${JSON.stringify(SOURCE_VOICES)}; ${STUB_SPEECH}; true`);
      await app.eval('__pompon.startGame("letters"); true');
      await app.waitFor("__pompon.screen === 'game' && __pompon.game && __pompon.game.type === 'letters' && !!__pompon.game.data");
      assert.equal(await app.eval("document.querySelectorAll('.help-card, .adult-note').length"), 0, 'Jeu de syllabes sans bloc d’aide redondant');
      assert.ok(await app.eval("[...document.querySelectorAll('.word-help')].every(b => b.textContent.trim().length <= 24)"), 'Aides de mots courtes');

      await app.reload();
      await app.waitFor("!!document.querySelector('.worlds.v5')");
      await app.click('[data-world=cahier]');
      await app.waitFor("__pompon.screen === 'cahier'");
      await app.click('[data-chapter=sons]');
      await app.waitFor("__pompon.screen === 'cahier_sons' && document.querySelectorAll('.learning-step').length === 9");
      const sons = JSON.parse(await app.eval(`JSON.stringify({
        intro: (document.querySelector('.chapter-hero p') || {}).textContent || '',
        tip: (document.querySelector('.learning-tip') || {}).textContent || '',
        steps: [...document.querySelectorAll('.learning-step small')].map(s => s.textContent.trim())
      })`));
      assert.ok(sons.intro.trim().length <= 55, 'Introduction du Cahier des sons courte');
      assert.ok(sons.tip.trim().length <= 60, 'Conseil du Cahier des sons court');
      assert.ok(sons.steps.every(t => t.length <= 48), 'Descriptions des étapes courtes');

      await app.eval('__pompon.startGame("gs_expressions"); true');
      await app.waitFor("__pompon.screen === 'game' && __pompon.game && __pompon.game.type === 'gs_expressions' && !!__pompon.game.data");
      assert.equal(await app.eval("document.querySelectorAll('.help-card').length"), 0, 'Sens propre / figuré sans encart de légende');
      await app.reload();
      await app.waitFor("!!document.querySelector('.worlds.v5')");
    });

    await t('Compréhension orale et familles de mots : deux nouveaux jeux joués en entier', async () => {
      await app.reload();
      await app.waitFor("!!document.querySelector('.worlds.v5')");
      await app.eval(`window.__voiceList = ${JSON.stringify(SOURCE_VOICES)}; ${STUB_SPEECH}; true`);
      const data = JSON.parse(await app.eval('JSON.stringify({ comp: __pompon.data.COMPREHENSION_ROUNDS, cats: __pompon.data.CATEGORY_LABELS, words: __pompon.data.wordBank.map(w => ({ label: w.label, category: w.category })) })'));
      assert.ok(data.comp.length >= 16, 'Banque de compréhension (' + data.comp.length + ')');
      for (const item of data.comp) {
        assert.equal(item.choices.length, 3, '3 choix de compréhension pour « ' + item.text + ' »');
        assert.equal(item.choices.filter(c => c.label === item.answer).length, 1, 'Une seule bonne réponse pour « ' + item.text + ' »');
        assert.ok(item.text.length <= 70 && item.question.length <= 55, 'Phrases courtes pour « ' + item.text + ' »');
      }
      for (const [key, cat] of Object.entries(data.cats)) {
        assert.ok(data.words.filter(w => w.category === key).length >= 3, 'Assez de mots pour la famille ' + key);
        assert.ok(cat.prompt.length <= 45 && cat.answer.length <= 35, 'Libellé court pour ' + key);
      }

      for (const [type, skill] of [['comprehension', 'compréhension'], ['categories', 'vocabulaire']]) {
        await app.eval(`__pompon.startGame("${type}"); true`);
        for (let i = 0; i < 4; i++) {
          await app.waitFor(`__pompon.screen === 'game' && __pompon.game && __pompon.game.type === '${type}' && __pompon.game.round === ${i} && !!__pompon.game.data`);
          assert.equal(await app.eval("document.querySelectorAll('[data-atelier]').length"), 3, '3 choix pour ' + type + ' manche ' + i);
          const correct = await app.eval('__pompon.game.data.correct');
          await app.click(`[data-atelier="${correct}"]`);
          await app.waitFor(`(__pompon.game && __pompon.game.round === ${i + 1} && !!__pompon.game.data) || !!document.querySelector('.modal[data-app-modal]')`);
        }
        await app.waitFor("!!document.querySelector('.modal[data-app-modal]') && /Bravo/.test(document.getElementById('resultModalTitle').textContent)");
        const session = JSON.parse(await app.eval('JSON.stringify(__pompon.state.sessions[__pompon.state.sessions.length - 1])'));
        assert.equal(session.game, type);
        assert.equal(session.skill, skill);
        assert.equal(session.correct, 4, '4 manches réussies pour ' + type);
        assert.equal(session.attempts, 4, '4 tentatives pour ' + type);
        assert.equal(session.stars, 3);
        await app.click('.modal[data-app-modal] .primary');
        await app.waitFor("!document.querySelector('.modal')");
        await app.reload();
        await app.waitFor("!!document.querySelector('.worlds.v5')");
        await app.eval(`window.__voiceList = ${JSON.stringify(SOURCE_VOICES)}; ${STUB_SPEECH}; true`);
      }
      await app.reload();
      await app.waitFor("!!document.querySelector('.worlds.v5')");
    });

    await t('Fluidité : navigation, démarrage de jeu et nouvelle manche reviennent en haut de page', async () => {
      await app.reload();
      await app.waitFor("!!document.querySelector('.worlds.v5')");
      await app.setViewport(390, 844);
      await app.eval(`window.__voiceList = ${JSON.stringify(SOURCE_VOICES)}; ${STUB_SPEECH}; true`);
      await app.eval('window.scrollTo(0, document.body.scrollHeight); true');
      assert.ok(await app.eval('window.scrollY') > 100, 'Page accueil défilée avant navigation');
      await app.eval("document.querySelector('[data-world=\"cahier\"]').click(); true");
      await app.waitFor("__pompon.screen === 'cahier'");
      assert.equal(await app.eval('window.scrollY'), 0, 'Navigation vers une nouvelle page : retour en haut');
      await app.eval('window.scrollTo(0, document.body.scrollHeight); true');
      await app.eval('__pompon.startGame("categories"); true');
      await app.waitFor("__pompon.screen === 'game' && __pompon.game && __pompon.game.type === 'categories' && !!__pompon.game.data");
      assert.equal(await app.eval('window.scrollY'), 0, 'Démarrage d’un jeu : retour en haut');
      await app.waitFor('window.__voiceSpy.said.length > 0');
      await app.eval('window.scrollTo(0, 500); true');
      const correct = await app.eval('__pompon.game.data.correct');
      await app.eval(`document.querySelector('[data-atelier="${correct}"]').click(); true`);
      await app.waitFor("__pompon.game && __pompon.game.round === 1 && !!__pompon.game.data");
      assert.equal(await app.eval('window.scrollY'), 0, 'Nouvelle manche : retour en haut');
      await app.reload();
      await app.waitFor("!!document.querySelector('.worlds.v5')");
    });

    await t('Mémoire, attention et compréhension : Cherche et compte, La liste de Pompon et Remets l’histoire dans l’ordre joués en entier', async () => {
      await app.reload();
      await app.waitFor("!!document.querySelector('.worlds.v5')");
      const stub = async () => {
        await app.eval(`window.__voiceList = ${JSON.stringify(SOURCE_VOICES)}; ${STUB_SPEECH}; true`);
      };
      const finish = async (type, skill, expectedCorrect) => {
        await app.waitFor("!!document.querySelector('.modal[data-app-modal]') && /Bravo/.test(document.getElementById('resultModalTitle').textContent)");
        const session = JSON.parse(await app.eval('JSON.stringify(__pompon.state.sessions[__pompon.state.sessions.length - 1])'));
        assert.equal(session.game, type);
        assert.equal(session.skill, skill);
        assert.equal(session.correct, expectedCorrect, 'Bonnes réponses pour ' + type);
        assert.equal(session.attempts, expectedCorrect, 'Tentatives pour ' + type);
        assert.equal(session.stars, 3);
        await app.click('.modal[data-app-modal] .primary');
        await app.waitFor("!document.querySelector('.modal')");
        await app.reload();
        await app.waitFor("!!document.querySelector('.worlds.v5')");
        await stub();
      };

      await stub();
      // 1) Cherche et compte : attention visuelle + dénombrement
      await app.eval('__pompon.startGame("cherche_compte"); true');
      for (let i = 0; i < 3; i++) {
        await app.waitFor(`__pompon.game && __pompon.game.type === 'cherche_compte' && __pompon.game.round === ${i} && !!__pompon.game.data`);
        const info = JSON.parse(await app.eval('JSON.stringify({ count: __pompon.game.data.count, target: __pompon.game.data.target, items: __pompon.game.data.items.length, choices: __pompon.game.data.choices.length })'));
        assert.ok(info.count >= 2 && info.count <= 6, 'Dénombrement entre 2 et 6');
        assert.ok(info.items >= 10 && info.choices === 3, 'Grille d’objets et 3 nombres proposés');
        assert.equal(await app.eval("document.querySelectorAll('[data-compte]').length"), 3);
        await app.click(`[data-compte="${info.count}"]`);
        await app.waitFor(`(__pompon.game && __pompon.game.round === ${i + 1} && !!__pompon.game.data) || !!document.querySelector('.modal[data-app-modal]')`);
      }
      await finish('cherche_compte', 'attention visuelle', 3);

      // 2) La liste de Pompon : mémoire auditive (2 puis 2 puis 3 mots)
      await app.eval('__pompon.startGame("liste_pompon"); true');
      let expectedWords = 0;
      for (let i = 0; i < 3; i++) {
        await app.waitFor(`__pompon.game && __pompon.game.type === 'liste_pompon' && __pompon.game.round === ${i} && !!__pompon.game.data`);
        const targets = await app.eval('__pompon.game.data.choices.map((c, idx) => c.target ? idx : -1).filter(idx => idx >= 0)');
        assert.ok(targets.length >= 2 && targets.length <= 4, '2 à 4 mots à retrouver');
        assert.equal(await app.eval("document.querySelectorAll('[data-liste]').length"), 6);
        assert.equal(await app.eval("!!document.querySelector('#hearList')"), true, 'Bouton Réécouter la liste présent');
        expectedWords += targets.length;
        for (const idx of targets) {
          await app.click(`[data-liste="${idx}"]`);
          await sleep(30);
        }
        await app.waitFor(`(__pompon.game && __pompon.game.round === ${i + 1} && !!__pompon.game.data) || !!document.querySelector('.modal[data-app-modal]')`);
      }
      await finish('liste_pompon', 'mémoire auditive', expectedWords);

      // 3) Remets l’histoire dans l’ordre : compréhension de récit
      await app.eval('__pompon.startGame("histoire_ordre"); true');
      for (let i = 0; i < 4; i++) {
        await app.waitFor(`__pompon.game && __pompon.game.type === 'histoire_ordre' && __pompon.game.round === ${i} && !!__pompon.game.data`);
        assert.equal(await app.eval("document.querySelectorAll('.story-tile').length"), 3, '3 images à ordonner');
        assert.equal(await app.eval("document.querySelectorAll('.story-slot').length"), 3, '3 cases vides');
        for (let pos = 0; pos < 3; pos++) {
          await app.eval(`(() => { const b = document.querySelector('[data-story="${pos}"]'); if (b && !b.disabled) b.click(); return true; })()`);
          await sleep(30);
        }
        await app.waitFor(`(__pompon.game && __pompon.game.round === ${i + 1} && !!__pompon.game.data) || !!document.querySelector('.modal[data-app-modal]')`);
      }
      await finish('histoire_ordre', 'compréhension', 4);
    });

    await t('Nettoyage : aucune globale de test parasite et fin de spec propre', async () => {
      const stored = await app.store();
      assert.equal(stored.profile.name, 'Lou');
      assert.equal(await app.eval('window.__xss === undefined'), true);
    });
  }
};
