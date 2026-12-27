# Pompon Aventure TEST : Alpha 1.5.1

Cette APK de test s’installe **à côté de Pompon Alpha 1.4**. Ne désinstalle pas l’ancienne. La version TEST démarre avec un nouveau profil et ne lit pas les données de l’ancienne APK. Si tu as déjà installé Alpha 1.5 TEST, cette version la met à jour avec la même signature : le profil de test est conservé.

## Ton essai, dans cet ordre

1. **Démarrage.** Ouvre **Pompon Aventure TEST** en mode avion. Sur l’accueil, saisis **Pilote** dans « Prénom ou petit nom », laisse **5 ans**, puis touche **Commencer avec Pompon**. Attendu : « Bonjour Pilote ! », pas d’écran blanc. Note si le délai anormal se produit avant l’accueil ou sur un bouton précis.
2. **Session.** Va dans **Le Cahier magnifique → Écriture**. Trace chacune des lettres **I, L, T, A**, puis touche **J’ai tracé** après chaque lettre. Le petit message « Bravo pour ton tracé ! » est intermédiaire. Attends l’écran final **Bravo ! 🎉** et la mention **Séance enregistrée**. Touche **Continuer**.
3. **Espace parent.** Touche **⚙️**. Sur un profil sans code, entre le résultat de la multiplication affichée, puis **Continuer**. Les compteurs **Sessions** et **Aujourd’hui** doivent afficher **1** si c’est la première séance. Rouvre l’application après l’avoir fermée : ce total doit rester à **1**.
4. **Voix.** Toujours en mode avion, dans l’espace parent, teste **Tester Pompon**, puis **Tester le narrateur**, puis **Tester les effets**. Pour chacun, dis **entendu / non entendu**. Si les voix sont silencieuses, relève le message sous **Diagnostic audio Android**. Une voix française installée hors ligne dans les paramètres de synthèse Android est nécessaire. Le message « Lecture terminée (moteur) » ne prouve pas qu’un son était audible.
5. **Si un écran gêne.** Tourne en paysage, reviens en portrait et essaie une mise en arrière-plan puis un retour pendant un tracé, sans forcer l’arrêt. L’étape affichée doit rester accessible ; la voix ne doit pas boucler. La reprise d’un tracé après arrêt complet n’est pas demandée pour cette version.

À me renvoyer : **modèle + Android**, **démarrage OK/KO**, **nombre de sessions**, **Pompon/narrateur/effets entendus ou non**, **message exact si KO**, **bouton lent s’il y en a un**. Aucune donnée ni image d’enfant.

## Fichier et vérification

- **Pompon_Aventure_V5_Alpha1_5_1_TEST.apk** (4 102 645 octets)
- SHA-256 : **3f4f6777e79a980efb168e8211f700b2692e509ec11c07b864f48fabebc1a2be**
- Windows : certutil -hashfile Pompon_Aventure_V5_Alpha1_5_1_TEST.apk SHA256
- macOS : shasum -a 256 Pompon_Aventure_V5_Alpha1_5_1_TEST.apk
- Linux : sha256sum Pompon_Aventure_V5_Alpha1_5_1_TEST.apk

Si Android bloque l’installation ou affiche une alerte, ne contourne pas cette protection et note son message. APK privée de test, non destinée à Google Play.
