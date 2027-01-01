# Prochaines étapes — Pompon Aventure (31 décembre 2026)

Le dépôt est **public** et le reste. L'application courante est `app/www/index.html` (copie `docs/index.html` publiée sur GitHub Pages et copie Android), avec la banque audio préenregistrée Piper/Siwis et le pack hors connexion. Aucune APK n'est compilée sans demande explicite.

## Fait / validé
- Voix préenregistrées Piper/Siwis validées par le porteur du projet ; plus de synthèse dynamique dans l'application.
- Qualification Web PA-AUD-01 à 05 : 81/81 contrôles Chrome historiques (104/104 avec les campagnes Firefox complémentaires).
- Audit du dépôt public corrigé : `LICENSE`, `PRIVACY.md`, `SECURITY.md`, `CHANGELOG.md`, `ARCHIVES.md`.
- **Décloisonnement par progression** : 8 niveaux de la PS au CM2, 4 domaines (Maths, Langage, Logique, Découverte), 37 activités (« Mon parcours »), règle d'ouverture par étoiles confirmée par le porteur.
- **Écriture corrigée (PA-ECR-01, commit `e616758`)** : validation géométrique des tracés I, L, T, A et test `tests/writing-geometry.cjs` (47 contrôles + intégration).
- **Changer de classe et lot attention/mémoire/compréhension (1er janvier 2027)** : bouton « Changer de classe » sur l'accueil ; 4 activités Clairière (Chasse aux différences, Écoute dans le bruit, Où était chaque objet ?, Simon des sons) et 4 étapes du Cahier des sons (La petite histoire, Devine qui, où, pourquoi, Je lis et je comprends, Consignes à étapes). 4 339 MP3 + 22 WAV ; 4 367 ressources hors connexion.
- **Audio sans coupure et Bravo de victoire (1er janvier 2027)** : les transitions attendent la fin du clip de feedback ; la fin de partie dit « Bravo ! Tu as gagné ! » avant la modale. 4 340 MP3 + 22 WAV, 4 368 ressources hors connexion.
- **Recette du lot** : 101/101 contrôles Chrome en local et 101/101 sur l'URL publiée (15 specs), 47 contrôles géométriques, Firefox 8/8 stockage, 5/5 corpus PWA réel, 10/10 cycle PWA hors ligne ; accès mobile Tailscale vérifié sur la spec 14.

## Priorités en cours
1. **Recette Android physique** : démarrer sur un appareil, vérifier écriture et persistance, audio audible hors ligne (dont le bruit de fond de « Écoute dans le bruit »), WebView, rotation native, arrière-plan, tablette ; TalkBack et texte 200 %.
2. **Finition commerciale** : les modèles `MENTIONS-LEGALES.md`, `CGU.md`, `CGV.md` et `PRIVACY.md` sont rédigés dans le dépôt ; il reste à compléter les champs entre crochets (identité, adresse, e-mail, statut professionnel, SIREN/TVA, prix, prestataire de paiement, médiateur), à faire valider par un juriste, puis à vérifier la disponibilité de la marque et la revue orthophonique indépendante. Décider aussi d'une éventuelle nouvelle APK signée (aucune APK compilée pour l'instant).
3. **Activités optionnelles suivantes** : Stop ou continue enrichi, La consigne retardée, autres textes de compréhension CE1/CE2, si le porteur le souhaite.
4. **Après toute évolution** : rejouer les campagnes Firefox et la vérification de l'URL publiée ; ne pas oublier la régénération du pack PWA et des trois copies.

## Règles de travail
- Toute modification du HTML : recalcul CSP, synchronisation `docs/` + assets Android, tests `node tests/run.cjs`, puis commit/push et vérification du SHA publié.
- Ne pas modifier les archives historiques (voir `ARCHIVES.md`).
- Aucune clé ni donnée personnelle dans le dépôt public.
- Ne jamais modifier les audios ou le manifeste hors connexion sans régénérer le pack PWA (`tools/preparer-pwa.py`) et rejouer les tests.
