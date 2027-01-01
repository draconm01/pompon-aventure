# Checklist de recette manuelle — Pompon Aventure V5

Dernière mise à jour : 1er janvier 2027 — version publiée : 16 specs, 104 contrôles Chrome, 47 contrôles géométriques, test de charge `tests/charge.cjs`.

À dérouler sur un appareil réel après la batterie automatique (`node tests/run.cjs`), car ces points ne sont pas automatisables en headless. Cocher chaque point sur téléphone (portrait/paysage) et tablette.

## 1. Audio, voix et fins de partie

- [ ] Le son démarre après le premier appui (bouton « Couper le son » / « Rétablir le son »), sans coupure ni grésillement.
- [ ] Chaque consigne est lue en français par une voix préenregistrée Piper/Siwis, sans dépendre d’une voix système, de `speechSynthesis` ni d’Internet.
- [ ] Dans l’espace parent, le diagnostic audio indique les fichiers locaux préenregistrés ; les boutons de test voix/effet/musique fonctionnent.
- [ ] Après une bonne réponse, l’application attend la fin du clip (« Oui, c’est le bon résultat ! », etc.) avant d’afficher la manche suivante ; aucun mot n’est coupé.
- [ ] Après une erreur, le son d’erreur et le rouge sur la mauvaise réponse sont perceptibles ; le retour texte reste lisible.
- [ ] À la fin d’une partie : le jeu dit « Bravo ! Tu as gagné ! », puis la modale apparaît et une voix demande « Tu veux recommencer ou quitter ? ».
- [ ] La modale de fin affiche **Recommencer** (focus initial) et **Quitter** ; Recommencer relance le même jeu sans créer de session supplémentaire ; Quitter revient au parcours (ou à l’Académie) ; Échap quitte aussi.
- [ ] Les modales de pause de session et de réglages parent conservent le bouton « Continuer » et Échap les ferme correctement.
- [ ] « Écoute dans le bruit » : le mot cible est compréhensible malgré le bruit de fond doux (`noise-doux.wav`), le bouton « Réécouter » relance le bruit et le mot.
- [ ] « Simon des sons » : la suite de notes est audible, les boutons Note 1 à Note 4 réagissent, une erreur rejoue la suite.
- [ ] Les activités restent utilisables sans aucun son (voix coupée ou volume à zéro) : l’application n’attend pas un audio inexistant.

## 2. Lecteur d’écran (TalkBack / VoiceOver) et clavier

- [ ] TalkBack annonce le titre de l’ouverture, le champ prénom, les **8 classes (PS à CM2)** et leur état sélectionné.
- [ ] Tab / Maj+Tab restent piégés dans l’ouverture, le portail parent, les modales de résultat, de pause et de réglages.
- [ ] Échap ferme le portail parent, les modales de résultat/pause/réglages et restaure le focus ; Échap ne quitte pas une partie en cours.
- [ ] Dans la modale de résultat, TalkBack lit le titre, le bilan (réussites, durée, séance enregistrée) et les deux boutons.
- [ ] Dans un jeu, TalkBack lit la consigne, les choix (couleur, nombre, image, texte), la barre de progression et le retour (Bravo / Presque).
- [ ] Le focus clavier est visible (contour bleu) sur tous les boutons, champs et onglets.
- [ ] La navigation clavier seule permet de créer un profil, ouvrir un jeu, répondre, recommencer ou quitter.
- [ ] L’espace parent est accessible au lecteur d’écran (champs étiquetés, code PIN masqué, sauvegardes).
- [ ] Réglage « Annoncer les boutons » coché : le nom du bouton sélectionné est lu au clavier, sauf « Réécouter », le portail parent et l’espace parent.
- [ ] Réglage « Annoncer les boutons » décoché : plus aucune annonce de bouton.
- [ ] Le bouton « Changer de classe » sur l’accueil est nommé et ouvre le portail parent.
- [ ] « Mouvement réduit » activé : l’animation d’entrée des modales est désactivée ; les activités restent stables.
- [ ] Zoom texte 200 % : aucune information essentielle coupée, pas de défilement horizontal.

## 3. Appareils, PWA et hors connexion

- [ ] Téléphone portrait (360 × 800 env.) : aucun débordement horizontal, boutons faciles à toucher (≥ 44 px).
- [ ] Téléphone paysage et tablette portrait/paysage : grille des univers 1 / 2 / 3 colonnes, textes lisibles.
- [ ] Rotation de l’écran en cours de jeu : la manche reste jouable, la progression n’est pas perdue.
- [ ] Durée de session (3, 5 ou 10 min) : la pause « Petite pause » s’affiche et « Continuer » ramène à l’accueil.
- [ ] Progression conservée après fermeture complète du navigateur puis réouverture.
- [ ] Actualiser la page en plein exercice (voix et musique actives) : rechargement rapide, sans lecture vocale fantôme ni minuteur résiduel.
- [ ] Préparation volontaire hors connexion : le bouton « Préparer hors connexion » indique la progression puis « Prêt hors connexion » ; le pack annoncé est de 4 370 ressources (66 706 336 octets).
- [ ] Mode avion : l’application, les jeux et les audios fonctionnent après préparation ; un téléchargement interrompu est signalé et peut être repris par « Réessayer le cache ».
- [ ] Fichier HTML local ouvert sans serveur : l’application fonctionne, le message « Fichier HTML local » s’affiche et aucun cache PWA n’est promis.
- [ ] Après mise à jour du service worker, un onglet ouvert reste sur l’ancienne version jusqu’à son remplacement ; aucune donnée locale n’est perdue.
- [ ] Le dépôt reste public sans secret ; les modèles juridiques ne sont pas présentés comme validés dans l’interface.

## 4. Parcours enfant et contenus

- [ ] Création du profil : 8 classes (PS, MS, GS, CP, CE1, CE2, CM1, CM2), prénom, personnage ; l’âge associé et le message d’accueil correspondent à la classe.
- [ ] « Mon parcours » : 4 onglets de domaines (Maths, Langage, Logique, Découverte) et un chemin de 8 niveaux.
- [ ] Activités de la classe et des niveaux inférieurs ouvertes ; un niveau supérieur d’un domaine s’ouvre lorsque toutes les activités du niveau précédent dans ce domaine ont au moins 1 étoile.
- [ ] Exemple : en GS, CP Maths s’ouvre après `gs_calcule` + `gs_suite` ; CE1 Maths ne s’ouvre qu’après le CP Maths.
- [ ] Les 37 activités du parcours se terminent par la modale « Bravo ! » et enregistrent une séance et des étoiles.
- [ ] Clairière de l’Attention : 19 activités, dont Chasse aux différences, Écoute dans le bruit, Où était chaque objet ? et Simon des sons.
- [ ] Cahier des sons : 13 étapes, dont La petite histoire, Devine qui, où, pourquoi, Je lis et je comprends et Consignes à étapes.
- [ ] Écriture : les lettres I, L, T, A guident le tracé ; un gribouillage, un trait manquant ou une répétition excessive est refusé ; un tracé correct est validé une seule fois.
- [ ] Espace parent : changement de classe, pseudonyme, code parental facultatif (4 à 6 chiffres), sauvegarde claire ou chiffrée, restauration, réinitialisation de la progression, temps de session.
- [ ] Ancien profil sans classe : la classe est déduite de l’âge sans perte de progression.
- [ ] Version Android native : **aucune nouvelle APK compilée pour ce lot** ; si une APK est produite plus tard, retester l’audio local hors ligne, WebView, le verrou Web Locks et le stockage.
