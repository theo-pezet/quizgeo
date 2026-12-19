# ATLAS — Architecture des fondations (ATLAS FOUNDATION 01 + REVUE 01)

**Date :** 2026-12-18
**Branche :** `academy/atlas-foundation`, créée depuis la source QA6 exacte `e96fda55d79c4b41de68b8067cc2713c630588b5` (`academy/checkpoint-qa`) ; revue 01 appliquée au-dessus du candidat `7295d4871975c3c5cfb4038c396b0d70ce6e3638`.
**Statut :** prototype vertical local Module 0, **désactivé par défaut**, activable uniquement en développement local explicite (`?atlas=1` sur loopback), **non déployé**, aucune fusion, aucun tag, aucun changement Cloudflare/mobile/workflow/packaging.
**Périmètre de cette mission :** fondations ATLAS (architecture, cartographie, prototype HTML/CSS sûr, contrat de stockage proposé, tests) et corrections de la revue 01 (moteur pédagogique, contrat de preuves, porte d'activation locale, tests négatifs). L'intégralité du laboratoire, JavaScript apprenant, NEURAL et l'activation publique restent hors périmètre.

## 1. Principes et intégration par le registre commun

ATLAS est le futur laboratoire de développement web. L'application mobile enseigne les concepts ; Academy permet de les appliquer en construisant réellement des pages, en lisant et corrigeant son code, avec des contrôles déterministes et des projets professionnels.

L'intégration suit le contrat existant `academy/labs.mjs` (CP-012 / D-009 / D-012), sans branche spécifique dans le shell :

- `academy/labs-atlas.mjs` : descripteur `defineLab` `id: "atlas"`, `name: "ATLAS"`, `icon: "code"`, `status: "available"`, `homePage: "atlas"`, pages `atlas` / `atlas:*`, actions `atlas-*`, `content` (module, activités, projet, 6 compétences), `ui` (render, click, input, keydown, passport, crumb, describeSessionSlot), `progress`.
- `academy/atlas/activation.mjs` + `academy/academy.mjs` : **porte d'activation locale explicite**. En mode normal/hébergé, ATLAS n'est pas enregistré, `web-development` reste une entrée planifiée « Web Development », et aucune page, action, preuve ou section de passeport ATLAS n'existe (navigation directe ou action détournée comprises). Le prototype n'est enregistré que sur une origine locale `http(s)` loopback (`localhost`, `127.0.0.1`, `::1`) avec l'opt-in explicite `?atlas=1` ; dans ce cas seulement, `createAtlasLabDefinition({ atlasUI })` remplace l'entrée planifiée `web-development`. Cette porte est un mécanisme produit anti-exposition accidentelle, **pas une frontière d'authentification ni de sécurité** : le contrôle d'accès/déploiement réel reste côté packaging/hébergement. `academy/academy.mjs` ne contient aucune règle métier ATLAS.
- `academy/atlas/ui.mjs` : interface Module 0 (accueil, éditeur HTML/CSS, aperçu sûr, indices, évaluation). Tout l'état de travail reste **en mémoire de l'onglet** ; aucun `localStorage`, `IndexedDB`, cookie ou appel réseau n'est utilisé par le prototype.
- `academy/labs-atlas.mjs` **ne déclare aucun adaptateur `backup` actif** : `registry.backupAdapters()` reste `finance` + `python`. ATLAS ne participe ni à la sauvegarde globale v1 ni au passeport durable tant que son contrat de récupération n'est pas approuvé et testé. L'onglet Backup ne liste donc pas ATLAS et l'interface le dit explicitement.

Aucune modification du noyau du shell, des moteurs Finance/Python, des formats de sauvegarde globaux v1, des workflows ou du packaging n'est nécessaire pour enregistrer ATLAS.

## 2. Modules, activités et compétences

- **Module 0 — HTML and CSS foundations** (`module0-foundations`) : six activités progressives et un mini-projet professionnel (`atlas.company-page`, Harbor & Pine, entreprise fictive).
- **Compétences Module 0** (format commun `domaine.concept.facette`) :
  - `web.html-structure.apply`
  - `web.html-headings.apply`
  - `web.html-sections-links.apply`
  - `web.html-accessibility.apply`
  - `web.css-selectors.apply`
  - `web.css-box-model.apply`
- **Roadmap fonctionnelle (documentée dans `ATLAS-CURRICULUM.md` et `curriculum/atlas.json`)** : HTML sémantique/accessibilité, CSS/box model/typographie, Flexbox/Grid/responsive, JavaScript/DOM, formulaires/validation, applications web interactives, performance/sécurité/qualité, projets professionnels. Les compétences futures sont nommées dans la carte mais ne sont ni revendiquées comme preuves ni pratiquées dans ce prototype.
- **Évaluation déterministe** : `academy/atlas/evaluate.mjs` et `checks.mjs` inspectent l'arbre HTML parsé et les déclarations CSS validées, avec un sous-ensemble statique de sélecteurs/cascade (correspondance sélecteur ↔ éléments réels, spécificité complète, propriétés de boîte). Revue 01 : deux contrôles communs (`document-structure`, `css-contradictions`) s'ajoutent à chaque élément ; les contrôles exigent un vrai `<body>`/contenu visible et refusent les contradictions effectives (`display: none` sur du contenu attendu). Totaux actuels, contrôle `safe-content` inclus : 9 / 7 / 7 / 8 / 7 / 7 pour les six activités et 16 pour le projet. Aucun score de beauté visuelle, aucune note de recommandation subjective, aucun modèle génératif. Chaque contrôle renvoie un identifiant stable, un libellé et un message de diagnostic.
- **Aide et réussite indépendante** : trois indices progressifs par activité. La politique proposée `atlas@1` (`atlas/contract.mjs`) enregistre les événements `hint` ; une tentative réussie sans indice vaut `independent` (`Solved on your own`), avec au moins un indice `with-help` (`Solved with guidance`), sinon `not-yet`. Ouvrir un indice après un contrôle réussi ne réécrit pas la tentative passée ; le contrôle suivant est marqué avec aide.

## 3. Responsabilités et frontières

| Composant | Responsabilité | Ne fait pas |
|---|---|---|
| Éditeur (`atlas/ui.mjs`, `#atlasHtml` / `#atlasCss`) | saisie clavier accessible, libellés `<label for>`, raccourci Ctrl/Cmd+Enter, état de brouillon en mémoire, invalidation du résultat affiché après édition | aucun accès stockage/navigateur, aucun chargement de code distant, pas de DOM apprenant dans le DOM principal |
| Parseur HTML (`atlas/html.mjs`) | tokenisation/tree builder déterministe, lecture de structure (doctype, lang, landmarks, titres, liens, listes), reconstruction d'un sous-ensemble allowlisté | n'utilise pas `DOMParser`/`innerHTML` du shell, ne conserve pas le texte brut de `script`/`style`/médias |
| Parseur CSS (`atlas/css.mjs`) | analyse des règles/déclarations, sélecteurs et propriétés allowlistés, validation **par propriété** (couleurs nommées/hex/fonctions sûres, familles de polices, longueurs, bordures, display, flex/grid simples), sérialisation canonique | refuse `@import`, `@font-face`, `url()`, `expression()`, `javascript:`, `behavior`, échappements, propriétés inconnues et valeurs invalides (ex. `not-a-real-colour`, `font-family: 20px`) |
| Moteur d'évaluation (`atlas/checks.mjs`, `evaluate.mjs`) | contrôles structurels et CSS déterministes, sous-ensemble statique de correspondance de sélecteurs et de cascade (spécificité complète), détection des contradictions qui masquent le contenu attendu, diagnostics, classe de sécurité | ne juge pas l'esthétique, n'exécute rien, aucun réseau, n'est pas un moteur de rendu ni un calcul complet d'héritage/layout/polices |
| Rendu (`atlas/render.mjs`, iframe `#atlasPreview`) | sérialise HTML/CSS sanitisés dans un `srcdoc` auto-suffisant avec CSP interne stricte, affiché dans une iframe `sandbox=""` | aucun script, aucune ressource externe, aucun formulaire actif, aucun rendu HTML non fiable dans le DOM principal |
| Contrat de données (`atlas/contract.mjs`) | schéma natif proposé, référentiels versionnés figés append-only, validation des dates réelles, cohérence activité/version/preuves/aide/chronologie, détection doublons/orphelins, préservation des références historiques inconnues sans créditer de compétence, export/validation/fusion/aperçu des conflits | non branché au stockage navigateur ni au Backup global dans cette mission ; preuves locales en JSON non signé, jamais présentées comme infalsifiables |
| Activation (`atlas/activation.mjs`, `academy.mjs`) | porte produit locale explicite, désactivée par défaut ; en mode normal/hébergé, `web-development` reste planifié et rien d'ATLAS n'est routé | pas une frontière d'authentification/sécurité ; contrôle d'accès réel côté hébergement/packaging |
| Registre (`labs-atlas.mjs`, `labs.mjs`) | descripteur, routage pages/actions, progression pure, contribution passeport | aucun moteur de stockage ou de rendu imposé |

## 4. Isolation du code apprenant et options comparées

Le code apprenant est non fiable par défaut. Pour cette première tranche (HTML/CSS seulement), l'isolation recommandée est :

1. **Parseurs et sérialiseurs allowlistés maison** (`html.mjs`, `css.mjs`) : tout contenu hors allowlist est supprimé et signalé ; seuls des fragments reconstruits et échappés sont produits.
2. **Iframe `sandbox=""`** (sandbox vide : pas de `allow-scripts`, `allow-same-origin`, `allow-forms`, `allow-popups`, `allow-top-navigation`, `allow-downloads`, `allow-modals`) avec `srcdoc` et `referrerpolicy="no-referrer"`. L'origine est opaque : ni stockage, ni cookies, ni DOM parent.
3. **CSP interne** au document `srcdoc` : `default-src 'none'; script-src 'none'; style-src 'unsafe-inline'; img-src 'none'; font-src 'none'; media-src 'none'; object-src 'none'; connect-src 'none'; frame-src 'none'; form-action 'none'; base-uri 'none'`. La CSP Academy existante (`frame-src` limité au Runner, `script-src 'self'`, etc.) reste inchangée ; le chargement local d'une iframe `srcdoc` sous cette CSP a été vérifié.
4. **Défense en profondeur** : même si un parseur laissait passer un attribut, le sandbox/CSP interne bloquerait script, réseau, formulaire, navigation et accès parent. Les tests négatifs couvrent les deux couches.

### Options d'isolation évaluées

| Option | Coût / infrastructure | Isolation | Verdict |
|---|---|---|---|
| `innerHTML` ou iframe non sandboxée dans l'origine Academy | 0 € | aucune : XSS, vol de `localStorage`/IndexedDB Finance/Python, réseau, formulaires, évasion du DOM principal | **Refusée** — viole les exigences de sécurité et l'esprit CP-009 |
| Shadow DOM / `DOMParser` seul | 0 € | pas une frontière de sécurité : accès au DOM parent, requêtes réseau, styles et attributs actifs restent possibles | **Refusée** — utile pour l'isolation stylistique, pas pour du contenu hostile |
| Runner Python (Pyodide) comme moteur de rendu | déjà déployé | mauvaise frontière : le Runner ne rend pas HTML/CSS, CSP et protocole conçus pour Python ; exécuter du HTML/CSS dans un moteur Python n'a pas de sens et la mission l'interdit | **Refusée** |
| Nouvelle origine statique dédiée (Worker Cloudflare statique séparé) + iframe sandbox | 0 € possible mais ajoute un Worker, un domaine/une configuration Access et une décision de déploiement | forte : origine distincte + CSP + sandbox | **Non nécessaire aujourd'hui**, et interdite par les contraintes de cette mission (aucun changement Cloudflare/Access/Workers). À réévaluer pour un futur module JavaScript exécutable |
| Iframe `sandbox=""` + `srcdoc` + sanitizer allowlisté + CSP interne | 0 €, aucun changement d'infrastructure | forte pour HTML/CSS inerte : origine opaque, aucun script/network/storage/formulaire, sanitizer testé en profondeur | **Recommandée et implémentée** pour Module 0 |
| Backend/serveur de rendu, navigateur headless distant, service payant | > 0 € ou backend | dépend de l'infrastructure | **Refusée** — 0 €, aucun backend distant, aucune dépendance externe |

### Limites assumées de l'option recommandée

- Le prototype accepte un **sous-ensemble volontairement limité** de HTML/CSS : balises sémantiques et de texte, liens internes `#fragment`, attributs `id`, `class`, `lang`, `dir`, `title`, `role`, `aria-label`, `aria-labelledby`, `aria-describedby` ; propriétés CSS sûres (couleurs, typographie, marges/paddings/bordures, dimensions, flex/grid simples, etc.). Les images, SVG, iframes, médias, formulaires, scripts, styles inline et attributs événementiels sont retirés.
- La beauté visuelle d'une page n'est pas notée ; seuls des contrôles de structure et de déclarations CSS sont automatiques.
- Le sanitizer est un garde-fou applicatif allowlisté, pas une certification cryptographique ni un moteur de navigateur généraliste.
- `srcdoc` + sandbox convient à du HTML/CSS inerte. Pour exécuter du JavaScript apprenant dans un futur module, il faudra une décision dédiée (origine distincte ou sandbox `allow-scripts` avec CSP/protocole et évaluation des fuites temporelles/stockage) ; ce n'est pas fait ici.
- La CSP interne est dans un `<meta http-equiv>` (pas d'en-tête de réponse propre à une iframe `srcdoc`) ; la CSP parente reste en place et le sandbox est la barrière principale.
- **Limites honnêtes du moteur statique (revue 01 + final gate 01) :** le parseur HTML est un scanner/tree builder allowlisté, pas un analyseur HTML5 complet (pas de réparation de contenu implicite ni de gestion de tous les modes d'insertion) ; le moteur CSS statique ne calcule ni le layout, ni la disponibilité réelle des polices, ni les media queries (refusées), et ne matche pas les pseudo-classes dynamiques (`:hover`, `:focus`). La spécificité est calculée sur tout le sélecteur supporté et la cascade gère l'ordre source, l'ordre des déclarations au sein d'une règle, les propriétés répétées (dernière gagnante) et les shorthands/longhands de boîte/bordure ; l'héritage n'est modélisé que pour les deux propriétés de visibilité vérifiées (`font-size` et `color`, y compris les représentations entièrement transparentes) et non pour un calcul typographique complet. Les vérifications portent sur un sous-ensemble pédagogique explicite, pas sur une équivalence pixel-perfect avec le navigateur. Les alternatives HTML/CSS valides dans ce sous-ensemble sont testées et acceptées ; les valeurs invalides, sélecteurs sans cible, contradictions effectives et contournements sont refusés.

## 5. Limites de ressources

Constantes dans `academy/atlas/limits.mjs` :

| Limite | Valeur | Effet |
|---|---:|---|
| HTML | 20 000 caractères | troncature signalée, échec du contrôle de sécurité, aucun attribut/texte au-delà |
| CSS | 20 000 caractères | troncature signalée, échec du contrôle de sécurité |
| Nœuds HTML | 400 | arrêt de l'ajout de nœuds, diagnostic de limite |
| Attributs par balise | 20 | attributs excédentaires ignorés et signalés |
| Longueur attribut / valeur CSS / sélecteur | 200 caractères | valeur refusée/ignorée et signalée |
| Règles CSS | 100 | règles excédentaires refusées et signalées |
| Déclarations par règle | 20 | déclarations excédentaires refusées et signalées |
| Jetons de classe | 8 | attribut `class` refusé au-delà |
| Indices par activité | 3 | bouton masqué après le troisième indice |
| Taille des preuves de session | 5 000 tentatives / 5 000 événements d'aide / 100 brouillons (contrat proposé) | validation stricte du schéma |

Aucun service payant, aucune ressource distante, aucune dépendance ajoutée.

## 6. Stockage et sauvegardes futurs (proposition, non activée)

Le prototype utilise des données synthétiques temporaires en mémoire (`attempts`, `helpEvents`, `drafts`) et l'annonce explicitement. **Aucune sauvegarde durable n'est revendiquée et ATLAS ne participe pas au Backup global v1.**

Contrat natif proposé et testé en fonctions pures dans `academy/atlas/contract.mjs` :

- Schéma natif : `{ schema: "skilltrail.atlas", version: 1, attempts: [], helpEvents: [], drafts: {} }` ; sauvegarde native `{ format: "skilltrail.atlas.backup", version: 1, exportedAt, data }`.
- Référentiels d'évaluation **versionnés, figés et append-only** (`ATLAS_EVALUATION_REFERENTIALS`) : chaque entrée `atlas:<activityId>@<version>` déclare statiquement les ids de contrôles et les compétences qu'elle peut créditer, avec la politique `atlas@1`. Elle n'est jamais reconstruite à partir des objectifs courants : toute évolution future des contrôles/compétences exige une nouvelle version d'activité et une nouvelle entrée ajoutée ; un test de cohérence échoue si le code et la table divergent.
- Identifiants de preuve : référentiel `atlas:<activityId>@<version>` ; tentative identifiée par un id unique ; identifiant de preuve proposé `atlas:<activityId>@<version>:<attemptId>` ; politique `atlas@1` (indépendant seulement si tous les contrôles passent sans indice ; indice → guidance ; échec → not-yet). Une tentative enregistre le résultat **individuel** de chaque contrôle (`{ id, ok }`, liste non vide, sans doublon, complète pour le référentiel), l'`evaluationRef` cohérent avec activité/version, les `helpEventIds` et l'`outcome` cohérent avec ces faits ; `passed` doit égaler la conjonction des contrôles. Les dates doivent être des dates ISO 8601 réelles (calendrier/heure valides, fuseau explicite), pas seulement préfixées. Les événements d'aide référencent une activité/version connue, un indice dans les bornes, et précèdent chronologiquement la tentative ; doublons et références orphelines sont refusés.
- **Préservation historique :** à l'import/validation avec `allowUnknownReferences`, une référence d'activité/version inconnue est conservée structurellement (faits visibles, fusionnable) mais n'est **jamais** créditée de compétences par `creditedSkills` et n'est pas présentée comme une réussite actuelle. Les sauvegardes locales sont du JSON non signé : preuves de pratique, pas certificat ni preuve infalsifiable.
- Brouillons : `drafts[activityId] = { html, css, updatedAt }`, bornés par les limites ; dates réelles validées.
- Conflits et fusion : `previewAtlasMerge` / `mergeAtlasBackup` ajoutent les enregistrements absents par id, ignorent les doublons identiques, conservent la version courante en cas de conflit (tentative, événement d'aide ou brouillon), et sont idempotents. `parseAtlasBackup` valide format/version/date/schéma avant toute lecture.
- Reprise des écritures (à approuver avant implémentation navigateur) : stockage isolé propre à ATLAS (clé/base namespacée, jamais partagée avec Finance/Python), écriture sérialisée, journal minimal sans copie de données pour les imports, statuts séquentiels et reprise idempotente ; le moteur exact (`localStorage` vs `IndexedDB`) reste une décision d'arbitrage.
- **Format global v2 additif étudié (`ATLAS_GLOBAL_V2_PROPOSAL`)** : conserver à l'identique les sections v1 `finance`, `python`, `preferences` et la lecture/export v1 ; ajouter une section `atlas` via l'adaptateur enregistré et généraliser le journal séquentiel lié au SHA-256 du fichier (mêmes statuts `pending`/`running`/`done`/`failed`, sans transaction atomique inter-moteurs). **Non implémenté et non branché** : le format global v1 reste strictement inchangé et testé.
- **Porte d'activation publique :** ATLAS ne doit pas être fusionné/déployé publiquement avant approbation de ce contrat natif + décision v2 + tests de récupération réels ; le descripteur n'expose volontairement pas de `backup` actif aujourd'hui.

## 7. Compatibilité avec Finance et FORGE

- Le registre commun continue de router Finance (`finance`, `workspace`, `l-*`) et Python (`python`, `py-*`) sans changement ; les tests `labs.test.mjs` vérifient l'absence de collision de pages/actions/formulaires/sections de sauvegarde.
- Les moteurs Finance (`localStorage` v3 + legacy) et Python (`IndexedDB` v2 + Runner isolé) ne sont ni fusionnés ni touchés ; le Runner Python n'est jamais utilisé comme moteur de rendu HTML/JS.
- Les formats de sauvegarde Finance/Python/global v1 et les référentiels historiques Finance/Python restent inchangés ; ATLAS n'ajoute aucune preuve aux référentiels existants.
- Le shell partagé (`academy.mjs`, `ui-kit.mjs`, CSS) reçoit uniquement l'enregistrement du descripteur et quelques styles ATLAS préfixés ; les tests de non-régression Finance/FORGE et les tests navigateur existants restent exécutés.

## 8. Décisions nécessitant un arbitrage de la direction technique

1. **Activation publique et porte de sortie** : confirmer que le prototype Module 0 reste local/brouillon jusqu'à validation du contrat de sauvegarde et de la stratégie de déploiement ; confirmer le remplacement public de l'entrée planifiée `Web Development` par ATLAS. La revue 01 a déjà implémenté la désactivation par défaut et l'opt-in local explicite (`?atlas=1` sur loopback) : en mode normal/hébergé, `Web Development` reste planifié et ATLAS est inaccessible ; l'activation publique reste bloquée.
2. **Moteur natif ATLAS** : choisir `localStorage` (petit état) ou `IndexedDB` (historique de brouillons volumineux) et valider le schéma `skilltrail.atlas` v1 / `skilltrail.atlas.backup` v1, les identifiants de preuve et la politique d'aide `atlas@1`.
3. **Format global v2** : approuver plus tard l'extension additive (section `atlas` + journal généralisé) sans modifier v1 ; définir le calendrier de migration/validation.
4. **JavaScript apprenant futur** : choisir l'architecture d'exécution (iframe sandbox avec `allow-scripts` et origine opaque vs nouvelle origine statique dédiée type Worker 0 € + CSP + protocole postMessage), avec politique réseau/stockage/minutage ; ne pas utiliser le Runner Python.
5. **Support des médias et formulaires** : décider si les images doivent être autorisées via des données embarquées contrôlées ou une origine séparée, et comment pratiquer les formulaires sans formulaire actif dans l'iframe principale.
6. **Éditeur** : garder le textarea accessible actuel pour Module 0 ou réutiliser CodeMirror (vendorisé, optionnel) pour les modules suivants ; CP-006 lecteur d'écran restant ouvert.
7. **Validation pédagogique** : revue humaine par Théo/ChatGPT des consignes/hints/solutions anglais Module 0 et de la carte `curriculum/atlas.json` (les liens mobiles sont marqués « to be confirmed by Théo and ChatGPT »).
8. **Aperçu** : conserver la mise à jour explicite (bouton) ou ajouter un debounce après validation de charge sur appareils modestes ; le prototype utilise un bouton explicite.

## 9. REVUE 01 — corrections du moteur, contrat durci et désactivation locale

**Candidat de départ :** `7295d4871975c3c5cfb4038c396b0d70ce6e3638` (fondation 01). Les défauts P0 ci-dessous ont d'abord été reproduits par des tests permanents en échec (`academy/atlas/review01.test.mjs`), puis corrigés ; preuves avant/après, causes racines, limites résiduelles et matrice négative détaillée dans `ATLAS-FOUNDATION-REVIEW-01-REPORT.md` et `ATLAS-FOUNDATION-REVIEW-01-NEGATIVE-TESTS.md`.

1. **Document HTML sans `<body>` (7/7 auparavant) :** le parseur reconstruisait le corps à partir des autres enfants et aucun contrôle ne vérifiait le squelette `<html><head>…</head><body>…</body></html>`. Revue 01 : `lateDoctype`, `documentParts` strict, contrôle commun `document-structure`, exigence de `<body>` réel et de contenu visible ; les solutions officielles et alternatives valides du sous-ensemble passent.
2. **Valeurs CSS invalides (`not-a-real-colour`, `font-family: 20px`, 5/5 auparavant) :** la validation ne vérifiait que la présence de jetons. Revue 01 : validation par propriété (couleurs nommées/hex/rgb/hsl bornées, listes `font-family` valides sans longueur, longueurs/keywords, bordures, display, flex/grid simples) ; les valeurs invalides sont refusées et signalées.
3. **`body { display: none; }` ajouté à une solution (5/5 auparavant) :** les contrôles lisaient des déclarations isolées sans correspondance de sélecteur ni cascade. Revue 01 : moteur statique de correspondance sélecteur ↔ éléments réels, spécificité complète (tous les composés), ordre source, résolution des shorthands/longhands de boîte et bordure, contrôle commun `css-contradictions` refusant `display: none` sur du contenu attendu.
4. **`<script>` dans `<head>` non signalé (7/7 auparavant) :** le sanitizer ignorait le contenu de `<head>` sans l'auditer. Revue 01 : audit de tout le document non rendu (toutes les têtes `<head>`, têtes dupliquées ou imbriquées dans `<body>`, éléments racine/frères hors corps), comptage/retrait avec diagnostic ; le rendu sandboxé reste inchangé (`sandbox=""`, CSP interne stricte, aucun script).
5. **Contrat de preuves durci :** dates réelles, cohérence activité/version/`evaluationRef`, résultats individuels de contrôles non vides/complets/cohérents avec `passed`, événements d'aide cohérents (activité/version/chronologie/bornes), détection doublons/orphelins, référentiels figés append-only, préservation des références historiques inconnues sans crédit de compétence, et rappel explicite que le JSON local n'est pas infalsifiable. Aucun stockage persistant ni changement du format global v1.
6. **Désactivation locale explicite :** ATLAS est désactivé par défaut et sur toute origine non-loopback, même avec `?atlas=1` ; seul un développement local explicite (`?atlas=1` sur `localhost`/`127.0.0.1`/`::1` en `http(s)`) l'enregistre. En mode normal/hébergé, `Web Development` reste planifié et toute page/action/preuve/passeport ATLAS est absent ; ce n'est pas une frontière de sécurité.

## 10. FINAL GATE 01 — cohérence correcteur ↔ aperçu et ressources bornées (2026-12-19)

**Candidat de départ :** `6fc4736243cfcfecad75c0fd39a1375f8b9aecf1` (revue 01). Les défauts B1–B4 ci-dessous ont été reproduits avant correction (4 tests permanents en échec dans `academy/atlas/final-gate01.test.mjs`, 0 réussite) puis corrigés ; preuves dans `ATLAS-FOUNDATION-FINAL-GATE-01-REPORT.md`.

1. **Ordre des déclarations CSS (B1) :** `css.mjs` conserve désormais l'ordre source des déclarations dans chaque règle (`declarationOrder`), déduplique les propriétés répétées en gardant la dernière à sa position réelle, et `sanitizeCss` sérialise dans cet ordre effectif. Le moteur de cascade (`checks.mjs`) utilise un ordre global règle × position de déclaration, si bien que `padding-top: 40px; padding: 0;` (ou `border` puis `border-width: 0`) est annulé dans l'évaluateur comme dans l'aperçu. Les bordures sont résolues par côté (`border`, `border-top/right/bottom/left`, `border-width/style/color` multi-valeurs, valeurs initiales omises du shorthand) avec spécificité complète puis ordre de déclaration ; les alternatives valides (propriétés répétées où la dernière gagne, longhand avant shorthand, surcharge d'un côté restant visible) passent.
2. **Texte invisible par héritage (B2) :** le contrôle `css-contradictions` résout l'héritage de `font-size` et `color` le long des ancêtres pour les nœuds de texte directs ; un `font-size: 0` (toutes unités supportées, y compris `%`) ou une couleur entièrement transparente héritée qui masque du texte attendu échoue. Un texte réaffiché par une taille positive sur sa branche reste accepté.
3. **Transparence (B3) :** `isFullyTransparentColor` reconnaît toutes les représentations valides du sous-ensemble (`transparent`, hex 4/8 chiffres à alpha nul, `rgb/rgba/hsl/hsla` avec alpha `0`/`0%`) ; bordures, couleurs de texte, fonds d'en-tête requis et texte hérité utilisent ce test. Les couleurs opaques ou d'alpha > 0 (nommées, hex, rgb/hsl) restent acceptées ; les syntaxes CSS hors sous-ensemble (ex. séparateurs modernes `rgb(0 0 0 / 0)`) restent explicitement refusées par le validateur.
4. **Contrat partagé évaluateur ↔ aperçu (B4) :** `sanitizeHtml` retourne les attributs allowlistés des wrappers `<html>` et `<body>` (`htmlAttrs`, `bodyAttrs`) et `renderPreviewDocument` les sérialise échappés sur les wrappers réellement rendus. `body class="design"`, `html class="root"`, `id`, `title`, `dir`, `role`, `aria-*`, etc. sont donc identiques dans l'évaluation et dans l'aperçu ; les attributs dangereux/non supportés (style, événements, data-*, classe invalide) restent comptés, refusés par `safe-content` et jamais sérialisés.
5. **Ressources et cache de sélecteurs :** le cache de compilation des sélecteurs est un LRU global borné à **256 entrées** (`ATLAS_SELECTOR_CACHE_LIMIT`, `selectorCacheSize()`), en plus des limites par évaluation (100 règles, 20 déclarations/règle, 200 caractères par sélecteur/valeur, 20 000 caractères CSS). Des évaluations répétées avec des sélecteurs uniques restent déterministes et le cache ne croît pas sans borne.
6. **Course de chargement de l'aperçu (LOT A) :** l'échec CI `test_atlas_preview_reflects_solution_css_in_sandbox[chromium]` provenait du test qui évaluait `getComputedStyle(document.querySelector('.card'))` immédiatement après le clic de re-rendu, avant que le nouveau document `about:srcdoc` de l'iframe ne soit parsé (`querySelector` renvoyait `null`). Reproduction locale : 24/40 évaluations immédiates tombaient sur un document vide/`loading` ; avec attente déterministe de l'élément rendu : 0/40 échec. Les tests navigateur attendent désormais un élément réel du document rendu (`preview_frame`) sans augmenter aucun délai ni affaiblir les assertions.
