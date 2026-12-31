# Pilote voix naturelles Google — mode d'emploi

> **Historique, supersédé le 31/12/2026.** Le candidat PA-AUD-01 à 05 utilise des fichiers Piper/Siwis préenregistrés. Ne pas activer ce pilote Google ni réintroduire un repli vers une synthèse dynamique. Voir PA_AUDIO_PRE_ENREGISTRES.md.


Objectif : tester 10 phrases clés avec une voix **Google Cloud Text-to-Speech** (Chirp 3: HD) **avant** toute intégration dans l'application.

## Pourquoi un pilote hors ligne
- L'application est un HTML autonome, hors ligne, avec une CSP stricte (`connect-src 'none'`).
- Appeler Google TTS depuis l'application exposerait la clé API, exigerait Internet et facturerait chaque lecture.
- La bonne méthode est de **pré-générer** les audios fixes avec un script local, puis de les intégrer comme ressources de l'application, avec `speechSynthesis` en repli pour les textes dynamiques.

## Prérequis (à faire par le titulaire du compte Google Cloud)
1. Créer ou choisir un projet Google Cloud, activer la **facturation** (obligatoire même pour rester dans le quota gratuit).
2. Activer l'API **Cloud Text-to-Speech**.
3. Créer une clé API restreinte à cette seule API (ou utiliser un compte de service hors ligne). **Ne jamais** la mettre dans le dépôt ni dans le HTML.
4. Définir la variable d'environnement sur le poste de build :

```powershell
$env:GOOGLE_TTS_API_KEY = "..."   # variable de session PowerShell
node tools/google-tts-pilot.mjs --dry-run
node tools/google-tts-pilot.mjs --out=voice-pilot --voice=fr-FR-Chirp3-HD-Zephyr
```

## Ce que fait le script
- Lit `tools/voice-pilot-texts.json` (10 phrases, ~500 caractères).
- Vérifie d'abord le total en mode `--dry-run` (aucune requête, aucune clé).
- Envoie chaque phrase à `texttospeech.googleapis.com/v1/text:synthesize` (voix `fr-FR-Chirp3-HD-Zephyr`, débit 0.92, MP3).
- Écrit les fichiers dans `voice-pilot/` (dossier de travail, à ne pas committer sans décision) et un `manifest.json` (texte, voix, date, hash, taille).
- Ne régénère que ce qui a changé (cache par hash).

## Coût et quota
- Quota gratuit mensuel Chirp 3: HD : **1 million de caractères/mois** ; au-delà **30 $/million** (relevé au 31/12/2026 sur `cloud.google.com/text-to-speech/pricing`).
- Ce pilote (~500 caractères) puis une génération complète des consignes (~30 000 caractères) restent très largement dans le quota gratuit.
- Activer une alerte de budget (par exemple 5 $) par sécurité.

## Écoute et décision
1. Écouter les 10 fichiers sur le téléphone cible (voix, prononciation de « chat », « ch », « ba », « nane », rythme).
2. Comparer avec la voix actuelle du navigateur.
3. Si le résultat convainc : intégrer les audios (Opus/MP3 mono) dans le HTML ou les assets, avec repli `speechSynthesis` et mention dans `CREDITS.md`.
4. Ne conserver que les voix autorisées par les conditions Google Cloud ; ne pas utiliser les voix système Android ni le bouton Écouter de Google Translate pour fabriquer des fichiers.

## Droit d'utilisation
La documentation Google indique que les fichiers audio générés avec Cloud TTS peuvent être utilisés dans vos applications et médias, dans le respect des Google Cloud Platform Terms of Service. Les Service Specific Terms précisent que Google ne revendique pas de droits sur les « Generated Output ». Restrictions : ne pas entraîner de modèle concurrent, ne pas usurper une personne réelle, respecter la politique d'usage interdit. Conserver une copie datée des conditions ; faire valider par un juriste avant exploitation commerciale.
