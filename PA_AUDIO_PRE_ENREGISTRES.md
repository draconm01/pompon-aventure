# Banque audio préenregistrée de Pompon Aventure

> **Note de suivi (1er janvier 2027)** : ce document décrit la constitution initiale de la banque (lot PA-AUD-03). L’état courant est de **4 342 MP3** (62 448 129 octets, 10 130,0 secondes) et **22 WAV** (dont `noise-doux.wav`), soit 4 370 ressources hors connexion ; voir `README.md` et `PROJECT_STATE.md`. La chaîne outillée actuelle est : `node tools/build-audio-corpus.cjs` → `python tools/build-recorded-audio.py --model … --corpus docs/audio/corpus.json --out <production>` → `node tools/inject-audio-index.cjs docs/index.html` (index audio + durées compactes) → `python tools/sync-recorded-audio.py <production>` (vérification, pack PWA, trois arbres).

Cette nouvelle banque est produite **avant** la livraison. Le jeu ne doit plus appeler
un moteur de synthèse vocale, Android TextToSpeech ni une API de synthèse distante.
Les consignes, réponses et segments variables sont des fichiers MP3 locaux ; les sons
d'interface et notes originales sont des WAV locaux. Les textes contiennent uniquement
des contenus pédagogiques fictifs et publics. Aucun prénom de profil n'entre dans la voix.

## Sources et crédits

- Moteur de production hors du produit : [Piper TTS](https://github.com/OHF-Voice/piper1-gpl), 1.9.3 (GPL-3.0-or-later). Exécution locale seulement ; aucun binaire, modèle ONNX ni dépendance Python dans l'application distribuée.
- Modèle français `fr_FR-siwis-medium`, révision [cf910fb59f1d79ab3b625a63993a108751c6c25d](https://huggingface.co/rhasspy/piper-voices/commit/cf910fb59f1d79ab3b625a63993a108751c6c25d). Modèle et configuration vérifiés par SHA-256 dans le script. Il s'agit de la version réentraînée sur le corpus [Hi-Fi TTS](https://www.openslr.org/109/), lecteur 92 (Cori Samuel), et ajustée sur le corpus SIWIS. Le corpus Hi-Fi TTS est attribué à E. Bakhturina, V. Lavrukhin, B. Ginsburg et Y. Zhang, 2021, CC BY 4.0 ; la version utilisée n'est pas l'ancienne base Lessac à licence de recherche.
- J. Yamagishi, P.-E. Honnet, P. Garner, A. Lazaridis (2017), *The SIWIS French Speech Synthesis Database, 2016*, Université d'Édimbourg / Centre for Speech Technology Research, DOI [10.7488/ds/1705](https://doi.org/10.7488/ds/1705), CC BY 4.0 selon la fiche du modèle.
- [Licence CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Les fichiers sont des audios synthétiques originaux basés sur les textes du projet, et non des enregistrements extraits des corpus. Crédit : voix synthétique Piper/Siwis ; débit ralenti et encodage mono. La voix n'est pas présentée comme celle d'une personne réelle. La qualité pédagogique et l'exploitation commerciale doivent faire l'objet d'une validation indépendante.
- Encodage local lameenc 1.9.0, contrôle miniaudio 1.73. Les dépendances de build ne sont pas incluses dans le jeu.

## Production

1. Créer un environnement Python isolé, installer `piper-tts==1.9.3 lameenc==1.9.0 miniaudio==1.73`. Le modèle et son JSON sont téléchargeables depuis la révision figée ci-dessus ; garder ces fichiers hors Git.
2. Régénérer le corpus depuis les textes et tables du jeu au moyen de l'outil documenté dans le lot pédagogique.
3. Exécuter `python tools/build-recorded-audio.py --model <modèle.onnx> --corpus docs/audio/corpus.json --out docs/audio`.
4. Le manifeste audio enregistre identifiant, texte, prononciation spécifique éventuelle, durée, taille et empreinte de chaque MP3. Chaque nouveau clip est synthétisé, contrôlé non muet, encodé puis décodé avant remplacement. Les entrées inchangées dont l'empreinte correspond sont réutilisées. Un checkpoint toutes les 20 nouvelles générations permet de reprendre après interruption. Aucun texte dynamique n'est envoyé à un service externe.
5. Synchroniser les jeux d'assets Web et Android à l'identique, générer le manifeste/cache PWA après toute modification, puis rejouer les tests.

## Limites de validation

La présence, l'intégrité, le décodage et la couverture logicielle des ressources ne prouvent pas
à eux seuls le naturel, les liaisons, chaque phonème ou l'adaptation à l'âge. Écoute humaine francophone
de l'ensemble des syllabes et mots difficiles, contrôle sur mobile réel et vérification de la
gestion de lecture interrompue sont nécessaires avant diffusion finale. Ne pas réintroduire de
synthèse dynamique cachée en cas de fichier absent ; afficher une indication et conserver le texte.
