# Skilltrail Academy — contrat commun des laboratoires (CP-012) et stockage (CP-013)

- **Branche de référence :** `academy/core` (depuis `academy/checkpoint-qa` @ `9a35e2e3c68795b665dd15882f01736428efb6b5`, QA4 déployé) ; durcissement collision LOT 2 sur `academy/forge-6`.
- **Statut :** première version implémentée et testée, collisions de revendications refusées explicitement (§3.1) ; aucune nouvelle interface graphique, aucun faux laboratoire publié.

Ce document décrit :

- le contrat léger permettant d'intégrer un laboratoire sans ajouter de conditions spécifiques dans `academy.mjs` ;
- l'intégration progressive de Finance & Analytics et Python Workspace ;
- la stratégie de stockage et de sauvegarde pour les futurs laboratoires (ATLAS, NEURAL, SEO/GEO, Paid Acquisition, Marketing Strategy, CMO Leadership) ;
- les limites volontaires de cette première version.

---

## 1. Principes

1. **Composition, pas de cadre de plugins.** Un laboratoire est un objet descripteur JavaScript validé par `defineLab` puis enregistré dans `createLabRegistry`. Pas de chargement distant de code, pas de classe de base obligatoire, pas de modèle de données interne imposé.
2. **Le noyau ignore l'identité des laboratoires.** Le shell résout les pages, les actions, les événements, les formulaires, le passeport et les bannières de révision par les méthodes du registre. Il ne contient plus de branche `if (page.startsWith("python"))` ni de table `labs` locale.
3. **Chaque laboratoire garde son moteur.** Finance reste en `localStorage` (`skilltrail.academy.finance.v3` + lecture v1/v2), Python reste en IndexedDB (`skilltrail-python`) avec son Runner isolé et ses référentiels figés. Le contrat ne fusionne ni les stockages ni les politiques de preuve.
4. **Intégration progressive.** Le workspace CAC historique de Finance reste rendu par le shell à travers un port explicite (`renderWorkspace`) ; il n'est pas réécrit. Les pages chapitres/leçons/révisions, les actions `l-*`, le passeport Finance, les bannières de révision et les soumissions de formulaires passent déjà par le contrat.
5. **Aucun faux laboratoire dans l'interface.** Les entrées planifiées existantes restent des métadonnées (`status: "planned"`). La fixture `atlas-fixture` n'existe que dans `labs.test.mjs` et n'est jamais enregistrée par l'application.

---

## 2. Contrat d'un laboratoire disponible

`defineLab(definition)` dans `academy/labs.mjs` valide la forme et retourne un descripteur gelé. Erreurs explicites si un champ requis ou un type de capacité est incorrect.

### 2.1 Métadonnées communes (obligatoires)

| Champ | Type | Rôle |
|---|---|---|
| `id` | slug minuscule `^[a-z][a-z0-9-]{1,39}$` | Identifiant stable, unique dans le registre |
| `name` | chaîne non vide | Nom affiché dans la liste des laboratoires |
| `description` | chaîne non vide | Description courte affichée |
| `icon` | clé de `ui-kit.mjs` (`chart`, `code`, `search`, `mission`, `route`, `ai`, `skill`, `lab`) | Icône du laboratoire |
| `status` | `"available"` ou `"planned"` | Un laboratoire `planned` est uniquement une métadonnée ; il n'a ni contenu, ni route, ni activité |

### 2.2 Contenu et compétences (obligatoires pour `available`)

```js
content: {
  version: 1,                       // entier >= 1, version du contenu du laboratoire
  modules: () => [{ id, title, ... }],
  activities: () => [{ id, moduleId, title, ... }],
  skills: () => ["domaine.concept.facette", ...],
}
```

- `modules()` et `activities()` décrivent le catalogue pour l'introspection et les tests ; les activités peuvent porter des champs propres au laboratoire.
- `skills()` retourne les identifiants de compétences évaluées par ce laboratoire. Finance expose les compétences de `skills.mjs` ; Python expose celles de `python/skills.mjs`. Les deux registres restent distincts.
- Les fonctions sont évaluées à l'appel : elles ne créent pas de copie parallèle du contenu.

### 2.3 Navigation (obligatoire pour `available`)

```js
navigation: {
  homePage: "python",                  // page d'accueil du laboratoire (unique dans le registre)
  matchesPage: (page) => ...,          // true si ce laboratoire rend cette page
  ownsAction: (action) => ...,         // true si cette action data-action lui appartient
}
```

Le shell utilise exclusivement ces prédicats : cliquer un laboratoire disponible navigue vers `navigation.homePage` ; une page, un formulaire ou une action est délégué à son unique propriétaire. L'ordre d'enregistrement sert uniquement à l'affichage : il n'arbitre jamais un conflit. Si deux laboratoires disponibles revendiquent la même page, la même action, le même formulaire ou la même section de sauvegarde, le registre échoue avec une erreur explicite nommant les deux laboratoires (voir §3.1).

### 2.4 Interface (obligatoire : `ui.render`)

```js
ui: {
  render: (page) => htmlOuNull,        // rendu de la page revendiquée
  activeNav: (page) => "lab",          // optionnel : entrée de navigation active (défaut "lab")
  crumb: (page) => "Titre",            // optionnel : fil d'Ariane (défaut nom du laboratoire)
  click: (action) => {},               // requis si ownsAction peut être vrai
  input: (el) => {},                   // optionnel : événement input
  change: (el) => {},                  // optionnel : événement change (peut être async)
  keydown: (event) => {},              // optionnel : clavier
  focusin: (el) => {},                 // optionnel : focus
  handlesSubmit: (form) => bool,       // optionnel : revendique un formulaire
  submit: (form) => {},                // requis si handlesSubmit peut être vrai
  passport: () => html,                // optionnel : contribution au Skill Passport
  reviewBanner: () => html,            // optionnel : contribution aux révisions (accueil)
  describeSessionSlot: (slot) => texte | null, // optionnel : libellé lisible d'une activité reprise
}
```

Toutes les méthodes sont optionnelles sauf `render` (et `click`/`submit` si les prédicats correspondants peuvent renvoyer vrai). Un laboratoire sans révisions n'implémente pas `reviewBanner` ; un laboratoire sans reprise de session n'implémente pas `describeSessionSlot`.

### 2.5 Capacités optionnelles

```js
progress: (donnéesNatives) => ({
  attempts, completedActivities, // clés communes conseillées
  ...                            // compteurs propres au laboratoire autorisés
}),

backup: {
  section: "python",               // clé de section stable
  nativeFormat: "skilltrail.python.backup",
  versions: [1, 2],                // versions natives acceptées
  engine: "IndexedDB",             // moteur de stockage natif
  capabilities: ["export", "preview", "merge", "restore"], // optionnel
}
```

- `progress` est une fonction pure sur les données natives du laboratoire ; elle lit des faits stockés et ne recalcule pas les verdicts de preuve.
- `backup` est un descripteur validé par `validateBackupAdapter` (section slug, format natif, versions entières positives, moteur, capacités optionnelles). Il ne fusionne pas les moteurs et ne recopie pas les données. La section est unique dans le registre ; par convention elle vaut l'`id` du laboratoire, et `nativeFormat` suit `skilltrail.<lab>.backup`.

---

## 3. Registre (`createLabRegistry`)

`createLabRegistry(definitions)` dans `academy/labs.mjs` :

- valide chaque descripteur via `defineLab` ;
- refuse les `id` dupliqués, les `homePage` dupliqués et les sections `backup.section` dupliquées parmi les laboratoires disponibles ;
- expose un objet gelé :

| Méthode | Rôle |
|---|---|
| `contractVersion` | `1` |
| `all()`, `available()`, `planned()` | Copies des listes (ordre d'enregistrement = ordre d'affichage) |
| `get(id)`, `at(index)`, `indexOf(id)` | Accès par identifiant ou position |
| `page(page)` | `{ lab, html, activeNav, crumb }` de l'unique laboratoire disponible qui revendique la page, ou `null` ; erreur si plusieurs la revendiquent |
| `actionOwner(action)`, `click(action)` | Routage d'une action `data-action` vers son unique laboratoire ; erreur en cas de revendication multiple |
| `dispatchInput`, `dispatchChange`, `dispatchKeydown`, `dispatchFocusin` | Délégation des événements aux laboratoires disponibles |
| `submit(form)` | Délègue au seul laboratoire dont `handlesSubmit(form)` est vrai ; `false` si aucun, erreur si plusieurs |
| `passportSections()` | Sections de passeport fournies par les laboratoires (`{ lab, html }`) |
| `reviewBanners()` | Bannières de révision fournies par les laboratoires |
| `describeSessionSlot(slot)`, `describeSessionSlots(slots)` | Libellé lisible d'une activité reprise (premier laboratoire qui la reconnaît, sinon slot brut) |
| `progressFor(id, data)` | Résumé de progression natif du laboratoire |
| `backupAdapters()` | Descripteurs de sauvegarde natifs des laboratoires disponibles |

Le registre est construit dans `academy.mjs` avec Finance, Python et les six entrées planifiées existantes (SEO & GEO, Paid Acquisition, Marketing Strategy, Web Development, AI Engineering, CMO Leadership), sans modifier l'ordre affiché.

### 3.1 Conventions de nommage et de responsabilité

- **Un domaine, un propriétaire.** Un laboratoire réserve son `homePage`, ses pages, ses actions `data-action`, ses formulaires et sa section de sauvegarde. Deux laboratoires ne partagent jamais un même espace de noms, même si l'un est enregistré avant l'autre.
- **Pages et actions des nouveaux laboratoires.** Préfixe `id` : page d'accueil `id`, pages `id` ou `id:*`, actions `id-*` (par exemple `atlas`, `atlas:*`, `atlas-open`). Les pages et actions historiques de Finance (`workspace`, `review`, `review-item:*`, `chapter:*`, `lesson:*`, `l-*`) et de Python (`python`, `python:*`, `py-*`) sont réservées à ces laboratoires.
- **Sauvegardes.** `backup.section` est un slug stable unique, égal à l'`id` par défaut ; le format natif est préfixé par le laboratoire (`skilltrail.<lab>.backup`) et aucun laboratoire n'écrit dans la clé, la base ou le format d'un autre.
- **Formulaires.** `handlesSubmit(form)` ne reconnaît que les identifiants de formulaire possédés par le laboratoire ; un formulaire non reconnu retourne `false` et un conflit est une erreur, jamais un choix silencieux.
- **Contrôle.** Les sections de sauvegarde sont vérifiées à la construction du registre ; les pages, actions et formulaires le sont à la résolution. Les tests `academy/labs.test.mjs` couvrent les collisions et vérifient que les laboratoires existants n'en créent aucune.

---

## 4. Intégration de Finance et Python

### Finance & Analytics — `academy/labs-finance.mjs`

- `id: "finance"`, `name: "Finance & Analytics"`, `icon: "chart"`, `status: "available"`.
- `content.version = CONTENT_VERSION` (3) ; modules = `CHAPTERS` ; activités = `LESSONS` ; compétences = `skills.mjs`.
- Pages revendiquées : `finance`, `workspace` (port historique `renderWorkspace`), `review`, `review-item:*`, `chapter:*`, `lesson:*`. Actions : préfixe `l-`.
- `ui.passport()` produit le panneau Finance existant (lignes `lessonsUI.passportRows()`, politique `POLICY`).
- `ui.reviewBanner()` reprend `lessonsUI.reviewBanner()`.
- `ui.handlesSubmit(form)` reconnaît `item`, `missionNote`, `quarterMonth`, `quarterDebrief` et délègue à `lessonsUI.submit`.
- `ui.describeSessionSlot(slot)` : `train` → `Training`, `pro` → `Deep work`, `ex:<lesson>/<item>` → titre de la leçon + titre de l'élément, `rv:<lesson>/<item>@<skill>` → `Review · titre...`. C'est le correctif UX-001 : deux activités différentes ne sont plus toutes deux étiquetées « Deep work ».
- `progress(state)` : compte tentatives, activités distinctes pratiquées, aides, notes et parties de simulateur.
- `backup` : `{ section: "finance", nativeFormat: "skilltrail.academy.backup", versions: [1], engine: "localStorage", capabilities: ["export","preview","merge","restore"] }`.

### Python Workspace — `academy/labs-python.mjs`

- `id: "python"`, `name: "Python Workspace"`, `icon: "code"`, `status: "available"`.
- `content.version = PYTHON_CONTENT_VERSION` (1 pour le catalogue actuel ; chaque exercice conserve sa propre version et son référentiel figé) ; modules = `MODULES` ; activités = `EXERCISES` ; compétences = `PYTHON_SKILLS`.
- Pages revendiquées : `python` et `python:*`. Actions : préfixe `py-`.
- `ui` délègue rendu, fil d'Ariane, clics, input, change, keydown et passeport à `pythonUI` ; `activeNav` vaut `lab`.
- Pas de `reviewBanner` ni de `describeSessionSlot` : le laboratoire n'a pas ces besoins dans le shell actuel.
- `progress(data)` : compte tentatives, exercices pratiqués, aides, projets et révisions (exercices + fichiers de projets).
- `backup` : `{ section: "python", nativeFormat: "skilltrail.python.backup", versions: [1, 2], engine: "IndexedDB", capabilities: ["export","preview","merge","restore"] }`.

### Ce qui a été extrait du shell (CP-011)

- `academy/ui-kit.mjs` : `icons`, `icon`, `esc`, `btn`, `heading`, `labRows`, `navHtml` (présentation sans état métier).
- `academy/labs.mjs` : contrat, validation et registre ; aucune dépendance au DOM ni aux données Finance/Python.
- `academy/labs-finance.mjs`, `academy/labs-python.mjs` : descripteurs et contributions propres aux laboratoires ; le panneau de passeport Finance et les libellés de session quittent `academy.mjs`.
- `academy.mjs` : `render()` consulte `registry.page(page)` ; clics via `registry.click(action)` ; événements via `registry.dispatch*` ; formulaires via `registry.submit(form)` ; passeport via `registry.passportSections()` ; bannière de révision via `registry.reviewBanners()` ; liste des laboratoires via `labrows()` alimentée par le registre ; clic laboratoire via `lab.navigation.homePage` ou message « planned ».
- Sont conservés dans le shell, volontairement et temporairement : l'accueil, la bibliothèque de formules, la carrière, les missions (ligne Finance), le workspace CAC historique (port fourni à Finance), les panneaux de sauvegarde natifs Finance et l'historique de pratique. Aucun de ces éléments n'est requis pour qu'un troisième laboratoire soit enregistré, navigué, rendu ou contribue au passeport.

---

## 5. Ajouter un troisième laboratoire sans modifier le noyau

Exemple de squelette (non publié) :

```js
// academy/labs-atlas.mjs (futur)
import { defineLab } from "./labs.mjs";

export function createAtlasLab({ ui }) {
  return defineLab({
    id: "atlas",
    name: "ATLAS",
    description: "Développement web",
    icon: "code",
    status: "available",
    content: {
      version: 1,
      modules: () => [{ id: "html", title: "HTML" }],
      activities: () => [{ id: "first-page", moduleId: "html", title: "Première page" }],
      skills: () => ["web.html.write"],
    },
    navigation: {
      homePage: "atlas",
      matchesPage: (page) => page === "atlas" || page.startsWith("atlas:"),
      ownsAction: (action) => action.startsWith("atlas-"),
    },
    ui: {
      render: (page) => ui.render(page),
      click: (action) => ui.click(action),
      passport: () => ui.passport(),
      describeSessionSlot: (slot) => ui.describeSessionSlot?.(slot) ?? null,
    },
    progress: (data) => ({ attempts: data?.attempts?.length ?? 0, completedActivities: data?.completed ?? 0 }),
    backup: { section: "atlas", nativeFormat: "skilltrail.atlas.backup", versions: [1], engine: "localStorage" },
  });
}
```

Puis, dans l'assemblage du registre uniquement :

```js
const registry = createLabRegistry([
  createFinanceLabDefinition({ lessonsUI, renderWorkspace: () => workspace() }),
  createPythonLabDefinition({ pythonUI }),
  createAtlasLab({ ui: atlasUI }),
  ...PLANNED_LABS,
]);
```

Aucune modification de `render()`, du gestionnaire de clics, des événements, du passeport ou de la liste des laboratoires n'est nécessaire. Le test unitaire `academy/labs.test.mjs` démontre ce mécanisme avec la fixture synthétique `atlas-fixture` (pages, actions, événements, formulaire, passeport, bannière de révision, libellé de session, progression et adaptateur de sauvegarde), sans l'enregistrer dans l'application publiée. Les entrées planifiées existantes restent sans contenu ni activités.

Pour ATLAS et NEURAL, les entrées planifiées existantes (`web-development` et `ai-engineering`) sont les emplacements actuels dans la liste ; leur transformation en laboratoires disponibles se fera par un descripteur dédié et leur propre module de contenu/UI, sans modifier le noyau.

---

## 6. Stratégie de stockage et de sauvegarde (CP-013)

### 6.1 État actuel préservé

- **Finance (`localStorage`)** : `skilltrail.academy.finance.v3` (format v3), lecture des anciennes clés v1/v2 sans les modifier, préférences séparées (`skilltrail.academy.prefs.theme`), quarantaine des sauvegardes illisibles, verrou d'onglet via `navigator.locks`, sauvegarde native `skilltrail.academy.backup` v1.
- **Python (`IndexedDB`)** : base `skilltrail-python`, magasin `kv` (`state`/`meta`), clé localStorage legacy `skilltrail.python.v1` conservée, format documentaire v2 (v1 lu et migré en mémoire), sauvegarde native `skilltrail.python.backup` v1/v2, référentiels d'évaluation figés, Runner isolé sur une autre origine.
- **Sauvegarde globale v1** : format `skilltrail.academy.global-backup` v1 avec sections `finance`, `python`, `preferences` ; limites 20 000 000 octets / 5 000 000 caractères ; aperçu avant écriture ; fusion additive idempotente ; conflits conservés côté courant ; journal `skilltrail.academy.global-import.journal` lié au SHA-256 du fichier, sans copie de données ; application séquentielle par section sans atomicité inter-moteurs.
- **Aucun stockage distant, cloud ou synchronisation réseau** n'est ajouté.

### 6.2 Extension non destructive implémentée dans ACADEMY CORE 01

- Chaque laboratoire disponible déclare un descripteur `backup` validé par `validateBackupAdapter` : section stable, format natif, versions, moteur, capacités. Finance et Python déclarent ainsi leurs formats/versions/moteurs existants, sans déplacer leurs données.
- `registry.backupAdapters()` expose ces descripteurs pour l'outillage, les tests et les futurs adaptateurs globaux. Le format global v1 reste strictement inchangé (`skilltrail.academy.global-backup` v1, sections et validation inchangées) : aucun laboratoire supplémentaire ne peut être ajouté au v1 sans décision de format explicite.
- Les tests `labs.test.mjs` vérifient les descripteurs, l'unicité des sections, la validation des formats/versions et l'immutabilité des constantes globales v1.

### 6.3 Recommandation pour un futur laboratoire

1. **Choisir un moteur natif par laboratoire** selon le volume : petit état → `localStorage` avec clé namespacée (`skilltrail.<lab>.*`) ; documents plus volumineux → IndexedDB avec base/magasin dédiés. Ne jamais partager une clé ou une base entre laboratoires, ne jamais fusionner les moteurs.
2. **Versionner le format natif** (`schema`/`version`) et prévoir la lecture des anciennes versions sans réécriture destructive ni suppression silencieuse. Maintenir un export natif validé avant toute migration.
3. **Définir ses propres règles de preuve et de fusion** : identifiants stables pour les enregistrements, conflits conservés côté courant, import idempotent, limites explicites de taille/nombre, aucune réécriture des faits historiques. Les références d'évaluation et preuves Python restent régies par `python/referentials.mjs` et `python/evidence.mjs`.
4. **Déclarer `backup` dans son descripteur** avec le format natif et ses versions ; documenter la clé/base et la procédure de récupération. Les préférences réellement globales restent dans la section `preferences` ; les préférences spécifiques à un laboratoire restent dans son stockage natif.
5. **Participation à la sauvegarde globale** : chaque laboratoire expose son adaptateur natif via `backup` et `registry.backupAdapters()`. **ACADEMY GLOBAL BACKUP V2** implémente le format global v2 additif : les sections v1 (`finance`, `python`, `preferences`) restent à l'identique et lisibles/importables, la section `atlas` est fournie par l'adaptateur enregistré, et le journal séquentiel est généralisé aux quatre sections (mêmes statuts, même SHA-256 de fichier, même reprise idempotente) sans fusionner les moteurs ni promettre une transaction atomique inter-moteurs. Le format global v1 reste inchangé et exportable explicitement (compatibilité QA6) ; en mode normal où ATLAS est absent, sa section est déclarée indisponible et un import v2 contenant ATLAS est refusé avant toute écriture. Voir §12 et `academy/BACKUP.md`.

---

## 7. Limites de la première version

- Finance conserve un workspace CAC historique dans `academy.mjs` (port `renderWorkspace`) et des panneaux de sauvegarde natifs/historique de pratique dans le shell ; ils ne gênent pas l'ajout d'un laboratoire mais pourront être déplacés lors d'une mission ultérieure dédiée.
- Le format global v1 reste limité aux sections `finance`, `python`, `preferences` (compatibilité QA6) ; le format global v2 additif (§12) ajoute la section `atlas` via l'adaptateur enregistré sans fusionner les moteurs, et reste disponible uniquement quand l'adaptateur ATLAS est actif (`?atlas=1` loopback).
- Aucune modification de packaging, de workflow, de Cloudflare ou mobile n'est incluse. UX-003 (identification de la version chargée) fait l'objet d'une proposition distincte (`UX-003-VERSION-PROPOSAL.md`) qui nécessiterait une autorisation de packaging.
- Les laboratoires planifiés restent des métadonnées sans contenu ni activité ; ATLAS/NEURAL ne sont pas développés ici.

## 8. ATLAS foundation (2026-12-18, branche `academy/atlas-foundation`)

- `academy/labs-atlas.mjs` enregistre un troisième laboratoire disponible `atlas` via le contrat standard (`defineLab`/`createLabRegistry`) : pages `atlas`/`atlas:*`, actions `atlas-*`, Module 0 (6 activités + 1 mini-projet), 6 compétences `web.*.apply`, `progress` pure, contribution passeport informative. L'entrée planifiée `web-development` est remplacée par ce descripteur réel ; les autres entrées planifiées restent inchangées.
- Le descripteur ne déclare volontairement **aucun adaptateur `backup`** : `backupAdapters()` reste `finance` + `python`, le format global v1 est inchangé et l'état du prototype Module 0 reste en mémoire de l'onglet. Le contrat natif proposé (`skilltrail.atlas` v1 / `skilltrail.atlas.backup` v1), les identifiants de preuve, la fusion avec conflits conservés côté courant et l'extension globale v2 additive sont documentés dans `ATLAS-ARCHITECTURE.md` §6 et testés en fonctions pures dans `academy/atlas/contract.mjs` ; ils ne sont pas branchés au navigateur.
- Le rendu du code apprenant reste confiné dans une iframe `sandbox=""` + `srcdoc` avec sanitizers allowlistés HTML/CSS et CSP interne stricte (aucun script, réseau, stockage, cookie, formulaire actif, navigation externe, popup ou téléchargement ; le Runner Python n'est pas un moteur de rendu). Voir `ATLAS-SECURITY.md`.
- **Porte d'activation publique :** ATLAS reste un prototype local tant que le contrat de récupération n'est pas approuvé et testé, et que les décisions d'arbitrage (`ATLAS-ARCHITECTURE.md` §8) ne sont pas tranchées ; aucun merge, tag, déploiement ou changement Cloudflare/mobile/workflow/packaging dans cette mission.

## 9. ATLAS FOUNDATION REVIEW 01 (2026-12-18, branche `academy/atlas-foundation`)

- **Désactivation locale explicite (précise §8) :** `academy/atlas/activation.mjs` et `academy/academy.mjs` n'enregistrent plus ATLAS par défaut. En mode normal ou hébergé, `PLANNED_LABS` conserve l'entrée planifiée `web-development` (« Web Development ») et le descripteur `atlas` n'existe pas : `registry.get("atlas")`, `page("atlas")`, `page("atlas:work:…")`, `actionOwner("atlas-…")`, `click("atlas-…")`, les sections de passeport et les preuves ATLAS sont absents ; une action détournée ou une navigation directe ne peut pas ouvrir le laboratoire. Le prototype n'est enregistré que sur une origine locale `http(s)` loopback (`localhost`/`127.0.0.1`/`::1`) avec l'opt-in explicite `?atlas=1` ; dans ce cas seulement `createAtlasLabDefinition` remplace l'entrée planifiée `web-development`. C'est un garde-fou produit anti-exposition accidentelle, **pas une frontière d'authentification/sécurité**.
- **Contrat durci :** le descripteur n'a toujours **aucun adaptateur `backup`** ; le format global v1 et les formats Finance/Python restent inchangés. Le contrat natif proposé dans `atlas/contract.mjs` valide désormais dates ISO réelles, cohérence activité/version/`evaluationRef`, résultats individuels de contrôles, chronologie d'aide, doublons/orphelins ; les référentiels sont figés statiquement append-only ; les références historiques inconnues sont préservées sans crédit de compétence ; le JSON local n'est pas infalsifiable. Aucun stockage navigateur n'est activé.
- **Moteur et sécurité :** contrôles communs `document-structure` et `css-contradictions`, moteur statique de sélecteurs/cascade, validation CSS par propriété, audit des éléments interdits dans tout le document non rendu (têtes dupliquées/imbriquées, racine). L'iframe `sandbox=""` + `srcdoc`, la CSP interne stricte, la CSP parente, les limites et l'absence de JavaScript apprenant/réseau/stockage restent inchangés ; tests négatifs et matrice détaillée dans `ATLAS-FOUNDATION-REVIEW-01-NEGATIVE-TESTS.md`, synthèse et verdict dans `ATLAS-FOUNDATION-REVIEW-01-REPORT.md`.

## 10. ATLAS PERSISTENCE 01 (2026-12-19, branche `academy/atlas-foundation`)

- **Adaptateur de sauvegarde natif déclaré :** `academy/labs-atlas.mjs` exporte `ATLAS_BACKUP_ADAPTER` (`section: "atlas"`, `nativeFormat: "skilltrail.atlas.backup"`, `versions: [1]`, `engine: "IndexedDB"`, `capabilities: ["export", "preview", "merge", "restore"]`) et le descripteur `atlas` l'expose dans `backup`. `registry.backupAdapters()` inclut donc `finance`, `python` et `atlas`, sans modifier les formats natifs existants. L'adaptateur UI ajoute `change` pour l'import de fichier (`#atlasImport`) et le shell transmet `writable`/`rerender` à l'UI ATLAS.
- **Stockage et récupération :** ATLAS utilise sa propre base IndexedDB `skilltrail-atlas` (v1, `kv` : `state`/`meta`) et le document `skilltrail.atlas` v1 (`attempts`, `helpEvents`, `drafts`, `revisions`) ; le verrou d'onglet du shell est partagé (un seul écrivain), les écritures sont sérialisées/transactionnelles avec contrôle `rev`, une reprise explicite `Resume saving here` restaure le brouillon saisi en lecture seule comme révision `import`, et les défaillances quota/interruption/conflit sont explicites sans perte silencieuse. La sauvegarde native `skilltrail.atlas.backup` v1 est exportée/importée depuis l'accueil ATLAS (validation complète, aperçu, fusion idempotente, conflits conservés côté courant). Voir `academy/atlas/STORAGE.md`.
- **Périmètre inchangé :** le format global v1 (`skilltrail.academy.global-backup`, section Finance/Python/préférences) reste strictement inchangé et n'inclut pas ATLAS ; le format global v2 n'est pas implémenté ; le passeport durable n'affiche pas de preuves ATLAS (section informative seulement) ; ATLAS reste désactivé par défaut (`?atlas=1` sur loopback uniquement). Aucun changement mobile, Cloudflare, Personal Alpha, QA6, packaging ou workflow.

## 11. ATLAS PERSISTENCE REVIEW 01 (2026-12-19, branche `academy/atlas-foundation`)

- **Validation uniforme (AP-001) :** les références historiques inconnues (ex. `atlas.html-document@999` avec son `evaluationRef` et ses contrôles booléens) restent lisibles/écrivables après réouverture du stockage et ne créditent aucune compétence ; corruption et versions incompatibles restent refusées.
- **Limites UTF-8 (AP-002) :** état et sauvegarde native sont bornés en octets UTF-8 réels (4 000 000 / 5 000 000), sérialisation indentée canonique incluse ; un export accepté est réimportable.
- **Export honnête et récupération (AP-003) :** un brouillon récent rejeté avant transaction reste le brouillon courant, n'est jamais remplacé par un enregistrement plus ancien, empêche un export natif présenté comme complet et dispose d'une récupération texte brute distincte (`.txt` non importable) ; `flush()` signale le rejet en attente. Le format global v1, Finance, Python et les formats natifs restent inchangés.

## 12. ACADEMY GLOBAL BACKUP V2 (2026-12-19, branche `academy/atlas-foundation`)

- **Format global v2 additif :** `skilltrail.academy.global-backup` version 2 conserve les sections v1 `finance`, `python`, `preferences` et ajoute `atlas` (enveloppe native `skilltrail.atlas.backup` v1) ; inventaire par section avec compteurs. Le format global v1 (trois sections) reste strictement lisible/importable et exportable explicitement (`Export global v1 compatibility (QA6 — no ATLAS)`), notamment en mode normal où l'export primaire est ce v1 clairement identifié.
- **Registre et disponibilité :** `academy.mjs` interroge `registry.backupAdapters()` (`finance`, `python`, `atlas`) pour afficher les sections dans la page Backup ; en mode normal ATLAS est désactivé, sa section est marquée indisponible et aucun export v2 complet n'est produit silencieusement ; un import v2 contenant ATLAS est refusé avant toute écriture (flush et journal compris). Aucun moteur n'est fusionné (Finance localStorage, Python IndexedDB, ATLAS IndexedDB dédiée, préférences séparées).
- **Fiabilité :** l'export v2 attend les confirmations de chaque laboratoire (`store.save()` Finance, `pythonUI.exportCompleteBackup`, `atlasUI.exportCompleteBackup`), inclut les brouillons en attente confirmés, refuse les états stockage en erreur/lecture seule/brouillon non enregistré sans produire de fichier complet, mesure les octets UTF-8 réels du texte final indenté (`serializeGlobalBackup`) et conserve les exports natifs et la récupération texte brute ATLAS.
- **Journal v2 :** `version: 2`, `backupVersion: 2`, sections `finance`/`python`/`atlas`/`preferences`, SHA-256 du fichier ; validation intégrale avant modification, aperçu par section, fusion idempotente sans écrasement (conflits conservés côté courant), écritures réservées à l'onglet autorisé, reprise explicite après rechargement/fermeture, aucun faux succès si une section échoue, aucune prétention de transaction ACID multi-moteurs. Les journaux et sauvegardes v1 restent lisibles/repris ; les sauvegardes natives historiques (Finance v1, Python v1/v2, ATLAS v1) restent importables. Matrice de compatibilité et rollback : `academy/BACKUP.md`, preuves : `ACADEMY-GLOBAL-BACKUP-V2-REPORT.md`.
- **ACADEMY GLOBAL BACKUP V2 REVIEW 01 — GB-001 :** les limites Unicode historiques du format global v1 sont restaurées : sections Finance et Python ≤ 5 000 000 caractères JavaScript (comptage QA6), limite globale 20 000 000 octets UTF-8 ; une sauvegarde v1 QA6 contenant une section Unicode > 5 M octets UTF-8 mais < 5 M caractères reste lisible/importable/réexportable. Le format v2 conserve les limites strictes de 5 000 000 octets UTF-8 par section Finance/Python/ATLAS et refuse explicitement sans troncature les données qui les dépassent, en laissant disponibles l'export v1 de compatibilité et les exports natifs. Preuves avec le véritable code QA6 et rapports : `ACADEMY-GLOBAL-BACKUP-V2-REVIEW-01-REPORT.md`.

## 13. ATLAS SKILL PASSPORT 01 (2026-12-19, branche `academy/atlas-foundation`)

- **Passeport durable fonctionnel quand ATLAS est activé :** `academy/atlas/ui.mjs` expose une section `#atlasPassport` fonctionnelle (et non plus informative) qui affiche les compétences des Modules 0–1 (douze à cette étape ; 18 avec les six compétences JavaScript Module 2 depuis ATLAS JS SKILL PASSPORT 01, voir §18), le meilleur niveau de preuve, les compteurs de réussites autonomes, assistées et de tentatives non encore complètes, la mention « Retention not assessed yet », les résultats réels des projets professionnels (`atlas.company-page`, `atlas.storefront-collection`) et l'historique des tentatives avec `evaluationRef`. En mode normal sans activation (`?atlas=1` loopback requis), le registre n'enregistre pas ATLAS et aucune section, action ou interface expérimentale n'est exposée.
- **Politique de crédit formalisée :** `academy/atlas/contract.mjs` associe dans chaque référentiel figé `skillChecks` les contrôles aux compétences, avec portes obligatoires `document-structure`, `css-contradictions`, `safe-content`. `creditedSkills` et `atlasEvidence` ne créditent une compétence que si les portes et tous ses contrôles mappés passent ; un projet partiellement réussi ne crédite que les compétences démontrées, jamais les six automatiquement ; une porte en échec ne crédite rien. Les statuts `none`, `not-yet`, `with-help` et `independent` distinguent absence de pratique, échec, aide et autonomie. Brouillons, aperçus et exécutions ne sont jamais des preuves ; les références historiques inconnues restent visibles non créditées ; la rétention n'est pas revendiquée.
- **Preuves confirmées uniquement :** `storage.mjs` expose `confirmedSnapshot()` ; le passeport durable lit ce dernier document confirmé par IndexedDB et non le document optimiste de l'éditeur. Une tentative issue d'une écriture en échec ou non confirmée n'est jamais créditée et une erreur de stockage affiche `#atlasPassportStorageNotice`. Les sauvegardes natives ATLAS et globales v2 restaurent les faits et les mêmes preuves ; le double import est idempotent ; les conflits conservent la version courante.
- **Libellés Backup clarifiés :** la page Backup distingue les limites historiques v1 (5 000 000 caractères JavaScript par section Finance/Python, 20 000 000 octets UTF-8 globaux, aucune limite UTF-8 par section) des limites strictes v2 (5 000 000 octets UTF-8 par section Finance/Python/ATLAS, fichier final indenté 20 000 000 octets, refus explicite sans troncature avec repli export v1/natifs), sans aucun changement de logique de sauvegarde. Les textes ATLAS indiquent clairement l'inclusion dans la sauvegarde globale v2 et l'exclusion de l'export v1 de compatibilité.
- **Validation :** tests Node `skill-passport.test.mjs`, `storage.test.mjs`, navigateur `test_atlas.py` et `test_global_v2.py` ; suites complètes et CI au SHA final dans `ATLAS-SKILL-PASSPORT-01-REPORT.md`. Aucun nouveau module pédagogique, aucun changement de format, aucun JavaScript apprenant, aucune activation publique, aucun changement mobile/Cloudflare/Personal Alpha/QA6/workflows, 0 € supplémentaire.

## 14. ATLAS MODULE 01 (2026-12-19, branche `academy/atlas-foundation`)

- **Passeport — correction ciblée LOT A :** `#atlasPassport` traite aussi `lastWriteError` (rejet de validation de stockage, même quand `store.error()` reste null et que `pendingRejection` est conservé par le stockage) : aucune tentative refusée n'est créditée et un avertissement `#atlasPassportStorageNotice` « ATLAS write refused by storage validation » explique explicitement son absence. En lecture seule, les preuves confirmées restent visibles mais `#atlasPassportReadOnlyNotice` précise que les nouvelles tentatives de l'onglet ne sont ni enregistrées ni créditées. Les deux cas sont couverts par des tests navigateur permanents.
- **Module 1 — CSS layout & responsive design :** `academy/atlas/content.mjs` (version de contenu 2) ajoute `ATLAS_MODULE_1` (`module1-layout-responsive`) : six activités progressives (`atlas.layout-flex-row`, `atlas.layout-align-distribute`, `atlas.layout-grid-cards`, `atlas.layout-fluid-panel`, `atlas.layout-media-query`, `atlas.layout-mobile-first`) et le mini-projet `atlas.storefront-collection` (page collection e-commerce fictive Harbor & Pine, mobile-first, navigation accessible, trois cartes produit). Chaque item fournit explication, exemple guidé, tâches, exercice avec aperçu, trois indices, solution de référence, contrôles déterministes et compétences versionnées.
- **Moteur sûr et prévisualisation responsive :** `academy/atlas/css.mjs` ajoute un sous-ensemble borné Flex/Grid/alignement/dimensions et `@media` limité à une condition unique `min-width`/`max-width` en `px`/`rem`/`em` ; `checks.mjs` évalue les déclarations aux points de référence 375 px et 900 px (harmonisés avec les aperçus en Revue 01) sans prétendre valider le layout complet, et refuse explicitement conditions composées/imbriquées, `prefers-*`, `repeat()`, `minmax()`, `calc()`, `min()`/`max()`/`clamp()`, raccourcis `flex`/`grid`, `position`, `float` et valeurs invalides. L'interface `ui.mjs` affiche concept/exemple guidé et propose les largeurs d'aperçu `Mobile 375px`, `Desktop 900px`, `Fit panel` ; `sandbox=""`, la CSP interne et l'absence de JavaScript apprenant restent inchangés.
- **Compétences et rétention :** six nouvelles compétences Module 1 versionnées (`web.flexbox-layout.apply`, `web.flex-alignment.apply`, `web.grid-layout.apply`, `web.relative-sizing.apply`, `web.media-queries.apply`, `web.mobile-first-layout.apply`) mappées dans `curriculum/atlas.json` et sept référentiels `@1` ajoutés en append-only ; historique Module 0 intact. La rétention reste non revendiquée.
- **Validation et contraintes :** tests `module01.test.mjs`, `skill-passport.test.mjs`, `storage.test.mjs`, `test_atlas.py` (dont rendu calculé réel 375/900 px sur Chromium/Firefox/WebKit), `test_global_v2.py`, `test_backup.py`, suites Node, standalone et CI au SHA final dans `ATLAS-MODULE-01-REPORT.md`. Aucun changement de format de sauvegarde, aucun nouveau module hors première tranche, aucune activation publique, aucun changement mobile/Cloudflare/Personal Alpha/QA6/workflows, 0 € supplémentaire.

## 15. ATLAS MODULE 01 REVIEW 01 (2026-12-19, branche `academy/atlas-foundation`)

- **AT-M1-001 — faux positifs de grilles :** sur `atlas.storefront-collection`, `grid-template-columns: 0px 0px 0px` et `1000px 1000px 1000px` obtenaient 20/20 et 12 compétences. `gridTrackCount()` dans `academy/atlas/checks.mjs` reçoit désormais la largeur de référence et la gouttière : il refuse les tracks nuls (`0`, `0px`, `0fr`, `0%`, etc.) et les largeurs définies estimables (`px`, `rem`/`em` à 16 px, `pt`, `%`/`vw`) dont la somme avec les gouttières horizontales dépasse la largeur du viewport. Les alternatives fixes ou en pourcentage qui tiennent dans le viewport restent acceptées (`200px 1fr 200px`, `200px 200px 200px`, `10rem 1fr 10rem`, `30% 1fr 30%`, `80px 80px 80px`) ; `fr`, `auto`/`min-content`/`max-content`, `ch` et `vh` sont comptés sans être mesurés (pas de moteur de layout, plafonds de conteneur et largeurs de glyphes non simulés). Les variantes zéro/1000px échouent `storefront-grid` et `storefront-mobile-first` (18/20) : `web.grid-layout.apply` et `web.mobile-first-layout.apply` ne sont pas créditées ; les autres compétences démontrées gardent leur crédit partiel. Les activités `atlas.layout-grid-cards` et `atlas.layout-mobile-first` refusent aussi ces tracks.
- **AT-M1-002 — concordance viewports/aperçus :** `ATLAS_STATIC_VIEWPORTS` devient la source commune `{ mobile: 375, desktop: 900 }` (au lieu de 320/1280) pour les contrôles, les libellés/boutons d'aperçu (`ui.mjs`) et les largeurs CSS des iframes. `academy.css` retire les bordures horizontales des iframes à largeur fixe (border-box global) afin que leur largeur de contenu réelle et `window.innerWidth` soient exactement 375 px et 900 px. Les breakpoints `min-width` valides vont de 40rem (640 px) jusqu'à la référence desktop 900 px inclus : `64rem` (1024 px) et les séquences `850px`/`1100px` échouent à 900 px, tandis que `48rem` et `50rem` restent valides. Les consignes (`content.mjs`) et `#atlasPreviewWidthStatus` indiquent que seuls ces deux points de référence sont contrôlés et qu'aucune largeur intermédiaire n'est certifiée.
- **Validation :** tests permanents `academy/atlas/module01-review01.test.mjs` (3 tests, dont preuves avant/après) et `test_atlas.py::test_atlas_module1_review01_viewport_alignment_grid_limits_and_credit` (largeurs réelles 375/900 exactes, styles calculés, variantes refusées, crédit partiel honnête sur 3 moteurs) ; suites Node et navigateur, standalone, audits et CI au SHA final dans `ATLAS-MODULE-01-REVIEW-01-REPORT.md` et `ATLAS-MODULE-01-REVIEW-01-logs/`. Aucun changement de référentiel/version de contenu, format de sauvegarde, CSP/sandbox, activation publique, mobile/Cloudflare/Personal Alpha/QA6/workflows, 0 € supplémentaire.

## 16. ATLAS JS CURRICULUM / REVIEW 01 et JS PERSISTENCE 01 (2026-12-21, branche `academy/atlas-js-integration`)

- **Curriculum Module 2 :** sept activités/projet (`atlas.js-*`, univers Harbor & Pine), double opt-in local `?atlas=1&atlas-js=1`, contrat `atlas-js-curriculum@1`, édition `atlas-js-module2@2`, politique `atlas-js-module2-experimental@2`, référentiels `@2` gelés et `@1` remplacés conservés gelés ; sous-ensemble `atlas-js-sync-subset@1`, Runner et vendor inchangés. À cette étape, aucun crédit durable JavaScript et aucun ajout à `ATLAS_SKILLS`/`ATLAS_WORK_ITEMS`/`ATLAS_EVALUATION_REFERENTIALS` ; depuis **ATLAS JS SKILL PASSPORT 01 (§18)**, l'édition courante `@3` crédite localement les six compétences dans le passeport et `@2`/`@1` restent gelés non crédités.
- **Persistance locale (JS PERSISTENCE 01) :** le laboratoire ATLAS conserve les données Module 2 dans sa base IndexedDB existante `skilltrail-atlas` (document `skilltrail.atlas` **v2**, section `skilltrail.atlas.javascript` **v1**, contrat `atlas-js-persistence@1`) via le même moteur transactionnel/verrou ; l'adaptateur `ATLAS_BACKUP_ADAPTER` déclare `versions: [1, 2]` et `currentVersion: 2`, le natif `skilltrail.atlas.backup` passe à **v2** et la section `atlas` de la globale **v2** accepte v1/v2 (v1 historique migrée en mémoire, `sourceVersion` conservé) avec compteurs `javascript` dans l'inventaire. La globale **v1** reste strictement inchangée et sans ATLAS.
- **Garanties et périmètre :** brouillons ordinaires plafonnés à 40/activité, révisions `check` de preuve et tentatives confirmées conservées séparément après 100 modifications et fusions (JSP-003), tentatives issues du vrai `Run tests` seulement avec champs dérivés recalculés contre les référentiels gelés `@2`/`@1` (JSP-001), assistance cumulée/non rétroactive sans suppression d'événements (JSP-002), assistance non confirmée jamais transformée en preuve autonome (LOT D), sauvegardes additives idempotentes/conflits côté courant, données JS préservées/incluses éditeur désactivé, migration v1 → v2 additive, aucune exécution de code à la lecture/import, aucun changement Finance/Python/HTML-CSS/curriculum JSON/mobile/QA6/workflows/packaging. Détails : `academy/atlas/JS-PERSISTENCE.md`, `JS-CURRICULUM.md`, `STORAGE.md`, `BACKUP.md`, rapports `ATLAS-JS-PERSISTENCE-01-REPORT.md` et `ATLAS-JS-PERSISTENCE-REVIEW-01-REPORT.md`.

## 17. ATLAS JS PERSISTENCE REVIEW 01 (2026-12-21, branche `academy/atlas-js-integration`)

- **JSP-001 (P0) :** validation stricte des tentatives persistées : plan frozen `@2` par graine (scénarios/ID/libellés/checkId/expectedDisplay), compteurs fixes/générés, résultats/portes/contrôles/compétences/statut/outcome recalculés, contrat/édition/politique vérifiés ; référentiels `@1` avec leurs propres métadonnées/comptages ; références inconnues préservées structurellement sans crédit. Sauvegardes natives/globales incohérentes refusées avant écriture.
- **JSP-002 (P1) :** fusion d'événements d'assistance sans suppression ; `hintsUsed` = indices distincts, événements historiques réels référencés distincts, `solutionConsultations` plafonné à 99 alors que les événements solution réels peuvent dépasser 99 ; qualification `with-help`.
- **JSP-003 (P1) :** rétention séparée brouillons ordinaires (40) / révisions de preuve des tentatives ; aucune suppression silencieuse par autosave ou fusion ; refus explicite aux plafonds globaux avec export/archivage.
- **LOT D :** assistance non confirmée en mémoire + `sessionStorage` + secours `localStorage` conditionnel ; refus d'une tentative non confirmée ; reprise sécurisée ; limites documentées si tous stockages indisponibles + rechargement manuel.
- **Validation et livraison :** tests Node/navigateur 3 moteurs, reproduction avant/après, CI exacte, PR #54 brouillon ; rapport `ATLAS-JS-PERSISTENCE-REVIEW-01-REPORT.md`, patch/SHA-256 et logs `ATLAS-JS-PERSISTENCE-REVIEW-01-logs/`.

## 18. ATLAS JS SKILL PASSPORT 01 — crédit local durable Module 2 (2026-12-23, branche `academy/atlas-js-skill-passport`)

- **Portée :** six compétences JavaScript et mini-projet `atlas.js-order-engine` reçoivent un crédit local durable dans le Skill passport via l'édition `atlas-js-module2@3` / politique `atlas-js-module2-durable@3` et sept référentiels `atlas:atlas.js-*@3` (`durableCredit: true`). Les sept `@2` et sept `@1` restent gelés (`durableCredit: false`) et ne créditent jamais rétroactivement. Aucun changement de format de stockage ou de sauvegarde, aucun changement CSP/sandbox/Runner/sous-ensemble, aucune activation publique, aucun changement mobile/Cloudflare/Personal Alpha/packaging/workflow, 0 € supplémentaire.
- **Preuves et passeport :** `contract.mjs` projette les tentatives `@3` confirmées, portes et contrôles mappés réussis, révision `check` et assistance cohérentes ; un projet partiel ne crédite que les compétences démontrées ; une consultation de solution rend `with-help`; timeout/Stop/erreur technique/exécution libre/pilote/tentative non confirmée ne créditent rien. `atlasEvidence` expose 18 compétences (`ATLAS_SKILLS`), les résultats de projet dont le moteur de commande, l'historique expérimental `@1`/`@2` non crédité et la rétention non évaluée. Le passeport reste lisible Runner indisponible sans proposer de reprise inaccessible ; il ne présente jamais le crédit comme une certification professionnelle.
- **Curriculaire :** `curriculum/atlas.json` contient 12 concepts et 3 projets ; `javascript-fundamentals` et `atlas-js-order-engine` sont pratiqués, `javascript-dom` (DOM/événements/applications interactives) reste `practice-planned` ; les identifiants mobiles réels existants (`js-start-1` à `js-start-6`, `web-js-2`, etc.) sont réutilisés sans modification mobile. `ATLAS_WORK_ITEMS` (14) et `ATLAS_EVALUATION_REFERENTIALS` (14) restent inchangés.
- **Tests et documentation :** Node `academy/atlas/atlas-js-skill-passport.test.mjs`, suites Atlas/globales/sauvegardes mises à jour ; navigateur `test_atlas.py` (18 compétences), `test_atlas_js.py` (crédit durable, projet partiel, historique `@1`/`@2` non crédité, preuves visibles Runner indisponible, sauvegardes/restauration/idempotence), `test_global_v2.py` et régressions ciblées sur Chromium/Firefox/WebKit ; documentation `academy/atlas/JS-CURRICULUM.md`, `JS-PERSISTENCE.md`, `STORAGE.md`, `ATLAS-CURRICULUM.md`, `ATLAS-ARCHITECTURE.md`, `ATLAS-JS-SKILL-PASSPORT-01-REPORT.md`.

## 19. ATLAS JS DOM PERSISTENCE 01 — Module 3 persisté localement, expérimental et non crédité (2026-12-23, branche `academy/atlas-js-dom`)

- **Portée :** la section `skilltrail.atlas.javascript` passe au schéma **v2** (`atlas-js-persistence@2`) avec la sous-section isolée `module3` (`schema: "skilltrail.atlas.javascript.module3"`, version `1`) et `preferences.lastScope`. Les sept items Module 3 (`atlas-js-module3@3`, politique `atlas-js-module3-experimental@3`, sept référentiels `atlas:atlas.js-dom-*@3` `persisted:true`, `durableCredit:false` ; `@2`/`@1` gelés, 21 entrées) persistent brouillons, révisions (40 ordinaires/activité max, preuves `check` protégées), tentatives évaluées du vrai `Run tests`, résultats individuels, indices/solutions cumulés non rétroactifs et dernière activité par portée. `Run` libre, contrôles manuels Remove/Reset et pilotes ne créent aucune tentative ; une tentative sauvegardée/importée est validée contre le plan canonique gelé de sa graine (`@3`/`@2`, compteurs/contrôles `@1`), toute mutation refusée avant écriture. Isolation stricte Module 2 ↔ Module 3/pilote (brouillons/révisions/tentatives/sauvegardes), restauration des brouillons/contextes au rechargement/navigation.
- **Sauvegardes et passeport :** natif ATLAS v2 et global v2 inchangés en version d'enveloppe ; `javascript.module3` et `inventory.atlas.counts.javascript.module3` inclus, restauration profil vierge, double import idempotent, conflits côté courant, sauvegarde Module 2 seule n'efface jamais `module3`, refus des sauvegardes incohérentes/mutées avant écriture ; migration JS v1 → v2 additive en mémoire, rollback documenté (un ancien code refuse le schéma JS v2 sans l'écraser). Aucun crédit durable Module 3 : `creditedSkills` ignore `module3` ; `atlasEvidence` expose ces tentatives uniquement en historique expérimental non crédité (`module:"module3"`, `durable:false`, `experimental:true`), 18 compétences et crédit Module 2 `@3` inchangés.
- **Preuves :** Node `academy/atlas/js-dom-persistence.test.mjs`, `storage.test.mjs` (`JSPERSIST DOM storage`), `global-backup-v2.test.mjs` (`DOM PERSIST global v2`), suites complètes ; navigateur `test_atlas_js.py` (`test_dom_persistence_01_native_and_global_backup_restore_revisions_conflicts_and_refusal`, DOM-001, LOT D, Module 3), `test_atlas.py`, `test_global_v2.py` ; documentation `academy/atlas/JS-DOM-CURRICULUM.md`, `JS-PERSISTENCE.md` §7, `STORAGE.md`, `JS-CURRICULUM.md`, `ATLAS-CURRICULUM.md`, `ATLAS-ARCHITECTURE.md` §20, `academy/BACKUP.md` ; rapport `ATLAS-JS-DOM-PERSISTENCE-01-REPORT.md`, logs et patch. Aucun changement Runner/protocole/CSP/sandbox/sous-ensemble JS/dépendances/mobile/workflows/packaging/Cloudflare/QA7/Personal Alpha, aucun merge/tag/déploiement, 0 € supplémentaire.


## 20. QA13 LOAD ON DEMAND - chargement des laboratoires à l'ouverture (2026-12-28, branche `academy/qa13-load-on-demand`)

- **Premier chargement allégé :** le shell n'importe plus statiquement les laboratoires Python et ATLAS, ni `global-backup.mjs`. Il garde des catalogues compacts générés depuis le contenu publié (`python/content/catalog.mjs`, `python/reference-catalog.mjs`, `atlas/catalog.mjs`, `atlas/web-notes-catalog.mjs`, `atlas/web-note-titles.mjs`) et des résumés légers (`python/summary.mjs`, `atlas/summary.mjs`) pour Today, le passeport, la recherche, les sauvegardes et les liens directs. Les UI et contenus lourds sont chargés par `import()` à l'ouverture du laboratoire, de la Bibliothèque ou de l'action qui en a besoin.
- **Erreurs et reprise :** un fichier manquant affiche un message explicite et un bouton `Try again` (laboratoires, Bibliothèque, recherche, sauvegarde globale) sans toucher aux données enregistrées ; un nouvel essai recharge le module avec un cache-busting de tentative.
- **Limite assumée :** le workspace Finance et ses contenus restent dans le shell (leçon, stockage et preuves partagés par Today, la recherche, le passeport et la sauvegarde globale) ; leur extraction complète demanderait une refonte hors périmètre. La cible de réduction de moitié des octets compressés de l'accueil est néanmoins atteinte par le chargement à la demande de Python, d'ATLAS et de la sauvegarde globale.
- **Preuves :** catalogue de synchronisation `atlas/lazy-catalogs.test.mjs`, budget de preload `tools/preload.test.mjs`, tests navigateur `tests/browser/test_load_on_demand.py` et mesures avant/après sur Chromium, Firefox et WebKit.
- **Ligne Python de Learn :** le runtime Python commence à se charger dès que la liste des laboratoires de Learn est affichée ; la ligne `Python Workspace` reste un état occupé non cliquable (`data-loading-lab="python"`, sans `data-action`) tant qu'il n'est pas prêt, puis ouvre le workspace complet de façon synchrone. Si ce préchargement échoue, la ligne redevient cliquable et mène à la page d'erreur et à `Try again` existants. Test dédié : `tests/browser/test_qa13_final_fix.py::test_learn_python_lab_row_waits_until_runtime_ready`.
- **Reprise des laboratoires sans perte ni navigation tardive (QA13-RETRY-01/02) :** le rechargement de secours après échec d'une dépendance statique vérifie d'abord le travail non confirmé (saisies Finance/tableur, brouillons de mission, imports en attente, écritures Python/ATLAS non confirmées) et n'écrit l'intention de reprise qu'après lecture vérifiée ; sinon il reste sur le document, explique pourquoi et propose « Return to my work » sans soumission ni perte. Les callbacks de reprise et d'action initiale sont liés à une époque de navigation et à la dernière demande : un départ, un retour sur la même page ou une demande plus récente les rend inactifs sans empêcher le chargement technique. Tests : `tests/browser/test_atlas_qa13_retry_review_02.py` (Chromium, Firefox, WebKit).
