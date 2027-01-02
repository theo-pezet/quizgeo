# Passation : l'app SkillTrail (quizgeo)

État au 1er janvier 2027. Pour la prochaine conversation, en local ou dans le cloud : commencer par `git fetch`, car les deux ont servi et `main` a pu avancer. Lire ce fichier, puis `docs/CHAPITRES-EXPERTS.md` en entier (règles, format des chapitres, outils). `docs/GUIDE-DEV.txt` explique la construction de l'app.

## 1. À faire en premier

1. Se mettre sur la bonne branche, sans rien écraser. S'il y a déjà une copie du projet, regarder d'abord `git status` : du travail local non sauvegardé ne doit pas être perdu.
   ```
   git clone https://github.com/theo-pezet/quizgeo.git   # seulement s'il n'y a pas de copie
   cd quizgeo
   git fetch origin
   git switch contenu/qualite-questions
   git pull --ff-only
   npm ci
   ```
2. Lancer `bash tools/authoring/check.sh` : `types`, `contenu`, `reste` et `web` doivent afficher 0.
3. Reprendre à la partie 3.

## 2. Où on en est

- **En ligne** : `main`, commit `1757daf` (8 chapitres de sécurité, relus). Mise à jour à distance envoyée le 1er janvier 2027, réussie. Site et CI réussis.
- **Sur le téléphone du propriétaire** : mise à jour précédente (`2128bfe`) installée, il confirme que tout va bien et que sa progression est là.
- APK installé : 1.7.27. Il ne change pas : les nouveautés arrivent par mise à jour à distance.

### Ce que contenait la mise à jour du 30 décembre (`3fa9f7a`, `575e236`)

| Sujet | Avant | Maintenant | Fichiers |
|---|---|---|---|
| Progression trop grosse | Android ne relit pas une valeur de plus d'environ 2 Mo. Limite atteinte vers 66 % du contenu fait. La lecture échouait et une progression vide écrasait la bonne | Rangée en morceaux de 500 000 caractères, en une seule écriture. Écritures fermées tant que la lecture n'a pas réussi | `src/lib/bigStorage.ts`, `src/store/progress.ts`, `src/lib/backup.ts` |
| Progression illisible | Effacement silencieux | Écran : réessayer, restaurer un fichier, repartir de zéro | `src/features/backup/`, `src/app/_layout.tsx` |
| Rappels | Après une journée jouée, un seul rappel, puis plus rien | Relances à 3, 7 et 14 jours prévues dès la fin de la session | `src/game/reminders.ts` |
| Code des questions | Une seule couleur, tableaux coupés sur petit écran | Coloré en clair et en sombre, taille ajustée à l'écran | `src/lib/highlight.ts`, `src/lib/code.ts`, `src/ui/CodeBlock.tsx` |
| Accueil | Un `useEffect` après des `return` (défaut dormant) | Remonté avant | `src/app/(tabs)/index.tsx` |

Contrôlé : 573 + 59 tests réussis, `src/game` à 100 %, 15 pages ouvertes en trois profils sans plantage, écran de secours essayé dans Chrome. **Pas contrôlé sur un vrai téléphone : une progression de plus de 2 Mo.** Avant une mise à jour qui touche au stockage, faire une sauvegarde : Profile, Backup, Save to a file.

**Attention** : les versions antérieures ne savent pas relire une progression en morceaux. Pour annuler une mise à jour, garder `bigStorage.ts`.

## 3. La suite, déjà validée

**La sécurité Web experte est écrite et publiée.** Les 8 chapitres (`sec-threat-1` à `sec-detect-1`, monde `secu-w4`) sont sur `main`. Détail et faits datés à revoir : `docs/CHAPITRES-EXPERTS.md`.

Relecture : 5 et 6 par ChatGPT, les 6 autres deux fois par Claude. Les 8 corrections de la seconde relecture sont publiées. Aucun prochain chapitre n'est décidé : demander au propriétaire.

L'attaque de cadastre.gouv.fr (nuit du 23 au 24 décembre 2026, vol de données, d'après la presse) a inspiré un cas inventé de `sec-api-1` (extraction en masse), qui ne la nomme pas. Le chiffre de 35 millions de propriétaires n'est pas confirmé. impots.gouv.fr n'était pas annoncé comme touché ; sa fermeture du 31 décembre au 4 janvier était une maintenance prévue.

**Bouton « Ask » (IA) dans les révisions de cartes : sur `main` et sur le site depuis le 2 janvier 2027 (`e7dd2e3`).** Demandé par le propriétaire. Il apparaît une fois la carte retournée, avec « Share » (`AskButtons`, partagé avec les leçons ; message : `buildCardPrompt`). Reste à faire : « Mise à jour à distance » (vérifier dans l'onglet Actions), puis l'essayer sur son téléphone.

**Quatre cartes de sigles : écrites et contrôlées le 2 janvier 2027, pas publiées.** AEO, LLMO et AIO à la fin de `mkt-geo-1` ; CRO et SXO à la fin de `mkt-cro-1`. Aucun de ces sigles n'a de définition officielle, sauf l'usage courant de CRO : les cartes le disent. La progression passe en version 16 (`added-keys-acronyms.json`) pour que les couronnes acquises ne baissent pas. Publier seulement quand le propriétaire écrit « Publie » pour ce travail, après lui avoir conseillé une sauvegarde (Profile, Backup, Save to a file).

**Idées proposées, pas demandées** : bannière « mise à jour prête », rappel de sauvegarde régulier, mise à jour des dépendances (`npm audit` : 22 alertes, surtout des outils de construction), page « introuvable » aux couleurs de l'app, effets de bord dans le `setState` de `useSession.next`, sessions de cartes commencées avant minuit (`startedAt` non transmis).

**Plus tard seulement** : images dans les cas, badge d'expert en tout dernier, Play Store, relecture juridique des chapitres IA 9 et 10 et de l'accessibilité, bouton Gemini par-dessus l'app (demanderait sans doute un nouvel APK, non essayé). **Lier l'app au SaaS : pas maintenant.**

## 4. Travailler avec le propriétaire

- Français simple, tutoiement, messages courts, **une question à la fois**. Pas de jargon sans explication.
- Son but : apprendre le plus vite possible, pas que ce soit facile.
- Ses mots habituels : « Écris le chapitre N », « Publie », « Prépare la relecture », « Pas maintenant ».
- « Publie » vaut pour le travail en cours, pas pour les suivants.
- Il n'a plus d'abonnement ChatGPT depuis le 30 décembre 2026. Si une relecture extérieure arrive, **vérifier chaque remarque** avant de l'appliquer, sans changer l'ordre, le nombre ni les clés des questions.
- Dire franchement ce qui n'a pas été vérifié. Pas de pull request sans demande.
- Le dépôt est **public** : aucun nom, e-mail, secret ni information personnelle dans les fichiers.

## 5. Ce qui change en local

Essayé sous Windows le 30 décembre 2026 (Node 22, Python 3.12) : `npm ci` et `check.sh` dans Git Bash, les quatre contrôles à 0. `gh` n'y est pas installé : `git push` fonctionne, et le propriétaire lance lui-même « Mise à jour à distance » dans l'onglet Actions.

Le reste est écrit et testé sous Linux (Node 22, Python 3.13). `csslib.py` et `integrate.sh` prévoient Windows, mais **ce qui suit n'a pas été essayé en local pendant cette session** :
- Windows : lancer les scripts `.sh` dans Git Bash, avec `export PYTHONUTF8=1`. `python3` peut s'appeler `python`.
- `setup.sh` est fait pour Linux dans le cloud. En local, `npm ci` suffit, avec Chrome et Firefox installés normalement.
- Playwright n'est pas dans `package.json`. Les scripts `aide/*.cjs` et la fonction `real` de `jslib.py` (vrai clic) en ont besoin. L'installer en dehors du projet, sans modifier `package.json`.
- `real` cherche `geckodriver` à l'emplacement du cloud : sans lui, elle affiche « NON VÉRIFIÉ » pour Firefox. Ne pas annoncer la réponse comme mesurée.
- Fins de ligne : si Git les convertit en CRLF, les scripts `.sh` échouent. Vérifier `git config core.autocrlf`.
- Pour publier, il faut `gh` connecté au compte du propriétaire (`gh auth status`), ou lancer « Mise à jour à distance » depuis l'onglet Actions de GitHub.

### Petits scripts ajoutés dans `tools/authoring/aide/`

À lancer depuis la racine du projet ; l'usage est en première ligne de chaque fichier.

| Script | Sert à |
|---|---|
| `voir.py`, `extrait.py` | Retrouver une question dans son script, ou dans le texte donné à relire |
| `relecture.py` | Fabriquer le fichier à donner à ChatGPT |
| `comparer.py` | Prouver que seuls les textes ont changé. Copier `src/data/units.extra.json` **avant** de modifier |
| `long.py` | Bonnes réponses trop longues, cartes trop longues |
| `jouer.cjs`, `tour.cjs`, `illisible.cjs` | Essayer l'app au format téléphone (après `check.sh` et `serve.cjs`) |
| `audit.ts.txt` | Simuler une très grosse progression |

`css-debug-1`, `css-system-1` et `html-access-1` n'ont pas de script : corriger leur JSON dans `tools/units/web-expert/`, indentation d'un espace, sans saut de ligne final.

## 6. Publier, après « Publie »

1. Dossier propre, `check.sh` tout à 0, `git fetch origin main`, puis `git merge-base --is-ancestor origin/main HEAD` doit réussir.
2. `git push origin HEAD:main`, **jamais en forçant**.
3. `gh workflow run update.yml -R theo-pezet/quizgeo --ref main -f message="une ligne de description"`
4. Attendre que les trois opérations réussissent (mise à jour, site, CI). Le journal de la mise à jour doit contenir « Published! » et la version 1.7.27. La branche `gh-pages` doit contenir un nouveau texte.
5. Dire au propriétaire de fermer et de rouvrir l'app, deux fois si besoin.

Un nouveau module natif, une permission ou un changement de `app.config.ts` demanderait un nouvel APK : l'éviter.

## 7. Ne pas toucher

- Les clés des questions publiées, les identifiants des unités et des cartes, `src/game/data/*-keys-*.json`, `src/game/data/merged-cards-marketing.json`, `android.package`.
- **Academy (le SaaS)** : autre chantier, branches `academy/*` et `claude/*`. Il a sa propre passation, sur la branche `claude/passation-2026-12-30` (`docs/engineering/PASSATION.md`). Ne pas mélanger les deux.

## 8. Non vérifié à ce jour

- Safari, les lecteurs d'écran, et, sur un vrai téléphone Android, le stockage au-delà de 2 Mo et la restauration d'une sauvegarde.
- Les textes corrigés après les relectures de ChatGPT n'ont pas été relus une seconde fois.
- Les parties 1 à 3 de la première réponse de ChatGPT n'ont jamais été reçues.
