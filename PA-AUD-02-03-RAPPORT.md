# PA-AUD-02 / PA-AUD-03 — correctifs pédagogiques et audio préenregistré

> Rapport historique du 31 décembre 2026 : les chiffres et empreintes ci-dessous sont ceux du lot PA-AUD-01 à 05. Pour l’état courant (1er janvier 2027), voir `README.md` et `PROJECT_STATE.md`.

Référence de départ : 4431ce11ccfe98357617508f5aadeabd9d5a7603 (copie de travail locale isolée). Aucun push ni qualification Android.

## Lexique
- 128 mots distincts conservés. Les 18 entrées génériques reçoivent une définition et une catégorie. Escargot/coccinelle = animaux, avec exclusions sémantiques pour les distracteurs ; chevauchements de catégories explicites.
- Table et gomme disposent d'illustrations SVG originales distinctes, sans dépendance. Ballon = ballon de jeu. Définition du champignon et de la planète rectifiée.
- Le jeu de première syllabe exclut 28 mots monosyllabiques afin de ne pas confondre syllabe et attaque. 73 groupes distincts, 3 choix par manche. Coccinelle : coc-ci-nelle ; zèbre exclu des premières syllabes, piano : pia, puzzle : pu. Le jeu du premier son utilise un mot modèle distinct de la réponse, et au moins un autre mot partageant l'attaque.
- Revoir le reste des distinctions IPA et les rimes par une personne francophone compétente en maternelle. Cette revue humaine n'est pas faite par un test structurel ; aucune efficacité pédagogique revendiquée.

## Audio
- Corpus JSON ordonné, fichiers MP3 locaux identifiés par SHA-256 tronqué du rôle et du texte NFC, 3504 entrées au dernier contrôle. Le texte effectivement prononcé peut être précisé par spokenText ; les phrases ordinaires ne passent plus par une substitution de mots. Le rôle syllable sépare les fichiers des sons isolés des entrées lexicales ; la notation IPA [[...]] est limitée aux segments syllabiques et les phrases normales restent intactes.
- La banque déterministe comprend les textes de consigne, réponses, définitions (y compris les variantes), libellés, et segments de listes combinatoires. Les listes de mémoire utilisent des séquences finies de fichiers MP3 préexistants. Aucun texte provenant du profil/pseudonyme réel n'est envoyé à un moteur.
- Aucun speechSynthesis, plugin TTS natif ni oscillateur à l'exécution dans le HTML. La voix et les effets respectent les volumes, la réécoute et l'interruption de sortie de page. Les WAV reproduisent les effets originaux et touches de piano existants avec une enveloppe douce. Aucun morceau issu d'un tiers. Le lecteur signale une ressource absente/une lecture refusée au lieu de synthétiser.
- Le générateur Node est reproductible à graine fixée mais ne constitue pas un oracle linguistique exhaustif. Les 25 calculs bornés et leurs aides sont explicitement énumérés. Un contrôle navigateur multi-graines vérifie les clés réellement demandées. Génération MP3 et manifeste des fichiers par le responsable de consolidation, avec modèle libre/attribution documentée et validation audible.
- Réserve : les pronunciations isolées nécessitent une écoute humaine, notamment ouvert/fermé, nasalisation, syllabes non lexicales. Le jeu du son initial ne révèle plus la réponse en lisant une lettre. Aucune synthèse de secours dynamique.

## Qualification ciblée
- Syntaxe des scripts : PASS.
- Groupe 10 (navigateur local, 16 contrôles) : 15 PASS, seul échec attendu « Durée MP3 réelle » tant que le lot audio vocal n'est pas encore copié. Tests de pagehide, arrêt audio, paramètres, clavier, syllabes, réécoute, sélection, effet sonore, plein écran et jeux complets : PASS.
- Groupe 11 : PASS, 12 graines x jeux accessibles et 9 destinations, manches supplémentaires dans Atelier des mots, foi, mouvement, écriture. Toutes les clés effectivement contrôlées existent. Ce test n'établit pas à lui seul l'audibilité, ni une exhaustivité sur toutes les suites aléatoires.
- Qualification finale requise : vérifier 1:1 corpus et MP3, lecture décodée et volume, cache froid/chaud et mode avion, test physique et écoute francophone. Vérifier également l'intégration Android : copies HTML + assets, neutralisation du plugin TTS natif non utilisé, taille et signature APK. Aucun GO diffusion.

