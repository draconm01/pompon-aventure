# Prochaines étapes — Pompon Aventure (31 décembre 2026)

Le dépôt est **public** et le reste. L'application courante est `app/www/index.html` (copie `docs/index.html` publiée sur GitHub Pages et copie Android), avec la banque audio préenregistrée Piper/Siwis et le pack hors connexion. Aucune APK n'est compilée sans demande explicite.

## Fait / validé
- Voix préenregistrées Piper/Siwis validées par le porteur du projet ; plus de synthèse dynamique dans l'application.
- Qualification Web PA-AUD-01 à 05 : 81/81 contrôles Chrome historiques (104/104 avec les campagnes Firefox complémentaires).
- Audit du dépôt public corrigé : `LICENSE`, `PRIVACY.md`, `SECURITY.md`, `CHANGELOG.md`, `ARCHIVES.md`.
- **Décloisonnement par progression livré (31 décembre 2026)** : 8 niveaux de la PS au CM2, 4 domaines (Maths, Langage, Logique, Découverte), 37 activités (« Mon parcours »), 4 203 MP3 + 21 WAV. Règle appliquée : activités de la classe et des niveaux inférieurs ouvertes ; niveau supérieur d'un domaine ouvert quand toutes les activités du niveau précédent dans ce domaine ont au moins 1 étoile. 86/86 contrôles Chrome en local et 86/86 sur l'URL publiée (13 specs, dont la spec 13 dédiée) + 47 contrôles géométriques de l'écriture.
- **Écriture corrigée (PA-ECR-01, commit `e616758`)** : validation géométrique des tracés I, L, T, A et test `tests/writing-geometry.cjs` (47 contrôles + intégration).

## Priorités en cours
1. **Activités suivantes** (après le lot mémoire/attention/compréhension déjà livré) :
   - Attention : Chasse aux différences, Écoute dans le bruit, Stop ou continue enrichi.
   - Mémoire : Où était chaque objet ?, Simon des sons, La consigne retardée.
   - Compréhension : La petite histoire, Devine qui/où/pourquoi, Je lis et je comprends (CP/CE1), Consignes à étapes.
2. **Recette navigateur et mobile** : rejouer les campagnes Firefox complémentaires sur le nouveau pack (4 230 ressources) et refaire un essai mobile du parcours ; vérifier l'annonce vocale des nouveaux titres.
3. **Recette Android physique** : démarrage, écriture et persistance, audio audible hors ligne, WebView, rotation native, arrière-plan, tablette ; TalkBack et texte 200 %.
4. **Finition commerciale** : mentions légales/CGV, disponibilité de la marque, vérification orthophonique indépendante des prononciations, décision sur une éventuelle nouvelle APK signée (aucune APK compilée pour l'instant).

## Règles de travail
- Toute modification du HTML : recalcul CSP, synchronisation `docs/` + assets Android, tests `node tests/run.cjs`, puis commit/push et vérification du SHA publié.
- Ne pas modifier les archives historiques (voir `ARCHIVES.md`).
- Aucune clé ni donnée personnelle dans le dépôt public.
- Ne jamais modifier les audios ou le manifeste hors connexion sans régénérer le pack PWA (`tools/preparer-pwa.py`) et rejouer les tests.
