# Reproduction et vérification — Pompon Aventure

## État courant (1er janvier 2027)

L’application courante est le HTML autonome `app/www/index.html`, copié à l’identique octet pour octet dans `docs/index.html` (publié sur GitHub Pages) et `app/android/app/src/main/assets/public/index.html`. Le HTML publié fait 652 742 octets (SHA-256 `9d0aa57f862d4f4036bbec54e0a251b8aff21f3103462628ac198a9dded97a0e`). Il n’est plus produit par `tools/assemble.py` ni par les scripts historiques ci-dessous.

### Vérifier le HTML et les tests
1. Node.js (≥ 18) et Chrome/Edge installés ; aucune dépendance npm n’est requise pour la suite principale.
2. `node tests/run.cjs` : 104 contrôles Chrome (16 specs), HTML local ; ajouter `--url https://draconm01.github.io/pompon-aventure/` pour tester l’URL publiée. Options : `--only 01,16`, `--headed`, `--real-timers`, `--no-report`.
3. `node tests/writing-geometry.cjs` : 47 contrôles géométriques et test d’intégration du score d’écriture.
4. `node tests/charge.cjs` : test de charge (par défaut 20 parties sans voix + 5 avec voix) ; rapport `tests/rapports/charge.json`.
5. Campagnes Firefox complémentaires (Playwright local non embarqué, via `PLAYWRIGHT_MODULE` ou `NODE_PATH`) : `node tests/pa-aud-storage-firefox.cjs`, `node tests/pwa-real-corpus-firefox.cjs docs <dossier>`, `node tests/pwa-offline-firefox.cjs <dossier>`. Voir `tests/README.md` et l’état du dernier run dans `README.md`.

### Modifier le HTML, les audios et le pack PWA
1. Modifier le HTML (source de référence `app/www/index.html`, ou la copie de travail), puis recalculer la CSP avec `python tools/appliquer-pwa.py <fichier>`.
2. Si le corpus audio change : `node tools/build-audio-corpus.cjs`, régénérer les MP3 avec le modèle Piper/Siwis épinglé (`tools/build-recorded-audio.py`), puis `node tools/inject-audio-index.cjs docs/index.html` pour réinjecter `AUDIO_VOICE_INDEX` et les durées compactes `AUDIO_DURATION_PACKED` / `AUDIO_DURATION_INDEX`.
3. `python tools/sync-recorded-audio.py <dossier-production>` vérifie chaque clip, copie les médias, régénère `sw.js` et `offline-manifest.json` via `tools/preparer-pwa.py`, puis synchronise `docs/`, `app/www/` et les assets Android. Pour un changement HTML seul, `python tools/preparer-pwa.py docs` puis copie de `docs/` vers `app/www` et Android (ou relance de `sync-recorded-audio.py`).
4. Vérifier l’identité octet pour octet des trois copies (`index.html`, `sw.js`, `offline-manifest.json`, `manifest.webmanifest`, `audio/`, `icons/`), les fins de ligne LF et `git diff --check`.
5. Relancer les tests, mettre à jour `README.md`, `PROJECT_STATE.md`, `CHANGELOG.md`, `NEXT_STEPS.md` et les documents concernés, puis commit/push et vérification du SHA publié.

Aucune APK n’est compilée sans demande explicite. Les modèles juridiques `MENTIONS-LEGALES.md`, `CGU.md`, `CGV.md` et `PRIVACY.md` restent à compléter et à faire valider avant commercialisation.

## Sections historiques — Alpha 1.5.1 QA (27 décembre 2026)


Le dossier app/www contient le HTML autonome. tools/alpha14.html est l’entrée inchangée et les petits fichiers JavaScript de tools constituent le correctif, assemblé avec Python 3 :

    python3 tools/assemble.py app/www/index.html app/android/app/src/main/assets/public/index.html

Ouvrir app/www/index.html dans un navigateur moderne pour l’essai Web. Pour les contrôles automatisés : Node 24, module Playwright 1.65.1 et Chromium 158, en renseignant PLAYWRIGHT (emplacement du module) et CHROMIUM (exécutable). Exécuter node tools/recette.cjs. Les scénarios partent d’une origine privée loopback ; seuls les cas d’erreur déclarés injectent des doubles.

Reconstruction APK : SDK 35/build-tools 35, JDK 21, Gradle 8.11.1 et dépendances Android Gradle Plugin 8.7.2/Capacitor 7.6.11 déjà disponibles. Installer les dépendances indiquées dans app/package.json avant le build, conserver app/android et ses ressources, assembler le HTML puis lancer :app:assembleDebug depuis app/android. En environnement hors ligne, utiliser le cache Gradle existant et le aapt2 des build-tools 35 si le binaire Maven n’est pas en cache.

Un build indépendant peut avoir un certificat debug différent ; la comparaison binaire de l’APK livrée s’appuie sur son SHA, non sur la reproductibilité d’une clé de signature. Aucune clé privée n’est incluse. Le même certificat doit être conservé pour des mises à jour successives du paquet QA. La version 1.4 d’origine utilise un autre paquet et peut rester installée.

Vérification de l’artefact exact : bash tools/verifier-apk.sh /chemin/alpha1.5.1.apk /chemin/alpha1.4.apk avec ANDROID_HOME et Java disponibles. Le dossier evidence contient les journaux bruts (chemins de l’environnement expurgés), manifestes et captures synthétiques.

Vérification syntaxique de la compatibilité : node --expose-internals tools/compat-webview83.cjs tools/alpha15-reference.html app/www/index.html /chemin/alpha1.5.1.apk. Le moteur d'analyse est Acorn embarqué avec Node 24 ; il vérifie un niveau de syntaxe ES2020, et non les API ou l'audio natifs d'un appareil.

## Évolution du 29 décembre 2026 (défis de classe)

Le HTML courant (157 915 octets, SHA-256 c1fa7e9f5251dfdac3cccefa67bdf9c61339e8f88cf5cd8299d18d4f67f52e01) ajoute la sélection de classe et l'univers « Mes défis de classe ». Il n'est plus produit par tools/assemble.py ni décrit par tools/controle-statique.py ou tools/compat-webview83.cjs, qui restent valables pour la référence du 20 décembre (96b78c47…). Toute modification du script principal impose de recalculer le hash SHA-256 base64 du script inline et de le reporter dans la balise Content-Security-Policy. Les trois copies app/www/index.html, docs/index.html et app/android/app/src/main/assets/public/index.html doivent rester identiques octet pour octet. Contrôle syntaxique utilisé : extraction des deux scripts inline puis `acorn.parse(source, {ecmaVersion: 2020})` avec `node --expose-internals` (et `node --check`).
