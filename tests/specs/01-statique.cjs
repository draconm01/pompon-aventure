'use strict';
// 01 — Contrôles statiques : autonomie du HTML, CSP, syntaxe, copies synchronisées.

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');
const assert = require('node:assert/strict');

const sha256 = data => crypto.createHash('sha256').update(data).digest('hex');
const sha256base64 = data => crypto.createHash('sha256').update(data).digest('base64');

function extractScripts(html) {
  return [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match => match[1]);
}

module.exports = {
  id: '01',
  title: 'Statique : HTML autonome, CSP, syntaxe, copies',
  browser: false,
  async run(t, ctx) {
    await t('HTML autonome : aucune ressource ni URL externe', () => {
      const raw = ctx.targetHtml();
      const icons = [...raw.matchAll(/<link rel="icon" type="image\/svg\+xml" href="data:image\/svg\+xml,([^"]+)">/g)];
      assert.equal(icons.length,1,'Favicon local explicite attendu');
      const svg=decodeURIComponent(icons[0][1]);
      assert.match(svg,/^<svg xmlns='http:\/\/www\.w3\.org\/2000\/svg'/);
      assert.doesNotMatch(svg,/<script|<image|<foreignObject|\shref=|\son\w+=/i);
      const html = raw.replace(icons[0][0],'');
      const forbidden = [
        [/<link\b/i, '<link>'],
        [/<script\b[^>]*\bsrc\s*=/i, '<script src>'],
        [/<img\b[^>]*\bsrc\s*=/i, '<img src>'],
        [/<iframe\b/i, '<iframe>'],
        [/<(audio|video|source|object|embed|track)\b/i, '<$1>'],
        [/@import\b/i, '@import CSS'],
        [/url\(\s*['"]?https?:/i, 'url(http…)'],
        [/https?:\/\//i, 'URL http(s)']
      ];
      for (const [pattern, label] of forbidden) {
        assert.equal(pattern.test(html), false, 'Ressource externe détectée : ' + label);
      }
    });

    await t('En-tête du document : doctype, langue, encodage, viewport, titre, description, noscript', () => {
      const html = ctx.targetHtml();
      assert.match(html, /^<!doctype html>/i);
      assert.match(html, /<html lang="fr">/);
      assert.match(html, /<meta charset="utf-8">/i);
      assert.match(html, /<meta name="viewport" content="[^"]*width=device-width[^"]*viewport-fit=cover[^"]*">/);
      assert.match(html, /<title>[^<]{5,}<\/title>/);
      assert.match(html, /<meta name="description" content="[^"]{20,}">/);
      assert.match(html, /<meta name="theme-color" content="#[0-9a-f]{6}">/i);
      assert.match(html, /<noscript>[\s\S]{20,}<\/noscript>/);
    });

    await t('CSP stricte : directives verrouillées et hashes des deux scripts à jour', () => {
      const html = ctx.targetHtml();
      const meta = /<meta http-equiv="Content-Security-Policy" content="([^"]+)">/.exec(html);
      assert.ok(meta, 'Balise CSP absente');
      const directives = {};
      for (const part of meta[1].split(';').map(x => x.trim()).filter(Boolean)) {
        const [name, ...values] = part.split(/\s+/);
        directives[name] = values;
      }
      assert.deepEqual(directives['default-src'], ["'none'"]);
      assert.deepEqual(directives['connect-src'], ["'none'"]);
      for (const directive of ['worker-src', 'child-src', 'manifest-src', 'media-src']) assert.deepEqual(directives[directive], ["'self'"], directive);
      assert.deepEqual(directives['base-uri'], ["'none'"]);
      assert.deepEqual(directives['form-action'], ["'none'"]);
      assert.deepEqual(directives['object-src'], ["'none'"]);
      assert.deepEqual(directives['style-src'], ["'unsafe-inline'"]);
      assert.deepEqual(directives['img-src'], ["'self'", "data:"]);
      const scriptSrc = directives['script-src'] || [];
      assert.equal(scriptSrc.includes("'unsafe-inline'"), false, 'script-src ne doit pas autoriser unsafe-inline');
      assert.equal(scriptSrc.includes("'unsafe-eval'"), false, 'script-src ne doit pas autoriser unsafe-eval');
      const scripts = extractScripts(html);
      assert.equal(scripts.length, 2, 'Deux scripts inline attendus');
      const expected = scripts.map(js => "'sha256-" + sha256base64(js) + "'").sort();
      assert.deepEqual([...scriptSrc].sort(), expected, 'Les hashes CSP ne correspondent pas aux scripts');
    });

    await t('Syntaxe : script de démarrage ES5 et script principal ES2020 valides (acorn)', () => {
      const helper = path.join(ctx.root, 'tests', 'lib', 'syntax-check.cjs');
      const html = ctx.targetHtml();
      const run = spawnSync(process.execPath, ['--expose-internals', helper, ctx.target.isLocal ? ctx.htmlPath : '-'], {
        input: ctx.target.isLocal ? undefined : html,
        encoding: 'utf8',
        timeout: 30000
      });
      assert.equal(run.status, 0, 'Analyse syntaxique impossible : ' + (run.stderr || '').slice(0, 300));
      const results = JSON.parse(run.stdout);
      assert.equal(results.length, 2, 'Deux scripts attendus');
      assert.equal(results[0].ecmaVersion, 5);
      assert.equal(results[1].ecmaVersion, 2020);
      for (const result of results) {
        assert.equal(result.ok, true, 'Erreur de syntaxe dans le script ' + result.index + ' : ' + result.erreur);
      }
    });

    await t('Aucun gestionnaire inline, aucune URL javascript:, ni eval / new Function / document.write', () => {
      const html = ctx.targetHtml();
      const inlineHandler = /<[a-z][^>]*\son[a-z]+\s*=/i.exec(html);
      assert.equal(inlineHandler, null, 'Gestionnaire inline détecté : ' + (inlineHandler ? inlineHandler[0].slice(0, 80) : ''));
      assert.equal(/javascript:/i.test(html), false, 'URL javascript: détectée');
      assert.equal(/\beval\s*\(/.test(html), false, 'eval() détecté');
      assert.equal(/new\s+Function\b/.test(html), false, 'new Function détecté');
      assert.equal(/document\.write\s*\(/.test(html), false, 'document.write détecté');
    });

    await t('Tous les boutons déclarent un type explicite', () => {
      const html = ctx.targetHtml();
      const buttons = html.match(/<button\b/g) || [];
      const withoutType = html.match(/<button(?![^>]*\btype=)/g) || [];
      assert.ok(buttons.length > 50, 'Boutons attendus dans le HTML (' + buttons.length + ')');
      assert.deepEqual(withoutType, [], 'Boutons sans attribut type');
    });

    await t('Copies synchronisées à l’octet : app/www = docs = Android assets', () => {
      const files = [ctx.htmlPath, ctx.docsPath, ctx.androidPath];
      const buffers = files.map(file => fs.readFileSync(file));
      const hashes = buffers.map(buffer => sha256(buffer));
      assert.equal(Buffer.compare(buffers[0], buffers[1]), 0, 'docs/index.html diffère de app/www/index.html');
      assert.equal(Buffer.compare(buffers[0], buffers[2]), 0, 'Android assets/public/index.html diffère de app/www/index.html');
      assert.equal(new Set(hashes).size, 1);
      assert.equal(buffers[0].includes(Buffer.from('\r\n')), false, 'Le HTML doit rester en fins de ligne LF');
    });

    await t('CSS : focus visible, mouvement réduit et curseur des boutons', () => {
      const html = ctx.targetHtml();
      assert.match(html, /:focus-visible\{[^}]*outline:/);
      assert.match(html, /@media\(prefers-reduced-motion:reduce\)\{[^}]*transition-duration/);
      assert.match(html, /button\{cursor:pointer\}/);
    });

    await t('Aucun secret ni clé privée dans le HTML', () => {
      const html = ctx.targetHtml();
      const patterns = [
        /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
        /\bAKIA[0-9A-Z]{16}\b/,
        /\bgh[pousr]_[A-Za-z0-9]{20,}/,
        /\bsk-[A-Za-z0-9]{20,}/,
        /\bAIza[0-9A-Za-z_-]{30,}/
      ];
      for (const pattern of patterns) assert.equal(pattern.test(html), false, 'Motif de secret détecté : ' + pattern);
    });

    await t('Métadonnées de publication : pas de fichier de configuration de workflow GitHub Actions', () => {
      assert.equal(fs.existsSync(path.join(ctx.root, '.github', 'workflows')), false, 'Workflows GitHub Actions interdits (Pages en Deploy from a branch)');
    });
  }
};
