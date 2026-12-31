# Crédits et cadre d'exploitation — Pompon Aventure

Ce document accompagne la visée commerciale de l'application. Le dépôt GitHub est public et le reste ; voir `LICENSE` (tous droits réservés), `PRIVACY.md` et `SECURITY.md`. Il doit être relu avant toute diffusion publique ou vente.

## Contenus originaux
- Code HTML/CSS/JavaScript, textes, consignes, dialogues, mascotte « Pompon » (lapin CSS et crayon SVG), banque de mots, manches de syllabes, expressions « sens propre / sens figuré » et « L'Atelier des mots » : contenus créés pour Pompon Aventure.
- Aucune illustration, photo, carte, règle, liste de mots ou maquette d'un jeu commercial tiers n'est embarquée ou reproduite.
- Les jeux du commerce (conscience phonologique, syllabes colorées, familles de sons) n'ont inspiré que des principes pédagogiques généraux ; ni leurs marques, ni leurs noms, ni leur habillage ne sont utilisés.

## Éléments fournis par l'appareil (non redistribués)
- **Émojis** : affichés par les polices système de l'appareil (Segoe UI Emoji, Noto Color Emoji, Apple Color Emoji…). Aucun fichier de police n'est embarqué.
- **Voix** : synthèse vocale du navigateur (`speechSynthesis`) ou moteur Android natif. Aucun enregistrement audio n'est embarqué à ce jour ; les effets sonores sont générés par Web Audio. Une pré-génération avec Google Cloud Text-to-Speech (Chirp 3 HD) est préparée dans `VOICE-PILOT.md` : si elle est utilisée, les audios générés seront couverts par les conditions Google Cloud (usage dans l'application autorisé, pas d'entraînement de modèle concurrent) et mentionnés ici (voix, date, conditions archivées).
- **Polices de texte** : polices système uniquement, aucune ressource externe chargée.

## Points à vérifier avant exploitation commerciale
- **Marque** : vérifier la disponibilité de « Pompon Aventure » (et des noms d'activités) auprès de l'INPI / de l'EUIPO, puis déposer si nécessaire.
- **Licence du code** : `LICENSE` fixe « tous droits réservés » ; remplacer par une licence libre si ce choix évolue.
- **Mentions légales / CGV / confidentialité** : éditeur, hébergeur, conditions de vente, absence de collecte de données (stockage local uniquement, pas de compte, pas de publicité, pas d'analytics).
- **RGPD et enfants** : documenter le traitement 100 % local ; si un service en ligne est ajouté (comptes, sauvegarde cloud), prévoir le consentement parental et une analyse d'impact.
- **Accessibilité** : conserver les efforts contraste, clavier, libellés `aria` et mouvement réduit ; envisager un audit RGAA/EN 301 549 si diffusion publique.
- **Partenariats** : toute mention d'un éditeur ou d'une méthode pédagogique tierce devra faire l'objet d'une autorisation écrite.
