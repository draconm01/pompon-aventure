# Politique de confidentialité — Pompon Aventure

Dernière mise à jour : 1er janvier 2027

> **Modèle de travail à compléter et à faire valider par un juriste.** Les champs entre crochets doivent être renseignés avant publication commerciale.

## 1. Responsable du traitement

- **Responsable** : [À COMPLÉTER : nom et prénom de l’éditeur], agissant comme particulier pour la version gratuite actuelle.
- **Contact pour toute question relative aux données personnelles** : [À COMPLÉTER : adresse e-mail de contact].
- **Adresse** : [À COMPLÉTER : adresse complète].

## 2. Principe : des données traitées localement

Pompon Aventure fonctionne dans le navigateur ou comme application installée à partir de ressources locales. **L’Éditeur ne collecte, ne reçoit et ne conserve aucune donnée personnelle des utilisateurs** : il n’y a ni compte en ligne, ni serveur applicatif, ni publicité, ni outil d’analyse, ni traceur, ni revente de données.

L’Application charge uniquement ses propres ressources (HTML, scripts, styles, polices système, images, fichiers audio et pack hors connexion) depuis son hébergement ou depuis le stockage local de l’appareil. Elle n’appelle aucun service tiers à l’exécution.

## 3. Données enregistrées sur l’appareil de l’utilisateur

Les informations suivantes sont saisies par l’adulte ou générées par l’Application et enregistrées **uniquement dans le `localStorage` du navigateur** (ou le stockage local équivalent de l’application installée), sur l’appareil de l’utilisateur :

- le prénom ou pseudonyme de l’enfant, la classe choisie, le personnage et l’âge associé à la classe ;
- les réglages de l’adulte (durée de session, mode concentration, voix, sons, annonce des boutons, préférences) ;
- les sessions de jeu, les étoiles, les niveaux de maîtrise, les trésors et la progression ;
- le code parental éventuel, stocké localement sous forme de condensat PBKDF2, jamais en clair dans l’Application ;
- l’état de préparation du pack hors connexion (service worker et cache du navigateur).

Ces données ne sont envoyées ni à l’Éditeur ni à un tiers par l’Application. L’Éditeur n’y a pas accès à distance. Elles restent sur l’appareil jusqu’à leur suppression par l’utilisateur.

## 4. Sauvegardes et restauration

L’espace parent permet de télécharger une sauvegarde du profil et de la progression, au choix en clair ou chiffrée (AES-GCM avec une phrase de passe choisie par l’adulte). Le fichier est créé et conservé localement par l’utilisateur ; il n’est pas envoyé à l’Éditeur. La restauration lit un fichier choisi par l’adulte après vérification de son intégrité et de sa conformité. L’adulte doit conserver ce fichier en lieu sûr et ne pas le publier, car une sauvegarde en clair contient les données du profil local.

## 5. Voix, sons et ressources locales

- Les voix sont des fichiers audio **locaux préenregistrés** : 4 340 MP3 Piper/Siwis et 22 WAV d’effets, de notes et de bruit de fond doux (`noise-doux.wav`), servis avec l’Application.
- Aucune synthèse vocale dynamique, aucun appel à Google Cloud Text-to-Speech et aucune API vocale distante ne sont effectués à l’exécution. Aucune clé vocale n’est embarquée.
- Les effets sonores, notes et le bruit de fond sont des fichiers WAV locaux générés localement.
- Aucune ressource externe (police, image, script, iframe, publicité) n’est chargée par l’Application.

## 6. Pack hors connexion et service worker

Le pack hors connexion est téléchargé uniquement après une action volontaire de l’adulte (bouton « Préparer hors connexion »). Il est stocké dans le cache du navigateur sur l’appareil et contient les ressources statiques de l’Application. Aucune donnée d’enfant n’est envoyée lors de cette préparation. L’utilisateur peut supprimer ce cache en effaçant les données du site ou de l’Application.

## 7. Cookies et traceurs

L’Application n’utilise **aucun cookie**, aucun stockage publicitaire, aucun identifiant de suivi et aucun outil de mesure d’audience. Elle n’utilise `localStorage`, le cache et le service worker que pour son fonctionnement local décrit ci-dessus.

## 8. Hébergement et journaux techniques

La version publiée est servie par **GitHub Pages** à l’adresse `https://draconm01.github.io/pompon-aventure/`, hébergé par GitHub, Inc. (88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis). Comme tout hébergeur, GitHub peut traiter des journaux techniques (adresse IP, date et heure, type de navigateur, page demandée) selon sa propre politique de confidentialité, accessible sur https://docs.github.com/fr/site-policy/privacy-policies/github-general-privacy-statement. L’Éditeur n’a pas accès à ces journaux.

Les issues du dépôt GitHub sont publiques : il ne faut y écrire aucune donnée personnelle concernant un enfant.

## 9. Enfants et données

L’Application est destinée aux familles. Elle ne demande ni nom réel, ni adresse, ni téléphone, ni adresse e-mail, ni photo, ni donnée de santé. Un pseudonyme est recommandé. L’adulte reste responsable des informations saisies dans le profil et de l’usage de l’Application par l’enfant. Aucune donnée concernant un enfant n’est transmise à l’Éditeur.

## 10. Durée de conservation et suppression

Les données locales sont conservées sur l’appareil tant que l’utilisateur ne les supprime pas. L’adulte peut les effacer à tout moment avec **« Réinitialiser toutes les données »** dans l’espace parent ou en effaçant les données du site dans le navigateur. La suppression est immédiate et irréversible sauf sauvegarde préalable téléchargée par l’adulte.

## 11. Vos droits (RGPD et loi Informatique et Libertés)

Conformément au Règlement (UE) 2016/679 (RGPD) et à la loi n° 78-17 du 6 janvier 1978 modifiée, toute personne dispose de droits d’accès, de rectification, d’effacement, de limitation, d’opposition et de portabilité lorsque des données personnelles la concernant sont traitées. L’Éditeur ne détenant aucune donnée, ces droits s’exercent en pratique directement sur l’appareil (consultation, modification ou suppression depuis l’espace parent, sauvegarde exportée ou effacement des données du site).

Pour toute question, l’utilisateur peut contacter [À COMPLÉTER : adresse e-mail de contact]. Il peut également adresser une réclamation à la Commission nationale de l’informatique et des libertés (CNIL), 3 place de Fontenoy, TSA 80715, 75334 Paris Cedex 07, ou sur https://www.cnil.fr.

## 12. Sécurité

L’Application utilise HTTPS sur GitHub Pages, un code parental stocké sous forme de condensat PBKDF2 et, en option, des sauvegardes chiffrées AES-GCM. Aucun dispositif n’est infaillible : l’utilisateur doit protéger l’accès à son appareil et à ses fichiers de sauvegarde. Voir `SECURITY.md`.

## 13. Offres payantes futures

La version actuelle est gratuite et ne comporte aucun paiement. Si une offre payante, un compte en ligne, un service de paiement ou un magasin d’applications est ajouté, la présente politique sera mise à jour avant ce lancement afin d’identifier les nouveaux traitements, leur base légale, les destinataires (par exemple le prestataire de paiement ou le distributeur) et les durées de conservation applicables.

## 14. Modification de la politique

La politique peut être mise à jour pour refléter une évolution de l’Application ou de la réglementation. La version applicable est celle publiée à la date de consultation, avec sa date de mise à jour.
