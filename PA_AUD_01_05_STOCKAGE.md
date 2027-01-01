# Pompon — PA-AUD-01 / PA-AUD-05 : stockage, concurrence et sauvegardes

> Rapport historique du 31 décembre 2026 : les chiffres et empreintes ci-dessous sont ceux du lot PA-AUD-01 à 05. Pour l’état courant (1er janvier 2027), voir `README.md` et `PROJECT_STATE.md`.

Base 4431ce11ccfe98357617508f5aadeabd9d5a7603 ; correction limitée à docs/index.html. Les deux autres copies HTML doivent être synchronisées par l'intégrateur avec recalcul des empreintes CSP après assemblage.

## Contrat de stockage
- Verrou natif Web Locks exclusif par origine/clé, conservé pendant la vie du document. Le second onglet n'affiche aucun profil ni action d'écriture. Fermer le premier puis recharger le second transfère le verrou. La page restaurée depuis le cache de navigation recharge avant toute nouvelle écriture.
- Avant chaque sauvegarde/réinitialisation, comparer exactement la valeur brute persistante à la dernière valeur lue/confirmée. Un changement inattendu déclenche le refus et un avis visible. Aucun écrasement par ce candidat lorsque l'autre onglet coopère au verrou. Un ancien logiciel ne participant pas au verrou peut directement modifier `localStorage` : détection avant écriture mais **pas de garantie atomique contre du code externe hostile/ancien**, ni de protection contre effacement, arrêt machine ou même origine compromise.
- Navigateur sans Web Locks : refus explicite de démarrer la session, aucune écriture. Compatible Firefox moderne sur origine sécurisée/loopback ; WebView Android physique non vérifiée. Ne pas dégrader vers un verrou localStorage non atomique. Si la WebView revendiquée ne fournit pas Web Locks, il faudra adapter l'architecture native (ou transaction IndexedDB intégrale) avant diffusion.
- Les données historiques restent au même emplacement et au même format. Le PIN historique suit la migration existante ; aucune réinitialisation automatique ni changement de PIN par import.

## Sauvegarde parent
- Format JSON version 1 : profil/pseudonyme, paramètres, progression, sessions, étoiles, maîtrise et autocollants ; ni PIN ni empreinte du PIN. Import conserve le PIN local ; sur un appareil vierge, le parent peut configurer un nouveau PIN après restauration. Le portail adulte existant reste inchangé.
- JSON clair : empreinte SHA-256 du contenu canonique (intégrité accidentelle, **pas** authentification contre une personne pouvant remplacer le contenu et l'empreinte). Option chiffrée : WebCrypto AES-GCM 256, dérivation PBKDF2-SHA-256 (310 000 itérations), sel 16 octets et IV 12 octets aléatoires, en-tête authentifié, phrase secrète de 12 caractères minimum et confirmation avant export. La perte de cette phrase empêche la restauration ; aucune question de sécurité ni récupération distante.
- Import borné à 4 Mio, format/version et clés stricts, validation canonique sans coercition/troncature, sessions uniques et dates valides, empreinte vérifiée, refus de mot de passe erroné ou d'altération. Aperçu pseudonyme/nombre de séances avec consentement explicite ; aucun changement si annulation, erreur, fichier changé ou état modifié pendant la validation. Le navigateur confirme uniquement la demande de téléchargement, pas une écriture du fichier sur disque.
- Le stockage de l'application **reste en clair localement** ; le PIN n'est pas un coffre et le chiffrement est celui du fichier exporté seulement. Le pseudonyme est encouragé. Une origine partagée n'est pas une zone de sécurité. Le stockage du navigateur peut disparaître ; préparer et vérifier une sauvegarde indépendante.
- L'historique déjà hors capacité prise en charge est refusé à l'export plutôt que tronqué silencieusement. La récupération d'un fichier invalide est refusée ; le fichier et les données locales restent intacts.

## Recette ciblée
Firefox réel via Playwright (dépendance locale déjà disponible), serveur loopback et profils vierges, données fictives uniquement :
`node tests/pa-aud-storage-firefox.cjs` (NODE_PATH vers Playwright si nécessaire).
8 groupes PASS : exclusivité second onglet ; vrai téléchargement clair sans PIN/hash ; téléchargement chiffré sans profil en clair ; JSON malformé/version invalide/schéma hostile à empreinte recalculée/altération/annulation/mauvaise phrase sans mutation et restauration correcte conservant PIN ; transfert verrou après fermeture ; import sur profil vierge ; migration PIN historique et conservation progression fictive ; refus d'écrasement après modification par logiciel non coopérant.
Aucun test Android physique, APK, coupure électrique, ou qualification globale. Aucun déclenchement de workflow ni écriture distante.
