# ATLAS — Architecture des fondations (ATLAS FOUNDATION 01)

**Date :** 2026-12-18  
**Branche :** `academy/atlas-foundation`, créée depuis la source QA6 exacte `e96fda55d79c4b41de68b8067cc2713c630588b5` (`academy/checkpoint-qa`).  
**Statut :** prototype vertical local Module 0, **non déployé**, aucune fusion, aucun tag, aucun changement Cloudflare/mobile/workflow/packaging.  
**Périmètre de cette mission :** fondations ATLAS (architecture, cartographie, prototype HTML/CSS sûr, contrat de stockage proposé, tests). L'intégralité du laboratoire, JavaScript apprenant, NEURAL et l'activation publique restent hors périmètre.

## 1. Principes et intégration par le registre commun

ATLAS est le futur laboratoire de développement web. L'application mobile enseigne les concepts ; Academy permet de les appliquer en construisant réellement des pages, en lisant et corrigeant son code, avec des contrôles déterministes et des projets professionnels.

L'intégration suit le contrat existant `academy/labs.mjs` (CP-012 / D-009 / D-012), sans branche spécifique dans le shell :

- `academy/labs-atlas.mjs` : descripteur `defineLab` `id: "atlas"`, `name: "ATLAS"`, `icon: "code"`, `status: "available"`, `homePage: "atlas"`, pages `atlas` / `atlas:*`, actions `atlas-*`, `content` (module, activités, projet, 6 compétences), `ui` (render, click, input, keydown, passport, crumb, describeSessionSlot), `progress`.
- `academy/academy.mjs` enregistre `createAtlasLabDefinition({ atlasUI })` dans `createLabRegistry([...])` et ne contient aucune règle métier ATLAS. L'entrée planifiée `web-development` est remplacée par le laboratoire ATLAS réel ; les autres entrées planifiées restent inchangées.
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
- **Évaluation déterministe** : `academy/atlas/evaluate.mjs` et `checks.mjs` inspectent l'arbre HTML parsé et les déclarations CSS validées. Aucun score de beauté visuelle, aucune note de recommandation subjective, aucun modèle génératif. Chaque contrôle renvoie un identifiant stable, un libellé et un message de diagnostic.
- **Aide et réussite indépendante** : trois indices progressifs par activité. La politique proposée `atlas@1` (`atlas/contract.mjs`) enregistre les événements `hint` ; une tentative réussie sans indice vaut `independent` (`Solved on your own`), avec au moins un indice `with-help` (`Solved with guidance`), sinon `not-yet`. Ouvrir un indice après un contrôle réussi ne réécrit pas la tentative passée ; le contrôle suivant est marqué avec aide.

## 3. Responsabilités et frontières

| Composant | Responsabilité | Ne fait pas |
|---|---|---|
| Éditeur (`atlas/ui.mjs`, `#atlasHtml` / `#atlasCss`) | saisie clavier accessible, libellés `<label for>`, raccourci Ctrl/Cmd+Enter, état de brouillon en mémoire, invalidation du résultat affiché après édition | aucun accès stockage/navigateur, aucun chargement de code distant, pas de DOM apprenant dans le DOM principal |
| Parseur HTML (`atlas/html.mjs`) | tokenisation/tree builder déterministe, lecture de structure (doctype, lang, landmarks, titres, liens, listes), reconstruction d'un sous-ensemble allowlisté | n'utilise pas `DOMParser`/`innerHTML` du shell, ne conserve pas le texte brut de `script`/`style`/médias |
| Parseur CSS (`atlas/css.mjs`) | analyse des règles/déclarations, sélecteurs et propriétés allowlistés, sérialisation canonique | refuse `@import`, `@font-face`, `url()`, `expression()`, `javascript:`, `behavior`, échappements, propriétés/valeurs inconnues |
| Moteur d'évaluation (`atlas/checks.mjs`, `evaluate.mjs`) | contrôles structurels et CSS déterministes, diagnostics, classe de sécurité | ne juge pas l'esthétique, n'exécute rien, aucun réseau |
| Rendu (`atlas/render.mjs`, iframe `#atlasPreview`) | sérialise HTML/CSS sanitisés dans un `srcdoc` auto-suffisant avec CSP interne stricte, affiché dans une iframe `sandbox=""` | aucun script, aucune ressource externe, aucun formulaire actif, aucun rendu HTML non fiable dans le DOM principal |
| Contrat de données (`atlas/contract.mjs`) | schéma natif proposé, identifiants de preuve, politique d'aide, export/validation/fusion/aperçu des conflits | non branché au stockage navigateur ni au Backup global dans cette mission |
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
- Identifiants de preuve : référentiel `atlas:<activityId>@<version>` ; tentative identifiée par un id unique ; identifiant de preuve proposé `atlas:<activityId>@<version>:<attemptId>` ; politique `atlas@1` (indépendant seulement si tous les contrôles passent sans indice ; indice → guidance ; échec → not-yet). Une tentative enregistre les ids des contrôles, les `helpEventIds` et l'`outcome` cohérent avec ces faits ; une tentative dont l'outcome contredit les faits est refusée par `validateAtlasState`.
- Brouillons : `drafts[activityId] = { html, css, updatedAt }`, bornés par les limites.
- Conflits et fusion : `previewAtlasMerge` / `mergeAtlasBackup` ajoutent les enregistrements absents par id, ignorent les doublons identiques, conservent la version courante en cas de conflit (tentative, événement d'aide ou brouillon), et sont idempotents. `validateAtlasBackup` valide format/version/date/schéma avant toute lecture.
- Reprise des écritures (à approuver avant implémentation navigateur) : stockage isolé propre à ATLAS (clé/base namespacée, jamais partagée avec Finance/Python), écriture sérialisée, journal minimal sans copie de données pour les imports, statuts séquentiels et reprise idempotente ; le moteur exact (`localStorage` vs `IndexedDB`) reste une décision d'arbitrage.
- **Format global v2 additif étudié (`ATLAS_GLOBAL_V2_PROPOSAL`)** : conserver à l'identique les sections v1 `finance`, `python`, `preferences` et la lecture/export v1 ; ajouter une section `atlas` via l'adaptateur enregistré et généraliser le journal séquentiel lié au SHA-256 du fichier (mêmes statuts `pending`/`running`/`done`/`failed`, sans transaction atomique inter-moteurs). **Non implémenté et non branché** : le format global v1 reste strictement inchangé et testé.
- **Porte d'activation publique :** ATLAS ne doit pas être fusionné/déployé publiquement avant approbation de ce contrat natif + décision v2 + tests de récupération réels ; le descripteur n'expose volontairement pas de `backup` actif aujourd'hui.

## 7. Compatibilité avec Finance et FORGE

- Le registre commun continue de router Finance (`finance`, `workspace`, `l-*`) et Python (`python`, `py-*`) sans changement ; les tests `labs.test.mjs` vérifient l'absence de collision de pages/actions/formulaires/sections de sauvegarde.
- Les moteurs Finance (`localStorage` v3 + legacy) et Python (`IndexedDB` v2 + Runner isolé) ne sont ni fusionnés ni touchés ; le Runner Python n'est jamais utilisé comme moteur de rendu HTML/JS.
- Les formats de sauvegarde Finance/Python/global v1 et les référentiels historiques Finance/Python restent inchangés ; ATLAS n'ajoute aucune preuve aux référentiels existants.
- Le shell partagé (`academy.mjs`, `ui-kit.mjs`, CSS) reçoit uniquement l'enregistrement du descripteur et quelques styles ATLAS préfixés ; les tests de non-régression Finance/FORGE et les tests navigateur existants restent exécutés.

## 8. Décisions nécessitant un arbitrage de la direction technique

1. **Activation publique et porte de sortie** : confirmer que le prototype Module 0 reste local/brouillon jusqu'à validation du contrat de sauvegarde et de la stratégie de déploiement ; confirmer le remplacement public de l'entrée planifiée `Web Development` par ATLAS.
2. **Moteur natif ATLAS** : choisir `localStorage` (petit état) ou `IndexedDB` (historique de brouillons volumineux) et valider le schéma `skilltrail.atlas` v1 / `skilltrail.atlas.backup` v1, les identifiants de preuve et la politique d'aide `atlas@1`.
3. **Format global v2** : approuver plus tard l'extension additive (section `atlas` + journal généralisé) sans modifier v1 ; définir le calendrier de migration/validation.
4. **JavaScript apprenant futur** : choisir l'architecture d'exécution (iframe sandbox avec `allow-scripts` et origine opaque vs nouvelle origine statique dédiée type Worker 0 € + CSP + protocole postMessage), avec politique réseau/stockage/minutage ; ne pas utiliser le Runner Python.
5. **Support des médias et formulaires** : décider si les images doivent être autorisées via des données embarquées contrôlées ou une origine séparée, et comment pratiquer les formulaires sans formulaire actif dans l'iframe principale.
6. **Éditeur** : garder le textarea accessible actuel pour Module 0 ou réutiliser CodeMirror (vendorisé, optionnel) pour les modules suivants ; CP-006 lecteur d'écran restant ouvert.
7. **Validation pédagogique** : revue humaine par Théo/ChatGPT des consignes/hints/solutions anglais Module 0 et de la carte `curriculum/atlas.json` (les liens mobiles sont marqués « to be confirmed by Théo and ChatGPT »).
8. **Aperçu** : conserver la mise à jour explicite (bouton) ou ajouter un debounce après validation de charge sur appareils modestes ; le prototype utilise un bouton explicite.
