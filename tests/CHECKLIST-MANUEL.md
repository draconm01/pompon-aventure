# Checklist de recette manuelle — Pompon Aventure V5 Alpha 1.5.1

À dérouler sur un appareil réel après la batterie automatique (`node tests/run.cjs`), car ces points ne sont pas automatisables en headless.

## 1. Audio et voix

- [ ] Le son démarre après le premier appui (Toucher pour activer si le navigateur l'exige), sans coupure ni grésillement.
- [ ] Chaque consigne est lue à voix haute en français ; la voix est compréhensible et pas trop rapide.
- [ ] Dans l'espace parent, le diagnostic audio indique une voix disponible ; le bouton « Tester la voix » lit bien « Bonjour, je suis Pompon, ton guide. ».
- [ ] Le test d'effet produit un son ; le test musique joue un court air.
- [ ] Les boutons « Couper le son » / « Rétablir le son » (en-tête) coupent et rétablissent immédiatement les lectures en cours.
- [ ] Sur mobile Android (Chrome), la voix système française est utilisée même si l'appareil est hors ligne (voix installée dans les paramètres Android).
- [ ] Sans voix française installée, le message d'aide s'affiche sans bloquer les activités.
- [ ] Sur une mauvaise réponse (choix d'image, Détective, défi de classe, défi de sections…), un son d'erreur distinct est entendu et l'image touchée devient rouge (bordure et fond) au lieu d'être grisée ; la marque rouge disparaît au bon choix ou à l'essai suivant.
- [ ] Sur Android Chrome, à l'arrivée sur un jeu (ex. Sons & syllabes), la consigne vocale démarre rapidement, sans les ~7 s d'attente constatées avant le préchauffage vocal ; les lectures suivantes et « Réécouter » restent normales.
- [ ] Les activités restent utilisables sans aucun son (activités visuelles, retour par écrit).
- [ ] Défi GS « Sens propre, sens figuré » : l’expression est lue à voix haute, les 3 options sont lisibles (emoji + texte) sur téléphone et tablette, le bon sens (figuré) est validé, le sens propre littéral est refusé avec le son d’erreur et l’explication est lue à la réussite.
- [ ] Jeu de syllabes (Sons & syllabes) : plusieurs parties de suite ne commencent plus toujours par « ba » ; les 4 manches d’une partie portent sur 4 syllabes différentes et les syllabes sont bien prononcées (pas d’épellation).

## 2. Lecteur d'écran (TalkBack / VoiceOver) et clavier

- [ ] TalkBack annonce le titre de l'écran d'ouverture, le champ prénom et les boutons de classe (PS / MS / GS) avec leur état sélectionné.
- [ ] Tab / Maj+Tab restent piégés dans l'écran d'ouverture, le portail parent, la modale de résultat et la pause de session.
- [ ] Échap ferme le portail parent, la modale de résultat et la pause de session, et rend le focus au bouton d'origine ; Échap ne quitte pas une partie en cours.
- [ ] Dans un jeu, TalkBack lit la consigne, les choix (couleur, nombre, image), la barre de progression et le retour (Bravo / Presque).
- [ ] Le focus clavier est visible (contour bleu) sur tous les boutons, champs et onglets.
- [ ] La navigation clavier seule permet de créer un profil, ouvrir un jeu, répondre et revenir.
- [ ] L'espace parent est accessible au lecteur d'écran (champs étiquetés, code PIN masqué).
- [ ] Réglage « Annoncer les boutons » coché (par défaut) : au clavier ou au lecteur d'écran, le nom du bouton sélectionné est lu ; « Réécouter », le portail parent et l'espace parent ne sont pas annoncés.
- [ ] Réglage « Annoncer les boutons » décoché dans l'espace parent : plus aucune annonce de bouton.
- [ ] Voix automatique : voix féminine française la plus naturelle disponible (en ligne si possible) ; en mode avion, repli sur une voix locale française sans blocage.
- [ ] Bouton plein écran en haut à droite : nom accessible et état `aria-pressed` ; en cas de refus du plein écran natif, repli immersif (titre et pied de page masqués).
- [ ] Activité « Sons & syllabes » : la consigne et le bouton « Réécouter » prononcent la syllabe comme un son (« ba »), sans épeler « b-a » ; l'écrit affiché reste la syllabe en minuscules.
- [ ] Choix d'une image (Sons & syllabes, Premier son) : la voix dit le nom de l'image touchée (« banane », « vélo »…) sans relire la consigne ; le retour écrit et les indices restent affichés ; les manches de syllabes proposent bien 3 images.

## 3. Tablette et téléphone réels

- [ ] Téléphone portrait (360×800 env.) : aucun débordement horizontal, boutons faciles à toucher.
- [ ] Téléphone paysage et tablette portrait/paysage : grille des univers 1 / 2 / 3 colonnes, textes lisibles.
- [ ] Rotation de l'écran en cours de jeu : la manche reste jouable, la progression n'est pas perdue.
- [ ] Zoom texte 200 % (réglage accessibilité Android / zoom navigateur) : aucune information essentielle coupée, pas de défilement horizontal.
- [ ] Mouvement réduit activé (Android ou navigateur) : les animations sont atténuées.
- [ ] Durée de vérrouillage d'une session (3, 5 ou 10 min) : la pause « Petite pause » s'affiche et « Continuer » ramène à l'accueil.
- [ ] Progression conservée après fermeture complète du navigateur puis réouverture.
- [ ] Actualiser la page en plein exercice (avec voix et musique actives) : le rechargement est rapide, sans lecture vocale fantôme ni minuteur résiduel ; l'application revient à l'accueil.

## 4. Contenus et parcours enfant

- [ ] Création du profil : PS, MS ou GS sélectionnée, prénom, personnage ; le message d'accueil correspond à la classe.
- [ ] « Mes défis de classe » : 3 onglets PS/MS/GS, 5 jeux par section, étoiles affichées après une partie.
- [ ] Clairière (15 activités), Atelier de Musique, Cahier (9 étapes), Académie (30 étapes), Mission du jour : chaque écran s'ouvre et revient correctement.
- [ ] « L’Atelier des mots » (Cahier → Les sons et les mots) : les 4 ateliers s’enchaînent (son, groupe de lettres, syllabes à assembler, phonème à changer) ; la consigne est comprise, les syllabes se touchent dans l’ordre, les indices et le rouge/son d’erreur fonctionnent, et « Bravo ! » s’affiche à la fin.
- [ ] « Écoute et comprends » : la phrase et la question sont bien lues, les 3 options sont distinctes, une mauvaise réponse explique et la bonne réponse est lue.
- [ ] « Familles de mots » : la consigne (« Trouve un animal », « Trouve un vêtement »…) est claire, les mots proposés appartiennent à des familles différentes et le retour explique la famille.
- [ ] Voix Google (plus tard) : les 10 phrases de `tools/google-tts-pilot.mjs` sont écoutées sur téléphone et comparées à la voix du navigateur avant toute intégration ; la clé API n'est jamais présente dans le HTML.
- [ ] « Cherche et compte » : les objets sont bien distincts, la consigne nomme la cible, compter jusqu’à 6 reste lisible sur téléphone, le rouge/son d’erreur fonctionne.
- [ ] « La liste de Pompon » : la liste est bien lue sans être affichée, « Réécouter la liste » fonctionne, l’enfant peut sélectionner plusieurs images et une erreur est signalée sans bloquer.
- [ ] « Remets l’histoire dans l’ordre » : l’histoire est lue en entier, les 3 images se placent dans l’ordre par clic, une erreur est expliquée et la validation finale est lue.
- [ ] Espace parent : changement de classe, code parental facultatif (4 à 6 chiffres), réinitialisation de la progression, réglage du temps de session.
- [ ] Ancien profil (créé avant l'ajout des classes) : la classe est déduite de l'âge sans perte de progression.

## 5. Hors connexion et APK

- [ ] Mode avion / hors ligne : l'application se charge depuis GitHub Pages si déjà en cache, ou depuis le fichier local, et tous les jeux fonctionnent.
- [ ] Version APK Android : **non compilée dans cette évolution** (aucune compilation sans demande explicite) ; à retester (lecture des fichiers audio préenregistrés hors ligne, WebView, stockage et verrou Web Locks) si une APK est produite ultérieurement.
