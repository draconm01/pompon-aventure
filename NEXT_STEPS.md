# Prochaines étapes — Pompon Aventure (31 décembre 2026)

Le dépôt est **public** et le reste. L'application courante est `app/www/index.html` (copie `docs/index.html` publiée sur GitHub Pages et copie Android). Aucune APK n'est compilée sans demande explicite.

## Priorités en cours
1. **Décloisonnement par progression** : toutes les activités liées à une classe doivent s'ouvrir par réussites, même au-delà du niveau scolaire de l'enfant.
   - Règle proposée : activités du niveau de l'enfant et des niveaux inférieurs ouvertes ; niveau supérieur d'un domaine ouvert quand toutes les activités du niveau précédent dans ce domaine ont au moins 1 étoile.
   - Exemple : un enfant de GS qui réussit les jeux de maths GS ouvre les maths CP.
   - À implémenter : ajout de la classe CP, jeux CP (calcul jusqu'à 20, suites, problèmes, lecture de mots), écran de parcours unifié par domaines (Maths, Langage, Logique, Découverte).
2. **Voix naturelles** : générer le pilote Google Cloud TTS (`tools/google-tts-pilot.mjs`, voir `VOICE-PILOT.md`) avec une clé en variable d'environnement, choisir la voix, puis intégrer les audios fixes avec repli `speechSynthesis` (ou comparer Azure, ElevenLabs, Piper).
3. **Activités suivantes** (après le lot mémoire/attention/compréhension déjà livré) :
   - Attention : Chasse aux différences, Écoute dans le bruit, Stop ou continue enrichi.
   - Mémoire : Où était chaque objet ?, Simon des sons, La consigne retardée.
   - Compréhension : La petite histoire, Devine qui/où/pourquoi, Je lis et je comprends (CP/CE1), Consignes à étapes.
4. **Finition commerciale** : valider la licence (`LICENSE`), la politique de confidentialité (`PRIVACY.md`), la sécurité (`SECURITY.md`), les mentions légales/CGV et la disponibilité de la marque avant vente.

## Règles de travail
- Toute modification du HTML : recalcul CSP, synchronisation `docs/` + assets Android, tests `node tests/run.cjs` (76 contrôles au 31 décembre), puis commit/push et vérification du SHA publié.
- Ne pas modifier les archives historiques (voir `ARCHIVES.md`).
- Aucune clé ni donnée personnelle dans le dépôt public.
