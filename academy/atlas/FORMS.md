# ATLAS Module 4 — Formulaires et applications interactives

Six activités et un projet (paiement fictif de la boutique Harbor & Pine). Aucun paiement, aucun réseau, aucune donnée personnelle réelle demandée.

| Fichier | Rôle |
|---|---|
| `forms-protocol.mjs` (copie identique dans `prototypes/atlas-js-isolation-poc/shared/`) | Contrat `atlas-js-forms@1` : validation des demandes et des résultats, des deux côtés |
| `runner/forms-runtime.mjs`, `forms-dom.mjs`, `forms-guest.mjs` | Exécution isolée dans QuickJS |
| `forms-curriculum.mjs` | Activités v1, modèles de référence, scénarios, correcteur |
| `forms-storage.mjs` | Section `forms` du document `skilltrail.atlas`, preuves, fusion |
| `forms-preview.mjs`, `forms-workspace.mjs` | Page interactive et espace de travail |

## Contrat et compatibilité

- Contrat séparé et facultatif : `run`, `event` et `evaluate` des Modules 2 et 3 gardent leurs messages, leurs limites et leur code d'exécution. `LIMITS` n'a pas changé.
- Un ancien Runner refuse les demandes `forms` (`unknown-message-type`) : la page le dit et n'enregistre rien.
- Le Runner ne reçoit ni valeur attendue ni verdict. Academy note les observations contre son propre modèle.

## Analyse de menaces de l'extension

| Risque | Traitement | Preuve |
|---|---|---|
| Le code apprenant atteint l'hôte | Même isolation qu'avant (origine distincte, Worker, QuickJS, contexte neuf, sous-ensemble synchrone validé avant exécution). Le pont ne transporte que des chaînes, booléens et `null`, et disparaît de `globalThis` avant le code apprenant | `forms.test.mjs` « learner code reaches neither the host nor the bridge » |
| Injection HTML par une valeur saisie | Aucun HTML n'est analysé : le document est un arbre validé, l'aperçu utilise `createElement` et `textContent`, dans un Shadow DOM | « customer text is never html » (navigateur) |
| Un vrai formulaire part vers un serveur | `action`, `method`, `formaction`, `type=password` et `type=file` hors contrat ; l'aperçu annule tout envoi natif | « requests outside the contract are refused », « unprevented submit never reloads the real page » |
| Résultat forgé par un Runner compromis | Clés exactes, bornes, réponse liée à la demande exacte (identifiants observés, nombre d'étapes). **Limite :** un Runner compromis pourrait inventer des observations plausibles ; l'effet se limite à une preuve locale fausse | « results must answer the request exactly » |
| Boucle, récursion, mémoire, flot de sortie | 1 s par étape, limites mémoire, pile, appels et console ; Stop tue le Worker | « endless loops, recursion, memory and output are stopped » |
| Une écriture moderne (`=>`, gabarits, `...`) cache du code au validateur | Contrat de langage `atlas-js-sync-subset@2`, Modules 4 à 8 seulement : mêmes noms interdits, mêmes limites, gabarit marqué (*tagged*) refusé. Le validateur et le moteur doivent couper un gabarit au même endroit | `forms-modern.test.mjs`, dont 12 000 gabarits aléatoires |
| Le Runner reçoit une frappe personnelle | Les saisies restent dans l'onglet et le Worker : ni réseau, ni stockage. Seuls le code et les observations des tests (données fictives) sont enregistrés | « only the runner origin is contacted » |
| Réponse d'une ancienne exécution | Identifiants uniques et session liée à l'exécution ; une nouvelle exécution ferme la précédente | « a live session keeps its state… » |

L'aperçu Shadow DOM isole les styles et les identifiants ; ce n'est pas une frontière de sécurité, et il n'en a pas besoin : aucun code apprenant n'y est exécuté.

## Correcteur

- Chaque scénario repart d'une page et d'un contexte neufs, et compare toutes les étapes, pas seulement l'état final.
- **Les bornes d'une règle sont testées à chaque fois.** Les scénarios tirés au sort servent seulement contre les réponses écrites en dur. Un programme qui acceptait 11 lampes passait selon le tirage avant cette règle.
- Un test vérifie qu'aucun scénario n'est déjà satisfait par la page intacte.
- 28 programmes faux mais plausibles doivent échouer au bon contrôle, sur cinq graines ; deux solutions écrites autrement doivent réussir.
- Une version publiée est figée par une empreinte dans `forms.test.mjs`. Toute modification demande une nouvelle version à côté de l'ancienne.

## Données (`skilltrail.atlas.forms` v2)

- Section facultative, créée au premier enregistrement : les documents sans Module 4 ne changent pas.
- **Schéma v2 (QA12 EVIDENCE PROVENANCE FINAL FIX 01, 2026-12-28) :** chaque tentative v2 stocke une provenance d'assistance figée au moment de son évaluation : `assistance: { policy: "atlas-forms-help@1", level: "independent" | "with-help", eventIds: [...], moveId: <dernière révision start/restore utilisée> | null, source: "captured" }`. `formsVerdict` lit ce niveau figé ; une sauvegarde, un indice ou une fusion ultérieurs ne modifient plus le niveau d'une tentative historique. L'assistance connue après fusion (événements et révisions fusionnés) est utilisée pour les **nouvelles** tentatives. Une provenance capturée incomplète (événement ou révision de preuve manquant) reste lisible mais ne crédite jamais `independent` : elle passe `with-help` avec `needsReevaluation`.
- **Migration v1 → v2 :** `migrateFormsData` (appelée par `migrateAtlasStateDocument`, donc à l'ouverture, l'export, le parseur, l'aperçu et la fusion) valide d'abord intégralement le document déclaré v1 sous son schéma historique (`validateFormsData` v1 : aucun champ réservé v2 comme `assistance` n'est toléré), puis convertit en mémoire les documents/sauvegardes v1 sans modifier les faits stockés (observations, révisions, événements, brouillons). Une tentative v1 sans événement d'assistance à sa date ou avant est `legacy-v1-clean` (`independent`) ; une tentative v1 avec un événement applicable est `legacy-v1`, figée prudemment `with-help` et marquée `needsReevaluation` (`forms-assistance-provenance-unverified`), sans jamais inventer d'identifiants ni promouvoir une preuve aidée en preuve autonome. Une nouvelle évaluation produit une tentative v2 capturée.
- **Rollback QA9 :** QA9 (schema `forms` v1) qui rencontre une section `forms` v2 refuse explicitement avec `AtlasNewerVersionError` (« written by a newer version; left untouched ») sans écrire ni migrer ; les données restent intactes pour la page à jour. Les sauvegardes v1 restent lisibles par QA9 ; conserver le fichier d'origine avant un rollback. Aucun format de document `skilltrail.atlas` v2 ni de sauvegarde native/globale v2 n'est changé par cette montée de version interne.
- Une tentative ne garde que des faits (graine, observations). Verdict, compétences et assistance sont recalculés à chaque lecture : un enregistrement modifié ou importé ne peut pas affirmer une réussite. Il peut en revanche contenir des observations inventées ; c'est un carnet local, pas un certificat.
- 40 tentatives et 40 révisions **ordinaires** par exercice. Les plus anciennes partent d'abord, mais jamais celles qui portent la preuve tant qu'une autre peut partir.
- **Intégrité des preuves (QA12 INDEPENDENT FINAL FIX 01, LOT A) :** la révision `check` référencée par une tentative conservée et la dernière révision `start`/`restore` à ou avant la date de cette tentative sont protégées des sauvegardes et fusions ultérieures (au plus deux révisions protégées par tentative, plafond explicite `40 + 2 × 40 = 120` révisions par exercice). Une preuve autonome ne peut plus être dégradée en `with-help` ni perdre sa révision par compaction ordinaire ; `thinFormsHistory` garde ces preuves.
- **Validation des tentatives connues (LOT B) :** pour une activité et une version connues (`getFormsItem(id, version)`), `validateFormsData` rejoue `gradeForms` sur la graine et les observations avant toute écriture, export, parseur ou restauration ; des observations incohérentes comme `[{steps:[[null,"incomplete"]]}]` sont refusées. Les références futures/inconnues (activité ou version absente du code) restent structurellement conservées sans crédit.
- **Données historiques déjà affectées :** une tentative dont la révision `check` référencée a été perdue avant ce correctif reste lisible et non réécrite (`historyComplete:false`, `needsReevaluation:true`, raison `forms-evidence-history-incomplete`) ; elle n'est jamais promue rétroactivement en preuve autonome, et l'interface demande explicitement une nouvelle évaluation (phrase simple en anglais, sans code interne visible : les raisons `forms-evidence-history-incomplete` et `forms-assistance-provenance-unverified` restent dans `data-forms-reevaluation`). L'avis ne s'affiche que pour une tentative réussie concernée, jamais pour les seuls échecs, et disparaît dès qu'une tentative plus récente de la même activité, à la version actuelle, est réussie avec une provenance complète (`needsReevaluation=false`) sans modifier les faits ni `formsVerdict`. Les observations valides restent notées avec le niveau d'aide calculable ; une nouvelle tentative rétablit la preuve.
- **Stabilité de l'avis après fusion (QA13-REV-02) :** `reevaluationNoticeReason()` n'utilise plus la position d'une révision dans le tableau (une fusion peut ordonner différemment des dates égales). Un passage complet ne lève un avis que s'il est strictement plus récent en temps logique, ou si son contrôle recalé à la même date a été recalé par la seule révision `check` de l'avis (preuve locale de postériorité). Pour deux historiques indépendants de même date logique, un historique sans révision `check` ou une révision manquante, l'avis est conservé dans les deux sens de fusion ; les dates, résultats et `formsVerdict` restent inchangés, sans nouvelle donnée ni migration. Tests : `forms-merge-reevaluation-review-qa13.test.mjs`.
- **Champs `type="number"` (LOT D) :** `sanitizeFormValue` suit la grammaire HTML *valid floating-point number* (`-?` décimal, point avec chiffres, exposant décimal optionnel, pas de préfixe binaire/octal/hexadécimal ni `+` initial). `"0b10"`, `"0o10"`, `"1.e2"`, `"1."`, `"+1"` deviennent vides ; `".5"`, `"-2.5"`, `"1e2"`, `"1E+2"` restent valides. Chromium/WebKit acceptent encore `"1.e2"` par tolérance historique, la norme HTML et Firefox le refusent : le DOM virtuel suit la norme.
- **Correction éditoriale d'affichage (D-362, QA13) :** `forms-editorial.mjs` corrige uniquement le texte affiché de la consigne de `atlas.forms-measure-split@1` (`calls record("ordered", …)` au lieu de `records("ordered", …)`). L'élément publié, son empreinte gelée `4aa3b06604a20eb46181a1908b2953bb`, ses scénarios, contrôles, solutions et compétences restent strictement inchangés ; aucune autre version ni aucun autre exercice ne reçoit cette correction.
- Version plus récente : refusée et laissée intacte. Référentiel inconnu : conservé, non crédité.
- **Retour à QA8 :** les données restent dans la base et QA8 fonctionne, mais QA8 ignore la section `forms` d'une sauvegarde importée. Conserver le fichier d'origine.

## Politique de passeport `atlas-forms-durable@1`

- Une compétence compte si une même tentative enregistrée réussit tous les contrôles qui lui sont liés.
- « On your own » si aucune aide de cet exercice n'avait été ouverte avant ; sinon « With guidance ». Un échec ultérieur ne retire rien.
- L'aide n'apparaît qu'une fois enregistrée. Délais dépassés, Stop et pannes du Runner n'enregistrent rien.
- Panneau séparé : les 24 compétences ATLAS existantes ne changent pas.

## Limites connues

- Dans un onglet en lecture seule ou après une panne de stockage, l'aide ne s'ouvre pas et la page dit pourquoi.
- Pas de radio, `textarea`, `reset()` ni validation native : hors du contrat v1.
- Aucun essai sur un appareil physique ni par un apprenant.

## Taking a page away (December 2026)

`take-away.mjs` turns the page on screen into a `.zip`: `index.html`, `style.css`, `script.js` when there is JavaScript, the pictures used, and `README.txt`, which says what the learner wrote and what the exercise gave. Nothing is run or stored to make it, and it never counts as evidence. The shop's code stays at the end of `script.js`, because the learner's code may call it from its first line.

`tests/browser/test_atlas_take_away.py` plays every test of every exercise on these pages, with the solutions, in a real browser without the Runner. It is also the check that the simulated page behaves like a real one.
