# Sécurité — Pompon Aventure

## Signaler une vulnérabilité
- Ne publie pas d'exploit détaillé, de clé ou de donnée sensible dans une issue publique.
- Ouvre une issue minimale sur le dépôt GitHub (« Vulnérabilité de sécurité — demande de canal privé ») ou utilise la fonction de signalement privé de GitHub si elle est activée.
- Décris l'impact, la page concernée et les étapes de reproduction sans joindre de secret.

## Règles du dépôt
- **Aucune clé, aucun mot de passe, aucun jeton** dans le HTML, les scripts, les tests, les documents ou l'historique Git.
- Les clés API de génération vocale (Google Cloud TTS, etc.) restent uniquement dans les variables d'environnement du poste de build (`GOOGLE_TTS_API_KEY`) et ne sont jamais intégrées à l'application.
- L'application publiée n'effectue aucun appel réseau (`connect-src 'none'`) et n'embarque aucun script tiers.
- Les données de l'enfant restent dans le `localStorage` de l'appareil (voir `PRIVACY.md`).
- Le hook `window.__pompon` n'est exposé que si `window.__POMPON_TEST__ === true`.

## Périmètre
Les archives historiques (`archives/`, `artifacts/`, `recette_transfer/`, `tools/alpha*.html`) sont conservées comme preuves et ne représentent pas l'application en production. L'application courante est `app/www/index.html` (copie dans `docs/index.html` et les assets Android).
