# Pompon Aventure — dépôt de continuité privé

Initialisation du 27 décembre 2026 à partir des archives identifiées dans la Bibliothèque. Projet éducatif V5, Alpha 1.5.1 QA, paquet Android fr.pompon.aventure.qa, versionCode 106 pour la référence du 10 décembre. **Ce dépôt est une sauvegarde de travail, pas une livraison de production.**

## Références distinctes

- **Sources les plus récentes, lot tablette du 20 décembre** : app/ (HTML autonome www/index.html et copie Android, mêmes octets), tools/, recette_transfer/, preuves_tablette/ et rapports. Candidat HTML SHA-256 96b78c47fc5ee655bd23ab6caee6dde73e691fbef613d28ee22a53f0bf216cd5. Aucun APK dédié à cette adaptation n'a été fourni ou reconstruit.
- **APK Alpha 1.5.1 QA du 10 décembre**, conservée dans artifacts/ : 4 102 645 octets, SHA-256 3f4f6777e79a980efb168e8211f700b2692e509ec11c07b864f48fabebc1a2be ; HTML embarqué de référence 608c7c250933e194f1fe24330454b0d3252a97e67f9df10cae7f5c279fb36106. Ce binaire ne comprend pas le lot tablette.
- **Archives originales** sous archives/ : version Alpha 1.4 du 6 décembre, lot tablette sources et preuves du 20 décembre, recette PC tablette. L'ancien ZIP peut contenir un exemple de workflow historique inactif tant qu'il reste dans l'archive ; aucun workflow GitHub n'est installé ou lancé dans ce dépôt.
- Cahier des charges APK de test dans docs/. L'application et le cahier imprimé sont deux projets distincts.

## Reprise
Consulter PROJECT_STATE.md, NEXT_STEPS.md, REPRODUCTION.md et RAPPORT_POMPON_TABLETTE.md. Les rapports du 10 et 20 décembre décrivent leurs versions respectives ; ne pas leur attribuer une qualification native non réalisée. Les dépendances de compilation doivent être restaurées selon REPRODUCTION.md. Le script historique assemble.py produit la référence sans tablette ; l'adaptation tablette est une étape distincte.

## Mise à jour du 29 décembre 2026

- **HTML courant (défis de classe PS/MS/GS)** : SHA-256 c1fa7e9f5251dfdac3cccefa67bdf9c61339e8f88cf5cd8299d18d4f67f52e01, identique dans app/www/index.html, docs/index.html (publié) et app/android/app/src/main/assets/public/index.html. Il fait évoluer la référence tablette 96b78c47…, sans réécrire les manifestes d'import (SHA256.txt, IMPORT_MANIFEST.sha256) qui gardent les empreintes du 27 décembre.
- **Site publié** : https://draconm01.github.io/pompon-aventure/ (GitHub Pages, branche main, dossier /docs, sans GitHub Actions).
- **Aucune nouvelle APK** : l'artefact conservé reste celui du 10 décembre (référence HTML 608c7c25…). Voir PROJECT_STATE.md, section « Évolution du 29 décembre 2026 ».

## Mise à jour du 30 décembre 2026

- **Bonnes pratiques** : refactor du HTML autonome (IIFE `'use strict'`, zéro gestionnaire inline, écouteurs `addEventListener`, état local assaini au chargement, minuteries annulées, échappement systématique, dialogues accessibles avec piège du focus et Échap, `aria-live`, `role="progressbar"`, focus visible, mouvement réduit). Le hook de test `window.__pompon` n'existe que si `window.__POMPON_TEST__ === true`.
- **Batterie de tests** : dossier `tests/` sans dépendance npm (Node + Chrome headless via CDP). Lancer `node tests/run.cjs` (options `--url`, `--only`, `--headed`, `--real-timers`, `--no-report`). 10 specs, 70 contrôles ; voir `tests/README.md` et `tests/CHECKLIST-MANUEL.md`.
- **Évolutions d'usage** : annonce vocale du bouton sélectionné au clavier (réglage parent « Annoncer les boutons », coché par défaut, hors « Réécouter », portail parent et espace parent) ; voix féminine française la plus naturelle (en ligne prioritaire, repli local hors ligne, hauteur adoucie) ; bouton plein écran avec repli immersif ; au rechargement en plein exercice, la voix est coupée, l'AudioContext libéré et les minuteries de jeu annulées (`pagehide` / `beforeunload`).
- **Habillage, prononciation et choix d'image** : feuille de style enrichie (fond dégradé doux, cartes et boutons en relief, contrastes renforcés, aucune ressource externe) ; les syllabes isolées sont prononcées comme des sons (`pronounceForSpeech`, homophones français) au lieu d'être épelées « B-A », l'écrit affiché restant inchangé ; au choix d'une image, la voix dit le nom de l'image (« banane », « vélo »…) au lieu de relire l'énoncé. Les identifiants `vélo` et `fusée` des manches de syllabes sont corrigés (toutes les manches ont leurs 3 images).
- **Retour d'erreur, crayon, voix et préchauffage** : sur mauvaise réponse, un son d'erreur bi-ton distinct est joué et l'image touchée passe en surbrillance rouge (bordure, fond, halo) au lieu d'être simplement atténuée, dans les jeux d'images comme dans les défis de classe et de sections ; le crayon de la mascotte est un SVG intégré, vertical à gauche de la tête du lapin, pointe en haut (l'emoji ✏️ changeait d'orientation selon les polices) ; le moteur vocal est préchauffé par une utterance silencieuse au démarrage et au premier geste (`warmSpeech()`), sans changer la sélection ni la lecture synchrone des voix (la tentative `af2257a`, qui différait `speak()`, avait supprimé le son sur Android Chrome). Le titre « Bravo ! » de la modale de résultat est centré sur tous les jeux.
- **Jeu d’expressions et vocabulaire enrichi** : nouveau défi Grande section « Sens propre, sens figuré » (18 expressions, 5 manches, 3 options illustrées : sens figuré correct, sens propre littéral et autre proposition, indices, explication lue) ; 49 nouveaux mots et 29 nouvelles manches de syllabes (127 mots, 51 manches, manche « pa » corrigée). Voir PROJECT_STATE.md, section « Évolution du 30 décembre 2026 (suite 10) ».
- **HTML courant** : 209 596 octets, SHA-256 d4e311d0b51c2b027bd8905278d318f63fac49c8ba2cba0f5dc5b33943b13c53, identique dans app/www/index.html, docs/index.html (publié) et app/android/app/src/main/assets/public/index.html. CSP mise à jour (hashes dans PROJECT_STATE.md).
- **Contrôles** : 71/71 en local le 30 décembre (headless, hors ligne) et vérification contre l'URL publiée (`node tests/run.cjs --url https://draconm01.github.io/pompon-aventure/`) après mise en ligne. Aucune APK compilée ; voir PROJECT_STATE.md, section « Évolution du 30 décembre 2026 (suite 10) ».

## Gouvernance
Pas de GitHub Actions, pas de ChatGPT Work, pas de publication Google Play, pas de clé privée, pas d'utilisation de données d'enfants réelles. Toute nouvelle compilation, installation sur appareil ou promotion produit relève d'un mandat distinct. Les sources et preuves sont préservées à l'identique.
