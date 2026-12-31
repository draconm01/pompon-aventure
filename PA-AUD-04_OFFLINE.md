# PA-AUD-04 — Disponibilité Web hors connexion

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

    $env:PLAYWRIGHT_BROWSERS_PATH='C:\Users\Mario\AppData\Local\ms-playwright'
    node tests/pwa-offline-firefox.cjs tests/rapports/pwa-offline

PLAYWRIGHT_MODULE permet de sélectionner le module Playwright déjà installé.
Le test n'utilise que Firefox. Le rapport JSON détaille les assertions, le
hash du HTML et les preuves. Les résultats d'un pack fictif ne certifient pas
le futur corpus de 3500+ éléments réels : rejouer après intégration du corpus,
contrôler le volume et l'estimation de quota, et vérifier la disponibilité et
la lecture de tous les audios locaux. Le déploiement HTTPS réel et la recette
Android doivent être menés séparément avant une diffusion définitive.

