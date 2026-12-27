# Pompon Aventure — lot tablette sur Alpha 1.5.1 QA

## Référence prouvée
Dernière version identifiable dans la Bibliothèque le 20 décembre 2026 : Pompon Aventure V5 Alpha 1.5.1 QA, code 106, paquet fr.pompon.aventure.qa.
- Archive sources Correctifs_Pompon_et_FINANCES_360_Sources_et_preuves.zip (libfile_bdee3f9bbaa0819186633f3de8324f27) : SHA-256 c460b3b9dd75d95c47d1490c869f81cebbe265b2fbcce823672c0fad46459cd6.
- APK de référence (libfile_19887ae62900819195ff013b4b299f77) : SHA-256 3f4f6777e79a980efb168e8211f700b2692e509ec11c07b864f48fabebc1a2be, conforme au rapport du 10 décembre.
- HTML initial : 608c7c250933e194f1fe24330454b0d3252a97e67f9df10cae7f5c279fb36106, identique dans l'APK et les deux sources.
- Pas de dépôt Pompon trouvé dans les dépôts accessibles du compte draconm01. Aucun push ni nouvelle branche.

## Modification
Une seule feuille CSS injectée dans les deux copies HTML (sources www et assets Android), sans modifier les scripts, CSP, stockage, manifeste, paquet, versionCode, règles enfant/parent ou pont vocal natif.
- Tablette compacte : largeur >=600 px CSS ET hauteur >=480 px, cartes et grilles à 2 colonnes, zones tactiles confortables, formulaire parent et audio adaptés, décoration non gênante.
- Tablette large : largeur >=900 px ET hauteur >=480 px, accueil en 3 colonnes, recherche visuelle en 6 colonnes, statistiques parent en 4 colonnes. Largeur maximum 1200 px, choix centrés.
- Dimensions de la zone de tracé, seuil et moteur inchangés. Aucun changement des styles téléphones étroits ou paysage 844×390 contrôlés.
- Pas de nouvelle ressource extérieure, pas de changement des activités, sessions, voix, mode foi ou sécurité du profil.
- HTML candidat : SHA-256 96b78c47fc5ee655bd23ab6caee6dde73e691fbef613d28ee22a53f0bf216cd5.

## Vérifications
12/12 statiques + analyse ES2020 (chargeur ES5, jeu ES2020 et relais Capacitor inchangés), résultats inclus.
Chrome 160.0.8195.19 sur PC_LUMIERE, profil headless distinct, file://, données fictives, hors-ligne émulé : **16/16 PASS**, rapport brut. 3 téléphones (360×800, 390×844, 844×390) comparés aux styles de la référence; tablette 600×960,768×1024,1024×768,1280×800,1024×600 sans débordement horizontal sur écrans mesurés. Navigation Cahier, musique 7 touches, Clairière 13 activités. Tracé tactile : refus vide, rotation pendant le tracé sans changement de dimensions CSS ni bitmap, 4 lettres, 4 réussites sur 5 tentatives, une seule séance, espace parent et persistance après rechargement. Aucune exception JS ni requête HTTP(S). Banc repris après un délai au démarrage avant assertions; HTML inchangé.

Non exécuté : tablette physique, APK/WebView, audio audible, TalkBack, 200 % texte, rotation Android native. Ce lot n'est pas une nouvelle APK signée, ne modifie aucun fichier d'installation ni aucune donnée réelle. Pour la future APK, incrémenter explicitement la version, vérifier mise à jour et certificat de l'ancienne QA; signature/installation non autorisées ici.

## Reproduction
1. Le dossier app/ est une copie complète de POMPON issue de l'archive source référencée. Les éventuelles dépendances de compilation restent à restaurer conformément à REPRODUCTION.md.
2. Pour régénérer les deux HTML adaptés : lancer tools/adapter-tablette.py à partir du HTML exact de référence (inclus sous recette_transfer/Pompon_reference.html) et des deux chemins cibles. Ne pas écraser la référence. L'ancien assemble.py reproduit seulement Alpha 1.5.1 sans tablette : exécuter ensuite adapter-tablette.py.
3. Environnement de recette Windows : dans un dossier indépendant contenant les fichiers de recette_transfer, exécuter node recette-tablette-v2.cjs avec Node récent et Chrome installé. Le banc ouvre un profil dédié neuf uniquement. Ne pas utiliser un profil réel.
4. Le contrôle statique compare également l'APK et le dossier source exact, qu'il faut matérialiser dans ../pompon_tablette_reference conformément aux IDs ci-dessus.
