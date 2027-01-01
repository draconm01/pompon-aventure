# Batterie de tests — Pompon Aventure

## Recette courante (1er janvier 2027)

La batterie Chrome CDP compte désormais 16 specs et 104 contrôles (dont les specs 13 « Décloisonnement », 14 « Nouveautés », 15 « Audio : attente » et 16 « Qualité ») : `node tests/run.cjs`. Les contrôles 07 et 10 tiennent compte de la restauration et de l'information hors connexion, sans supprimer les vérifications de focus ni le contrôles des textes statiques. Les specs 11 et 12 vérifient le catalogue déterministe et les empreintes des trois banques audio. Le test autonome `node tests/writing-geometry.cjs` vérifie la géométrie des tracés d'écriture (47 cas + intégration du score) et `node tests/charge.cjs` exécute un test de charge local (20 parties sans voix + 5 avec voix, chargement, heap, 0 erreur).

Les campagnes complémentaires utilisent Firefox via Playwright (dépendance de recette séparée, non embarquée) :
- `node tests/pa-aud-storage-firefox.cjs` : 8 groupes de sauvegarde, chiffrement, restauration, concurrence et migration.
- `node tests/pwa-real-corpus-firefox.cjs docs <dossier-rapport>` : 5 groupes sur la banque réelle ; définir POMPON_EXPECT_MP3=4342, POMPON_EXPECT_WAV=22. Sur le dernier run, CORP01 (intégrité) et CORP02 (quota) passent ; CORP03 (préparation du cache Firefox) a dépassé 10 min ; la préparation complète a été validée dans Chromium (4 370/4 370 en 17,3 s).
- `node tests/pwa-offline-firefox.cjs <dossier-rapport>` : 10 scénarios de cycle PWA A/B/C et hygiène (10/10 sur le lot 4 340 MP3 ; non rejoué sur le lot final). La campagne utilise des profils temporaires isolés, des fixtures de version et données fictives.

Pour les scripts Firefox, fournir Playwright installé localement via PLAYWRIGHT_MODULE ou NODE_PATH, et PLAYWRIGHT_BROWSERS_PATH si nécessaire. Les deux moteurs couvrent des suites différentes : pas de double exécution systématique. Aucun workflow GitHub Actions.

La source de référence est `app/www/index.html` ; `docs/index.html` et les assets Android doivent lui être identiques octet pour octet. Après une modification du HTML, recalculer la CSP via `tools/appliquer-pwa.py <fichier>`. Si le corpus change : `node tools/build-audio-corpus.cjs`, reconstruire les MP3, `node tools/inject-audio-index.cjs docs/index.html`, puis `python tools/sync-recorded-audio.py <dossier-production>` (vérification, manifeste PWA et trois arbres). Pour un changement HTML seul : `python tools/preparer-pwa.py docs` puis copie vers `app/www` et Android. Ne pas modifier les manifestes historiques.


Tests de recette automatisés, **sans aucune dépendance npm** : Node.js (≥ 18) pilote Chrome ou Edge en mode headless via le protocole DevTools (CDP), avec `fetch` et `node:assert` intégrés.

Le HTML testé par défaut est `app/www/index.html`. Chaque spec lance un navigateur neuf et un profil temporaire isolé : aucun état résiduel entre deux specs.

## Lancer les tests

```powershell
node tests/run.cjs
```

Options :

| Option | Effet |
|---|---|
| `--url <url\|fichier>` | Cible testée. Sans valeur : `app/www/index.html`. Exemple : `--url https://draconm01.github.io/pompon-aventure/` |
| `--only '03,05'` | Ne lance que les specs dont l'identifiant commence par l'un des préfixes (PowerShell exige les guillemets autour de la virgule). |
| `--headed` | Ouvre une fenêtre Chrome visible (débogage). |
| `--real-timers` | Désactive l'accélération des délais de jeu (par défaut les `setTimeout` < 5 s sont ramenés à ~5 %, minimum 8 ms). |
| `--report <dossier>` | Change le dossier des rapports (défaut `tests/rapports/`). |
| `--no-report` | N'écrit aucun rapport ni capture. |
| `--help` | Aide. |

Le script affiche `ALL PASS n` et renvoie le code 0 en cas de succès, `FAILED x / n` et le code 1 sinon. Les rapports sont écrits dans `tests/rapports/rapport.json` et `tests/rapports/rapport.md`, avec une capture d'écran par échec dans `tests/rapports/captures/` (dossier ignoré par Git).

Chrome est recherché automatiquement (chemins usuels Windows/macOS/Linux) ; on peut forcer son chemin avec la variable d'environnement `CHROME_PATH`.

## Ce que couvre chaque spec

| Spec | Contenu |
|---|---|
| `01-statique` | HTML autonome (aucune ressource externe), en-tête, CSP stricte et hashes à jour, syntaxe acorn des deux scripts (ES5 / ES2020), absence de handler inline / `eval` / `new Function` / `document.write`, boutons typés, copies `docs/` et Android identiques à l'octet en LF, CSS focus/mouvement réduit, absence de secrets, pas de workflow GitHub Actions. |
| `02-demarrage` | Ouverture (8 classes PS → CM2, MS par défaut, dialogue focalisé), démarrage sans `structuredClone` ni `crypto.randomUUID`, refus du prénom vide, création de profil GS, accueil 6 univers, libellé du bouton son, création au clavier, personnages exclusifs (`aria-pressed`). |
| `03-defis` | Parcours par domaines (4 onglets, `aria-pressed`), 37 activités jouées en entier (5 manches), sessions et étoiles persistées, compétences de la maternelle à l'élémentaire, meilleur score affiché, sortie de jeu en cours (aucune session, aucun retardataire), double clic sur la dernière réponse (une seule session). |
| `04-jeux-existants` | Clairière (19 activités), jeu `attention_find` joué en entier, Atelier de Musique (7 touches), Cahier (13 étapes, dont « L’Atelier des mots »), Académie (30 étapes), Mission du jour. |
| `05-parent` | Portail parent (mauvaise réponse, essai remis à zéro), fermeture par Échap / Annuler avec restauration du focus, champ Classe, enregistrement du changement de classe, accueil et défis synchronisés, rechargement, ancien profil sans classe, code PIN PBKDF2 exigé à l'ouverture suivante, Échap sans effet dans l'espace parent. |
| `06-responsive` | Matrice 6 tailles (320×640 → 1280×800) × (ouverture, accueil, parcours, 37 activités), grille 3/2/1 colonnes, cibles tactiles ≥ 48 px (choix, cartes, onglets) et ≥ 44 px (réponses). |
| `07-accessibilite` | Dialogue d’ouverture (titre, focus, piège Tab / Maj+Tab), aucun bouton visible sans nom accessible, barre de progression (`role=progressbar`), libellés des choix, modale de résultat (titre, description, focus Recommencer, Échap = Quitter), Échap sans effet en jeu, régions `role=status`, images décrites. |
| `08-robustesse` | JSON corrompu conservé tel quel + notice, assainissement d'un état hostile (types, bornes, clés, collections) et échappement XSS de `skill` dans l'espace parent, minuterie de session (échéance et annulation), stockage saturé à l'écriture, stockage indisponible à la lecture. |
| `09-hygiene` | Parcours complet sans exception / erreur console / violation CSP, aucune requête hors origine ni ressource non locale, aucune globale applicative sans `window.__POMPON_TEST__`, hook `__pompon` figé. |
| `10-evolutions` | Sortie de page (`pagehide` / `beforeunload`) : voix coupée et minuteries annulées ; audio local Piper/Siwis ; réglage « Annoncer les boutons » ; annonce du bouton au focus clavier sauf exclusions ; plein écran ; syllabes et choix d’image ; son d’erreur et rouge ; lexique enrichi, Atelier des mots, sobriété, compréhension, fluidité et lot mémoire/attention. |
| `13-decloisonnement` | 8 niveaux et 4 domaines (chaque case non vide, 37 activités), ouverture des niveaux ≤ classe, déblocage d'un niveau supérieur uniquement quand toutes les activités du niveau précédent du domaine ont ≥ 1 étoile, chaîne GS → CP → CE1 et profil CM2 complet. |
| `14-nouveautes` | Bouton « Changer de classe » ouvrant le portail parent, 4 nouvelles activités Clairière et 4 nouvelles étapes du Cahier des sons jouées en entier, absence de débordement à 360 × 800 et absence d’erreur console. |
| `15-audio-attente` | Durées audio embarquées pour tous les clips, attente de la fin de la parole avant la manche suivante, et « Bravo ! Tu as gagné ! » prononcé avant l’apparition de la modale de résultat. |
| `16-qualite` | Budget de poids du HTML (< 680 Ko), durées audio compactes, tokens de design, `prefers-reduced-motion`, ARIA ; modale de fin de partie avec Recommencer / Quitter, focus initial, voix de proposition, relance, retour au parcours et Échap = Quitter. |

Les tests navigateur activent `window.__POMPON_TEST__ = true` par injection `Page.addScriptToEvaluateOnNewDocument` pour accéder au hook de test `window.__pompon` (figé, absent en production).

## Test de charge
`node tests/charge.cjs [nbPartiesSansVoix=20] [nbPartiesAvecVoix=5]` lance des parties complètes en rafale dans Chrome headless, mesure le chargement, le débit, le heap V8 et le stockage local, puis écrit `tests/rapports/charge.json`. Résultat de référence du 1er janvier 2027 : DOM prêt ~263 ms, 20 parties sans voix (60 manches) et 5 parties avec voix (15 manches), 0 erreur, +168 Ko de heap après GC.

## Ce qui ne peut pas être automatisé

Voir [`CHECKLIST-MANUEL.md`](CHECKLIST-MANUEL.md) : voix réelle (timbre, prononciation), sortie audio, lecteur d'écran (TalkBack), appareils physiques, APK non compilée, zoom texte 200 % et rotation.

## Ajouter une spec

Créer `tests/specs/NN-nom.cjs` :

```js
module.exports = {
  id: '10',
  title: 'Titre court',
  browser: true, // false pour un test purement statique (pas de Chrome lancé)
  async run(t, ctx, app) {
    await t('Nom du contrôle', async () => { /* assertions */ });
  }
};
```

`ctx` fournit `root`, `htmlPath`, `docsPath`, `androidPath`, `target` et `targetHtml()`. `app` (classe `App` de `lib/app.cjs`) fournit le pilotage applicatif : `click`, `fill`, `press`, `pressTab`, `pressEscape`, `waitFor`, `eval`, `store`, `reload`, `playSectionGame`, `assertNoOverflow`, `unnamedButtons`, etc.

## Modifier le HTML

Après toute modification du HTML :

1. Recalculer les hashes CSP et appliquer l’interface PWA : `python tools/appliquer-pwa.py <fichier>`.
2. Vérifier les fins de ligne LF (un passage CRLF casse les hashes).
3. Synchroniser les trois copies à l’identique : `python tools/sync-recorded-audio.py <dossier-production>` (vérifie les clips, régénère `sw.js`/`offline-manifest.json` et copie `index.html`, `sw.js`, `offline-manifest.json`, `manifest.webmanifest`, `audio/`, `icons/` vers `app/www` et Android). Pour un changement HTML seul, `python tools/preparer-pwa.py docs` puis copie de `docs/` vers `app/www` et Android.
4. Si le corpus audio change : `node tools/build-audio-corpus.cjs`, reconstruire les MP3, puis `node tools/inject-audio-index.cjs docs/index.html` avant la synchronisation.
5. Relancer `node tests/run.cjs`, `node tests/writing-geometry.cjs` et `node tests/charge.cjs`.
