# Crédits et cadre d'exploitation — Pompon Aventure

Ce document accompagne la visée commerciale de l'application. Le dépôt GitHub est public et le reste ; voir `LICENSE` (tous droits réservés), `PRIVACY.md` et `SECURITY.md`. Il doit être relu avant toute diffusion publique ou vente.

## Contenus originaux
- Code HTML/CSS/JavaScript, textes, consignes, dialogues, mascotte « Pompon » (lapin CSS et crayon SVG), banque de mots, manches de syllabes, expressions « sens propre / sens figuré » et « L'Atelier des mots » : contenus créés pour Pompon Aventure.
- Aucune illustration, photo, carte, règle, liste de mots ou maquette d'un jeu commercial tiers n'est embarquée ou reproduite.
- Les jeux du commerce (conscience phonologique, syllabes colorées, familles de sons) n'ont inspiré que des principes pédagogiques généraux ; ni leurs marques, ni leurs noms, ni leur habillage ne sont utilisés.

## Voix préenregistrées (Piper/Siwis)
- Les 4 340 MP3 de consignes, mots et syllabes et les 22 WAV d'effets/notes (dont `noise-doux.wav`, bruit de fond doux généré localement pour « Écoute dans le bruit ») sont des fichiers locaux produits avant livraison ; l'application ne fait plus appel à `speechSynthesis`, au moteur Android TTS ni à une API vocale distante.
- Moteur de production hors produit : Piper TTS 1.9.3 (GPL-3.0-or-later, exécuté localement, aucun binaire ni modèle embarqué) ; modèle français `fr_FR-siwis-medium`, révision `cf910fb59f1d79ab3b625a63993a108751c6c25d` (version réentraînée sur Hi-Fi TTS, lecteur 92, et SIWIS, licences CC BY 4.0).
- Attribution : voix synthétique Piper/Siwis ; corpus Hi-Fi TTS (E. Bakhturina, V. Lavrukhin, B. Ginsburg, Y. Zhang, 2021, CC BY 4.0) et SIWIS French Speech Synthesis Database (J. Yamagishi, P.-E. Honnet, P. Garner, A. Lazaridis, 2017, DOI 10.7488/ds/1705, CC BY 4.0). Détail complet dans `PA_AUDIO_PRE_ENREGISTRES.md`.
- Les audios sont synthétiques et ne représentent pas la voix d'une personne réelle. La validation d'écoute a été faite par le porteur du projet (31 décembre 2026) ; une vérification orthophonique indépendante reste recommandée avant commercialisation.
- Le pilote Google Cloud Text-to-Speech (`tools/google-tts-pilot.mjs`, `VOICE-PILOT.md`) reste une alternative non active ; aucune clé Google n'est présente dans le dépôt.

## Éléments fournis par l'appareil (non redistribués)
- **Émojis** : affichés par les polices système de l'appareil (Segoe UI Emoji, Noto Color Emoji, Apple Color Emoji…). Aucun fichier de police n'est embarqué.
- **Polices de texte** : polices système uniquement, aucune ressource externe chargée.
- **Effets sonores** : produits localement (WAV) et chargés comme ressources de l'application.

## Points à vérifier avant exploitation commerciale
- **Marque** : vérifier la disponibilité de « Pompon Aventure » (et des noms d'activités) auprès de l'INPI / de l'EUIPO, puis déposer si nécessaire.
- **Licence du code** : `LICENSE` fixe « tous droits réservés » ; remplacer par une licence libre si ce choix évolue.
- **Mentions légales / CGV / confidentialité** : modèles rédigés dans `MENTIONS-LEGALES.md`, `CGU.md`, `CGV.md` et `PRIVACY.md` ; compléter l'identité de l'éditeur, l'adresse, l'e-mail, le statut professionnel et, pour la future offre payante, le prix, le prestataire de paiement et le médiateur de la consommation, puis faire valider par un juriste.
- **RGPD et enfants** : documenter le traitement 100 % local ; si un service en ligne est ajouté (comptes, sauvegarde cloud), prévoir le consentement parental et une analyse d'impact.
- **Accessibilité** : conserver les efforts contraste, clavier, libellés `aria` et mouvement réduit ; envisager un audit RGAA/EN 301 549 si diffusion publique.
- **Partenariats** : toute mention d'un éditeur ou d'une méthode pédagogique tierce devra faire l'objet d'une autorisation écrite.
