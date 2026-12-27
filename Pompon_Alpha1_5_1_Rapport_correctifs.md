# Pompon Aventure Alpha 1.5.1 QA : correctifs indépendants

## Précision sur WebView 83

La première APK de test Alpha 1.5 contenait encore une affectation logique ECMAScript 2021 dans l’initialisation des mots. Le parseur cible 2020 rejette cette version. Alpha 1.5.1 remplace uniquement ces trois affectations par des vérifications explicites de valeurs absentes, sans modifier la logique métier ; le parseur accepte le chargeur ES5, tout le jeu et le relais JavaScript Capacitor. Le HTML est livré avec la politique CSP actualisée et la suite Chromium a été rejouée avec structuredClone et crypto.randomUUID indisponibles. Ce contrôle n’est pas à lui seul un essai du WebView Android physique.

## Version et périmètre

Le candidat garde l’Alpha 1.4 intacte, y compris les données sur téléphone. Il s’installe séparément sous fr.pompon.aventure.qa, version 5.0-alpha1.5.1-qa (106). Une migration d’un profil existant **dans le même stockage** est vérifiée avec une copie fictive ; aucune lecture ni migration automatique n’a lieu entre les deux paquets Android.

| Constat | Correctif ou décision | Résultat et réserve |
|---|---|---|
| P1, écran blanc | Copie des données JSON sans structuredClone ; chargeur indépendant ES5 en cas d’initialisation impossible. | Reproduction contrôlée sans structuredClone et écran d’erreur vérifiés. Ne certifie pas Android 6 ou toutes les versions de WebView. |
| Voix Android | Relais natif Android TextToSpeech. Choisit seulement une voix française annoncée locale et installée ; Pompon et narrateur ont deux profils de voix. Les effets restent séparés. | Les contrôles Chromium du pont sont simulés. Une voix locale française doit être présente sur le téléphone. Aucun clip vocal embarqué et aucune affirmation d’audibilité à partir d’un événement du moteur. |
| P2–P3, accès adulte / code | Défi de multiplication sans PIN. Code facultatif, dérivé PBKDF2-SHA-256 (210 000 tours, sel aléatoire de 16 octets), limite de cinq erreurs suivie de 30 secondes. Ancien PIN migré sans déplacer le profil. | Test navigateur de la migration, de la persistance du délai et du refus de codes trop courts. L’espace parent reste une barrière d’usage, pas un coffre de sécurité contre une personne ayant accès au stockage. |
| P4/P6, données locales | Sauvegarde système désactivée, exclusions Android 12+ de la sauvegarde et du transfert, permission Internet retirée, trafic en clair interdit et CSP sans connexions. | Manifeste signé et politique CSP contrôlés. Pas de caméra ni microphone ; permission de protection de récepteur AndroidX propre à l’APK. Pas d’essai de transfert sur un constructeur physique. En cas de contrôle Android, cette APK debug reste un artefact de test. |
| P5, poids | Quatre planches de référence jamais appelées sorties du paquet. | APK de 12 929 896 à 4 102 645 octets (−68,3 %). Le poids ne mesure ni le démarrage ni la latence tactile. |
| P7, traçabilité | Nouveau numéro et libellé de version, paquet distinct et signature debug vérifiée. | Test privé, pas Google Play. Cible 35 existante ; préparer l’API cible applicable et une signature de production avant diffusion. |
| P8, robustesse et session | Affichage explicite des erreurs d’écriture, préservation de sauvegarde illisible, confirmation de séance après la dernière étape, appui répété neutralisé pendant la transition du tracé. | Chromium : PC et tactile, quatre lettres, une seule séance, persistance après rechargement. Panne de stockage injectée séparément. Le seuil du tracé n’a pas changé ; le code le mesure en coordonnées CSS du pointeur, pas en pixels physiques du canevas. |

## Vérifications

- **34/34 contrôles Chromium 158.0.8127.0** sur le HTML exact embarqué : PC et profil Pixel 5 simulé, tracé au pointeur/tactile, ancien profil, petit écran 320 × 640, paysage 844 × 390, temporisation durable et panne de stockage injectée. Les profils et captures sont fictifs.
- **APK compilée localement hors ligne** : Gradle 8.11.1, Android Gradle Plugin 8.7.2, Capacitor 7.6.11, SDK 35. Vérification ZIP, alignement, Android Debug v1/v2, empreinte du HTML embarqué et des deux blocs JavaScript autorisés par la CSP.
- **Android physique non testé sur cette version** : voix et effets audibles en mode avion, vieille WebView, arrière-plan et perception de la vitesse restent à vérifier.
- Aucun push, fusion ou publication.

## Empreintes

- APK de départ Alpha 1.4 : 55d6d4c9f426267dc3db504695df2055a565858838840a4f7103ed3272a54c89
- APK de test Alpha 1.5.1 : 3f4f6777e79a980efb168e8211f700b2692e509ec11c07b864f48fabebc1a2be
- HTML de test : 608c7c250933e194f1fe24330454b0d3252a97e67f9df10cae7f5c279fb36106

Recommandation : essai privé sur téléphone récent, puis ancien si disponible. Ne pas traiter la disparition d’un écran blanc simulé ou la réponse technique du moteur vocal comme qualification de tous les appareils.
