# Archives et références historiques

Ce dépôt public conserve des archives destinées à la traçabilité. **Elles ne sont pas l'application courante et ne doivent pas être modifiées.**

## Application courante
- `app/www/index.html` : source unique du HTML autonome.
- `docs/index.html` : copie publiée par GitHub Pages (identique octet pour octet).
- `app/android/app/src/main/assets/public/index.html` : copie pour les assets Android (identique octet pour octet).
- Hash, taille et lignes courants : voir la dernière section de `PROJECT_STATE.md` et le README.
- HTML courant : 652 742 octets, SHA-256 `9d0aa57f862d4f4036bbec54e0a251b8aff21f3103462628ac198a9dded97a0e` (1er janvier 2027).
- Audio : 4 342 MP3 et 22 WAV dans `docs/audio`, `app/www/audio` et les assets Android (identiques).
- Hors connexion : 4 370 ressources, 66 706 336 octets (service worker et manifeste PWA).
- Tests : `node tests/run.cjs` (104/104 contrôles Chrome, 16 specs, en local et sur l’URL publiée) ; `node tests/writing-geometry.cjs` (47 contrôles géométriques + intégration) ; `node tests/charge.cjs` (test de charge). Campagnes Firefox complémentaires : voir README/PROJECT_STATE pour l’état exact du dernier run.

## Références historiques (ne pas modifier)
| Élément | Rôle |
|---|---|
| `artifacts/Pompon_Aventure_V5_Alpha1_5_1_TEST.apk` | Ancienne APK de test du 10 décembre 2026 (référence HTML `608c7c25…`), ne contient pas les évolutions ultérieures. Aucune APK n'a été recompilée depuis. |
| `archives/*.zip` | Archives originales Alpha 1.4, lot tablette et recette PC. Peuvent contenir des exemples de workflow inactifs ; aucun workflow GitHub n'est installé dans ce dépôt. |
| `recette_transfer/Pompon_*.html` | Copies de recette tablette. |
| `tools/alpha14.html`, `tools/alpha15-reference.html`, `tools/assemble.py` | Anciennes sources/scripts de la référence tablette. |
| `SHA256.txt`, `IMPORT_MANIFEST.sha256` | Empreintes de la référence tablette du 27 décembre, conservées volontairement telles quelles. |
| `preuves_tablette/`, `RAPPORT_POMPON_TABLETTE.md`, `RESULTATS_STATIQUES_TABLETTE.json`, `PATCH_TABLETTE.diff` | Preuves et rapports historiques. |

## Règle
Toute nouvelle évolution se fait dans `app/www/index.html`, puis synchronisation de `docs/index.html` et de la copie Android, recalcul CSP, tests, documentation. Ne pas éditer les fichiers d'archive pour « corriger » l'application.
