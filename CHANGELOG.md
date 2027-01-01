# Journal des évolutions — Pompon Aventure

Format court, par date. Le détail technique et les chiffres sont dans `PROJECT_STATE.md`.

## 1er janvier 2027
- **Documentation harmonisée** : `ARCHIVES.md` (application courante), `SECURITY.md`, `REPRODUCTION.md` (procédure actuelle et section historique), `tests/CHECKLIST-MANUEL.md` (parcours PS → CM2, PWA, modale Recommencer / Quitter), `tests/README.md`, `PA_AUDIO_PRE_ENREGISTRES.md` et bandeaux de contexte sur les rapports PA-AUD datés ; README, PROJECT_STATE, CREDITS, PRIVACY et NEXT_STEPS alignés sur le lot du 1er janvier 2027.
- **Modale de fin de partie** : « Bravo ! Tu as gagné ! » puis « Tu veux recommencer ou quitter ? » avec boutons Recommencer (focus initial) et Quitter ; Échap quitte ; `aria-describedby` et `aria-atomic`.
- **Qualité, sobriété et performance** : durées audio compactes (HTML -115 050 octets, -15,0 %), jetons de design, animation de modale conditionnée à `prefers-reduced-motion`, délai de 20 s et nouvelle tentative par ressource dans le service worker, test de charge `tests/charge.cjs` (20 parties sans voix + 5 avec voix, 0 erreur, heap +168 Ko après GC, DOM prêt en ~263 ms). 4 342 MP3 + 22 WAV, 4 370 ressources hors connexion, 104/104 contrôles Chrome.
- **Audio sans coupure et Bravo de victoire** : les transitions attendent la fin de la parole (index des durées audio embarqué) et la fin de partie dit « Bravo ! Tu as gagné ! » avant la modale ; 4 340 MP3 + 22 WAV, 4 368 ressources hors connexion, 101/101 contrôles Chrome.
- **Changer de classe** : bouton visible sur l’accueil ouvrant le portail parent, puis l’espace parent pour modifier la classe ou le pseudonyme sans perdre la progression.
- **Clairière de l’Attention (19 activités)** : Chasse aux différences, Écoute dans le bruit (bruit de fond local `noise-doux.wav`), Où était chaque objet ?, Simon des sons.
- **Cahier des sons (13 étapes)** : La petite histoire, Devine qui, où, pourquoi, Je lis et je comprends (CP/CE1), Consignes à étapes.
- **Ressources** : 4 339 MP3 + 22 WAV, pack hors connexion de 4 367 ressources (66 649 468 octets) ; 98/98 contrôles Chrome, 47 contrôles géométriques, campagnes Firefox 8/8, 5/5 et 10/10.

## 31 décembre 2026
- **Parcours PS → CM2 et décloisonnement** : 8 classes (PS, MS, GS, CP, CE1, CE2, CM1, CM2), 4 domaines (Maths, Langage, Logique, Découverte), 37 activités dont 21 nouvelles avec voix Piper/Siwis (4 203 MP3 + 21 WAV). Les activités de la classe et des niveaux inférieurs sont ouvertes ; un niveau supérieur d’un domaine s’ouvre quand toutes les activités du niveau précédent dans ce domaine ont au moins 1 étoile. L’écran « Mon parcours » remplace les onglets PS/MS/GS. 86/86 contrôles Chrome en local ; recette Firefox et Android physique non rejouées.
- **Écriture corrigée (PA-ECR-01, commit `e616758`)** : validation géométrique des tracés des lettres I, L, T et A (couverture des branches, rejet des gribouillages, traits manquants et répétitions excessives) ; `tests/writing-geometry.cjs` (47 contrôles + intégration du score).
- **Audio préenregistré et hors connexion (fusion de `fix/pa-priorites-01-05`)** : 3 504 MP3 Piper/Siwis + 21 WAV locaux, PWA/service worker et pack hors connexion vérifié (3 531 ressources, 56,4 Mo), verrou d'écriture entre onglets, sauvegarde/restauration parentale (claire ou AES-GCM), lexique corrigé ; 81/81 contrôles Chrome, 104/104 avec Firefox. Voix validées par le porteur.
- **Mémoire, attention, compréhension** : deux jeux dans la Clairière (« Cherche et compte », « La liste de Pompon ») ; étape 9 du Cahier des sons (« Remets l'histoire dans l'ordre ») ; compréhension orale portée à 16 textes (questions « pourquoi », phrases à deux propositions).
- **Fluidité** : retour en haut de page à chaque navigation, démarrage de jeu et nouvelle manche ; suppression du flou `backdrop-filter` sur les modales.
- **Sobriété** : accueil et écrans enfant allégés (plus de note de maquette, blocs d'aide redondants retirés, textes courts).
- **Français et lecture** : « L'Atelier des mots » (4 ateliers : son, graphème, syllabes, phonème) ; « Écoute et comprends » (16 textes) ; « Familles de mots » (10 familles) ; jeu « Sens propre, sens figuré » (18 expressions) ; vocabulaire des syllabes enrichi (127 mots, 87 manches, 81 syllabes).
- **Voix** : outils de pré-génération Google Cloud TTS (`tools/google-tts-pilot.mjs`, `VOICE-PILOT.md`) sans clé embarquée ; tentative de réduction de latence retirée car elle coupait le son sur Android Chrome.
- **Audit et dépôt** : documentation publique mise à jour, licence, confidentialité, sécurité, archives et changelog ; normalisation des fins de ligne ; correction des accents de `PROJECT_STATE.md`.

## 30 décembre 2026
- Habillage visuel 2026, contrastes, mouvement réduit ; crayon de la mascotte en SVG ; son d'erreur et image rouge sur mauvaise réponse ; titre « Bravo ! » centré.
- Voix naturelle, annonce des boutons au clavier, plein écran, sortie de page propre ; refactor du HTML autonome (`'use strict'`, zéro gestionnaire inline).
- Batterie de tests sans dépendance npm (Node + Chrome headless via CDP).

## 29 décembre 2026
- Défis de classe PS/MS/GS, site GitHub Pages (`docs/index.html`), publication sans GitHub Actions.

## 27 décembre 2026
- Initialisation du dépôt à partir des archives et de la référence tablette Alpha 1.5.1 QA.
