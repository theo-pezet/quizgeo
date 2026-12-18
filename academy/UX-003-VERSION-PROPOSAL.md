# UX-003 — Identifier la version applicative réellement chargée (proposition distincte)

- **Statut :** mise en œuvre autorisée pour QA5. L'application est équipée sur `academy/qa5-candidate` ; la génération et la vérification packaging sont portées par `academy/qa5-packaging` (pin produit P5). Aucun workflow, aucune ressource Cloudflare ni dépense supplémentaire.
- **Constat QA4 :** l'interface affiche seulement `Practice · 0.2` (statique dans `academy/index.html`). Aucun SHA source, aucune référence produit P4, aucun `release.json` n'est lisible par l'utilisateur ni par un contrôleur depuis l'application chargée. Une page mise en cache ou servie depuis un ancien Worker ne peut donc pas être distinguée de la version attendue par la seule UI.

## Contraintes

- Ne jamais afficher de secret, de jeton ou de donnée personnelle.
- Ne pas modifier les workflows ni le packaging QA4 sans autorisation explicite.
- Ne pas affaiblir `verify-qa.py` ni la vérification d'égalité produit.
- Rester compatible avec le site statique QA (deux Workers, Access) et avec l'ouverture locale `file://` du fichier autonome.
- Aucune dépense, aucune ressource distante, aucun appel réseau supplémentaire hors chargement d'un petit fichier statique même origine.

## Options étudiées

1. **Constante manuelle mise à jour dans `index.html` ou `academy.mjs`** — simple mais peut être oubliée ou désynchronisée du commit réellement déployé ; ne prouve rien. Rejetée comme solution principale.
2. **SHA du commit injecté dans le source** — impossible sans réécrire le commit (le hash dépend du contenu), et ne couvrirait pas la distinction source/packaging. Rejetée.
3. **Fichier `version.json` généré au packaging à partir de `release.json`** — recommandé. Le build QA connaît déjà le commit source construit (`source`), le produit épinglé (`product`), la version Pyodide et les packages. Un petit fichier statique même origine peut être servi et lu par le navigateur sans secret ni appel externe. En développement local ou fichier autonome, son absence est gérée par un repli honnête (« version locale / non packagée »), sans prétendre à un SHA.

## Proposition recommandée (à autoriser séparément)

### A. Packaging (hors périmètre ACADEMY CORE 01)

- `academy/tools/build-qa.py` : générer `qa-dist/academy/version.json`, par exemple :
  ```json
  {
    "schema": "skilltrail.academy.version",
    "version": 1,
    "release": "qa",
    "source": "<SHA du commit construit>",
    "product": "<SHA produit P4 épinglé>",
    "pyodide": "314.0.8",
    "packages": ["numpy", "pandas", "matplotlib", "scipy", "tzdata"]
  }
  ```
  Aucun champ secret, aucune date non déterministe, aucun chemin local. Le fichier est généré à partir des mêmes valeurs que `release.json`, pas saisi à la main.
- `academy/tools/verify-qa.py` : vérifier que `qa-dist/academy/version.json` est présent, valide, et que `source`, `product`, `pyodide`, `packages` correspondent exactement à `release.json` ; l'inclure dans le manifeste et l'exclure du différentiel produit comme fichier généré d'outillage (au même titre que les en-têtes générés), sans relâcher le pin P4 ni les contrôles existants.
- `academy-qa-deploy.yml` : **aucune modification nécessaire** ; il appelle déjà `build-qa.py` et `verify-qa.py`.

### B. Application (sera à ajouter avec l'autorisation packaging)

- Charger `version.json` de façon optionnelle au démarrage (`fetch("./version.json", { cache: "no-store" })`), avec gestion d'absence/erreur silencieuse.
- Afficher dans le pied de page, de façon discrète et accessible : `QA4 · source 8c3be697 · produit 011d770e` (ou équivalent), avec `title`/texte complet des SHA ; si le fichier est absent (développement local, fichier autonome), afficher `Version locale non packagée` ou conserver la mention locale actuelle sans inventer de SHA.
- Ne jamais exposer de jeton, clé, identifiant de compte ou donnée utilisateur ; le fichier ne contient que des métadonnées de build publiques.
- Test navigateur : avec `version.json` valide, les SHA sont affichés ; avec fichier absent ou invalide, repli sans erreur visible ni fausse affirmation ; vérifier que le fichier servi correspond à `release.json`.

## Pourquoi une proposition distincte

Cette évolution touche `build-qa.py`, `verify-qa.py`, le contenu du bundle Academy et donc la procédure de packaging QA. Elle n'est pas nécessaire au contrat commun des laboratoires et ne doit pas être appliquée sans arbitrage de la direction technique. ACADEMY CORE 01 ne modifie ni les workflows ni le packaging : la mention actuelle `Practice · 0.2` reste inchangée.

## Implémentation QA5 (autorisée)

- **Application** : `academy/version.mjs` charge de façon optionnelle `./version.json` avec `fetch(..., { cache: "no-store" })`. Un fichier valide (`schema: skilltrail.academy.version`, `version: 1`, `release`, `source`, `product`, `pyodide`, `packages`) alimente le pied de page discret (`QA5 · source … · produit …`, titre avec les SHA complets) ; un fichier absent ou non configuré affiche `Version locale non packagée`, un fichier présent mais invalide affiche `Version non vérifiée`. Aucun champ supplémentaire n'est rendu, aucun secret ni appel externe, aucune télémétrie.
- **Métadonnées locales** : le fichier source `academy/version.json` contient seulement `{"schema":"skilltrail.academy.version","version":1,"release":"local"}`. Le build QA5 le remplace dans le bundle Academy par les métadonnées dérivées de `release.json` (`release: "qa5"`, `source`, `product` P5, `pyodide`, `packages`).
- **Packaging** : `build-qa.py` génère `qa-dist/academy/version.json` depuis les mêmes valeurs que `release.json` ; `verify-qa.py` vérifie sa présence, sa validité et l'égalité exacte avec `release.json`, l'inclut dans le manifeste et refuse toute divergence. Le pin produit P5, les contrôles de source/différentiel Git, les gardes d'arbre sale et les tests négatifs restent en place.
- **Tests** : `academy/version.test.mjs` couvre parsing, repli, absence, JSON invalide, chemins/URL et absence de fuite de champs ; `test_core.py::test_ux003_version_badge_local_packaged_invalid_and_absent` couvre l'affichage navigateur (local, valide, invalide, absent) ; les tests négatifs packaging couvrent la falsification de `version.json`.
- **Limites** : la mention identifie le build chargé et permet de distinguer une version packagée d'un build local ; elle ne prouve pas l'authenticité du fichier servi ni ne remplace les contrôles de déploiement (`check-qa-live.py`, `verify-qa.py`). Le fichier `version.json` local n'est pas un SHA inventé. La mention de version n'est pas spécifique au mobile et reste discrète dans le pied de page (masquée sous 650 px avec le pied de page comme le reste de cette zone).
