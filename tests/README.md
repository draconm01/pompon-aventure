# Batterie de tests — Pompon Aventure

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
| `02-demarrage` | Ouverture (3 classes PS/MS/GS, MS par défaut, dialogue focalisé), démarrage sans `structuredClone` ni `crypto.randomUUID`, refus du prénom vide, création de profil GS, accueil 6 univers, libellé du bouton son, création au clavier, personnages exclusifs (`aria-pressed`). |
| `03-defis` | Onglets PS/MS/GS (5 jeux en PS/MS, 6 en GS, `aria-pressed`), 16 jeux joués en entier (5 manches), sessions et étoiles persistées, 10 compétences distinctes (dont `langage`), meilleur score affiché, sortie de jeu en cours (aucune session, aucun retardataire), double clic sur la dernière réponse (une seule session). |
| `04-jeux-existants` | Clairière (15 activités), jeu `attention_find` joué en entier, Atelier de Musique (7 touches), Cahier (9 étapes, dont l’ouverture de « L’Atelier des mots »), Académie (30 étapes), Mission du jour. |
| `05-parent` | Portail parent (mauvaise réponse, essai remis à zéro), fermeture par Échap / Annuler avec restauration du focus, champ Classe, enregistrement du changement de classe, accueil et défis synchronisés, rechargement, ancien profil sans classe, code PIN PBKDF2 exigé à l'ouverture suivante, Échap sans effet dans l'espace parent. |
| `06-responsive` | Matrice 6 tailles (320×640 → 1280×800) × (ouverture, accueil, défis, 16 jeux), grille 3/2/1 colonnes, cibles tactiles ≥ 48 px (choix, cartes, onglets) et ≥ 44 px (réponses). |
| `07-accessibilite` | Dialogue d'ouverture (titre, focus, piège Tab / Maj+Tab), aucun bouton visible sans nom accessible, barre de progression (`role=progressbar`), libellés des choix, modale de résultat (focus, Échap), Échap sans effet en jeu, régions `role=status`, images décrites (mascotte, cartes mémoire, horloge, feu, bonbons, visage, piano, zone de tracé). |
| `08-robustesse` | JSON corrompu conservé tel quel + notice, assainissement d'un état hostile (types, bornes, clés, collections) et échappement XSS de `skill` dans l'espace parent, minuterie de session (échéance et annulation), stockage saturé à l'écriture, stockage indisponible à la lecture. |
| `09-hygiene` | Parcours complet sans exception / erreur console / violation CSP, aucune requête réseau, aucune globale applicative sans `window.__POMPON_TEST__`, hook `__pompon` figé. |
| `10-evolutions` | Sortie de page (`pagehide` / `beforeunload`) : voix coupée, AudioContext libéré, minuteries de jeu annulées ; voix automatique la plus naturelle en ligne avec repli local hors ligne et hauteur adoucie ; réglage parent « Annoncer les boutons » (coché par défaut) ; annonce du bouton au focus clavier sauf Réécouter, espace parent, portail parent et appui tactile ; bouton plein écran avec repli immersif et `aria-pressed` ; syllabe isolée prononcée comme un son (homophone) au lieu d'être épelée, à l'écoute de la consigne comme au bouton Réécouter ; au choix d'une image, le vocal dit le nom de l'image sans relire la consigne (Sons & syllabes, Premier son) ; mauvaise réponse : son d'erreur bi-ton et image en surbrillance rouge (Sons & syllabes, Détective) ; lexique enrichi (87 manches de syllabes cohérentes couvrant 81 syllabes, 18 expressions), paquet de syllabes mélangé sans doublon par partie, défi GS « Sens propre, sens figuré » joué en entier ; Atelier des mots (4 ateliers son, graphème, syllabes, phonème) joué en entier avec données cohérentes et compétence `lecture` ; charte de sobriété (accueil sans note de maquette, blocs d’aide redondants retirés, textes enfant courts) ; compréhension orale (12 textes) et familles de mots (10 familles) jouées en entier avec compétences `compréhension` et `vocabulaire` ; fluidité : retour en haut de page à chaque navigation, démarrage de jeu et nouvelle manche ; lot mémoire/attention/compréhension : Cherche et compte, La liste de Pompon et Remets l’histoire dans l’ordre joués en entier. |

Les tests navigateur activent `window.__POMPON_TEST__ = true` par injection `Page.addScriptToEvaluateOnNewDocument` pour accéder au hook de test `window.__pompon` (figé, absent en production).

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

Après toute modification du script principal de `app/www/index.html` :

1. Recalculer les hashes CSP (`refresh-csp.py` dans le dossier temporaire de travail, ou mettre à jour la balise manuellement).
2. Vérifier les fins de ligne LF (un passage CRLF casse les hashes).
3. Copier `app/www/index.html` à l'identique vers `docs/index.html` et `app/android/app/src/main/assets/public/index.html`.
4. Relancer `node tests/run.cjs`.
