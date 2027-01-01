# PA-AUD-04 — Disponibilité Web hors connexion

> Rapport historique du 31 décembre 2026 : les chiffres et empreintes ci-dessous sont ceux du lot PA-AUD-01 à 05. Pour l’état courant (1er janvier 2027), voir `README.md` et `PROJECT_STATE.md`.

## Correction d'échelle du cache et qualification du corpus intégral

Sur le premier service worker intégré, le scénario de migration PWA06 dépassait 600 secondes d'attente (661,217 s au total). Les 5 premiers scénarios passaient. La nouvelle architecture conserve les médias immuables sous une clé combinant URL et SHA-256, isolée par scope Pompon ; les données et le cache de présentation demeurent distincts. Un média identique n'est pas recopié lors d'une mise à jour ; un nouveau média est téléchargé et vérifié avant disponibilité. L'ancienne version reste utilisable jusqu'à la fermeture des onglets contrôlés et l'activation. Seule l'activation réussie peut retirer les clés obsolètes, sans suppression du cache d'un autre projet. Chaque média est contrôlé à la lecture ; une corruption est refusée, l'entrée retirée, puis la réparation hors connexion est signalée et possible après reconnexion. L'indicateur « prêt » confirme la présence des ressources et leur vérification à l'écriture ; il n'est pas un audit continu de l'intégralité des octets du stockage.

Rejeu final Firefox 159.0 : **10/10 PASS**, hygiène PASS ; PWA06 en 3,061 s, un clip changé téléchargé, ancienne version isolée, état préservé, corruption rejetée 503 et réparable. Le HTML demeure inchangé et le pack réel compte 3 531 ressources, 56 420 791 octets, dont 3 525 audios. Le nouveau service worker a l'empreinte `6f4c25685cf5a2d902a28e56faab337b254204768090b7b17e908fae92edf379`. Rapport JSON final migration SHA-256 `bce9196b08cbfe7ee0967fa030fcb223355fe5f4c8700d8a475c83aed5006555`. Les résultats de fixture historiques ci-dessous restent historiques.
## Portée

Le premier accès à une adresse Web jamais visitée ne fonctionne pas lorsque le
réseau est déjà coupé. Une page déjà chargée peut continuer à fonctionner avec
les ressources présentes, mais n'est pas nécessairement préparée pour un
rechargement hors réseau.

Pompon propose explicitement **Préparer hors connexion** sur l'écran de premier
démarrage ou le pied de page. Le nombre de ressources et leur volume réel
(estimé en Mo pour l'affichage) sont indiqués avant le téléchargement. Il faut
une première connexion et un navigateur compatible service worker/CacheStorage
(HTTPS ou contexte local de développement sécurisé). Aucun gros téléchargement
n'est déclenché sur une première visite sans action. Le statut « Prêt hors
connexion » n'apparaît qu'après vérification de la présence du pack complet.

Le service worker ne prend pas en charge les autres projets du même hôte :
scope relatif au dossier du projet, clés CacheStorage préfixées par ce scope,
interception des seules URLs runtime inventoriées. Il ne touche jamais au
localStorage, au profil, aux préférences, aux sessions ou aux étoiles.

## Préparation et mise à jour

- Inventaire de l'HTML, du manifest Web, des icônes et de toutes les ressources
  runtime de docs/audio, docs/assets, docs/icons ; les fichiers runtime reconnus
  à la racine de docs sont aussi inclus. Les documents historiques non runtime
  sont exclus et listés dans offline-manifest.json.
- Le cache d'une version est distinct du cache actif. Chaque ressource
  téléchargée est contrôlée par taille et SHA-256 avant admission ; échec
  d'une ressource = installation de la nouvelle version rejetée. Les
  téléchargements restent bornés à 5 travailleurs. La préparation montre le
  nombre et volume des ressources traitées.
- Lors d'une mise à niveau, les fichiers de l'ancien cache ayant exactement la
  même taille/empreinte que le nouvel inventaire sont réutilisés localement ;
  seuls les fichiers absents ou modifiés sont téléchargés.
- Aucune mise à jour ne force la fermeture d'une session ou skipWaiting. Une
  nouvelle version complètement préparée attend que tous les onglets
  contrôlés de Pompon soient fermés. Rouvrir applique la nouvelle version.
  Le cache précédent ne disparaît qu'à l'activation d'une version complète.
- Si une ressource du cache manque, le statut devient incomplet ; l'adulte
  peut se reconnecter et réessayer la préparation/réparation. Si la version
  manquante n'est plus disponible sur le serveur, installer la nouvelle
  version est préférable à une récupération mélangée.
- Une estimation de stockage est vérifiée avant le premier téléchargement
  lorsqu'elle est disponible. L'estimation ne garantit pas la réussite :
  quota effectif, navigateur privé, stockage effacé ou mise à niveau
  utilisant temporairement deux versions peuvent empêcher une préparation
  complète. Le cache ne constitue ni une sauvegarde de la progression ni une
  promesse de conservation illimitée. Le navigateur peut le purger ; dans
  ce cas, recréer le cache avec Internet.
- Les audios locaux sont des ressources identiques au cache et peuvent être
  lus hors réseau, y compris via Range HTTP local ; seul un Range unique
  raisonnable est pris en charge (206 ou 416). Aucune génération dynamique
  n'est introduite par ce lot.

## Fichier HTML et application Android

Le mode fichier file: ne tente pas de service worker. Le navigateur ouvre
l'HTML local ; les fichiers audio séparés doivent être conservés et leur
lecture dépend des permissions de fichiers du navigateur. Le mode Capacitor
natif est également distinct : le contenu doit être effectivement embarqué
dans l'APK, et validé par une recette Android. Ce correctif n'est pas une
nouvelle compilation APK ni une validation native.

## Intégration reproductible

Après intégration des autres lots sur la copie candidate :

1. Copier les fichiers audio réels et leur manifeste dans docs/audio (et
   autres ressources dans docs/assets). Ne pas inclure de secret ni de
   fichier d'essai non destiné à l'application.
2. Appliquer le lot UI PWA au HTML intégré avant de changer son pied de page
   versionné : python tools/appliquer-pwa.py docs/index.html. Le script est
   idempotent et recalcule les hashes des scripts inline. Les directives
   worker-src, child-src, manifest-src, media-src autorisent uniquement self.
   img-src autorise self et data: pour un favicon embarqué explicite (pas de requête implicite /favicon.ico).
   La fusion audio peut ajouter ses propres règles strictes nécessaires.
3. Exécuter python tools/preparer-pwa.py. Cette étape met à jour une unique
   métadonnée HTML pompon-offline-pack (nombre et volume réel du pack) avant
   de calculer les empreintes exactes, puis génère docs/sw.js et
   docs/offline-manifest.json. Ne pas modifier le HTML ni les audios après
   cette étape ; si une modification est nécessaire, régénérer.
4. APRÈS cette génération, recopier docs/index.html à l'identique vers
   app/www/index.html et la copie Android source. Copier les fichiers audio
   nécessaires vers les actifs Android pour le prochain binaire. Les fichiers
   spécifiquement PWA (sw.js, manifest.webmanifest, offline-manifest.json)
   doivent rester disponibles côté Web, pas nécessaires au mode APK.
5. Contrôler SHA-256, CSP et syntaxe, puis recette dédiée Firefox.

## Qualification

tests/pwa-offline-firefox.cjs exécute la recette dans des contextes Firefox
isolés, avec données fictives et un serveur HTTP loopback qui refuse
physiquement toute réponse pendant les phases hors ligne. Les trois copies
de qualification A/B/C sont temporaires : elles modifient seulement une
métadonnée de diagnostic et ajoutent un WAV synthétique non vocal, un manifeste
de test et une page de diagnostic de Range. Le test ne modifie aucun fichier
productif, n'introduit aucun WAV fictif dans Git et préserve les rapports
bruts. Le scénario C corrompt délibérément un fichier après son empreinte.

Commande (PC_LUMIERE) :

    $env:PLAYWRIGHT_BROWSERS_PATH='<dossier des navigateurs Playwright>'
    node tests/pwa-offline-firefox.cjs tests/rapports/pwa-offline

PLAYWRIGHT_MODULE permet de sélectionner le module Playwright déjà installé.
Le test n'utilise que Firefox. Le rapport JSON détaille les assertions, le
hash du HTML et les preuves. Les résultats d'un pack fictif ne certifient pas
le futur corpus de 3500+ éléments réels : rejouer après intégration du corpus,
contrôler le volume et l'estimation de quota, et vérifier la disponibilité et
la lecture de tous les audios locaux. Le déploiement HTTPS réel et la recette
Android doivent être menés séparément avant une diffusion définitive.


### Résultat de la qualification isolée, 31/12/2026

Firefox 159.0, PC_LUMIERE, 14:01:40.733Z–14:02:17.613Z.
Candidat HTML :
37864f2d6ee673286090b011af6c81f27e7c08020b9011804e6d8a215d389865.
Service worker version :
ac232f825bd172bffe270830442e9159dbc3f60407a24f35e9fe2e0e5f941dee.
Service worker SHA-256 :
4514c98fb207c541191c3ada3b9d30fd4421e056bcc5262d30e6ce8038a7f3fe.

**10/10 PASS et contrôle hygiène PASS : aucune exception JS ni violation CSP.**

| ID | Résultat et preuve |
|---|---|
| PWA01 | Premier accès froid réellement inaccessible sans réseau (attendu). |
| PWA02 | Choix volontaire avant téléchargement ; pack de fixture 7/7, 263914 octets ; aucune demande sw.js avant choix. |
| PWA03 | Recharge et partie hors réseau : 5 manches, 3 étoiles, 1 session persistée. 0 réponse HTTP pendant coupure ; le navigateur a tenté 10 vérifications de maintenance bloquées. |
| PWA04 | Nouvelle ouverture chaude et index avec paramètre hors ligne, données intactes. |
| PWA05 | WAV fixture 0,4 s ; média chargé depuis cache, Range 206 bytes 0–43/6444, 416 pour plage invalide. |
| PWA06 | Version B prête mais en attente ; WAV inchangé réutilisé sans requête serveur ; état préservé. |
| PWA07 | Fermeture de tous les anciens onglets : activation B, cache ancien supprimé, cache autre projet conservé, progression identique ; B rechargé hors réseau. |
| PWA08 | Version C modifiée puis corrompue après empreinte : installation rejetée, ancien cache B intact et utilisable hors réseau. |
| PWA09 | Suppression d'une ressource cache : préparation affichée incomplète ; réparation après reconnexion, 7/7. |
| PWA10 | Libellés fichier HTML local et Capacitor simulé distincts ; aucune inscription SW native. Android réel non exécuté. |

Rapport brut final : tests/rapports/pwa-offline-hygiene/results.json,
SHA-256 2e32b893628a29fd6b0fcc56421f3638b2620ed4e10433ba196b084259bf8316.
Cinq captures représentatives conservées dans le même dossier.
Les sorties précédentes sont conservées séparément : PWA03 test initial
confondait tentative de maintenance et réponse HTTP ; le harnais exige
désormais une coupure physique des réponses HTTP. PWA05 a été amélioré avec
une page Range de fixture uniquement. PWA08 attend la fin de toutes les
tentatives d'installation concurrentes. Le premier passage volontaire avait
10 groupes PASS mais deux violations CSP du favicon automatique Firefox ;
un correctif explicite de favicon embarqué a été appliqué puis requalifié.

Ce verdict couvre l'implémentation isolée et les fixtures. Il ne prouve pas
le téléchargement du corpus réel ni ses tailles/quotas/temps sur téléphone.
La version intégrée avec tous les fichiers MP3 et WAV devra être régénérée,
puis contrôlée sur ses propres empreintes. L'exécution Android physique reste
distincte.

