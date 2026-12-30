'use strict';
// Pilote applicatif pour les tests Pompon Aventure (couche au-dessus de cdp.cjs).

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { sleep } = require('./cdp.cjs');

const STORE_KEY = 'pompon-aventure-v4-demo';
const q = value => JSON.stringify(value);

const KEYS = {
  Tab: { code: 'Tab', vk: 9 },
  Enter: { code: 'Enter', vk: 13 },
  Escape: { code: 'Escape', vk: 27 },
  ' ': { code: 'Space', vk: 32 },
  ArrowLeft: { code: 'ArrowLeft', vk: 37 },
  ArrowRight: { code: 'ArrowRight', vk: 39 },
  ArrowUp: { code: 'ArrowUp', vk: 38 },
  ArrowDown: { code: 'ArrowDown', vk: 40 }
};

function mulberry32Seed(seed) {
  return `(() => {
  let s = ${Number(seed) >>> 0};
  Math.random = function () {
    s |= 0; s = s + 0x6D2B79F5 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
})();`;
}

function timerScaleScript(factor, minDelay, cap) {
  return `(() => {
  const nativeSetTimeout = window.setTimeout.bind(window);
  window.__nativeSetTimeout = nativeSetTimeout;
  window.setTimeout = function (fn, ms, ...rest) {
    if (typeof ms === 'number' && ms > 0 && ms < ${Number(cap)}) {
      ms = Math.max(${Number(minDelay)}, Math.round(ms * ${Number(factor)}));
    }
    return nativeSetTimeout(fn, ms, ...rest);
  };
})();`;
}

class App {
  constructor(cdp, options = {}) {
    this.cdp = cdp;
    this.seed = options.seed ?? 20261230;
    this.factor = options.factor ?? 0.05;
    this.minDelay = options.minDelay ?? 8;
    this.timerCap = options.timerCap ?? 5000;
    this.capturesDir = options.capturesDir || null;
    this.issues = [];
    this.consoleErrors = [];
    this.netRequests = [];
    this.consoleMessages = [];
    this.testHookEnabled = false;
    this.pageLoaded = false;
    this._scripts = {};
  }

  // ---- Cycle de vie -------------------------------------------------------

  async init() {
    const { cdp } = this;
    cdp.on('Runtime.exceptionThrown', params => {
      const details = params.exceptionDetails || {};
      const description = (details.exception && details.exception.description) || details.text || 'Exception inconnue';
      this.issues.push('EXC ' + description);
    });
    cdp.on('Runtime.consoleAPICalled', params => {
      const text = (params.args || []).map(arg => arg.value !== undefined ? String(arg.value) : (arg.description || '')).join(' ');
      this.consoleMessages.push({ type: params.type, text });
      if (params.type === 'error') {
        this.consoleErrors.push('CONSOLE ' + text);
        this.issues.push('CONSOLE ' + text);
      }
    });
    cdp.on('Log.entryAdded', params => {
      const entry = params.entry || {};
      if (entry.level === 'error') this.issues.push('LOG ' + entry.text);
      else if (entry.level === 'warning') this.consoleMessages.push({ type: 'warning', text: entry.text });
    });
    cdp.on('Network.requestWillBeSent', params => {
      const url = params.request && params.request.url;
      if (url && /^https?:/i.test(url)) this.netRequests.push(url);
    });
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: true });
    await cdp.send('Page.bringToFront');
    await cdp.send('Log.enable');
    await cdp.send('Network.enable');
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
    this._scripts.random = await this.addScript(mulberry32Seed(this.seed));
    this._scripts.timers = await this.addScript(timerScaleScript(this.factor, this.minDelay, this.timerCap));
  }

  async addScript(source) {
    const result = await this.cdp.send('Page.addScriptToEvaluateOnNewDocument', { source });
    return result.identifier;
  }

  async removeScript(identifier) {
    if (!identifier) return;
    try { await this.cdp.send('Page.removeScriptToEvaluateOnNewDocument', { identifier }); } catch { /* ignore */ }
  }

  async setTestHook(enabled) {
    this.testHookEnabled = !!enabled;
    if (enabled) {
      if (!this._scripts.hook) this._scripts.hook = await this.addScript('window.__POMPON_TEST__ = true;');
    } else {
      await this.removeScript(this._scripts.hook);
      this._scripts.hook = null;
    }
  }

  async setCompatWithoutModernApis(enabled) {
    if (enabled) {
      if (!this._scripts.compat) {
        this._scripts.compat = await this.addScript(
          "delete window.structuredClone;try{Object.defineProperty(window.crypto,'randomUUID',{value:undefined,configurable:true});}catch{}"
        );
      }
    } else {
      await this.removeScript(this._scripts.compat);
      this._scripts.compat = null;
    }
  }

  async setOffline(offline) {
    await this.cdp.send('Network.emulateNetworkConditions', {
      offline: !!offline,
      latency: 0,
      downloadThroughput: 0,
      uploadThroughput: 0
    });
  }

  async open(url, { testHook = true } = {}) {
    await this.setTestHook(testHook);
    const loaded = this.waitForLoadEvent();
    await this.cdp.send('Page.navigate', { url });
    await loaded;
    await this.waitReady();
  }

  waitForLoadEvent(timeout = 15000) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { off(); reject(new Error('Délai dépassé en attendant le chargement de la page')); }, timeout);
      const off = this.cdp.on('Page.loadEventFired', () => { clearTimeout(timer); off(); resolve(); });
    });
  }

  async reload() {
    const loaded = this.waitForLoadEvent();
    await this.cdp.send('Page.reload', { ignoreCache: true });
    await loaded;
    await this.waitReady();
  }

  async waitReady() {
    if (this.testHookEnabled) {
      await this.waitFor("typeof window.__pompon === 'object' && window.__pompon !== null && !!document.querySelector('#setupName, .worlds.v5, .app-shell')");
    } else {
      await this.waitFor("!!document.querySelector('#setupName, .worlds.v5, .app-shell')");
    }
  }

  async close() {
    await this.cdp.close();
  }

  // ---- Outils bas niveau --------------------------------------------------

  async eval(expression) {
    const result = await this.cdp.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
      userGesture: true
    });
    if (result.exceptionDetails) {
      const details = result.exceptionDetails;
      const description = (details.exception && details.exception.description) || details.text || 'Erreur inconnue';
      throw new Error(description);
    }
    return result.result ? result.result.value : undefined;
  }

  async waitFor(condition, options = {}) {
    const timeout = options.timeout ?? 12000;
    const interval = options.interval ?? 25;
    const start = Date.now();
    let lastError = null;
    while (Date.now() - start < timeout) {
      try {
        const value = typeof condition === 'function' ? await condition() : await this.eval(condition);
        if (value) return value;
      } catch (error) {
        lastError = error;
      }
      await sleep(interval);
    }
    const label = typeof condition === 'function' ? 'condition' : condition;
    throw new Error('Délai dépassé (' + timeout + ' ms) en attendant : ' + String(label).slice(0, 160) + (lastError ? ' — ' + lastError.message : ''));
  }

  async click(selector) {
    const result = await this.eval(`(() => {
      const el = document.querySelector(${q(selector)});
      if (!el) return 'absent';
      if (el.disabled) return 'disabled';
      el.click();
      return 'ok';
    })()`);
    if (result !== 'ok') throw new Error('Clic impossible sur ' + selector + ' (' + result + ')');
    await sleep(35);
  }

  async clickTwiceInOneGo(selector) {
    const result = await this.eval(`(() => {
      const el = document.querySelector(${q(selector)});
      if (!el) return 'absent';
      el.click();
      el.click();
      return 'ok';
    })()`);
    if (result !== 'ok') throw new Error('Double clic impossible sur ' + selector + ' (' + result + ')');
    await sleep(35);
  }

  async fill(selector, value) {
    const ok = await this.eval(`(() => {
      const el = document.querySelector(${q(selector)});
      if (!el) return false;
      el.focus();
      el.value = ${q(value)};
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    })()`);
    if (!ok) throw new Error('Champ introuvable : ' + selector);
    await sleep(20);
  }

  async press(key, options = {}) {
    const info = KEYS[key];
    if (!info) throw new Error('Touche non gérée : ' + key);
    const modifiers = options.shift ? 8 : 0;
    const base = {
      key,
      code: info.code,
      windowsVirtualKeyCode: info.vk,
      nativeVirtualKeyCode: info.vk,
      modifiers
    };
    await this.cdp.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...base });
    if (key === 'Enter') await this.cdp.send('Input.dispatchKeyEvent', { type: 'char', ...base, text: '\r' });
    await this.cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
    await sleep(45);
  }

  async pressEscape() { await this.press('Escape'); }
  async pressTab(shift = false) { await this.press('Tab', { shift }); }

  async setViewport(width, height) {
    await this.cdp.send('Emulation.setDeviceMetricsOverride', {
      width, height, deviceScaleFactor: 1, mobile: true
    });
    await sleep(110);
  }

  capture() {
    return this.cdp.send('Page.captureScreenshot', { format: 'png' });
  }

  async screenshot(name) {
    const result = await this.capture();
    if (!this.capturesDir) return null;
    fs.mkdirSync(this.capturesDir, { recursive: true });
    const file = path.join(this.capturesDir, name.replace(/[^a-z0-9._-]+/gi, '_'));
    fs.writeFileSync(file, Buffer.from(result.data, 'base64'));
    return file;
  }

  async activeElement() {
    return this.eval(`(() => {
      const el = document.activeElement;
      if (!el) return null;
      return { tag: el.tagName, id: el.id || '', text: (el.innerText || el.getAttribute('aria-label') || el.value || '').trim().slice(0, 80) };
    })()`);
  }

  async text(selector) {
    return this.eval(`(() => { const el = document.querySelector(${q(selector)}); return el ? el.innerText : null; })()`);
  }

  async html(selector) {
    return this.eval(`(() => { const el = document.querySelector(${q(selector)}); return el ? el.outerHTML : null; })()`);
  }

  async store() {
    return this.eval(`JSON.parse(localStorage.getItem(${q(STORE_KEY)}) || 'null')`);
  }

  async setStore(value) {
    const raw = typeof value === 'string' ? value : JSON.stringify(value);
    await this.eval(`localStorage.setItem(${q(STORE_KEY)}, ${q(raw)}); true`);
  }

  async rawStore() {
    return this.eval(`localStorage.getItem(${q(STORE_KEY)})`);
  }

  // ---- Parcours applicatifs ----------------------------------------------

  async freshSetup() {
    await this.eval('localStorage.clear(); true');
    await this.reload();
    await this.waitFor("!!document.querySelector('#setupName')");
  }

  async createProfile(name, section) {
    await this.fill('#setupName', name);
    await this.click('[data-section-choice=' + section + ']');
    await this.click('#setupGo');
    await this.waitFor("!!document.querySelector('.worlds.v5')");
  }

  async goHome() {
    await this.click('#homeBtn');
    await this.waitFor("__pompon.screen === 'home' && !!document.querySelector('.worlds.v5')");
  }

  async goSection() {
    await this.goHome();
    await this.click('[data-world=section]');
    await this.waitFor("__pompon.screen === 'section' && !!document.querySelector('[data-section-tab]')");
  }

  async selectSectionTab(section) {
    await this.click('[data-section-tab=' + section + ']');
    await this.waitFor(`__pompon.sectionView === ${q(section)} && !!document.querySelector('.section-tab.active[data-section-tab=' + ${q(section)} + ']')`);
  }

  async openGame(id) {
    await this.click('[data-game=' + id + ']');
    await this.waitFor(`__pompon.screen === 'game' && !!__pompon.game && __pompon.game.type === ${q(id)} && !!__pompon.game.data`);
  }

  async backFromGame(expectScreen = 'section') {
    await this.click('#backFromGame');
    await this.waitFor(`__pompon.screen === ${q(expectScreen)}`);
  }

  async openParentSpace() {
    await this.goHome();
    await this.click('#parentBtn');
    await this.waitFor("!!document.querySelector('#gateInput')");
    const prompt = await this.text('.modal p');
    const match = /(\d+)\s*×\s*(\d+)/.exec(prompt || '');
    assert.ok(match, 'Énigme du portail parent introuvable : ' + prompt);
    await this.fill('#gateInput', String(Number(match[1]) * Number(match[2])));
    await this.click('#gateGo');
    await this.waitFor("__pompon.screen === 'parent' && !!document.querySelector('#pSection')");
  }

  async playSectionGame(id, options = {}) {
    const { wrongFirst = false, doubleClickLast = false, keepModal = false } = options;
    const before = await this.eval('__pompon.state.sessions.length');
    const rounds = await this.eval(`__pompon.data.SECTION_GAMES[${q(id)}].rounds`);
    assert.equal(rounds, 5, '5 manches attendues pour ' + id);
    await this.openGame(id);
    assert.equal(await this.eval('__pompon.game.rounds'), 5, '5 manches annoncées pour ' + id);
    let expected = 0;
    let wrongDone = !wrongFirst;
    let tries = 0;
    for (let guard = 0; guard < 14; guard++) {
      await this.waitFor(`!!document.querySelector('.modal') || (__pompon.screen === 'game' && !!__pompon.game && !__pompon.game.locked && !!__pompon.game.data && __pompon.game.round === ${expected})`, { timeout: 9000 });
      const modalOpen = await this.eval("!!document.querySelector('.modal')");
      if (modalOpen) break;
      const state = JSON.parse(await this.eval(`JSON.stringify({ engine: __pompon.data.SECTION_GAMES[__pompon.game.type].engine, round: __pompon.game.round, correct: __pompon.game.data.correct, n: __pompon.game.data.n })`));
      assert.equal(state.round, expected, 'manche ' + id);
      const promptText = await this.eval("(document.querySelector('.prompt') && document.querySelector('.prompt').textContent) || ''");
      assert.ok(promptText.length > 3, 'Consigne absente pour ' + id);
      if (!wrongDone) {
        if (state.engine === 'count') {
          const wrong = await this.eval(`[...document.querySelectorAll('[data-count]')].map(b => +b.dataset.count).find(x => x !== __pompon.game.data.n)`);
          await this.click('[data-count="' + wrong + '"]');
          tries++;
          await sleep(50);
          assert.equal(await this.eval('__pompon.game.locked'), false, 'non verrouillé après erreur (count)');
          assert.ok((await this.text('#feedback')).length > 8, 'indice count affiché');
        } else if (state.engine === 'compare') {
          const wrong = state.correct === 0 ? 1 : 0;
          await this.click('[data-compare="' + wrong + '"]');
          tries++;
          await sleep(50);
          assert.equal(await this.eval('__pompon.game.locked'), false, 'non verrouillé après erreur (compare)');
          assert.ok(await this.eval("!!document.querySelector('.compare-option.dim')"), 'option erronée atténuée');
          assert.ok((await this.text('#feedback')).length > 8, 'indice compare affiché');
        } else {
          const wrongs = [0, 1, 2].filter(x => x !== state.correct);
          const count = id === 'ps_couleurs' ? 2 : 1;
          for (let k = 0; k < count; k++) {
            await this.click('[data-pick="' + wrongs[k] + '"]');
            tries++;
            await sleep(50);
            assert.equal(await this.eval('__pompon.game.locked'), false, 'non verrouillé après erreur (pick)');
            assert.ok((await this.text('#feedback')).length > 8, 'indice pick affiché');
          }
          if (count === 2) {
            assert.equal(await this.eval(`document.querySelector('[data-pick="${state.correct}"]').classList.contains('hint')`), true, 'indice affiché sur la bonne réponse après 2 essais');
          }
        }
        wrongDone = true;
      }
      const selector = state.engine === 'count' ? '[data-count="' + state.n + '"]' : state.engine === 'compare' ? '[data-compare="' + state.correct + '"]' : '[data-pick="' + state.correct + '"]';
      if (doubleClickLast && expected === 4) await this.clickTwiceInOneGo(selector);
      else await this.click(selector);
      expected++;
    }
    await this.waitFor("!!document.querySelector('.modal')", { timeout: 9000 });
    await sleep(60);
    const modalText = await this.text('.modal');
    assert.ok(/Bravo/.test(modalText), 'titre de fin attendu pour ' + id + ' : ' + modalText.slice(0, 100));
    assert.ok(/réussite/.test(modalText), 'bilan de réussites attendu pour ' + id);
    assert.ok(/Séance enregistrée/.test(modalText), 'séance enregistrée attendue pour ' + id);
    assert.equal(await this.eval('__pompon.state.sessions.length'), before + 1, 'une seule session enregistrée pour ' + id);
    const last = await this.eval('__pompon.state.sessions[__pompon.state.sessions.length - 1]');
    assert.equal(last.game, id);
    assert.equal(last.correct, 5);
    assert.equal(last.attempts, 5 + tries);
    assert.equal(last.hints, 0);
    assert.ok(last.durationSeconds >= 1, 'durée positive');
    const stars = await this.eval(`__pompon.state.stars[${q(id)}] || 0`);
    const expectedStars = tries === 0 ? 3 : 2;
    assert.equal(stars, expectedStars, 'étoiles pour ' + id + ' (essais : ' + tries + ')');
    const storedStars = await this.eval(`(JSON.parse(localStorage.getItem(${q(STORE_KEY)}) || '{}').stars || {})[${q(id)}] || 0`);
    assert.equal(storedStars, stars, 'étoiles persistées pour ' + id);
    if (keepModal) return { id, stars, skill: last.skill, tries, attempts: last.attempts, modalOpen: true };
    await this.click('.modal button');
    await this.waitFor("__pompon.screen === 'section' && !!document.querySelector('.section-activity')");
    return { id, stars, skill: last.skill, tries, attempts: last.attempts };
  }

  // ---- Vérifications transverses -----------------------------------------

  async overflow() {
    return this.eval('({ sw: document.documentElement.scrollWidth, iw: innerWidth })');
  }

  async assertNoOverflow(label) {
    const value = await this.overflow();
    assert.ok(value.sw <= value.iw + 1, label + ' : débordement horizontal ' + JSON.stringify(value));
  }

  async unnamedButtons() {
    return this.eval(`(() => {
      const visible = el => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
      const name = el => (el.getAttribute('aria-label') || el.getAttribute('title') || el.innerText || el.textContent || '').replace(/\\s+/g, ' ').trim();
      return [...document.querySelectorAll('button')].filter(el => visible(el) && !name(el)).map(el => (el.id ? '#' + el.id : el.className || el.outerHTML.slice(0, 80)));
    })()`);
  }
}

module.exports = { App, STORE_KEY, sleep };
