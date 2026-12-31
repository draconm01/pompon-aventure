# Confidentialité et données — Pompon Aventure

Dernière mise à jour : 31 décembre 2026.

## Principe
L'application Pompon Aventure fonctionne dans le navigateur et **ne collecte aucune donnée personnelle** : pas de compte, pas de serveur applicatif, pas de publicité, pas d'analytics, pas de traceur, aucune requête réseau au chargement.

## Données enregistrées sur l'appareil
- Le prénom ou pseudo de l'enfant, la classe choisie, le personnage, les réglages, les sessions de jeu, étoiles, niveaux et trésors sont stockés **uniquement dans le `localStorage` du navigateur** sur l'appareil de l'utilisateur.
- Le code parental éventuel est stocké localement sous forme de condensat PBKDF2, jamais en clair dans l'application.
- Ces données ne sont envoyées à personne. Elles peuvent être effacées par l'utilisateur en vidant les données du site ou depuis l'espace parent lorsque l'option est disponible.

## Voix et contenus
- Les voix sont des fichiers audio **locaux préenregistrés** (4 203 MP3 Piper/Siwis et 21 WAV d'effets/notes) servis avec l'application ; aucune synthèse vocale dynamique, aucun appel à Google Cloud TTS et aucune API vocale distante ne sont effectués à l'exécution.
- Les effets sonores et notes sont des fichiers WAV locaux.
- Aucune ressource externe (police, image, script, iframe) n'est chargée par l'application.
- Le pack hors connexion est téléchargé uniquement après action volontaire de l'utilisateur (bouton « Préparer hors connexion ») ; aucune donnée d'enfant n'est envoyée lors de cette préparation.
- Le pilote Google Cloud TTS de `VOICE-PILOT.md` est historique et inactif ; aucune clé n'est embarquée.

## Hébergement
La version publiée est servie par **GitHub Pages** à l'adresse `https://draconm01.github.io/pompon-aventure/`. Comme tout hébergement, GitHub peut traiter des journaux techniques (adresse IP, date, user-agent) selon sa propre politique de confidentialité ; l'application n'a pas accès à ces journaux.

## Dépôt public
Le dépôt GitHub est public et contient le code source, la documentation et des archives historiques. Ne jamais y écrire de données concernant un enfant réel, une clé API ou un secret. Les retours se font via les issues GitHub, sans y publier de contenu personnel.

## Contact
Pour toute question ou demande d'exercice des droits : ouvrir une issue sur le dépôt GitHub.
