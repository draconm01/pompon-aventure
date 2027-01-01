# Sécurité — Pompon Aventure

Dernière mise à jour : 1er janvier 2027

## Signaler une vulnérabilité
- Ne publie pas d’exploit détaillé, de clé ou de donnée sensible dans une issue publique.
- Ouvre une issue minimale sur le dépôt GitHub (« Vulnérabilité de sécurité — demande de canal privé ») ou utilise la fonction de signalement privé de GitHub si elle est activée.
- Décris l’impact, la page concernée et les étapes de reproduction sans joindre de secret.

## Règles du dépôt
- **Aucune clé, aucun mot de passe, aucun jeton** dans le HTML, les scripts, les tests, les documents ou l’historique Git.
- Les clés de génération vocale (historiquement Google Cloud TTS) restent uniquement dans les variables d’environnement d’un poste de build hors ligne désigné (`GOOGLE_TTS_API_KEY`) et ne sont jamais intégrées à l’application ni au dépôt. Le pilote Google est historique et inactif.
- **Aucune ressource tierce** : l’application ne charge que ses propres fichiers (HTML, style inline, audio MP3/WAV, icônes, manifeste et service worker) depuis son origine. Aucune police, image, script, iframe, publicité, analyse d’audience ou API distante n’est appelée à l’exécution.
- **CSP stricte** : `default-src 'none'`, scripts inline autorisés uniquement par hashes SHA-256 recalculés, `connect-src 'none'`, `media-src 'self'`, `worker-src 'self'`, `child-src 'self'`, `manifest-src 'self'`, `img-src 'self' data:`, `base-uri 'none'`, `form-action 'none'`, `object-src 'none'`.
- **Aucune synthèse vocale dynamique** : pas de `speechSynthesis`, pas de pont Android TTS, pas d’API vocale. Les voix sont 4 342 MP3 locaux Piper/Siwis et 22 WAV locaux ; le service worker vérifie les médias par empreinte SHA-256 avant mise en cache.
- **Données locales** : le profil, la progression et les réglages restent dans le `localStorage` de l’appareil ; aucune donnée n’est envoyée à l’éditeur (voir `PRIVACY.md`). Le code parental est stocké sous forme de condensat PBKDF2 ; les sauvegardes peuvent être chiffrées AES-GCM.
- **Verrou d’écriture** : un seul onglet détient le verrou Web Locks ; un second onglet est en lecture seule et les écritures concurrentes sont refusées.
- **Service worker** : cache versionné et isolé par scope, médias immuables indexés par URL + SHA-256, téléchargement vérifié avec délai de 20 s et nouvelle tentative, aucune reprise silencieuse d’un cache incomplet ou d’un autre projet.
- **Hook de test** : `window.__pompon` n’est exposé que si `window.__POMPON_TEST__ === true` et reste figé ; il est absent sans ce drapeau.
- **Pas de GitHub Actions** : publication GitHub Pages en `Deploy from a branch` (`main`, dossier `/docs`).

## Vérifications automatisées
- `node tests/run.cjs` : 104 contrôles Chrome, dont autonomie/CSP/copies (spec 01), absence de secrets (spec 01), hygiène réseau et globale (spec 09), intégrité des trois banques audio (spec 12).
- `node tests/writing-geometry.cjs` : 47 contrôles géométriques et intégration du score d’écriture.
- `node tests/charge.cjs` : test de charge local sans dépendance npm.
- Campagnes Firefox complémentaires : `tests/pa-aud-storage-firefox.cjs`, `tests/pwa-real-corpus-firefox.cjs`, `tests/pwa-offline-firefox.cjs` (Playwright local non embarqué).

## Périmètre
Les archives historiques (`archives/`, `artifacts/`, `recette_transfer/`, `tools/alpha*.html`, `SHA256.txt`, `IMPORT_MANIFEST.sha256`) sont conservées comme preuves et ne représentent pas l’application courante. L’application actuelle est `app/www/index.html`, copiée à l’identique dans `docs/index.html` et `app/android/app/src/main/assets/public/index.html`. Les documents `MENTIONS-LEGALES.md`, `CGU.md`, `CGV.md` et `PRIVACY.md` sont des modèles à compléter et à faire valider avant diffusion commerciale.
