'use strict';
// Pilote minimal Chrome DevTools Protocol, sans dépendance externe.

const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawn } = require('node:child_process');

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, 'Google/Chrome/Application/chrome.exe') : null,
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  ].filter(Boolean);
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  throw new Error('Chrome introuvable. Définis la variable d’environnement CHROME_PATH.');
}

async function waitForFile(file, timeout = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (fs.existsSync(file)) {
      const text = fs.readFileSync(file, 'utf8').trim();
      if (text) return text;
    }
    await sleep(50);
  }
  throw new Error('Délai dépassé en attendant ' + file);
}

class CDP {
  constructor(ws, child, profileDir) {
    this.ws = ws;
    this.child = child;
    this.profileDir = profileDir;
    this.serial = 0;
    this.pending = new Map();
    this.handlers = new Map();
    ws.addEventListener('message', event => {
      const message = JSON.parse(event.data);
      if (message.id) {
        const pending = this.pending.get(message.id);
        if (!pending) return;
        this.pending.delete(message.id);
        clearTimeout(pending.timer);
        if (message.error) pending.reject(new Error(message.error.message || JSON.stringify(message.error)));
        else pending.resolve(message.result);
        return;
      }
      const list = this.handlers.get(message.method);
      if (list) list.forEach(handler => handler(message.params || {}));
    });
    ws.addEventListener('close', () => {
      for (const pending of this.pending.values()) {
        clearTimeout(pending.timer);
        pending.reject(new Error('Connexion CDP fermée'));
      }
      this.pending.clear();
    });
  }

  static async launch(options = {}) {
    const chrome = findChrome();
    const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pompon-tests-'));
    const args = [
      '--remote-debugging-port=0',
      '--user-data-dir=' + profileDir,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-background-networking',
      '--disable-sync',
      '--disable-extensions',
      '--disable-component-update',
      '--mute-audio',
      '--window-size=1280,900',
      options.headed ? '--window-position=40,40' : '--headless=new',
      'about:blank'
    ];
    const child = spawn(chrome, args, { stdio: 'ignore', windowsHide: true });
    let cdp = null;
    try {
      const txt = await waitForFile(path.join(profileDir, 'DevToolsActivePort'));
      const port = Number(txt.split(/\r?\n/)[0]);
      let page = null;
      const start = Date.now();
      while (Date.now() - start < 15000) {
        try {
          const targets = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
          page = targets.find(target => target.type === 'page');
          if (page) break;
        } catch { /* Chrome démarre encore */ }
        await sleep(60);
      }
      if (!page) throw new Error('Aucune cible de page Chrome trouvée.');
      const ws = new WebSocket(page.webSocketDebuggerUrl);
      await new Promise((resolve, reject) => {
        ws.addEventListener('open', resolve, { once: true });
        ws.addEventListener('error', reject, { once: true });
      });
      cdp = new CDP(ws, child, profileDir);
      cdp.port = port;
      cdp.browser = chrome;
      return cdp;
    } catch (error) {
      try { child.kill(); } catch { /* ignore */ }
      try { fs.rmSync(profileDir, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 }); } catch { /* ignore */ }
      throw error;
    }
  }

  on(method, handler) {
    if (!this.handlers.has(method)) this.handlers.set(method, []);
    this.handlers.get(method).push(handler);
    return () => {
      const list = this.handlers.get(method) || [];
      const index = list.indexOf(handler);
      if (index >= 0) list.splice(index, 1);
    };
  }

  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++this.serial;
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(method + ' : délai CDP dépassé'));
      }, 30000);
      timer.unref?.();
      this.pending.set(id, { resolve, reject, timer });
      try {
        this.ws.send(JSON.stringify({ id, method, params }));
      } catch (error) {
        clearTimeout(timer);
        this.pending.delete(id);
        reject(error);
      }
    });
  }

  async close() {
    try { await Promise.race([this.send('Browser.close'), sleep(800)]); } catch { /* ignore */ }
    try { this.ws.close(); } catch { /* ignore */ }
    await sleep(120);
    try { this.child.kill(); } catch { /* ignore */ }
    for (let attempt = 0; attempt < 6; attempt++) {
      try {
        fs.rmSync(this.profileDir, { recursive: true, force: true, maxRetries: 2, retryDelay: 80 });
        break;
      } catch {
        await sleep(120);
      }
    }
  }
}

module.exports = { CDP, sleep, findChrome };
