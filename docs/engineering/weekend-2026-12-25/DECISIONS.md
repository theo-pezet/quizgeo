# DÉCISIONS

## D-001 — Fusionner #57 puis #58 par commits de fusion
- **Problème :** deux PR empilées, non fusionnées, base de tout le travail ATLAS JavaScript.
- **Options :** squash ; rebase ; commits de fusion.
- **Décision :** commits de fusion, dans l'ordre, après vérification des SHA, de l'ascendance et de la CI.
- **Justification :** les SHA cités par les rapports et par le packaging restent des ancêtres ; aucune histoire réécrite.
- **Risque :** historique plus long. **Réversibilité :** `git revert -m 1` de chaque fusion.

## D-002 — Publier ATLAS (Modules 0–3) avant d'écrire le Module 4
- **Problème :** tout ATLAS n'existait qu'en local (`?atlas=1` sur loopback). Le propriétaire ne pouvait ni le voir ni le tester.
- **Options :** Module 4 d'abord ; publication d'abord.
- **Décision :** publication d'abord (ATLAS-HOST-01 → QA8).
- **Justification :** valeur visible immédiatement, et la chaîne d'hébergement est validée sur un produit déjà testé.
- **Risque :** erreurs d'intégration hébergée ; réduit par un test navigateur du vrai bundle. **Réversibilité :** rollback QA7 (voir RELEASES.md).

## D-003 — Un troisième Worker, distinct, pour le Runner JavaScript
- **Problème :** le Runner JavaScript exige `'wasm-unsafe-eval'` et exécute du code apprenant. Il lui faut une origine isolée.
- **Options :** même origine qu'Academy (refusé : casse l'isolation) ; même origine que le Runner Python (mélange deux frontières de confiance et leurs caches) ; Worker séparé.
- **Décision :** Worker statique `skilltrail-qa-js-runner` sur workers.dev, gratuit, sans code serveur ni liaison.
- **Implication à connaître :** ses fichiers statiques sont **publics**, comme ceux du Runner Python (moteur QuickJS et code du Runner, aucune donnée personnelle). Academy reste derrière Access. `frame-ancestors` limite l'intégration à Academy QA ; ce n'est pas une authentification.
- **Réversibilité :** supprimer le Worker et republier Academy sans descripteur hébergé.

## D-004 — Activation hébergée par descripteur généré, pas par paramètre d'URL
- **Problème :** activer ATLAS en ligne sans ouvrir une porte utilisable sur d'autres origines.
- **Décision :** `academy/atlas/hosted.mjs` vaut `null` dans le dépôt ; seul `build-qa.py` écrit les deux origines exactes. L'activation exige l'origine https exacte.
- **Justification :** les tests historiques « désactivé hors loopback » restent valides sans modification, et `verify-qa.py` compare l'octet exact.
- **Limite :** ce n'est pas une frontière de sécurité ; l'accès est protégé par Cloudflare Access.

## D-005 — Tester le vrai bundle dans un navigateur avant publication
- **Décision :** `academy/deploy/test_qa_hosted_browser.py` sert `qa-dist` sur trois origines TLS locales avec leurs `_headers` exacts. Ajouté à la CI « Academy QA package », désormais lancée aussi sur les PR (sans secret ni déploiement).
- **Limite :** ne vérifie ni Access, ni la propagation Cloudflare ; `check-qa-live.py` s'en charge après déploiement.

## D-006 — Découper la suite navigateur de la CI
- **Problème :** la suite dépassait la limite de 15 minutes et était annulée.
- **Décision :** parties parallèles et un job `test` final, vert seulement si toutes ont réussi. ATLAS passe désormais aussi sur Firefox et WebKit.
- **Justification :** aucun test retiré ; ni limite rallongée ni nouvelle tentative automatique.

## D-007 — Module 4 : un contrat séparé plutôt qu'une extension du contrat existant
- **Décision :** `atlas-js-forms@1` a ses propres messages, limites et fichiers. Les Modules 2 et 3 gardent leur chemin d'exécution.
- **Conséquence :** un ancien Runner refuse proprement. Coût : quelques validations voisines existent deux fois.

## D-008 — Enregistrer des faits, pas des verdicts
- **Décision :** une tentative du Module 4 garde sa graine et ses observations ; le verdict est recalculé.
- **Limite :** des observations inventées restent possibles dans un fichier local. Ce n'est pas un certificat.

## D-009 — Mettre à jour deux inventaires de tests existants
- **Problème :** `vendor.test.mjs` attendait 11 fichiers d'exécution et `test_poc.py` une liste d'adresses fermée. Quatre fichiers s'ajoutent. `academy/AGENTS.md` interdit de modifier un test pour obtenir du vert.
- **Décision :** déclarer les quatre fichiers par leur nom ; le nombre devient une liste nominative. Tous restent analysés (ni `eval`, ni `Function`, ni adresse externe). Précédent : `5115823`.
- **À auditer lundi :** c'est la seule modification de tests existants, avec la mise à jour des épingles du packaging.

## D-010 — Ne pas contourner le refus de tag
- **Problème :** GitHub refuse les tags de cette session (403).
- **Décision :** aucun autre déclencheur ajouté au workflow de déploiement et aucun déploiement direct. Théo crée le tag depuis son téléphone, puis approuve.

## D-011 — Une page par exercice pour les Modules 2 et 3
- **Constat :** les deux modules tenaient sur une seule page de 14 000 px, éditeur en bas, avec un vocabulaire d'audit (« JSDOM-PASS-001 eligibility »).
- **Décision :** nouvelle interface `atlas/js-lessons.mjs`, un exercice par page, comme au Module 4. Elle réutilise le même Runner, le même correcteur et les mêmes données.
- **Alternative rejetée :** réécrire `js-workspace.mjs`. Une centaine de contrôles existants portent sur ses textes ; il reste accessible comme page de diagnostic.
- **Différence assumée :** un code impossible à évaluer (syntaxe, boucle infinie) n'enregistre plus de tentative depuis la nouvelle page.
- **Limite :** les énoncés gardent leurs mots techniques (« synchronous subset ») : les changer demande une nouvelle version des exercices.

## D-012 — Accueil, recherche et parcours connaissent les Modules 2 à 4
- **Constat :** un travail du Module 3 ou 4 n'était jamais proposé dans « Continue where you left off » ; la page affirmait aussi que le JavaScript ne comptait pas dans le passeport, ce qui était faux.
- **Décision :** Today, Learn et la recherche lisent les faits enregistrés des trois modules.

## D-013 — Précharger les modules plutôt que compiler le site
- **Constat :** la page charge 124 fichiers, découverts import après import. Mesure (HTTP/2 local, 4 Mbit/s, 100 ms, processeur ralenti 4 fois) : Today visible en 3,2 s.
- **Décision :** `index.html` liste tous les modules (`modulepreload`), liste produite par `academy/tools/preload.mjs` et vérifiée par un test. Résultat : 2,6 s (-20 %), mêmes 969 Ko.
- **Alternatives rejetées pour ce week-end :** compiler ou minifier (le contrôle du paquet compare chaque fichier au commit) ; charger ATLAS et Python à la demande (recherche et accueil en dépendent, risque plus élevé).
- **Limite :** mesure en laboratoire, pas sur le site ni sur un vrai téléphone.

## D-014 — Module 5 : listes et données, avec un contrat v2
- **Pourquoi ce module :** construire une page à partir de données est l'étape qui manque entre un formulaire et une vraie application.
- **Décision :** contrat `atlas-js-forms@2`, choisi par le document. Les pages des modules précédents gardent leur comportement. Menaces et limites : `academy/atlas/LISTS.md`.
- **Alternative rejetée :** des éléments déjà présents et cachés dans la page, sans toucher au Runner. Plus simple, mais l'apprenant n'aurait pas appris la bonne méthode.
- **À auditer lundi :** le bloc `<script type="application/json">` dans les pages d'exercice, et l'oubli des anciens éléments en session longue.

## D-015 — Module 6 : du code de la boutique ajouté après celui de l'apprenant
- **Pourquoi :** écrire un test, refuser une donnée ou éviter un travail lent suppose du code fourni autour de celui de l'apprenant.
- **Décision :** Academy ajoute ce code à la suite, l'affiche sur la page et ne l'enregistre pas. Le Runner et le contrat ne changent pas.
- **Alternative rejetée :** de nouvelles fonctions dans le Runner. Plus de surface à protéger pour le même résultat.
- **Limite :** les deux codes partagent le même programme ; un apprenant peut fausser le compteur. Le passeport n'est pas un certificat. Détails : `academy/atlas/QUALITY.md`.

## D-016 — « Run Harbor & Pine » : relier les projets existants
- **Pourquoi :** le mandat décrit une entreprise fictive à construire et à gérer avec toutes les compétences. Les projets existaient dans trois laboratoires, sans lien entre eux.
- **Décision :** un parcours facultatif de huit étapes en tête de Missions (Open, Sell, Grow, Decide). Aucun exercice, stockage ou score nouveau ; chaque statut vient des données déjà enregistrées.
- **Limite :** trois étapes utilisent d'autres entreprises fictives (Brightleaf, Fernhill, Northwind), et la page le dit. Python n'enregistre pas la fin d'un projet : l'étape affiche « Started », jamais « Passed ».
- **Suite possible :** des données Harbor & Pine communes aux trois laboratoires.

## D-017 — Une branche figée pour QA10
- **Problème :** la branche `academy/checkpoint-qa` avance, alors que le paquet refuse tout changement après le produit épinglé.
- **Décision :** `academy/qa10-ready` reste sur le commit vérifié `80f9b0b`. Le tag se crée depuis cette branche.

## D-018 — Le Passeport montre d'abord ce qui est pratiqué
- **Constat :** plus de 300 lignes, presque toutes « Not practised yet » au début.
- **Décision :** les lignes sans pratique sont masquées par défaut ; une case les affiche. Aucune règle de preuve ne change.
- **Alternative rejetée :** afficher un total (« 1 sur 218 »). Il décourage, et le total ATLAS serait faux tant qu'un module n'est pas commencé.

## D-019 — Un projet Python sur la boutique construite dans ATLAS

**Constat.** Le parcours « Run Harbor & Pine » passait par une autre société fictive dès qu'on arrivait en Python.
**Décision.** Ajouter le projet « Do our orders make money? » : 120 commandes inventées, avec les produits, les prix et la règle de livraison d'ATLAS. L'apprenant écrit trois fonctions, puis une recommandation.
**Séparation.** Ce projet a son propre registre (`PRACTICE_TEMPLATES`) : la liste publiée des six projets du cursus et leurs tests restent inchangés.
**Vérification.** Les chiffres du corrigé sont recalculés en JavaScript, sans utiliser le modèle Python. Un test refuse tout écart de nom ou de prix avec ATLAS.
**À auditer.** Le remplacement, dans le parcours, du rapport hebdomadaire (toujours disponible) par ce projet.

## D-020 — Un projet Python s'ouvre sur ce qu'il faut faire

**Constat.** L'onglet « Task » d'un projet ne montrait que des fichiers. La consigne était dans un README à découvrir.
**Décision.** Afficher en tête le but, les fichiers à écrire avec leur état, les étapes et le README complet. L'état « written » dit seulement que le code manquant a été remplacé : ce n'est pas une preuve, et rien n'est inscrit au Passeport.
**Aussi.** Sur téléphone, choisir un fichier ouvre l'onglet Code. Les textes des Réglages ne parlent plus de clés de stockage.

## D-021 — Un texte Finance non enregistré n'est plus perdu au rechargement

**Constat.** Une recommandation d'environ 250 mots disparaissait si la page se rechargeait. Les téléphones rechargent souvent un onglet laissé en arrière-plan.
**Décision.** Le texte reste dans l'onglet (`sessionStorage`), comme les brouillons Python et ATLAS. Après un rechargement, le champ reste vide et un bouton propose de le reprendre. Rien n'est remis sans clic ni annoncé comme enregistré.
**Contrainte respectée.** Un test publié exige le champ vide après rechargement ; il est inchangé.
**Limite.** Fermer l'onglet efface ce texte, et la sauvegarde ne le contient pas. L'écran dit que la fermeture l'efface.

## D-022 — Module 7 : un serveur simulé, sans réseau

**Constat.** Après six modules, l'apprenant n'a jamais géré une réponse qui tarde, échoue ou arrive en désordre. C'est pourtant la source de défauts la plus courante d'un site réel.
**Décision.** Quatre activités et un projet : attente et échecs, nouvel essai limité, commande envoyée une seule fois, réponse périmée ignorée, puis une page produit complète. Le serveur est du « code de la boutique » (mécanisme D-015). Une réponse n'arrive que si on appuie sur un bouton de la page : chaque test choisit l'ordre et les pannes, et donne toujours le même résultat.
**Menaces.** Le Runner, le contrat `atlas-js-forms@2`, les limites et les CSP ne changent pas. `fetch`, `Promise` et les minuteries restent interdits au code de l'apprenant. Aucune adresse n'est appelée ; un test navigateur le vérifie.
**Alternative rejetée.** Ouvrir `fetch` vers un faux serveur. Il aurait fallu du code asynchrone et un accès réseau dans l'isolateur, pour la même leçon.
**Limites.** L'apprenant n'écrit ni `fetch` ni `await` ; la solution de la première activité montre l'équivalent. Comme en D-015, il partage le programme avec le code de la boutique et pourrait fausser le compteur.
**Test publié modifié.** `test_atlas_path.py` compte les modules de l'accueil : 7 devient 8, car il y en a un de plus. Même changement qu'à l'ajout du Module 6.

## D-023 — Écrire du code au téléphone

**Constat.** Les laboratoires se lisent bien sur téléphone, mais y taper du code est pénible : `{`, `"`, `;` ou `[` sont sur le deuxième ou troisième écran du clavier. Les éditeurs ATLAS perdaient aussi l'indentation à chaque nouvelle ligne.
**Décision.** Sur un écran tactile seulement, une rangée de touches apparaît quand un éditeur de code est actif : retrait, déplacement du curseur, puis les signes utiles au langage. Elle se place au-dessus du clavier, ou au-dessus du menu si le clavier est fermé. Une nouvelle ligne garde l'indentation dans ATLAS, sur tous les appareils. La correction automatique d'iOS est coupée dans le code.
**Choix simple.** Une touche écrit un seul signe. Fermer les parenthèses à la place de l'apprenant surprend un débutant.
**Limite.** Vérifié avec un clavier simulé. Un vrai téléphone reste NON TESTÉ : c'est le premier point à essayer après la publication.

## D-024 — Les premières pages d'ATLAS apprennent avant de demander

**Constat.** Les six premières activités (Module 0) demandaient de corriger du HTML sans dire ce qu'est une balise ou un attribut. La page parlait d'« iframe » et de « contrôles déterministes », et montrait des codes de compétences.
**Décision.** Une leçon courte et un exemple pour chaque activité du Module 0 et son projet, dans un fichier séparé (`atlas/foundations-lessons.mjs`). La page montre d'abord la consigne et les tâches, puis la leçon ; les contrôles à corriger passent en premier ; les textes sont réécrits.
**Contrainte respectée.** Les exercices publiés, leurs contrôles et leurs versions ne changent pas : la leçon est à côté, pas dedans. Un test vérifie qu'aucun exemple ne résout l'exercice.
**À auditer.** Une réussite obtenue avant et après l'arrivée des leçons a la même valeur dans le Passeport. Les leçons sont une lecture, pas un indice.
**Reste.** Quelques phrases techniques sont exigées par des tests publiés (« deterministic checks passed », « global version 2 backup »). Je les ai gardées, en petit ou en bas de page.

## D-025 — Une erreur JavaScript dit quoi faire

**Constat.** Une faute de frappe (`mesage`) affichait « outside the allowed synchronous subset globals ». Un débutant ne peut rien en faire.
**Décision.** ATLAS ajoute une phrase de conseil en tête : nom proche (« Did you mean message? »), guillemets courbes, élément absent de la page, parenthèse ouverte, etc. Le message du moteur reste visible en petit. Quand la cause n'est pas claire, rien n'est ajouté.
**Sécurité.** Le conseil est calculé dans Academy à partir du code et du message ; le Runner ne change pas. Il ne lit jamais la solution et ne compte pas comme un indice.
**Vérification.** 28 erreurs courantes passent dans le vrai moteur : si ses messages changent, le test le signale.
**À auditer.** Dans les exercices de réparation, le conseil peut aider à trouver un nom mal écrit. C'est ce que fait un vrai éditeur de code.

## D-026 — La page Learn ouvre ce qu'elle montre

**Constat.** Les chapitres et modules affichés dans Learn n'étaient pas cliquables. Dans « Your path », trois étapes sur quatre étaient marquées « Planned » alors que leur contenu existe.
**Décision.** Chaque chapitre ou module ouvre sa place dans le lab. Les étapes du parcours renvoient au bon lab : Finance, ou ATLAS s'il est activé, sinon Python. Les laboratoires sans contenu restent « Planned ».
**À auditer.** « Web development & AI » mène à ATLAS, qui couvre le web. Aucun contenu dédié à l'IA n'existe encore : le laboratoire AI Engineering reste « Planned ».

## D-027 — Les règles techniques du passeport dans un petit cadre

**Constat.** Sur téléphone, le passeport d'un débutant affichait plus d'un écran d'identifiants et de versions.
**Décision.** Ce texte reste entier, dans un cadre qui défile, atteignable au clavier, avec une phrase : « You do not need them to learn ». Il n'est pas masqué : des tests publiés vérifient qu'il est lisible sur la page.
**À auditer.** La règle de rétention cite encore les Modules 0 à 3 seulement. Elle est versionnée (`atlas@1`) et n'a pas été modifiée.

## D-028 — Le lot de tests ATLAS coupé en deux

**Constat.** Sous WebKit, ce lot est passé de 7 min 30 à 9 min en deux modules, pour une limite de 15 minutes. `test_atlas_js.py` en prend près de la moitié.
**Décision.** Deux lots par moteur : `test_atlas.py` et `test_atlas_j*.py`, puis tous les autres `test_atlas_*.py`. La limite de 15 minutes et le verdict final `test` ne changent pas.
**Vérification.** Mêmes 177 tests avant et après, sans doublon. Un nouveau fichier `test_atlas_*` tombe toujours dans l'un des deux lots.

## D-029 — Les listes d'exercices utilisent la largeur du téléphone

**Constat.** Dans ATLAS, Python et le parcours Harbor & Pine, le statut placé à droite réduisait le texte à une colonne de 150 px.
**Décision.** Sous 600 px, le statut passe sous le texte. Rien ne change sur grand écran.

## D-030 — Une erreur Python dit la cause exacte, et le conseil passe en premier

**Constat.** L'explication restait générale (« Look for a missing colon… ») même quand Python donne la cause. Sur téléphone, elle arrivait après le message brut, et le résultat n'occupait qu'une demi-largeur.
**Décision.** Le conseil précis (nom proche, parenthèse à fermer, guillemet courbe, `x` au lieu de `*`…) remplace le conseil général quand le message est clair. Il s'affiche au-dessus de la console. Le message complet de Python reste visible.
**Vérification.** 23 erreurs produites par un vrai Python, dont 7 aussi dans le Python du navigateur.

## D-031 — ATLAS propose de refaire un exercice après une semaine

**Constat.** Finance et Python font revenir le travail passé. ATLAS non : un exercice réussi disparaissait pour toujours.
**Décision.** L'accueil ATLAS propose jusqu’à trois exercices réussis il y a 7 jours ou plus (même délai que Python). Le bouton mène à « Start again from the original code » ; l'ancienne version reste dans l'historique.
**Limites.** C'est une suggestion. Rien n'est écrit, et le passeport n'affiche aucune preuve de rétention.

## D-032 — HTML et CSS : revenir au code de départ, ou à une version précédente

**Constat.** L'historique des exercices HTML/CSS était enregistré, mais on ne pouvait rien en faire : seul un nombre s'affichait.
**Décision.** La ligne « History » s'ouvre : dix dernières versions avec « Restore », et « Start again from the original code ». Le format enregistré ne change pas.
**Sécurité des données.** Le code affiché est d'abord enregistré. Si l'enregistrement échoue, ou si l'apprenant tape entre-temps, rien n'est remplacé.

## D-033 — La page Backup commence par le bouton

**Constat.** Sur téléphone, il fallait lire un écran de règles techniques avant de trouver le bouton de sauvegarde.
**Décision.** Une phrase dit pourquoi sauvegarder, puis vient le bouton. Les règles exactes restent entières, dans quatre cadres défilants. Les fichiers, formats et contrôles ne changent pas.

## D-034 — Module 8 : mesurer une page et comparer deux versions

**Constat.** ATLAS apprend à construire une page, le lab Finance à lire des chiffres. Rien ne montrait d'où viennent ces chiffres.
**Décision.** Quatre activités et un projet : événements, consentement, entonnoir, partage entre deux versions, puis rapport d'un test A/B. Les visiteurs sont inventés par le « code de la boutique » (mécanisme D-015).
**Menaces.** Runner, contrat `atlas-js-forms@2`, limites et CSP inchangés. Rien n'est mesuré ni envoyé : `record()` écrit une ligne dans la page. Aucune donnée personnelle.
**Limites.** Le projet utilise une règle simple (assez de visiteurs, puis 2 points d'écart), pas un test statistique ; la leçon le dit et renvoie au chapitre Marketing Experimentation. L'exercice sur le consentement n'est pas un avis juridique ; la leçon le dit aussi.
**Test publié modifié.** `test_atlas_path.py` compte les modules de l'accueil : 8 devient 9, comme à l'ajout des Modules 6 et 7.

## D-035 — Enregistrer le même code n'est pas le modifier

**Constat.** La CI (Chromium) a échoué une fois sur « à refaire après une semaine ». Ce n'était pas le test : si l'enregistrement automatique tombait pendant celui du résultat, le même code recevait une date plus récente. L'exercice réussi semblait de nouveau « en cours », ici et sur Today.
**Décision.** Un enregistrement automatique au contenu identique garde la date du brouillon, dans les trois formats ATLAS (HTML/CSS, JavaScript, formulaires). Le format stocké et l'historique ne changent pas.
**Preuve.** Un test qui réenregistre le même code échoue sans la correction et passe avec.

## D-036 — Premier exercice Python : correction essayée, puis retirée

**Constat.** Avec une mauvaise valeur, `py0.ctr` conseille « Print the CTR with print() », alors que le programme affiche déjà quelque chose. C'est le tout premier exercice Python.
**Essai.** Une version 2 avec un message exact, mêmes tests, mêmes compétences. La CI a échoué : deux tests publiés (`test_sentier_v2_lot3_review.py`) attendent `py0.ctr@1`.
**Décision.** Retirer la version 2. `AGENTS.md` interdit de modifier un test existant pour obtenir une CI verte, et le gain est petit.
**À trancher à l'audit.** Autoriser ces deux tests à suivre la version courante de l'exercice.

## D-037 — Les listes Finance aussi

**Décision.** La règle D-029 (statut sous le texte sur téléphone) vaut maintenant pour les chapitres et les leçons Finance.

## D-038 — Les dates de sauvegarde dans un cadre

**Décision.** Le bloc « Last backup » donne d'abord la réponse ; le détail de chaque fichier passe dans un cadre défilant. Aucune information retirée.
**Test modifié, à auditer.** `test_atlas_versions.py`, écrit le même jour (D-033), compte les cadres de la page : 4 devient 5, car il y en a un de plus. Les textes attendus ne changent pas.

## D-039 — La leçon d'abord, et une cause expliquée une seule fois

**Constat.** Dans les Modules 4 à 8, la leçon n'était ouverte que pour l'activité 1. Les autres demandaient une notion nouvelle sans la montrer. Et une seule erreur pouvait être décrite quatre fois, mot pour mot, sous quatre contrôles.
**Décision.** La leçon est ouverte tant que l'activité n'est pas commencée, puis repliée. Un projet s'ouvre toujours sur la consigne. Un contrôle qui échoue pour la même raison renvoie au premier. Aucun exercice ni correcteur modifié.

## D-040 — En Python, la documentation accompagne la consigne

**Constat.** Un exercice demandait par exemple « whole-number division, remainder », et l'explication était repliée plus bas, après les indices. Un débutant qui n'a pas suivi l'application mobile ne la voyait pas.
**Décision.** « Documentation (free to use) » passe juste après la consigne. Elle est ouverte tant que l'exercice n'est pas commencé, et fermée pendant une révision. Elle ne compte pas comme une aide, comme avant : les preuves ne changent pas.

## D-041 — La CI n'installe que les navigateurs utiles

**Constat.** Deux fois dans la soirée, un lot a été annulé : l'installation des trois navigateurs a duré jusqu'à 12 min 30 sur les 15 du lot. Sur PR 84, les 41 tests Python étaient finis et réussis quand GitHub a coupé.
**Décision.** Chaque lot installe Chromium, dont certains tests ont toujours besoin, et ses propres moteurs. Les tests gardent leur limite de 15 minutes, comptée à part ; le lot entier peut durer 30 minutes.
**Protections.** Mêmes tests, mêmes moteurs, même verdict final. Un lot annulé reste un échec. Le nombre de tests réussis et sautés est comparé à celui d'avant.

## D-042 — Modules 2 et 3 : même règle que les suivants, et une phrase plus juste

**Décision.** Dans les Modules 2 et 3 aussi, la leçon est ouverte tant que l'exercice n'est pas commencé, et une même cause d'échec n'est expliquée qu'une fois. Les projets s'ouvrent sur la consigne.
**Texte.** Quand le code de l'élève s'arrêtait, la page disait « the solution raised an error ». Elle dit maintenant « Your code stopped with an error. » La phrase enregistrée ne change pas : le stockage la vérifie à la lecture.

## D-043 — Dans les Modules 2 et 3, l'exemple avant l'explication

**Constat.** Une fois ouverte, la leçon était un bloc de texte allant jusqu'à mille caractères, avec l'exemple en dessous.
**Décision.** L'exemple vient d'abord, puis « In detail » en paragraphes de deux phrases. Aucun mot ne change : les textes publiés sont versionnés, seule leur présentation bouge.
**À voir à l'audit.** Dans « Updating page content », le contrôle « Cart title… » échoue aussi quand seuls le prix et le stock sont faux, car il compare toute la page. Le détail affiché reste exact. Changer cela demanderait une version 2 de l'exercice.

## D-044 — `py6.export` passe en version 2 : une bonne réponse était parfois refusée

**Constat.** Une solution officielle a échoué pendant une relecture. Le contrôle aléatoire de `py6.export` tirait parfois une remise supérieure au montant, que l'énoncé demande de refuser. Mesure : 52 refus sur 600 tirages, soit environ 9 %. Le défaut était en ligne depuis la publication de l'exercice.
**Décision.** Version 2 : les montants tirés vont de 2 à 100 €, au-dessus de la plus grande remise (1,50 €). Le référentiel v1 reste intact, et les preuves déjà obtenues restent lisibles.
**Recherche du même défaut ailleurs.** Aucun autre cas : 90 autres exercices Python (200 à 300 tirages, 34 pour `py4.bootstrap`), Modules 2 et 4 à 8 d'ATLAS, et les 6 activités du Module 3. Le projet du Module 3 n'a pas été passé sur de nombreux tirages.
**Pour que cela ne revienne pas.** `tests/scientific/check_seeds.py` passe les 57 solutions en Python standard sur 60 tirages à chaque CI, contre quelques-uns avant.

## D-045 — Un contrôle Python qui échoue dit quelque chose d'utile

**Constat.** J'ai lancé le code de départ des 86 exercices. Quand la fonction ne renvoie rien, l'élève lisait « None », « got None » ou « 'NoneType' object is not subscriptable ». D'autres contrôles disaient seulement « The check failed. »
**Décision.** « None » est expliqué une fois, sous les contrôles. Un contrôle sans message montre ce qui devait être vrai, tiré des tests que l'élève peut déjà ouvrir.
**Choix technique.** Tout se passe dans la page. Changer le Runner aurait obligé chaque navigateur à retélécharger Python. Exercices et preuves inchangés.

## D-046 — Répondre par un nombre négatif sur téléphone

**Constat.** 28 exercices de finance peuvent attendre une réponse négative, certains toujours (« Use a minus sign for a loss »). Les champs demandent le clavier numérique du téléphone. Celui de l'iPhone n'a pas de touche moins, ce qui rend ces réponses impossibles à taper. De plus, « −€120 », l'écriture affichée par l'application, était refusée.
**Décision.** Sur écran tactile, chaque champ numérique a une touche « ± ». Elle est présente partout, pour ne pas trahir le signe attendu. Le signe est accepté avant ou après « € », en tiret court ou en vrai signe moins. Les séparateurs de milliers restent refusés.
**Notation.** Inchangée : ces écritures étaient refusées avant d'être notées.
**Limite.** Vérifié dans Chromium en mode tactile simulé, pas sur un iPhone réel. À essayer lundi.

## D-047 — Questions rapides du Finance Lab, version 3 : on ne peut plus deviner à la longueur

**Constat.** Dans 218 des 279 questions en service (78 %), la bonne réponse était la plus longue, face à des « Yes », « No » ou « Nothing ». Avec trois choix, le hasard donnerait 33 %. Choisir la phrase la plus longue suffisait donc presque toujours, et la preuve inscrite au passeport valait peu.
**Décision.** Version 3 : mauvaises réponses réécrites dans 216 questions, plausibles et aussi développées que la bonne. Questions, compétences et bonnes réponses inchangées, sauf une bonne réponse raccourcie. La bonne réponse est maintenant la plus longue dans 23 % des cas, la plus courte dans 28 %.
**Compatibilité.** Les versions 1 et 2 restent disponibles pour les questions déjà ouvertes et les preuves passées. Les preuves de la version 2 ne sont pas retirées.
**Garde-fou.** Un test refuse que la bonne réponse soit la plus longue, ou la plus courte, dans plus de 35 % des questions.
**À relire à l'audit.** Les 216 formulations viennent d'une seule passe, sans relecture humaine. `math.ratios` reste en version 2, car un test publié exige cette version. Les questions à choix des exercices et des missions ont un biais proche et n'ont pas été reprises.

## D-048 — Questions de lecture Python, version 2

**Constat.** Dans 61 des 66 questions, la bonne réponse était la deuxième de la liste, toujours au même endroit, et c'était aussi presque toujours la plus longue. Cocher partout la deuxième réponse donnait 92 % de réussite.
**Décision.** Version 2 de 11 exercises : réponses réécrites avec des longueurs comparables, et bonnes réponses réparties sur les quatre places (12, 18, 20, 16). Le détail retiré des bonnes réponses reste dans l'explication affichée après la correction. La plus longue est la bonne dans 30 % des cas.
**Compatibilité.** Mêmes questions, mêmes compétences. Les référentiels de la version 1 sont intacts et ceux de la version 2 sont ajoutés : les anciennes preuves restent lisibles.
**Garde-fou.** Un test limite les deux biais, longueur et place.
**À relire à l'audit.** Formulations sans relecture humaine. `py2.traceback` reste en version 1, car un test publié coche ses réponses par leur place.

## D-049 — Choix des exercices Finance, version 2

**Constat.** Dans 51 des 72 exercices et étapes de mission qui comportent un choix, la bonne réponse était toujours la plus longue.
**Décision.** 44 exercices passent en version 2 : mêmes chiffres, même ordre, même bonne réponse, même correction ; seul le texte des réponses change (`exercises/options-v2.mjs`). Un test vérifie que rien d'autre ne change et limite le biais à 40 % pour les choix de trois réponses ou plus.
**Compatibilité.** Les versions 1 et leurs empreintes sont intactes : un exercice déjà ouvert se termine dans sa version.
**Limite connue.** Quatre étapes de mission gardent leur texte, car une mission commencée ne doit pas changer en route. Les questions oui/non ne sont pas concernées. Formulations sans relecture humaine.

## D-050 — Exercices de lecture Python : la page parle de questions, pas de code

**Constat.** Dans les 12 exercices de lecture, « See the tests » et « Show the solution » affichaient « undefined ». Sur téléphone, les questions étaient cachées sous un onglet « Code ». S'il manquait une réponse, le message s'écrivait dans un onglet caché : le bouton semblait ne rien faire. Demander un indice effaçait les réponses cochées.
**Décision.** Onglets « Task / Questions / Result » ; plus de section de tests ; la solution donne chaque bonne réponse avec son explication ; le message, placé près du bouton, nomme les questions sans réponse et y mène ; les réponses cochées sont conservées. Dans tous les exercices à choix, un filet sépare les réponses.
**Contrôle.** `test_python_questions.py`, dans la partie « pages » de la CI (Chromium).

## D-051 — Finance : après une erreur, le bouton principal propose un nouveau cas

**Constat.** Après une réponse fausse, la correction s'affiche, et le bouton principal menait au niveau suivant.
**Décision.** « New case » devient le bouton principal tant que tout n'est pas juste. Le niveau suivant reste accessible à côté.
**Limite connue.** Les corrections écrivent « 1290 € » alors que l'énoncé écrit « €1,290 ». Un test publié attend ce format exact : à trancher à l'audit.

## D-052 — ATLAS : un long historique n'empêche plus de sauvegarder

**Constat.** Le document ATLAS est limité à 4 Mo, et son fichier de sauvegarde, indenté donc plus gros, à 5 Mo. Mesure : à 40 vérifications sur chacun des 29 exercices des Modules 4 à 8, l'export est refusé alors que l'enregistrement marche encore. Avec les Modules 0 à 3 en plus, l'enregistrement finirait aussi par être refusé. Aucun moyen d'alléger n'existait dans l'application.
**Décision.** Au-delà de 2,5 Mo, chaque enregistrement réduit d'abord l'ancien historique à 10 versions et 10 résultats par exercice. L'écran n'affichait déjà que les 10 derniers résultats.
**Ce qui reste toujours.** Les brouillons, les aides ouvertes, les résultats qui portent une preuve et toutes les vérifications des Modules 2 et 3. Un test compare le passeport avec et sans allègement : même statut pour chaque compétence.
**Limites connues.** Les vérifications des Modules 2 et 3 ne sont jamais réduites : une limite existe encore, bien plus loin. Une fusion de deux très gros fichiers peut toujours être refusée, sans rien détruire.
**Finance (traité depuis, voir D-059).** Même famille de limite : le stockage du navigateur sature vers 3 700 exercices. L'écran affiche alors « Storage error » et invite à exporter. La vraie solution serait de passer à IndexedDB.

## D-053 — Un fichier exporté peut toujours être réimporté

**Constat.** L'export Finance écrivait la sauvegarde courante deux fois, avec une indentation : 2,8 fois la taille des données. L'import refusait au-delà de 5 Mo. D'après cette mesure, l'Academy aurait refusé son propre fichier vers 1 400 exercices (environ 1,3 Ko chacun), et la sauvegarde globale aurait été refusée vers 1 800. En Python, l'export natif était écrit sans limite puis refusé à l'import au-delà de 5 Mo, alors que la sauvegarde globale renvoie vers lui quand elle est trop grosse.
**Décision.** Finance : le texte brut n'est plus écrit s'il est strictement identique à l'état ; s'il diffère, les deux restent. L'import accepte 20 Mo, ce qui couvre aussi les gros fichiers déjà téléchargés. Python : le fichier natif est accepté jusqu'à 50 Mo ; la limite de 5 Mo dans une sauvegarde globale ne change pas.
**Compatibilité.** Même format. QA9 lit les nouveaux fichiers Finance, dans sa limite de 5 Mo, qu'ils atteignent bien plus tard.
**Vérifié.** Un stockage de 4,9 millions de caractères s'exporte et se réimporte en entier, ancien et nouveau fichier.

## D-054 — Protéger le travail de celui qui n'a jamais sauvegardé

**Constat.** Tout le travail est dans le navigateur. Le rappel de sauvegarde ne s'affichait que pour ceux qui avaient déjà fait une sauvegarde. Et l'Academy ne demandait jamais au navigateur de garder les données quand l'appareil manque de place.
**Décision.** Page Today : à partir de 10 réponses vérifiées sans aucun fichier enregistré, une ligne le signale et ouvre Backup. Elle disparaît au premier téléchargement. Page Backup : un bouton demande au navigateur de garder le travail, et la page affiche sa vraie réponse.
**Choix.** La demande part seulement au clic : Firefox affiche une question à l'écran, elle ne doit pas surprendre. Si le navigateur ne sait pas répondre, rien n'est affiché.
**Limite.** L'accord du navigateur n'empêche pas l'apprenant d'effacer lui-même ses données. La réponse réelle de Chrome, Firefox et Safari en ligne n'est pas testée : les tests la simulent.

## D-055 — Ne plus laisser une page vide au démarrage

**Constat.** L'Academy s'affiche quand ses 138 fichiers sont arrivés. En attendant, la page était vide. Si un seul fichier échouait, elle le restait, avec « Loading… » et aucune explication. Mesure sans compression, processeur ralenti 4 fois : 5 s en 4G, 22 s en 3G.
**Décision.** Un message d'attente est écrit dans la page elle-même. Un petit script chargé avant le reste, `start-guard.js`, détecte un fichier manquant ou un démarrage en erreur : il l'explique, précise que le travail enregistré n'est pas touché et propose « Try again ». Sans JavaScript, la page le dit aussi.
**Limite.** Un serveur qui ne répond jamais, sans erreur, laisse le message d'attente. Le temps de chargement lui-même ne change pas.

## D-056 — Une microcoupure ne désactive plus ATLAS ni Python

**Constat.** L'adresse de chaque exécuteur est lue une seule fois. Si le réseau coupait à cet instant, les boutons « Run » d'ATLAS restaient éteints jusqu'au rechargement, et Python affirmait à tort « Python is not configured for this copy ». Quand l'exécuteur ATLAS ne répondait pas, le message parlait au développeur (« handshake », « local integration server »).
**Décision.** ATLAS redemande l'adresse jusqu'à 3 fois en 10 secondes environ, seulement si la requête n'a reçu aucune réponse. Python dit que la connexion a été coupée et « Try again » repose vraiment la question. Les messages des leçons ATLAS disent quoi faire ; le détail technique reste dans l'atelier.
**Sécurité.** Les règles sur les adresses acceptées ne changent pas : seule la lecture est répétée.

## D-057 — Les tests navigateur tournent dans l'image officielle Playwright

**Constat.** Chaque groupe de tests installait des paquets système depuis les miroirs Ubuntu. Le 25 décembre, un miroir très lent a fait annuler un groupe après 30 minutes, sans qu'un seul test démarre.
**Décision.** Les groupes « browser » utilisent l'image officielle Playwright, à la version déjà épinglée (1.63.0) et figée par son empreinte. Elle contient les navigateurs et leurs paquets.
**Protections.** Mêmes tests, mêmes navigateurs, même verdict final. Une étape en plus : si un navigateur ne démarre pas, le groupe échoue. Avant, les tests concernés pouvaient être sautés sans bruit.
**À retenir.** Changer la version de Playwright demande de changer l'image en même temps. Le workflow de paquet installe toujours Chromium à l'ancienne manière.

## D-058 — « Use this tab » : choisir l'onglet qui enregistre

**Constat.** Un seul onglet enregistre à la fois. Avec un vieil onglet oublié, cas courant sur téléphone, le nouveau passait en lecture seule avec « browser locks are unavailable. Local writes disabled » et aucun moyen d'agir.
**Décision.** Un bouton « Use this tab » demande la place à l'autre onglet. Celui-ci termine ses enregistrements, puis se recharge en lecture seule.
**Protections.** Rien n'est pris de force : si l'autre onglet contient un travail non enregistré, il refuse et l'apprenant choisit en connaissance de cause. S'il importe ou exporte, il faut attendre. S'il ne répond pas, la page le dit et demande de le fermer. Jamais deux onglets n'écrivent ensemble : le verrou du navigateur reste la seule autorité.
**Limites.** Un onglet encore ouvert sur QA9 ne connaît pas ce bouton : il faut le fermer. Le comportement d'un onglet mis en veille par un vrai téléphone n'est pas testé.

## D-059 — Finance : plus du double d'exercices avant la limite du navigateur

**Constat.** L'historique Finance tient dans une mémoire de 5 Mo. Elle était pleine vers 3 700 exercices. La copie de l'énoncé représente 61 % de chaque réponse enregistrée, alors que le générateur, figé et contrôlé par empreinte, le redonne à l'identique.
**Décision.** Au-delà des 50 dernières réponses, l'énoncé est retiré seulement si le générateur redonne exactement le même texte. Réponses, résultats, dates et compétences ne changent pas. Capacité mesurée : 8 000 exercices occupent 4,7 Mo au lieu de 11,5 Mo.
**Compatibilité.** QA9 lit ces données sans conflit (vérifié avec son vrai code). Un ancien fichier de sauvegarde importé est reconnu comme le même travail.
**Pourquoi pas IndexedDB.** Le retour à QA9 ferait disparaître l'historique déplacé. Le gain ne justifie pas ce risque avant un usage réel. La limite existe toujours, vers 8 900 exercices.

## D-060 — Finance : une réponse exacte n'est plus jamais comptée fausse à cause d'un arrondi

**Défaut trouvé.** Dans quatre exercices, dont le cas de synthèse « un mois d'une boutique », les frais de paiement étaient arrondis au centime au milieu du calcul. Avec 1 000 commandes, un demi-centime devient 5 € : l'apprenant qui n'arrondit qu'à la fin, comme on le lui demande, était compté faux. Une correction affichait aussi « ÷ 0.03 » pour un taux de 2,5 %, et une autre « €1.88 ÷ 0.04 = €46.88 » (cela fait 47).
**Décision.** Nouvelles versions de 25 exercices ; les versions publiées restent intactes. Huit ne proposent plus que des cas dont chaque étape tombe juste. Les autres corrigent la langue (« 1 points », « a 80% margin »), un indice, et « p = 0 » : une valeur p n'est jamais nulle, on lit désormais « p < 0.0001 ».
**Notation.** Un centime d'écart est accepté sur un montant d'au moins 1 €, sauf si l'erreur typique de l'exercice est reconnue. Les nombres entiers et les parts entre 0 et 1 restent stricts. Les réponses déjà notées ne changent pas.
**Méthode.** Un script a recalculé toutes les opérations affichées dans les corrections des 181 générateurs, sur 60 tirages chacun. Il reste trois écarts d'une unité sur la dernière décimale, couverts par la tolérance.

## D-061 — Python : une bonne réponse écrite autrement est acceptée

**Méthode.** Pour 26 exercices, j'ai écrit d'autres solutions qui respectent la consigne, puis je les ai passées au correcteur sur des centaines de tirages.
**Défauts trouvés.** `py2.validate-row` et `py2.handle-errors` refusaient à chaque fois une solution qui suit l'ordre de la consigne, car le correcteur attendait un autre ordre. `py0.split-budget` refusait environ une fois sur dix l'écriture la plus naturelle, à cause des décimales approchées de Python, sans l'expliquer. `py0.conversion-rate` refusait très rarement `c * 100 / v`.
**Décision.** Version 2 de ces quatre exercices. L'ordre des messages ne compte plus. Pour le budget, la règle reste stricte (un centime manquant est une vraie erreur) : la consigne et le message disent maintenant pourquoi et quoi faire.
**Pour que cela ne revienne pas.** Ces autres solutions sont gardées dans `tests/scientific/alternatives.py` et vérifiées à chaque CI.

## D-062 — ATLAS : les Modules 4 à 8 acceptent l'écriture moderne de JavaScript

**Constat.** J'ai écrit 35 autres bonnes réponses pour 18 exercices, comme on les trouve partout. 29 étaient refusées, non par le correcteur, mais parce que la page n'acceptait ni `(a) => a.price`, ni `` `Total : ${x}` ``. La page disait « pas encore ».
**Décision.** Un second contrat de langage, `atlas-js-sync-subset@2`, pour les Modules 4 à 8 seulement : fonctions fléchées, gabarits de texte, `{ name }`, `[...liste]` et `f(...liste)`. Les Modules 2 et 3 gardent le premier contrat, sans changement.
**Analyse de menace.** Ces écritures ont chacune un équivalent déjà permis : elles ne donnent aucun pouvoir nouveau. Les noms interdits, les limites, le moteur isolé et l'origine distincte ne changent pas. Le vrai risque était de découper un gabarit autrement que le moteur : du code passerait alors pour du texte. Un test essaie 12 000 gabarits aléatoires à chaque CI. En local, 3,3 millions de sources (170 700 acceptées) ont été comparées à un analyseur indépendant : aucune divergence.
**Aide.** Dépliant « Shorter ways of writing » dans l'atelier. Quatorze messages nouveaux disent quoi faire (`new`, `switch`, expressions régulières, `onclick`, `firstChild`…).
**Test modifié.** Dans `js-help.test.mjs`, deux cas affirmaient que ces écritures étaient refusées dans l'atelier. Ils vérifient maintenant la même phrase d'aide sur les Modules 2 et 3, où la règle demeure.
**Résultat.** 18 de ces 35 réponses passent, contre 6 avant. Les 17 autres utilisent ce qui reste hors du contrat et reçoivent un conseil précis.

## D-063 — ATLAS, HTML et CSS : dire quoi écrire à la place

**Constat.** J'ai essayé 85 variantes sur les 14 exercices des Modules 0 et 1. Les corrections sont justes. Mais un CSS correct hors du cours (`background:`, `flex: 1`, `repeat(3, 1fr)`) recevait « is not supported in this prototype and was ignored », sans la suite. Une faute de frappe ou un point-virgule oublié recevait le même message.
**Décision.** Chaque ligne ignorée dit quoi écrire : « write background-color », « did you mean width? », « a semicolon is probably missing at the end of this line ». Le mot « prototype » disparaît de ces messages.
**Notation inchangée.** Accepter ces écritures aurait demandé une nouvelle version de chaque exercice. Le gain est surtout dans le message, donc seul le message change.
**JavaScript.** Module 2 : un montant faux d'un centime, ou pas arrondi, reçoit une explication. Le correcteur y reste strict, car cette édition est publiée et figée : jusqu'à 8 % des tirages peuvent refuser un arrondi fait avec `toFixed`. Module 8 (jamais publié) : l'entonnoir ne propose plus deux taux égaux seulement après arrondi.
**Limite connue.** Dans le projet « collection page », la consigne ne dit pas que la navigation doit être en colonne sur mobile ; le message d'erreur et l'indice le disent.

## D-064 — « Une question, trois laboratoires » : le cas de la livraison

**Constat.** Le parcours « Run Harbor & Pine » enchaînait des projets sans lien entre leurs données. Aucun exercice ne montrait qu'un calcul, un programme et une page peuvent servir la même décision.
**Décision.** Un cas en quatre étapes : « La livraison est offerte dès 50 €. Est-ce la bonne limite ? ». Finance calcule quatre commandes à la main. Python calcule les 120 commandes et doit d'abord retrouver ces quatre résultats. ATLAS (nouveau Module 9) transforme le fichier de Python en page pour la responsable. L'apprenant écrit enfin son conseil.
**Ce que le cas apprend.** La meilleure limite change avec la part de clients qui partent : 200 €, puis 130 € vers 20 %, puis 50 € vers 79 %. Et 30 commandes, toujours une table seule, perdent de l'argent quelle que soit la limite.
**Isolation.** Les laboratoires n'échangent pas les fichiers de l'apprenant : chaque étape fournit les chiffres dont elle a besoin. Aucun code apprenant ne lit les données d'un autre laboratoire. Runner, protocole et stockage inchangés.
**Vérification.** Chiffres recalculés sans le modèle Python, et comparés à ce que le modèle écrit vraiment dans le Runner. 18 programmes faux refusés par le Module 9.
**Écarté.** Transmettre automatiquement le fichier de Python à ATLAS : pratique, mais cela créerait un passage de données entre deux espaces isolés.
**Test modifié.** `test_atlas_path.py` comptait 9 modules dans le parcours ATLAS ; il en compte 10, car le Module 9 existe vraiment.

## D-065 — Un exercice ouvert dans une version plus récente ne bloque plus la sauvegarde

**Constat.** En essayant le retour QA12 → QA9 avec la nouvelle mission, QA9 a affiché « Storage unavailable or unreadable » et cessé d'enregistrer en Finance. Cause : une sauvegarde entière est refusée si un seul exercice ouvert vient d'un générateur inconnu. Les données restent intactes. Mon essai précédent comparait seulement les données : il n'avait pas vu l'avertissement, et le rapport était trop optimiste.
**Décision.** À la lecture, un exercice ouvert inconnu est rangé dans `openLater`, sans être modifié, et se rouvre dans la version qui le connaît. Si le même exercice a été ouvert entre-temps, c'est celui-là qui reste. Une donnée abîmée est toujours refusée. Les sauvegardes exportées suivent la même règle.
**Limite.** QA9 est publiée et ne peut pas changer. Un retour de QA12 vers QA9 garde donc ce défaut, sans perte. Mieux vaut corriger QA12 par une nouvelle version que revenir à QA9.
**Écarté.** Ranger dès maintenant ces exercices ailleurs dans la sauvegarde, pour que QA9 ne les voie pas : cela change le format lu par les tests publiés, pour une seule version ancienne.

## D-066 — Questions rapides de Finance : des explications pour celui qui s'est trompé

**Constat.** Relecture des 279 questions rapides. Les réponses sont justes, mais 260 explications faisaient moins de 62 caractères. Beaucoup étaient un rappel pour quelqu'un qui sait déjà : « At risk. », « SE ∝ 1/√n », « Two analyses. ».
**Décision.** Une version 4 des banques : mêmes questions, mêmes réponses, 256 explications réécrites. Chacune dit pourquoi la réponse est juste, puis où est le piège habituel. Les versions 1 à 3 restent figées et utilisables.
**Une réponse corrigée.** « Statistical significance answers whether the effect is probably not zero » reprenait l'erreur que la leçon sur la valeur p corrige. Elle devient « Whether the data would be surprising with no effect ».
**Limite.** `math.ratios` reste en version 2 : un test publié nomme cette version. Ses quatre explications restent courtes. Textes relus par moi seulement, sans relecteur humain.

## D-067 — ATLAS Module 10 : une boutique utilisable sans souris

**Constat.** Les Modules 4 à 9 apprennent à faire marcher une page, pas à la rendre utilisable au clavier ou avec un lecteur d'écran. Le correcteur ne pouvait pas le vérifier : il ne connaissait ni les touches, ni les éléments masqués, ni un focus perdu.
**Décision.** Sept exercices : questions qui s'ouvrent, annonce d'un résultat, focus après un retrait, onglets aux flèches, dialogue, réparation à partir de quatre messages de clients, et une boutique complète sans souris.
**Contrat.** `atlas-js-forms-access@1`, choisi par la page seule, contient `@2`. Un test publié emploie `atlas-js-forms@3` comme exemple de contrat inconnu : j'ai pris un autre nom plutôt que modifier ce test. Les pages plus anciennes restent identiques.
**Menaces.** Sept touches nommées seulement, jamais une lettre : le code apprenant ne peut pas lire une saisie. Tab ne lui est jamais donné, donc aucune page ne piège le clavier. `aria-modal` et `aria-hidden` refusés : ils rendraient muet le reste d'Academy. Analyse complète dans `academy/atlas/ACCESS.md`.
**Vérification.** 53 programmes faux refusés par le contrôle visé, 7 autres bonnes réponses acceptées, parcours complet au clavier dans un vrai navigateur.
**Test modifié.** `test_atlas_path.py` compte 11 modules au lieu de 10, car le Module 10 existe.
**Limite.** Aucun lecteur d'écran réel n'a été essayé.

## D-068 — Academy suit les règles qu'elle enseigne au Module 10

**Constat.** J'ai passé une vingtaine d'écrans d'Academy à axe-core (deux thèmes et deux largeurs pour sept d'entre eux), puis activé au clavier environ 170 boutons en regardant où allait le focus. axe ne signale que deux points mineurs. La sonde a trouvé de vrais défauts : dans les ateliers ATLAS, Run, Run tests, Show hint et Show a solution faisaient perdre sa place à la personne qui utilise le clavier. Deux boutons de Missions aussi.
**Décision.** Le focus passe de Run à Stop pendant l'exécution, puis revient. Après une aide, il va sur le texte ouvert, sauf si la personne est déjà ailleurs. Une page nouvelle donne toujours le focus à son titre si l'élément prévu n'existe pas. Un redessin tardif garde la place.
**Vérification.** `test_atlas_focus.py`, cinq tests, sur trois moteurs en CI.
**Restent.** Le nom vocal des boutons du menu sépare les mots par un tiret absent à l'écran ; quelques titres de panneau sautent un niveau. Sans effet sur l'usage au clavier.
**Limite.** axe-core n'a pas été ajouté au dépôt. Aucun lecteur d'écran réel n'a été essayé.

## D-069 — Vitesse de chargement : mesurée, laissée en l'état

**Mesure.** Chromium en taille de téléphone, réseau et processeur ralentis, fichiers compressés. 145 modules, 3,8 Mo, environ 1 Mo sur le réseau.

| Profil | Première visite | Deuxième visite | Premier affichage |
|---|---|---|---|
| 4G normale (9 Mbit/s) | 2,7 s | 2,0 s | 0,3 s |
| 4G lente (1,6 Mbit/s) | 7,9 s | 4,8 s | 0,7 s |

**Limite.** Serveur local en HTTP/1.1, donc plutôt pessimiste : 145 petites demandes passent mieux en HTTP/2. Non mesuré sur Cloudflare ni sur un vrai téléphone.
**Décision.** Ne pas découper le chargement maintenant. Il faudrait rendre asynchrones des pages qui ne le sont pas, juste avant une publication. L'écran d'attente s'affiche en moins d'une seconde.
**À revoir** si un essai réel dépasse cinq secondes : charger ATLAS (340 Ko) et les textes Python (237 Ko) à l'ouverture de leur laboratoire.

## D-070 — ATLAS : les vérifications des Modules 2 et 3 sont allégées aussi

**Constat.** D-052 disait que la limite restante était « bien plus loin ». C'était faux, et je ne l'avais pas mesuré. Une vérification de ces modules pèse 8,5 Ko en moyenne (jusqu'à 18). Vers 25 à 30 essais par exercice, le document atteint 4 Mo : ATLAS n'enregistre alors plus rien, dans aucun module. Un débutant persévérant peut y arriver. QA9 a ce défaut.
**Décision.** Au-delà de 2,5 Mo, on garde par exercice les 10 dernières vérifications, plus la première et la dernière preuve de chaque compétence et de chaque réussite. Les vérifications d'une ancienne édition restent toutes : elles ne peuvent plus être refaites. Si le document dépasse encore 3,2 Mo, l'historique descend à 5, puis 3.
**Vérification.** 60 essais sur chacun des 14 exercices : sans allègement, enregistrement refusé ; avec, tout passe et le passeport garde les mêmes statuts et les mêmes dates. 40 essais sur tous les exercices des Modules 2 à 10 : l'export reste possible.
**Ce qui change à l'écran.** Le nombre d'anciennes vérifications affiché peut baisser. Aucune donnée n'est retirée tant que le document est petit.
**Compatibilité.** Même format : QA9 lit un document allégé. Publier QA12 débloque quelqu'un qui aurait atteint la limite.

**Les autres laboratoires, mesurés aussi.** Un résultat HTML/CSS pèse 0,6 Ko : la limite est à environ 5 000 essais. En Python, les plus anciens résultats laissent leur place après 5 000 essais, sans bloquer.

## D-071 — Une horloge corrigée ne bloque plus les Modules 2 et 3

**Constat.** Un appareil en avance de trois jours, puis remis à l'heure : toute vérification des Modules 2 et 3 était refusée (« check date must not precede existing revisions »), jusqu'à ce que la date rattrape son retard. Reproduit dans le navigateur, avant et après rechargement. Les Modules 4 et suivants traitaient déjà ce cas. QA9 a ce défaut.
**Décision.** Un nouvel enregistrement des Modules 0 à 3 n'est jamais daté avant ce que l'exercice contient déjà, aides comprises. Les règles de stockage ne changent pas : c'est l'écran qui donne une date acceptable.
**Finance et Python.** L'enregistrement n'y a jamais été bloqué. En Python, une aide ouverte avant la correction de l'horloge portait une date future, et la réussite suivante pouvait compter « sans aide » : corrigé, une réussite n'est jamais datée avant l'aide déjà ouverte. En Finance, l'aide est liée à l'exercice et non à la date.

## D-072 — Réseau coupé, session expirée, échec WebKit non expliqué

**Réseau ou session.** Onglet ouvert, puis tout le réseau coupé, ou toute réponse remplacée par une page de connexion : les sept pages d'Academy marchent, le code reste enregistré, l'attente est limitée à une vingtaine de secondes et un nouvel essai suffit au retour du réseau. Le message d'ATLAS ajoute maintenant de recharger la page si la connexion marche : la session peut avoir expiré.
**Échec de CI non expliqué.** PR 108, WebKit, un test publié sur 92 (`test_curriculum_module2_stale_results_and_no_durable_credit`) : l'état « saved » n'est pas venu en 10 secondes. Non reproduit en 14 passages sous Chromium. Cause possible, non prouvée : le défaut de date de D-071. Aucun test n'est modifié ni ignoré.
**Pour la prochaine fois.** Quand un test navigateur échoue, le rapport affiche aussi l'état d'enregistrement que montrait la page.

## D-073 — Un long historique ne ralentit plus ATLAS

**Constat.** Historique plein (2,1 Mo), processeur ralenti quatre fois pour imiter un téléphone : chaque pause de frappe figeait l'écran 0,4 à 0,6 s, chaque page 0,4 à 0,9 s.
**Causes.** À chaque enregistrement, le plan de tests de tous les anciens résultats était reconstruit et la taille mesurée trois fois. À chaque page, le document entier était copié jusqu'à neuf fois et tous les résultats des Modules 4 à 10 recorrigés.
**Décision.** Garder en mémoire ce qui ne peut pas changer : le plan (exercice, édition, graine), la correction (avec les faits enregistrés dans la clé) et une copie du dernier document confirmé. Aucun contrôle n'est retiré : un test altère des résultats déjà vus et vérifie qu'ils sont toujours refusés.
**Résultat, mêmes conditions.** Frappe : 0,24 à 0,29 s. Pages Learn et Today : moins de 0,1 s. Passeport : 0,39 s. Correction des Modules 4 à 10 : de 137 à 4 ms, sans ralentissement.
**Sécurité.** La copie partagée ne doit jamais être modifiée par un écran. Vérifié en la gelant le temps des suites ATLAS (135 tests navigateur) : aucun écran n'y écrit.

**Deux tests corrigés, pas l'application.** `test_atlas_clock.py` utilisait une attente interdite par la sécurité de la page. `test_tabs.py` (ajouté aujourd'hui, jamais publié) supposait lequel de deux onglets en attente obtiendrait la place, alors que les deux sont possibles.
**Suite de D-072.** Après la correction de date, le lot ATLAS sous WebKit est vert. Cela ne prouve pas la cause du premier échec.
**Finance et Python, mesurés de la même façon.** 2 000 exercices Finance : écrans sous 0,6 s, 1 s à la première leçon ouverte. 4 000 résultats Python : 0,25 s au pire. Rien à changer.

## D-074 — « ← Return to session » plantait dans la Bibliothèque

**Constat.** Trouvé par un parcours automatique au hasard (clics et saisies, écran de téléphone). Chemin réel : ouvrir un exercice Finance, recharger la page, aller à la Bibliothèque, puis « ← Return to session ». Rien ne se passait à l'écran, et l'accueil affichait ensuite « undefined » jusqu'au rechargement. QA9 a ce défaut. Aucune donnée n'est perdue.
**Cause.** Le bouton datait d'avant les leçons : il prenait tout exercice ouvert pour l'ancienne séance d'entraînement.
**Décision.** Le bouton ramène à l'exercice ouvert et le nomme (« ← Return to Percentages »), même sans rechargement. Un mode inconnu est ignoré.
**Vérifié.** Test navigateur du chemin complet. Trois nouveaux parcours au hasard, 2 750 actions sur une centaine d'écrans chacun : aucune erreur, aucun texte cassé, aucun débordement.
**Outil gardé.** `academy/tests/browser/random_walk.py`, à lancer à la main avec une graine ; hors CI, pour ne pas la rendre instable.
**Limite.** Chromium seulement. Les téléchargements et la restauration sont exclus de ces parcours.

## D-075 — Changer d'appareil : réunir deux longs historiques, et le comprendre

**Constat 1.** Deux appareils ayant chacun un long historique ATLAS ne pouvaient pas être réunis : l'import entier était refusé au-delà de 4 Mo (limite connue de D-052, reproduite : 4,1 Mo). Rien n'était perdu, mais rien n'était restauré.
**Décision.** L'allègement de D-070 s'applique aussi au résultat d'un import. Les premières preuves de l'appareil courant et les dernières de l'autre restent. Le nombre d'enregistrements écartés est affiché.
**Constat 2.** L'écran d'import n'affichait que des décomptes techniques (« JSDOM-PASS-001 eligibility »), au moment où l'on a le plus besoin d'être rassuré.
**Décision.** Une phrase simple avant et après : ce que le fichier ajoute, par laboratoire, et que rien n'est effacé ni remplacé. Les décomptes exacts, exigés par des tests publiés, restent dessous dans un encadré.
**Au passage.** « 00 duplicates » corrigé.
**Complété par D-077.** Le nombre d'anciens enregistrements écartés est maintenant annoncé avant l'import.

## D-076 — Des mois de travail : un Passeport qui reste lisible

**Constat.** Avec 2 000 exercices faits, le Passeport s'affichait sur environ 220 000 pixels de haut sur téléphone : l'historique complet, une ligne par essai. Même défaut pour l'historique et les projets ATLAS.
**Décision.** Les 20 derniers résultats restent visibles (10 pour les projets) ; les plus anciens sont repliés sous « N older results ». Rien n'est supprimé. La page fait maintenant environ 37 500 pixels, surtout le tableau des compétences.
**Au passage.** Learn affichait « 77 lessons practised » sur 74 : quatre missions étaient comptées comme des leçons. Seules les leçons comptent désormais.
**Outil.** Le parcours au hasard sait partir d'un travail existant (`--work`) et avancer l'horloge (`--days`) : 6 parcours, environ 4 000 actions, aucun défaut.

## D-077 — Deux appareils bien remplis : Finance et Python

**Constat 1 (Finance).** Réunir deux appareils de 2 000 exercices chacun échouait : le navigateur refusait la taille, alors que l'allègement des anciens textes (100 par enregistrement) aurait suffi. L'onglet cessait ensuite d'enregistrer jusqu'au rechargement.
**Décision.** Si le navigateur refuse, tous les anciens textes reproductibles sont allégés d'un coup, puis un second essai a lieu. Si c'est encore trop gros, le refus reste net et le travail enregistré n'est pas touché.
**Constat 2 (Python).** Au-delà de 5 000 essais, les plus anciens partaient sans distinction. Une compétence prouvée une seule fois, il y a longtemps, pouvait disparaître du Passeport ou passer à « avec aide ». Cela valait aussi sans import.
**Décision.** Le premier succès de chaque sorte sur un exercice (depuis sa dernière remise à zéro) part en dernier.
**Constat 3.** L'écran promettait « rien n'est effacé » même quand d'anciens enregistrements étaient écartés.
**Décision.** Il annonce leur nombre avant et après. La fusion est faite sur une copie pour l'aperçu.
**Vérifié.** Deux appareils pleins réunis dans Chromium (7 364 enregistrements, 1,8 s) ; tests Node avec un stockage limité.

## D-078 — Python : persévérer ne fait plus régresser une compétence

**Constat.** Un exercice garde 40 versions du code. La plus ancienne partait, remises à zéro comprises. Or c'est une remise à zéro (et 7 jours) qui permet à un succès de compter « seul » après un indice. Après 60 essais de plus, « seul » redevenait « avec aide » : reproduit.
**Décision.** Une remise à zéro ne part que s'il ne reste rien d'autre à enlever.
**Limite.** Un historique déjà raccourci par QA9 ne peut pas être reconstitué.

**Firefox et WebKit.** Parcours au hasard lancé dans la CI, sur une branche jetable jamais fusionnée (`claude/walk-engines`). Résultats dans CHECKPOINT.md.

## D-079 — Une réussite ne disparaît jamais

**Règle.** Quoi que fasse l'apprenant ensuite, une compétence ou un exercice réussi ne redescend pas. C'est maintenant vérifié par un test à actions tirées au hasard pour Python (8 400 actions). Avec l'ancien code, ce test montre aussi « Retained » qui redevenait « Shown on your own ».
**ATLAS, Modules 4 à 10.** L'historique garde 40 essais par exercice, dont ceux qui prouvent une compétence. L'essai qui réussissait l'exercice entier pouvait partir s'il ne prouvait rien de nouveau : l'exercice n'était plus « réussi ». Corrigé, reproduit par un test.
**Finance.** Aucun essai n'est jamais supprimé : pas concerné.

## D-080 — Today propose la suite, pas l'exercice déjà réussi

**Constat.** Après un exercice réussi, « Continue » ramenait au même exercice (« 7/7, all passed — Resume exercise »). Le cas se présente à chaque retour.
**Décision.** Quand le dernier travail est réussi, un bouton « Next: … » mène à la prochaine activité non réussie du même labo, dans l'ordre du programme. Il passe devant ; « Resume » reste, avec la même priorité qu'avant (exigée par des tests publiés). On n'est jamais renvoyé en arrière vers une partie sautée.
**Cas fréquent.** Ouvrir une leçon ouvre d'office son « quick check ». Si quelque chose a été réussi depuis, la suite s'affiche aussi.
**« Today's concept »** montrait toujours le CAC. C'est maintenant une formule par jour, prise dans les leçons déjà travaillées, à retrouver de mémoire. La révéler compte comme une aide, comme dans la Bibliothèque.
**« Solved on your own » avec 1/2.** Une réponse en partie juste s'affiche maintenant « Partly solved on your own ». Les données et les règles du Passeport ne changent pas.

## D-081 — L'apprenant qui bloque reçoit une piste, pas la même page

**Constat.** Rater quatre fois de suite le même exercice affichait quatre fois la même page, dans les trois labos.
**Finance.** Dès la deuxième erreur de suite : revoir l'exemple, prendre un nouveau cas avec le premier indice. Si une leçon dont celle-ci dépend n'a jamais été réussie, elle est nommée, avec un bouton pour l'ouvrir.
**Python et ATLAS.** Dès le troisième échec de suite : le prochain indice. S'ils sont tous ouverts : lire une solution, la fermer, réécrire.
**Ce qui ne change pas.** Aucune aide ne s'ouvre seule et aucune règle du Passeport ne bouge : une réussite après un indice reste « avec aide », et le texte le dit.
**À auditer.** Les seuils (2 et 3) sont des choix de conception, sans données d'apprenants réels.

## D-082 — Today suit l'apprenant qui revient

**Constat.** Après un mois d'absence et des centaines d'exercices, Today proposait encore la première leçon sur le CAC, et la même mission même terminée.
**Décision.** « Choose your pace » mène à du vrai travail : *Light* = la prochaine leçon jamais ouverte, *Training* = la première leçon commencée où il reste un exercice, *Deep work* = la première mission inachevée. Un débutant garde l'exemple guidé. La tuile Mission suit la même règle.
**Défaut trouvé en route.** La leçon CAC est un atelier, enregistré sans nom de leçon : elle n'était jamais comptée comme pratiquée sur la page Learn, et son chapitre ne pouvait pas s'afficher terminé. Une seule règle (`practisedLessons`) sert maintenant partout.
**Reviews** ne planifie que la Finance. La page dit maintenant où revoir Python et ATLAS, à ceux qui y ont déjà travaillé.

## D-083 — Une mission a une fin

**Constat (apprenant qui a tout terminé).** Une mission résolue restait « Started » pour toujours. Dans le parcours Harbor & Pine, « Next » restait donc bloqué dessus.
**Décision.** Une mission est terminée quand ses étapes sont résolues, son texte écrit et, pour le trimestre, le bilan fait. Sinon la page dit ce qui manque : « 4/4 steps solved · recommendation to write ». Dans le cas « livraison », le calcul et l'avis restent deux étapes séparées.
**Test modifié.** `test_atlas_delivery.py` attendait « started » après 4/4 ; il attend « passed ». Ce test n'était dans aucune version publiée.
**« Business Finance » affiche toujours « Partly available ».** Ses deux leçons « prévues » (compte de résultat, bénéfice net) existent déjà au chapitre 5. Le chapitre y renvoie maintenant. Retirer la mention demande de changer un test publié : à décider lundi.
**Suite de D-080.** Quand plus rien ne suit une réussite, Today propose d'écrire le texte de la mission résolue, sinon les révisions dues. Vérifié avec un apprenant qui a tout réussi : 63 exercices ATLAS joués un par un dans un seul navigateur, 74 leçons Finance, 103 exercices Python.

## D-084 — Le texte suit la taille choisie dans le navigateur

**Constat.** Toutes les tailles de texte étaient en pixels : le réglage « grande police » du navigateur, utilisé par des lecteurs malvoyants, n'avait aucun effet. Seul le zoom marchait.
**Décision.** Les règles utilisent des tailles en `rem`. Avec le réglage normal, rien ne change. À 200 %, 21 pages ont été parcourues sur téléphone et ordinateur : rien ne dépasse.
**Jetons du système de design.** Un test publié les exige mot pour mot, en pixels. Ils restent intacts, comme référence. Les tailles en `rem` (`--size-*`) sont à côté, et un nouveau test exige qu'elles soient égales aux jetons au réglage normal.
**Limites voulues.** Les mots de la barre du bas et des onglets Task / Code / Console grandissent tant qu'ils tiennent sur une ligne. Le code garde son propre réglage (Settings → Code size).
**Défaut trouvé en route.** Dans une fenêtre basse, même en taille normale, le pied du menu recouvrait les derniers liens. Le menu défile maintenant.

## D-085 — Contraste élevé et clavier ouvert

**Contraste élevé (Windows).** Le système remplace les couleurs : la page active, l'onglet choisi et le bouton principal ne se distinguaient plus. Ils utilisent maintenant les couleurs du système. Les graphiques gardent les leurs, sur leur propre fond.
**Clavier du téléphone ouvert.** Dans les navigateurs qui réduisent la page, la barre de navigation prenait 61 des 380 pixels restants. Elle se cache pendant qu'on tape du code, et revient ensuite.
**Téléphone couché.** Vérifié sur quatre pages : rien à corriger.
**Non testé.** Un vrai Windows en contraste élevé et un vrai clavier de téléphone : ce sont des simulations dans Chromium.

## D-086 — Nommer l'erreur, pas seulement dire « incorrect »

**Constat.** 98 exercices chiffrés de Finance sur 179 ne reconnaissaient aucune erreur classique : on y lisait « incorrect » et le corrigé.
**Décision.** Un module à part, `typical-mistakes.mjs`, calcule avec les données du cas les mauvaises réponses que l'on fait vraiment (division à l'envers, coûts fixes oubliés, CAC moyen à la place du marginal, variance à la place de l'écart type…) et dit ce qui s'est passé. Il reconnaît aussi la réponse d'une autre case.
**Ce qui ne change pas.** La note, les énoncés, les versions des exercices et les références : seul le texte affiché après une erreur est nouveau. Une réponse enregistrée garde le même résultat.
**Complément.** 49 autres exercices n'expliquaient que l'erreur d'une case sur deux ou trois : leurs autres cases sont couvertes aussi. Leur propre message garde la priorité.
**Garde-fous.** Testé sur 60 cas par exercice : jamais de message pour la bonne réponse, chaque message peut apparaître, aucun exercice chiffré n'est muet. La règle « autre case » ignore les petits nombres entiers, égaux par hasard.
**Limite.** Les erreurs retenues viennent de mon jugement, pas d'apprenants observés. Les phrases n'ont pas eu de relecture humaine.

## D-087 — Python : le conseil parle de la vraie cause

**Constat.** 100 lignes fautives, exécutées par le Python de l'Academy (3.14, avec pandas, NumPy et SQLite), ont montré des conseils vagues ou hors sujet : « too many values to unpack » parlait de `int('12.5')`, `else if` proposait d'ajouter deux-points, et pandas soufflait « Did you mean: 'at'? » sans rapport. Pire : quand une vérification échouait sur une erreur Python, il n'y avait aucun conseil.
**Décision.** Une table de règles lit le message exact et la ligne de l'apprenant. Le même conseil s'affiche maintenant sous la vérification qui échoue, une seule fois si plusieurs échouent pour la même raison.
**Preuve.** 160 vrais messages, produits par ce moteur, sont figés dans les tests avec le conseil attendu.
**Ce qui ne change pas.** L'erreur complète reste visible. La correction, les exercices et la notation sont intacts. Le conseil lit du texte, il n'exécute rien.
**Limite.** Si une version future de Python ou de pandas change ses phrases, on retombe sur le conseil général. Les phrases n'ont pas eu de relecture humaine.

## D-088 — JavaScript : un conseil pour chaque erreur courante, et sous un test qui échoue

**Constat.** 96 lignes fautives passées dans le vrai moteur : une quarantaine n'avaient aucun conseil (`if 3 > 2`, une virgule oubliée dans un tableau, `const x;`), et quelques conseils étaient faux (`print("a")` : « mets des guillemets » ; `Math.rand` : « find ? »). Dans les Modules 2 et 3, un test qui échouait sur une erreur ne donnait ni conseil ni ligne.
**Décision.** `js-help.mjs` couvre ces cas. Sous un test qui échoue, la page dit la cause, le conseil et propose « Go to line ».
**Preuve.** 44 nouveaux cas passent par le vrai moteur dans les tests.
**Ce qui ne change pas.** Le moteur, le contrat de langage, la correction et les exercices. La page de diagnostic reste comme elle est.

## D-089 — Tableur de Finance : dire où la formule se trompe, et le prouver

**Constat.** Une formule refusée disait « Unexpected “X” » ; une formule lisible mais fausse ne disait rien du tout.
**Décision.** Une formule refusée dit quoi écrire (`SOMME` → `SUM`, `x` → `*`, `1 000` → `1000`…). Pour une formule fausse, `sheet/repair.mjs` essaie de petites réparations : parenthèses, plage trop courte, `$` oublié, pourcentage non divisé, division inversée. Le conseil n'apparaît que si la formule réparée est juste sur les chiffres montrés **et** sur les trois jeux cachés.
**Garde-fou.** `IF` répond souvent 1 ou 0 : une réparation pourrait tomber juste par hasard. Seules les erreurs propres à `IF` y sont essayées.
**Ce qui ne change pas.** Les formules acceptées, la correction et le résultat enregistré. Au plus 700 essais par formule.
**Preuve.** 20 erreurs sur 25 tirages chacune, 33 formules refusées, un test dans la page.

## D-090 — ATLAS Module 11 : déboguer à partir d'une plainte

**Constat.** Trois exercices font réparer une page dont les bugs se voient. Aucun n'apprend une méthode quand il n'y a pas de message d'erreur, alors que c'est le cas le plus courant.
**Décision.** Cinq activités et un projet : couper en deux, comparer pas à pas, données partagées, clic qui compte double, bug que seuls certains clients voient, puis quatre plaintes et un bug non signalé. Rien ne change dans le Runner ni dans le stockage. Détails : `academy/atlas/DEBUG.md`.
**Défaut trouvé en regardant l'écran.** Le bug non signalé faisait échouer les cinq contrôles du projet dès l'ouverture : il était dévoilé et cachait les progrès. Chaque réparation fait maintenant passer son contrôle et lui seul, sous test.
**Corrigé au passage.** Les panneaux des Modules 9 et 10 avaient l'identifiant HTML `undefined`.
**Test modifié.** `test_atlas_path.py` (jamais publié) compte 12 modules au lieu de 11.

## D-091 — SQL, de la première requête aux comparaisons

**Constat.** Le laboratoire Python demandait des jointures, `NULL`, `HAVING` et des paramètres dès sa première activité SQL. Rien n'y menait. SQL est pourtant une compétence de base en analyse de données.
**Décision.** Un module de 14 activités dans le laboratoire Python, sur une petite boutique. Le Runner contient déjà SQLite : aucun changement de sécurité, aucun téléchargement. Détails : `academy/PYTHON-CURRICULUM.md`, §10.
**Place.** Avant Web & Data Engineering. Deux modules changent de numéro à l'écran ; aucun identifiant, aucune progression ne change.
**Aussi.** Le contenu des fichiers texte d'un exercice se lit maintenant dans la page (« Read shop.sql »), pour tous les modules. Quatorze erreurs SQL courantes ont leur conseil, relevées sur la version de SQLite du Runner.
**Vérifié.** Solutions justes sur 299 boutiques tirées au hasard ; toutes les réponses fausses échouent.

## D-092 — Dix petites étapes avant le premier vrai fichier pandas

**Constat.** J'ai mesuré chaque exercice Python (longueur de la consigne, de la solution). La marche la plus haute est dans le module pandas : 10 lignes, puis 60. Filtrer, trier, grouper et joindre une petite table n'étaient jamais travaillés seuls.
**Décision.** Dix activités au début du module, dont la première jointure pandas du programme. Les activités publiées gardent leur identifiant, leur version et leur contenu ; leur rang dans le module change.
**CI.** Le travail « Python scientific stack » joue un fichier de tests de plus. Rien n'est retiré.
**Aussi.** Un fichier texte n'apparaît plus deux fois dans la page (nom, puis contenu).

## D-093 — Huit petites étapes avant Web & Data Engineering

**Constat.** Même mesure que D-092 : ce module s'ouvrait sur une fonction de 46 lignes, sans avoir fait lire une seule réponse JSON.
**Décision.** Un module court juste avant : réponse JSON, champ absent, adresse, statut, pages, page HTML enregistrée, puis une synthèse. Aucun réseau.
**Test modifié.** `test_atlas_long_pages.py` (jamais publié) compte 11 modules Python au lieu de 9. La CI de la PR 120 a échoué une fois pour cette raison : je n'avais pas lancé ce fichier, rangé avec les tests ATLAS.
**Deuxième correction.** Un titre de documentation réduit à « NaN » déclenchait le contrôle des trous dans le texte. Le titre a changé, le contrôle est intact. Tous les tests navigateur qui touchent à Python ont ensuite été joués ici (Chromium).

## D-094 — Un premier modèle à la main avant le module IA

**Constat.** Dans Towards AI Engineering, chaque activité demande 116 à 225 mots de consigne et souvent plus de 25 lignes : l'idée, NumPy et la validation arrivent ensemble.
**Décision.** Neuf activités avant, en Python simple, une idée chacune. Le module existant ne change pas.
**Test modifié.** `test_atlas_long_pages.py` (jamais publié) lit le nombre de modules dans le programme au lieu d'un nombre écrit à la main, qui a déjà cassé une fois.

## D-095 — Des conseils d'erreur vérifiés sur les nouveaux modules

**Méthode.** 48 erreurs de débutant provoquées dans le vrai Python de l'atelier, puis lecture du conseil affiché. Une vingtaine étaient vagues ou envoyaient sur une fausse piste.
**Exemples.** Colonne `amount` absente : l'aide proposait `count`. Donnée `null` dans une réponse JSON : l'aide disait seulement d'ajouter `return`. `raise "texte"` : l'aide disait que l'arrêt était voulu.
**Décision.** 20 conseils ajoutés ou corrigés, chacun lié au message réel dans `errors.test.mjs`.

## D-096 — Un module de premiers graphiques

**Constat.** 144 activités Python, deux seulement où l'on dessine, alors qu'un métier de croissance ou de données en demande chaque semaine.
**Décision.** Huit activités, avec les pièges qui trompent un lecteur : axe coupé, dates traitées comme des textes, points reliés sans raison, deux échelles.
**Page.** Un programme qui dessine sans rien écrire montre son graphique d'abord, sans console vide au-dessus ; le panneau est plus haut sur ordinateur quand il contient un graphique.
**CI.** « Python scientific stack » joue deux fichiers de plus. Rien n'est retiré.

## D-097 — La page Python sur téléphone

**Constat.** Avec les nouveaux modules, la page faisait 25 973 px sur un écran de 390 px, soit une trentaine d'écrans.
**Décision.** Un objectif par ligne (l'exercice le redonne en entier), « Not started » gardé pour les lecteurs d'écran seulement, et un retour « All modules » après chaque module. Résultat : 16 819 px.
**Écarté.** Replier les modules : les tests publiés ouvrent un exercice directement dans la liste, et un exercice replié se cherche moins bien dans la page.
**Aussi.** Premiers graphiques passe avant le premier regard sur les données, dont le texte annonce pandas « in the next module ».

## D-098 — Les exercices pandas, NumPy et matplotlib passent enfin en CI

**Constat.** « Python scientific stack » est le seul travail CI qui dispose de ces bibliothèques. Il ne démarrait qu'à la main ou sur l'ancienne branche `academy/forge`, et n'avait pas tourné depuis le 18 décembre. Les PR 120 à 122 affirment à tort que la CI a joué ces tests : ils n'avaient été joués que dans mon conteneur.
**Décision.** Il démarre aussi sur chaque PR qui touche à l'atelier Python. Dépôt public : aucun coût.

## D-099 — ATLAS Module 2B : listes et objets, pas à pas

**Constat.** Une seule activité présentait les tableaux, les objets et les boucles, et sa correction est presque l'exemple. Ensuite viennent le moteur de commande, puis des modules entiers qui parcourent des listes d'objets.
**Décision.** Six petites activités et un projet, une idée à la fois. L'apprenant écrit des fonctions ; le code de la boutique, visible, les appelle et montre le résultat dans la page. Détail dans `academy/atlas/STEPS.md`.
**Numéro.** 2B, affiché entre 2 et 3. Renuméroter aurait changé le sens des numéros déjà enregistrés ou écrits.
**Aussi.** Quand le code de la boutique échoue parce qu'une fonction n'a rien rendu, le message parle du `return`. L'ancien bouton « Go to line » pouvait proposer une ligne hors du code de l'apprenant ; il n'apparaît plus dans ce cas.
**Écarté.** Enrichir l'activité publiée du Module 2 : il aurait fallu une nouvelle version et garder l'ancienne, pour un texte encore plus dense.

## D-100 — Un plan de construction pour les projets ATLAS

**Constat.** J'ai mesuré les corrections : de 20 à 40 lignes pour une activité, puis 92 à 103 lignes d'un coup pour trois projets, depuis une page presque vide.
**Décision.** Huit projets affichent « One way to build it, step by step » : trois à cinq étapes, chacune reliée aux contrôles qu'elle doit faire passer. Après un test, les étapes qui marchent sont cochées et la suivante est rappelée sous les résultats.
**Vérifié.** Un test construit chaque projet dans l'ordre du plan : après chaque étape, ses contrôles passent alors que le reste n'est pas écrit, et les étapes suivantes restent à faire.
**Pas une aide.** Le plan n'ajoute ni code ni règle à l'énoncé et s'ouvre pour tous : il ne change pas « on your own ». À auditer, c'est un choix pédagogique.
**Hors des exercices figés.** Le plan est dans `atlas/project-plans.mjs` : l'améliorer ne demande pas de nouvelle version.
**Exception.** Le projet du Module 11 est une liste de plaintes : son énoncé est déjà le plan.

## D-101 — Python : premiers pas avec le texte et les motifs

**Constat.** Les expressions régulières avaient une seule activité, `py1.regex`, avec deux motifs denses. L'activité suivante du même thème est un outil en six parties, de 37 à 153 lignes, qui en utilise partout.
**Décision.** Un module de neuf activités avant « Text and files » : couper et nettoyer, début et fin, puis un motif à la fois (`search`, `fullmatch`, `findall`, groupes, `sub`), une réparation (le motif trop gourmand) et cinq questions.
**Deux compétences ajoutées.** Lire un motif avant de le lancer, réparer un motif. Les anciennes ne changent pas.
**Message d'erreur.** Un motif qui ne trouve rien rend `None`, comme un `return` oublié : le message cite les deux causes et le texte testé.
**Vérifié.** 300 tirages par solution, chaque mauvaise réponse échoue à tous les tirages, 15 solutions écrites autrement passent, et les réponses des questions viennent de Python lui-même.

## D-102 — Python : statistiques, le hasard d'abord

**Constat.** Le module Statistics commence avec NumPy, pandas et SciPy ensemble, puis passe en trois activités à l'intervalle de Newcombe. L'idée de base, ce que le hasard produit tout seul, n'était montrée nulle part.
**Décision.** Neuf activités avant ce module, en Python simple : écart-type, médiane, un jour simulé, la part des jours aussi bons par hasard, un test A/B par mélange des groupes, un intervalle, un tirage répété des données, une réparation (l'arrêt du test trop tôt) et cinq questions.
**Correction des simulations.** Le test compare avec la valeur exacte, calculée à part, avec une marge de plus de 4,5 erreurs types. Les répétitions sont limitées (800) : la CI, plus lente, avait dépassé son temps au premier essai. Un bon programme n'est donc presque jamais refusé par malchance, même s'il tire autrement.
**Affichage.** Le texte à lire avant les questions prend la hauteur de son contenu. Il gardait 280 px, dont une grande partie vide sur téléphone.
**Limite.** La formule simple de l'intervalle est refusée sous 5 commandes ; le module suivant enseigne une meilleure méthode.

## D-103 — Python : lire une erreur, écrire un test qui peut échouer

**Constat.** Deux activités seulement demandaient d'écrire des tests, puis venait une évolution de 134 lignes. Or vérifier du code, le sien ou celui d'une IA, est l'usage le plus courant aujourd'hui.
**Décision.** Huit activités avant « Errors, debugging and tests » : lire trois erreurs, trouver un total faux sans message, deux premiers tests, la limite exacte, les cas oubliés, trois tests d'IA qui ne vérifient rien, montrer un bug par un test avant de le réparer, une erreur cachée par `except … pass`.
**Correction.** Les tests de l'apprenant sont joués sur la bonne fonction, puis sur des versions fausses. Le message dit quelle version est passée et quelle valeur essayer.
**Crédit.** Le total faux crédite l'écriture de boucles, pas la lecture d'erreurs : il n'y a aucun message à lire. Aucune compétence nouvelle.
**Limite.** Les versions fausses viennent de mon jugement ; un bon test inhabituel qui ne vise aucune d'elles n'est pas récompensé.

## D-104 — NumPy : un tableau entier à la fois

**Constat.** Statistics importe NumPy dès sa première ligne. Le module IA commence par des fonctions de 14 à 29 lignes, dont une grande part vérifie les entrées. Aucune activité n'expliquait un masque, un axe ou une copie.
**Décision.** Neuf activités après pandas et avant les statistiques : opération sur une colonne, masque, axes, morceaux de table, formes incompatibles (à réparer), copie ou vue (à réparer), produit `@`, mise à l'échelle, et cinq questions sur les formes.
**Cas carrés.** Une table 2 × 2 est toujours testée : là, une erreur d'axe ne provoque aucun message et donne un résultat faux.
**CI.** NumPy n'est pas dans la CI générale. Le nouveau fichier de tests est ajouté au travail « Python scientific stack ». Le module est inscrit dans `SCIENTIFIC_MODULES`, la liste explicite du produit.

## D-105 — Python : premières dates, et une page rangée en quatre parties

**Dates.** Le module sur les séries temporelles s'ouvrait sur trois formats de date, puis les semaines ISO et pandas. Huit activités le précèdent : jours entre deux dates, dates écrites jour d'abord, échéance hors week-end, lundi de la semaine, total par mois et année, jours manquants (à réparer), jour local d'un paiement en UTC, comparaison juste d'un mois inachevé (à réparer).
**Limite.** Le fuseau est fixe, heure d'hiver de Paris. L'heure d'été vient dans le module suivant, avec de vrais fuseaux.
**Page Python.** La liste compte maintenant 18 modules. Elle est rangée en quatre parties : écrire du Python, lire et montrer des données, chiffres et temps, bases, web et modèles. L'ordre et les liens ne changent pas ; un test vérifie que chaque module y est une fois.

## D-106 — Conseils d'erreur sur les dates, le hasard, les motifs, les tests et NumPy

**Méthode.** Celle de D-095 : 79 erreurs de débutant provoquées dans le vrai Python de l'atelier, puis lecture du conseil affiché.
**Constat.** La plupart étaient vagues (« Print the values and their type() »). Trois étaient faux : un deux-points oublié après `except` parlait d'alignement, `values.round()` proposait `count`, une colonne absente d'un tableau parlait de liste vide.
**Décision.** 42 règles ajoutées : chacune dit la cause et ce qu'il faut écrire. Ils sont lus avant la suggestion « Did you mean » de Python.
**Vérifié.** 38 erreurs rejouées dans le vrai Python (`errors-steps.test.mjs`) et 12 messages de NumPy enregistrés, car NumPy n'est pas dans la CI générale. Les tests déjà en place passent sans changement.

## D-107 — JavaScript : les conseils propres au serveur, à la mémoire et aux listes

**Constat.** D-088 couvrait les erreurs générales. 47 nouvelles lignes fautives, propres aux modules récents, montrent des trous : `await`, `async` et `Object.keys(null)` sans aucun conseil ; `.then`, `fetch`, `setTimeout`, `.length()` et `.contains()` avec un conseil trop général.
**Décision.** Un conseil exact pour chacun. Quand la réponse du serveur est lue dans le mauvais ordre, le conseil rappelle : `status`, puis `data`.
**Ce qui ne change pas.** Le moteur, le contrat de langage, la correction et les exercices.
**Preuve.** 15 cas passent par le vrai moteur dans les tests.

## D-108 — Python : un plan de construction pour les exercices les plus longs

**Constat.** Des exercices des Modules 3, 6 et 7 demandent de 30 à 70 lignes de plus que le code de départ, sans palier, et un seul contrôle final.
**Décision.** Ces exercices affichent « One way to build it, in n steps ». Chaque étape donne un texte, quelques lignes à essayer et ce qu'elles doivent afficher. Le bouton « Try step n » les place sous le code, lance le programme et compare. Il remplace les lignes d'une autre étape, jamais celles de l'apprenant.
**Pas une aide.** Même choix que pour ATLAS (D-100) : rien n'est enregistré et « on your own » reste possible. À auditer.
**Vérifié.** Un test construit chaque exercice dans l'ordre du plan : après une étape, ses lignes affichent le bon résultat alors que la suite n'est pas écrite, et l'étape d'après échoue encore. Un long exercice ajouté sans plan fait échouer ce test.
**Trouvé en route.** Le code de départ de `py6.load-sqlite` charge deux fois : il plante à la première étape. L'exercice est publié, donc inchangé ; le plan le dit.
**Exception.** La réparation `py7.debug-leakage` n'a pas de plan : il nommerait les défauts à trouver.

## D-109 — Un bloc de code ouvert ne coupe plus l'énoncé

**Constat.** Défaut présent dans QA9 : dans l'atelier Python, ouvrir « See the tests », un fichier ou la solution élargissait tout l'énoncé à 1 128 px. Le texte était coupé à droite, sur téléphone comme sur ordinateur.
**Décision.** La colonne de l'énoncé garde sa largeur ; une longue ligne de code défile dans son bloc. Une règle de CSS.
**Vérifié.** Tous les blocs ouverts, à 390 et à 1 280 px, dans un test.

## D-110 — Bibliothèque : un onglet « Python »

**Constat.** 467 courtes explications (`sorted`, `groupby`, `LEFT JOIN`…) n'existaient qu'à l'intérieur des activités : impossible de les retrouver sans se souvenir de laquelle.
**Décision.** Troisième onglet, « Python » : 439 explications rangées par module, un champ de recherche qui accepte aussi les signes (`//`, `%`), et un lien vers l'activité. Les textes répétés dans trois activités ou plus décrivent leurs données : ils sont laissés de côté. La recherche générale les trouve par leur nom.
**Passeport.** Rien n'est enregistré. C'est déjà la règle dans l'activité, où cette documentation est « free to use ».

## D-111 — Un code qui n'a pas pu être enregistré n'est plus jamais remplacé

**Constat.** La CI de la PR 128 a échoué une fois, sous WebKit. Ce n'était pas du hasard : sur une machine lente, l'enregistrement automatique avait le temps d'échouer avant le clic sur « Start again ». L'atelier HTML croyait alors le code enregistré et l'effaçait de l'écran. La même perte, stockage plein, a été reproduite dans les formulaires, les leçons JavaScript et l'atelier Python.
**Décision.** Une règle pour tous : si le code à l'écran n'est pas réellement enregistré, il reste (ou revient aussitôt) et la page dit « nothing was replaced ». L'ancien atelier JavaScript suit la même règle.
**Aussi corrigé.** L'atelier Python affichait « Saved on this device » à côté d'un code que le navigateur avait refusé.
**Vérifié.** Dix cas (cinq ateliers), avant et après l'échec de l'enregistrement automatique (`test_atlas_replace.py`), exécutés aussi sous Firefox et WebKit en CI. Aucun test publié n'a changé ; un test écrit ce week-end (`test_atlas_lessons.py`) attend maintenant la confirmation avant de lire l'éditeur.

## D-112 — Python : l'historique promis existe enfin, et remettre un vieux code n'invente pas de réussite

**Constat.** « Reset » promet : « Your current code stays in the history ». C'était vrai en mémoire, mais aucun écran ne montrait cet historique, y compris dans QA9. Dans les projets, la liste existait mais restait celle de l'ouverture de la page.
**Décision.** Sous l'éditeur de chaque exercice : « History of your code », une ligne par version différente (12 au plus), et « Put back ». La liste suit chaque enregistrement. Pendant une révision (« Review »), elle est masquée : on y repart du code de départ.
**Passeport.** Un « Reset » est un nouveau départ : les indices de plus de 7 jours cessent de compter. Remettre un code d'avant ce départ l'annule donc ; sinon un vieux code réussi avec aide passerait pour une réussite seul. Un départ déjà réussi garde sa preuve. Les genres de version ne changent pas : QA9 lit toujours ces données. À auditer.
**Limite.** Le « Reset » annulé devient une version ordinaire. Importer ensuite une sauvegarde plus ancienne signale un conflit sur cette version ; la version locale est gardée.
**Défaut de QA9 corrigé.** Dans un projet, taper puis remettre une version dans la demi-seconde laissait l'enregistrement en retard revenir par-dessus. Et avec un stockage plein, un projet affichait encore « saved ».
**Vérifié.** `versions.test.mjs` (quatre règles, dont le passeport) et `test_python_versions.py`.
**Complément (troisième CI).** Un échec de `test_python_versions.py` montrait un vrai défaut, présent aussi dans QA9 : une page redessinée pendant une écriture affichait déjà « Saved on this device ». La sauvegarde dit maintenant si une écriture attend sa confirmation (`writing()`), et la page affiche « Saving… » jusque-là, dans les exercices, les projets et l'indicateur général.

## D-113 — Bibliothèque : un onglet « Web »

**Décision.** Même principe que D-110 pour ATLAS : les 78 leçons « What you need to know », avec leur exemple, rangées par module et cherchables par mot ou par balise. Chaque leçon ouvre son exercice. Rien n'est enregistré, comme dans l'exercice.
**Aussi corrigé.** Dans une sauvegarde, « Module 4 records » comptait en fait les Modules 2B et 4 à 11 : le libellé le dit.
**Constat pour la suite.** En cherchant `alt`, aucun résultat : ATLAS n'enseigne ni les images, ni les tableaux, ni les états comme `:hover`. C'est le prochain manque à combler.

## D-114 — ATLAS : le Module 1B enseigne les images, les tableaux et les formulaires

**Constat.** Aucune leçon ne parlait de `alt`, de tableaux, d'étiquettes de champ ni de `:focus`. Un apprenant finissait onze modules sans savoir afficher une image.
**Décision.** Sept activités et un projet entre les Modules 1 et 2, numérotés 1B pour ne déplacer aucun numéro déjà enregistré. Contrat séparé `atlas-page@1` : les listes de sécurité des Modules 0 et 1 restent identiques. Menaces, protections et limites : `atlas/IMAGES-TABLES-FORMS.md`.
**Correcteur.** Chaque échec est une phrase précise (par exemple la ligne d’une balise non fermée). 61 erreurs plausibles échouent au contrôle prévu ; 13 solutions écrites autrement passent. Ces essais ont trouvé un écart avec les navigateurs (`<tbody>` ajouté tout seul), corrigé.
**À auditer.** Limite de travaux enregistrés portée de 50 à 100 : après un retour à QA9, un travail qui touche plus de 50 de ces exercices serait refusé par l'ancienne page, sans être effacé.

## D-115 — ATLAS : le Module 12 enseigne Git dans un simulateur comparé au vrai

**Constat.** ATLAS menait jusqu'au débogage sans jamais montrer comment garder une version, annuler ou travailler à plusieurs.
**Décision.** Neuf activités et un projet. Les commandes sont jouées en mémoire par un petit Git écrit pour Academy : rien n'est exécuté, aucun droit nouveau, aucune dépendance.
**Écarté.** Embarquer une bibliothèque Git (poids, surface de sécurité) ; noter le texte des commandes (refuserait de bonnes méthodes).
**Preuve.** Le même travail est joué dans le vrai Git et comparé après chaque ligne. Plus de 60 erreurs plausibles échouent au contrôle prévu, 19 autres bonnes méthodes passent. Un essai de robustesse a trouvé une règle `.gitignore` qui bloquait la page : corrigé.
**À auditer.** Les messages jugés trop vagues (« First commit », « update ») sont refusés : c'est un choix de cours. Écarts connus et limites : `atlas/GIT.md`.

**Complément de D-111 (Python).** Commencer une révision remplaçait le code de l'exercice même quand il n'avait pas pu être enregistré. La révision attend maintenant la confirmation de la base ; sinon elle ne commence pas et le dit.

## D-116 — Finance : trois leçons de tableur sur les tableaux

**Constat.** Le tableur s'arrêtait à SOMME, MOYENNE et SI. Or le travail quotidien, c'est regrouper une liste (SUMIF), rapprocher deux tableaux (XLOOKUP, VLOOKUP) et contrôler un export.
**Décision.** Trois leçons à la suite de « Working in a spreadsheet » : totaux par catégorie, recherche, contrôles. Neuf exercices, 18 questions, neuf compétences. Le langage est étendu seulement pour les feuilles qui le demandent ; les anciennes lisent et refusent exactement les mêmes formules.
**Correcteur.** Mesuré, puis renforcé : avec trois variantes cachées, une plage trop courte passait 39 fois sur 200. Avec neuf variantes qui placent les cas pièges, plus jamais.
**Preuve.** 3 912 résultats comparés à LibreOffice ; un défaut trouvé et corrigé. Écarts restants et limites : `academy/sheet/TABLES.md`.
**Écarté.** Un dixième chapitre : un test publié fixe le programme à neuf. Les leçons sont donc dans « Business Finance ».
**À auditer.** Deux tests publiés ont été complétés, sans rien retirer : les réponses de référence des nouveaux exercices (`content.test.mjs`, `test_lessons.py`).

## D-117 — Bibliothèque : un onglet « Compare »

**Constat.** Les laboratoires enseignent les mêmes gestes (grouper, filtrer, rapprocher deux tableaux) sans jamais le dire. Un apprenant qui connaît SUMIF ne sait pas que GROUP BY répond à la même question.
**Décision.** Huit questions sur deux petits tableaux, chacune en tableur, SQL, Python (pandas) et JavaScript, avec un piège à connaître et un lien vers l'exercice de chaque laboratoire. Trouvable aussi par la recherche.
**Preuve.** Chaque ligne de code affichée est exécutée par les tests et doit donner la réponse écrite. pandas est vérifié par la CI scientifique.
**Limite.** Rien n'est enregistré au passeport, comme pour les onglets « Python » et « Web ».

## D-118 — Leçon « Build the Monday report »

**Constat.** Les trois leçons de tableur donnent des outils séparés. Un vrai rapport demande un ordre : ligne par ligne, puis par groupe, puis les taux, puis ce qui manque.
**Décision.** Une quatrième leçon : comparer deux mois quand un canal est nouveau et qu'un autre s'est arrêté, calculer revenu et marge par canal, et produire un rapport depuis un export brut avec quatre contrôles.
**Correcteur.** Il accepte toute formule juste sur neuf variantes cachées. Deux conseils trompeurs, trouvés en essayant des erreurs types, sont corrigés : une colonne « à garder » oubliée, et un COUNTIF auquel il manque une condition. Une plage SUM prise dans la mauvaise colonne reçoit maintenant un conseil.
**Limite.** La feuille du niveau 3 est plus large que l'écran, même sur ordinateur ; l'énoncé dit de la faire glisser. Certaines erreurs (moyenne au lieu d'un taux recalculé) sont refusées sans conseil propre.

## D-119 — Python : un modèle de langage dans un programme

**Constat.** Le module « Towards AI Engineering » s'arrête à la régression logistique. Rien n'apprend à utiliser un modèle de langage, alors que c'est l'usage le plus courant aujourd'hui.
**Décision.** Onze activités courtes sur le code autour du modèle : coût, mémoire, réponses à vérifier, essais limités, recherche, citations, comparaison de deux prompts, actions limitées.
**Sans service réel.** Le modèle est simulé par une fonction aux réponses préparées. Aucun réseau, aucune clé, aucun coût, et des tests qui donnent toujours le même résultat.
**Limite.** L'apprenant ne voit pas un vrai modèle se tromper. Les prix des exemples sont fictifs. Le contenu n'a pas été relu par une personne du métier.
**À confirmer.** La notion `language-models-in-code`, ajoutée à la carte des compétences.

## D-120 — Projet libre : « Should an assistant sort the messages? »

**Constat.** Les onze activités de D-119 sont courtes. Il manquait un endroit où tout sert ensemble, jusqu'à une décision.
**Décision.** Un projet libre de Harbor & Pine, à côté des deux premiers. Le prompt B a le meilleur score (36 sur 40 contre 33), mais rate 3 messages dangereux sur 8 contre 1. L'apprenant ajoute des mots d'alerte, mesure ce qu'ils réparent et la fausse alerte qu'ils créent, puis écrit sa recommandation.
**Données.** Messages et réponses écrits à la main, et présentés comme tels. Aucun modèle n'a été appelé.
**Registre.** `PRACTICE_TEMPLATES`, pour ne pas modifier la liste des projets numérotés que des tests publiés fixent.
**Limite.** Les coûts et les durées sont inventés ; ils se changent dans `config.py`.

## D-121 — Tableur : un plantage corrigé, une correction quatre fois plus rapide

**Plantage.** Dans les leçons de tableur sur les tableaux (jamais publiées), une formule qui vise la ligne 0, comme `=SUM(B2:B0)`, arrêtait la correction. Elle est maintenant refusée avec un message. Un test essaie sept références hors feuille sur chaque cellule de chaque exercice.
**Lenteur.** Chercher un conseil relisait toutes les formules et recalculait toute la feuille à chaque essai. Les formules lues sont gardées, et seule la cellule voulue est calculée.
**Preuve.** 1 632 corrections d'exercices anciens et nouveaux donnent exactement les mêmes résultats et messages avant et après. Total : 71 s puis 17 s ; pire cas : 0,65 s puis 0,13 s sur la machine de test.
**Limite.** Le temps sur un vrai téléphone n'a pas été mesuré.

## D-122 — Python : partir vraiment de zéro

**Constat.** En suivant le parcours d'un débutant sur téléphone : le premier exercice Python demandait une formule de pourcentage, le troisième une fonction.
**Décision.** Onze activités très courtes avant lui, une idée à la fois : afficher, ordre des lignes, variable, guillemets, première erreur, valeur qui change, phrase, liste, total, choix, première fonction. Elles sont dans le Module 0 : aucun numéro de module ne change, aucun exercice publié non plus.
**Passeport.** Elles ne comptent que pour « un programme qui affiche son résultat ». Une réponse tapée à la main (`total = 72`) passe : le programme n'est pas relancé avec d'autres nombres. C'est accepté pour des premiers pas, et c'est la raison de cette règle. La fonction finale, elle, est vérifiée sur de nouveaux montants.
**Orientation.** « Your next step » commence ici, avec un lien pour ceux qui savent déjà coder. Quelqu'un qui a déjà travaillé plus loin n'y est jamais renvoyé.
**À faire valider.** Les textes, par une personne qui n'a jamais codé.

## D-123 — ATLAS : Module 1C, les premières lignes de JavaScript

**Constat.** Même saut qu'en Python (D-122) : le premier exercice JavaScript demandait une fonction à trois paramètres et un texte exact.
**Décision.** Sept activités et un projet avant le Module 2, sur le moteur du Module 2B, sans changer le Runner ni ses limites. Détails et limites : `academy/atlas/FIRST.md`.
**Aussi.** Quand un nom attendu manque, le message distingue une valeur d'une fonction. L'éditeur est plus court quand il y a peu de lignes à écrire : les boutons restent proches sur téléphone.
**À auditer.** Les cinq premières activités acceptent un résultat tapé à la main ; elles donnent pourtant des compétences au passeport, propres à ce module (`web.first-*`), jamais celles du Module 2.

## D-124 — SQL : quatre premières requêtes

Même constat que D-122 et D-123 : la première requête cumulait colonnes, deux conditions et double tri. Quatre activités passent avant, un mot de SQL à la fois. Compétence séparée (`python.sql-queries.read`). Le module n'a jamais été publié : `py8.select-where` garde sa requête, seuls son titre et sa première consigne changent.

## D-125 — Accueil : un départ pour chaque matière

À la première visite, l'accueil ne proposait que les ratios. Sous cette carte, inchangée, quatre lignes mènent au premier pas des autres matières : tableur, Python, bases de données, pages web (si ATLAS est disponible). Elles disparaissent dès qu'il y a du travail à reprendre. Un seul bouton orange reste à l'écran.

## D-126 — Tableur : « Your first formulas », avant la leçon existante

La première formule demandée était une marge en pourcentage, avec parenthèses. La nouvelle leçon `fin.sheet-first` n'a aucun prérequis : multiplier deux cellules, additionner une liste, réutiliser son total, fixer une cellule avec `$`. Elle a ses propres compétences (`analytics.sheet-start.*`) et ne prouve rien d'autre. `fin.sheet` (publiée) ne change pas. La carte « Spreadsheets » de l'accueil mène à la nouvelle leçon.

Correcteur : cinq erreurs de débutant ont maintenant un conseil précis (`=` oublié, `SUM(B2,B6)`, `SUM(B2-B6)`, cellule vide lue, montant en trop), et une plage proposée ne contient plus de cellule vide à la fin. Un conseil n'est donné que si la formule réparée est juste sur la feuille et sur ses variantes ; aucun statut ne change. Le prix fixe est placé en B1 : sur un téléphone, F1 sortait de l'écran.

Tests existants touchés : `test_lessons.py` (ajout des solutions des trois exercices, aucune assertion modifiée) ; `test_atlas_library.py` (jamais publié) compte 16 chapitres web au lieu de 15 depuis le Module 1C. C'était l'échec de la première CI de la PR 134.

## D-127 — ATLAS Module 0A : votre première page

Le Module 0 (publié, inchangé) fait commencer par un doctype et deux `<meta>`, invisibles dans la page. Le Module 0A passe avant : titre et paragraphe, balises à réparer, liste, lien, couleurs, puis une petite page au sujet libre. Même moteur que le Module 1B, donc aucune nouvelle surface de sécurité. Compétences séparées (`web.start-*`), à auditer comme celles de D-122 à D-126. La leçon de `atlas.html-document` explique maintenant `charset` et `viewport`, que l'exercice demandait sans les définir.

## D-128 — Le « prochain pas » d'ATLAS ne renvoie plus un apprenant avancé au début

Les Modules 0A et 1C sont faits pour débuter. S'ils sont intacts et qu'un exercice plus avancé est réussi, l'accueil, l'onglet Learn et la page ATLAS ne les proposent plus comme étape suivante. Les modules web y sont aussi rangés dans leur vrai ordre ; avant, 1B et 1C suivaient tous les modules HTML par simple ajout.

Tests jamais publiés mis à jour pour D-127 : `test_atlas_path.py`, `test_atlas_steps.py`, `test_atlas_first.py`, `test_atlas_library.py`, `steps.test.mjs`, `reference.test.mjs` (un module de plus, en tête). Aucun test publié n'a changé.

## D-129 — Recherche : le début des mots, d'autres noms, le texte des leçons

Essai de 60 mots qu'un débutant taperait. « git » trouvait « losin**g it** », « llm » « fu**llm**atch », « graph » « para**graph** » ; « image », « machine learning », « chatgpt » et « password » ne donnaient rien. Le moteur, sorti dans `search.mjs` (pur, testé), cherche au début des mots, essaie un autre nom et le dit (« Also looked for “picture” »), comprend « how to sort a list », et lit le texte des leçons s'il trouve moins de cinq résultats. Les solutions et le travail de l'apprenant n'y entrent toujours pas. Les leçons HTML et Git ont leur propre étiquette au lieu de « Experimental JavaScript ». Mesuré sur sept requêtes : moins de 3 ms par frappe sur cette machine. Des mots français mènent aussi au contenu anglais (« marge », « boucle », « recherchev »). La liste des autres noms vient de mon jugement ; elle est à compléter avec de vraies recherches.

## D-130 — La fin d'un module mène au suivant

En marchant dans les pas d'un débutant : réussir le projet d'un module ATLAS, ou le dernier exercice d'un module Python, n'offrait aucune suite. ATLAS propose maintenant le même prochain pas que sa page d'accueil (l'exercice commencé ou le premier non réussi), une fois le résultat enregistré. Python propose le premier exercice du module suivant. La fin du Module 2 ne saute plus le Module 2B. Un projet non réussi ne propose rien.

## Proposition, non engagée — alléger la première visite

180 modules, 1,42 Mo compressé, dont 0,95 Mo de cours Python et web. « Today », la recherche et le passeport lisent les listes d'exercices dès l'ouverture : charger un laboratoire seulement quand on l'ouvre demande un catalogue généré (titres, versions, compétences) et touche tous les laboratoires. À décider avec l'audit : gain sur la première visite seulement, risque sur le calcul des preuves.

Deuxième piste, pour chaque visite suivante : aujourd'hui, le navigateur redemande si chacun des 180 fichiers a changé (4,8 s en 4G lente, D-069). Des modules servis sous un chemin qui porte la version, avec un cache immuable, l'éviteraient, et interdiraient de mélanger deux versions. Cela modifie le paquet et le retour arrière : pas juste avant une publication.

## D-131 — Finance : dire quel calcul a été fait

Une réponse fausse sans erreur typique connue n'avait que la correction. Dernier recours, après tous les diagnostics propres aux exercices : la réponse est un nombre de l'énoncé, ou un autre calcul sur les deux bons nombres (« You calculated 800 − 120. Here, divide: 120 ÷ 800. »). Le bon calcul n'est affirmé que si la même opération, aux mêmes places, donne la réponse du cas affiché et de huit autres cas du même exercice. Contrôle sur des cas jamais utilisés : plus de mille messages, tous exacts. Une réponse égale à un résultat intermédiaire du calcul est aussi reconnue, avec la ligne où elle se trouve. Seul le texte change, ni la note, ni la preuve, ni les exercices publiés.

## D-132 — Finance : la suite est proposée sur la correction, et le quick check compte pour un

Après le dernier niveau réussi, l'écran n'offrait que « New case ». Il propose maintenant la même suite que « Today » : le quick check, puis la leçon suivante. En l'écrivant, un défaut à moi, jamais publié, est apparu : « Today » proposait « Quick check 2 » avec une action qui n'existe pas (le quick check est un seul élément, qui tire dans une banque), et 24 questions sur 309 portent le même identifiant qu'un exercice de leur leçon. Un test vérifie désormais que chaque suite possible ouvre un élément réel. La liste d'un chapitre comptait aussi chaque question : une leçon entièrement faite restait à « 4/7 practised » (défaut présent en QA9), elle affiche « 4/4 ».

## D-133 — Missions : les chiffres des étapes sous la main pour écrire

La recommandation demande « les deux ou trois chiffres derrière chaque décision », mais ils étaient dans quatre autres onglets. L'onglet « Recommendation » replie maintenant les valeurs des corrections déjà vues, étape par étape, avec un lien vers celles qui restent à faire. Aucune valeur n'y apparaît avant la correction de son étape ; le modèle de réponse reste à part.

## D-134 — Réviser seulement ce qui a été appris

Essai : quatre exercices réussis, retour quatre jours après. La révision de la marge brute venait de la leçon sur la contribution, jamais ouverte, avec une notion inconnue. Une révision vient maintenant d'une leçon déjà pratiquée ; les autres leçons s'ajoutent quand elles le sont. Contrôlé pour chaque exercice de chaque leçon. Python avait le même défaut, sous une autre forme : après les activités proches, la révision des opérations arithmétiques menait au module sur les modèles de langage. Les modules déjà pratiqués passent d'abord ; sinon l'écran et le passeport disent que l'activité est dans un module non commencé. ATLAS n'est pas concerné : il ne repropose que des exercices réussis. Les délais, les preuves et la règle « deux réussites espacées, sur deux cas » ne changent pas. Défaut présent en QA9.

## D-135 — Un passeport vide mène à un premier exercice

Le passeport d'un débutant disait trois fois « no skill practised yet », sans bouton. Tant qu'aucune compétence n'est pratiquée, il montre le même départ que « Today » et les autres sujets. Le bloc disparaît à la première compétence. Aucune règle de preuve ne change.

## D-136 — SQL : dire pourquoi des lignes manquent

Une requête correcte en syntaxe mais fausse recevait « 5 rows expected, your query gives 0 rows ». Un conseil s'ajoute à côté : majuscules d'un texte, `= NULL`, condition ou LIMIT trop large ou trop stricte, JOIN qui perd des lignes, colonnes inversées, ordre. Il lit le message du correcteur ; les tests, la note et les preuves ne changent pas. Contrôlé avec sept erreurs classiques sur les vrais messages. Il propose des causes probables, pas une certitude.

## D-137 — Un lien vers un autre site n'est plus une faute

Le Module 0A apprend que `href="https://…"` mène à un autre site, puis son projet refusait toute page contenant un tel lien. Les adresses `https://`, `mailto:` et `tel:` sont maintenant lues dans les pages HTML (Modules 0A, 1B et 2B). Le projet demande toujours un lien vers une partie de la page.

**Isolation inchangée.** L'adresse n'est jamais transmise à l'aperçu, qui affiche un lien sans destination. Contrôlé : clic sans effet, aucune requête extérieure, adresses `javascript:`, `data:`, `file:` et incomplètes toujours refusées. `http://` est refusé avec une explication.

## D-138 — « 156,800 » n'est plus noté faux

**Constat.** Les pages Finance écrivent « €156,800 », mais une réponse tapée ainsi était lue 156,8 et notée fausse, sans explication. Tous les champs dont la réponse dépasse 1 000 étaient concernés. Défaut présent en QA9.

**Décision.** La virgule reste une décimale, règle publiée. Quand l'écriture a deux sens et que la lecture décimale est fausse, l'app demande de préciser : rien n'est noté ni enregistré, la saisie reste. La calculatrice donne son résultat et dit comment elle a lu le nombre.

**À auditer.** Cette question dit indirectement que la lecture décimale n'est pas la bonne réponse. Jugé préférable à une faute injuste.

## D-139 — Les signes changés par un téléphone ou un document sont expliqués

**Constat.** Du code collé depuis un document ou une messagerie arrive avec des guillemets courbes, un tiret long à la place de `--`, ou « … » en un seul caractère. Python et le JavaScript expliquaient les guillemets ; le HTML accusait un autre attribut, et les autres signes ne recevaient aucun conseil juste.

**Décision.** Chaque laboratoire nomme le signe et dit quoi écrire. En HTML, un guillemet courbe dans une phrase ou à l'intérieur de guillemets droits reste une écriture normale. Rien n'est corrigé à la place de l'apprenant.

## D-140 — Les conseils JavaScript mesurés sur des fautes glissées dans du code juste

**Méthode.** Dix-sept fautes de débutant (parenthèse oubliée, `and` pour `&&`, point oublié, ligne perdue…) sont glissées au hasard dans les solutions des activités JavaScript, puis exécutées. Sur 1 067 programmes arrêtés, 971 recevaient un conseil ; plusieurs de ces conseils désignaient la mauvaise faute.

**Décision.** 1 064 reçoivent maintenant un conseil, et les conseils trompeurs relevés sont remplacés : `and`/`or` venus de Python, `;` avant la parenthèse, point oublié, accolade manquante plus haut, `const` oublié. Quatorze de ces cas sont tenus par `atlas/js-slips.test.mjs`.

**Limite.** Les chiffres disent qu'un conseil existe, pas qu'il est toujours le bon. La justesse a été relue par l'agent sur une liste regroupée, sans apprenant réel. 179 autres fautes n'arrêtent pas le programme : elles relèvent des tests de l'exercice.

## D-141 — Les conseils Python mesurés de la même façon

**Méthode.** Vingt et une fautes glissées au hasard dans 134 solutions Python (bibliothèque standard seulement), exécutées par un vrai Python 3.13. Sur 2 663 programmes arrêtés, 327 recevaient le conseil fourre-tout « il manque peut-être un deux-points… », presque toujours à côté.

**Décision.** Il n'en reste que 26. L'app lit la ligne fautive et nomme la faute : `Return` avec majuscule, mot-clé mal tapé, crochet oublié avant une parenthèse, `=` pour `==`, virgule entre deux paires, point oublié, accolades venues de JavaScript, guillemet manquant. Quinze cas et plus sont tenus par `python/slips.test.mjs`.

**Limites.** L'atelier utilise Python 3.14 (Pyodide), la mesure Python 3.13 : certains messages diffèrent. NumPy et pandas ne sont pas dans la mesure. Justesse relue par l'agent, pas par un débutant.

## D-142 — HTML et CSS : la première phrase nomme la faute

**Constat.** Même méthode, avec vingt et une fautes de HTML et de CSS. Presque tout était déjà juste. Six cas restaient vagues : attribut mal tapé, `=` oublié, `{` oublié, balise mal tapée (l'app accusait la balise ouverte), couleur ou unité fausse dans `border` ou `padding`, propriétés du Module 1B sans suggestion.

**Décision.** Ces cas reçoivent la correction à écrire. Les vraies balises que le cours n'utilise pas (`<details>`, `<nav>`…) ne sont pas appelées fautes de frappe. La lecture des pages et la notation ne changent pas. Tests : `atlas/page-slips.test.mjs`.

## D-143 — SQL : la requête est lue pour nommer la faute

**Constat.** SQLite dit surtout où il s'est arrêté (`near "products": syntax error`). Sur 430 requêtes fautives tirées des solutions du Module 8, 214 recevaient la même phrase générale.

**Décision.** L'app relit la requête dans le code lancé (`python/sql-slips.mjs`) et nomme la faute : mot mal tapé, virgule, parenthèse ou guillemet manquant, `ON` oublié, `GROUP` sans `BY`, point oublié, nom écrit de deux façons. Il en reste 33. Si deux requêtes contiennent le mot en cause, elle ne devine pas.

**Limite.** « … follow each other » propose une virgule ou un mot comme `FROM` ou `AS`, sans trancher.

## D-144 — Git : ce que Git ne dit pas

**Constat.** `git commit "message"` répondait « mets le message entre guillemets » alors qu'il y était. `gti`, `gitstatus`, `-oneline`, un fichier ou une branche mal tapés ne recevaient aucune piste.

**Décision.** Le message de Git reste en premier. Une ligne de l'Academy suit : `-m` attendu, deux tirets, espace après `git`, ou nom proche s'il n'y en a qu'un. L'état du dépôt et la notation ne changent pas ; la comparaison avec le vrai Git passe toujours. Tests : `atlas/git-slips.test.mjs`.

## D-145 — NumPy et pandas : la faute est cherchée dans le code

**Constat.** 1 264 programmes fautifs tirés des solutions qui utilisent NumPy ou pandas. Deux conseils étaient faux : une faute de frappe sur une ligne `raise` passait pour un arrêt voulu, et `array(…)` sans `np.` proposait `import array`.

**Décision.** `python/library-slips.mjs` lit la ligne en cause : `npsum`, `mean(` sans `np.`, `orders[price]` sans guillemets, `.sum` sans parenthèses, `.dtype()` en trop, `"0"` au lieu de `0`, une colonne écrite de deux façons. 326 messages deviennent plus précis. Hors de ces cas, l'ancien conseil reste.

**Limite.** Mesuré avec NumPy 2.5 et pandas 3.0 sur Python 3.13 ; quatre exercices qui demandent SciPy n'ont pas pu être mesurés.

## D-146 — Le jeu du trimestre compare le joueur à son propre budget

**Constat.** Le bilan montrait « Hindsight: same total », mais ce total était celui du trimestre précédent, pas celui du joueur. Le modèle de réponse, lui, parlait bien du total du joueur.

**Décision.** Une ligne de plus : les totaux mensuels du joueur, répartis au mieux entre les canaux, avec la même chance. Une phrase donne l'écart en clients. L'ancienne ligne reste, avec un nom exact. Les parties enregistrées ne changent pas.

**Téléphone.** Au début d'un mois, la page s'ouvre sur les chiffres et non sur un champ, qui faisait sortir le clavier. L'auto-évaluation tient en deux rangées de deux réponses.

## D-147 — Finance : la correction montre toujours le calcul

**Constat.** Dans 20 exercices et 5 étapes de mission, la correction donnait un résultat sans son calcul (« Growth: 50% », « operating profit −€4,904 »). Or on la lit surtout après s'être trompé. L'étape « Three plans » ne rappelait pas non plus le chiffre d'affaires, le taux et les coûts fixes, donnés trois étapes plus tôt.

**Décision.** Nouvelles versions : mêmes cas, mêmes questions, mêmes réponses attendues, étapes de calcul ajoutées (`exercises/shown.mjs`). Les versions publiées restent. Un test relit chaque calcul affiché, sur 150 cas par exercice, et refuse une égalité fausse.

**Aussi.** Une mission où l'on a répondu faux affichait « Not started ». Elle affiche « 0/4 steps solved ».

## D-148 — Finance : repartir de ses propres réponses arrondies n'est plus une erreur

**Constat.** La page demande deux décimales. Quand une réponse se calcule à partir d'une autre, repartir de sa réponse arrondie donnait souvent un résultat compté faux. Mesuré sur 400 tirages : hausse relative d'un test A/B, 326 ; effet minimal détectable, 294 ; valeur z, 114. La droite de régression a le même défaut.

**Décision.** Dans cinq exercices (`exp.lift`, `exp.mde`, `exp.ztest`, `stat.se`, `ana.regression`), ce résultat est accepté si les réponses de départ sont justes. La page le dit et donne la valeur sans arrondi intermédiaire. Une première réponse fausse n'entraîne jamais l'acceptation de la suivante.

**Limite.** La liste des calculs suivis est écrite à la main. Les autres exercices ont été balayés par un script, dont j'ai lu les résultats : d'autres cas existent (part incrémentale recalculée depuis deux ROAS arrondis, marge × chiffre d'affaires), mais ce n'est pas le chemin demandé. À auditer.

## D-149 — Finance : dire pourquoi l'option choisie est fausse

**Constat.** Une erreur de calcul recevait un message. Un mauvais choix n'en recevait aucun : la correction expliquait la bonne réponse, rarement l'erreur de l'apprenant.

**Décision.** `why-not.mjs` : 127 raisons pour 61 exercices, affichées sous l'option cochée. Un test vérifie sur 300 cas que chaque mauvaise option de ces exercices a sa raison, et que chaque raison sert. Les exercices, la notation et les références ne changent pas.

**Hors périmètre.** Les choix que la correction suffit à montrer (le mois le plus haut, le canal le moins cher), les segments RFM et les missions QBR, tests et livraison. Les questions rapides ont déjà leur explication.

**À auditer.** Ces phrases viennent de mon jugement. Elles n'ont pas été relues par une autre personne.

**Aussi.** La mission du trimestre écrivait « €−16,000 ». Nouvelle version : « −€16,000 ».

## D-150 — Python : un mauvais résultat indique la ligne à regarder

**Constat.** Un code qui plante recevait un conseil. Un code qui tourne mais se trompe recevait seulement « got 3, expected 12 », même quand la cause se voit : un `return` dans la boucle, un total remis à zéro à chaque tour.

**Décision.** `python/logic-slips.mjs` lit la forme du code, sans l'exécuter, et reconnaît 15 fautes. La page écrit « Look at line 6 » et la raison, seulement après un test raté et si aucun autre conseil n'est affiché.

**Prudence.** Aucune solution du cours n'est soupçonnée (test). Une faute déjà présente dans le code de départ n'est pas signalée : la trouver peut être l'exercice. Cette aide ne note rien et ne compte pas comme une aide, comme les autres conseils d'erreur. À auditer.

**Limite.** Sur 624 réponses fausses écrites pour les tests du cours, 2 seulement sont reconnues : ce sont surtout des erreurs de raisonnement, pas de structure. Je n'ai pas de mesure sur de vrais débutants.

## D-151 — JavaScript : un mauvais résultat indique aussi la ligne

**Constat.** Même manque qu'en Python (D-150), en pire : `items.lenght` donne `undefined` sans aucune erreur. C'était une limite connue.

**Décision.** `atlas/js-logic-slips.mjs` reconnaît 20 fautes : propriété mal écrite, `return` dans la boucle, `.map()` sans `return`, `if (a = b)`, `show()` donné à un événement au lieu de `show`, « 2 » + 3 = « 23 », etc. Même règle : après un test raté, sans autre conseil, jamais sur les pages HTML ni sur Git.

**Prudence.** Aucune des 96 solutions n'est soupçonnée. Les bugs placés exprès dans le code de départ ne sont pas révélés.

**Défaut trouvé par le test navigateur.** Une fonction laissée vide à compléter était prise pour un bug voulu, donc l'apprenant ne recevait rien. Corrigé ici et en Python.

## D-152 — Tableur sur téléphone : trouver les cellules à remplir

**Constat, mesuré à 390 px.** Sur 24 feuilles, 18 cachaient au moins une cellule à remplir, et 7 les cachaient toutes. Rien ne disait de faire glisser la feuille. En plus, toucher une donnée ramenait la feuille à la cellule réponse : il fallait la refaire glisser pour chaque référence.

**Décision.**
- Si la feuille dépasse l'écran, une ligne le dit et un bouton mène à la cellule (« go to F2 »).
- Les numéros de ligne restent visibles pendant le glissement.
- Quand la formule est affichée au-dessus, toucher une donnée ne déplace plus la feuille.
- Le mode d'emploi de huit lignes est replié sous « How this sheet works ».

**Limite.** Testé sur un écran simulé, pas avec un vrai clavier de téléphone.

## D-153 — Python sur téléphone : un tableau imprimé garde ses colonnes

**Constat.** `print(df)` avec cinq ou six colonnes se repliait à 40 caractères : les colonnes n'étaient plus alignées. C'est pourtant le geste de base en pandas.

**Décision.** `python/console-tables.mjs` repère les tableaux imprimés (DataFrame, `describe()`, `info()`, tableaux NumPy à deux dimensions). Ils restent entiers et glissent sur le côté, au doigt ou au clavier. Les phrases et les dictionnaires se replient comme avant. Aucun caractère n'est changé.

**Contrôle associé.** Les solutions de 198 exercices Python exécutées à 390 px, et toutes les pages Finance : rien d'autre ne dépasse. Les 23 activités de lecture n'ont pas été exécutées.

## D-154 — ATLAS : les données de la page se lisent

**Constat.** Dans « HTML of the page », les données de la boutique tenaient sur une seule ligne, jusqu'à 5 700 px de large, avec `&quot;` à la place de chaque guillemet. L'apprenant doit pourtant y lire les noms des champs. C'était aussi faux : dans un `<script>`, le HTML ne remplace pas `&quot;`.

**Décision.** Un article par ligne, avec de vrais guillemets. Les données sont les mêmes (test sur chaque activité concernée). Les activités et leurs corrections ne changent pas.

## D-155 — Python sur téléphone : l'exercice suivant s'ouvre sur sa consigne

**Constat.** Après un exercice réussi, « Next » ouvrait le suivant sur l'onglet Console, vide. Il fallait deviner qu'il fallait toucher « Task ». Et l'état disait « Python 314.0.8 ready » : c'est le numéro de Pyodide, pas celui de Python.

**Décision.** Un nouvel exercice s'ouvre toujours sur « Task ». L'état dit « Python 3.14 ready ». Le numéro exact de Pyodide reste dans l'infobulle de version.

## D-156 — Passeport sur téléphone : une fiche par compétence

**Constat.** À 390 px, les tableaux du passeport coupaient les mots : « Eviden-ce », « Pr-oo-fs », « Not practi-sed yet ». « Practice history » disait « No completed attempts yet » après un exercice Python réussi, sans préciser qu'il ne parle que de Finance.

**Décision.** Sous 640 px, chaque ligne devient une fiche : la compétence, puis chaque valeur à côté de son titre. `card-tables.mjs` le fait pour Finance, Python et ATLAS. Les rôles ARIA gardent un vrai tableau pour un lecteur d'écran. L'historique précise qu'il ne concerne que Finance. Les dates Python s'écrivent « 2 Jan 2027 ».

**Limite.** Avec toutes les compétences affichées, la page Finance est plus longue (environ 38 000 px contre 28 000). Par défaut, seules les compétences travaillées sont montrées.

## D-157 — Douze exercices Python laissaient passer une erreur que leur consigne interdit

**Mesure.** De petites fautes ont été introduites une par une dans 182 corrigés Python (`>` pour `>=`, `+` pour `-`, ligne retirée…) : 4 534 programmes fautifs, chacun corrigé par les tests de l'exercice. 1 291 passaient. La plupart ne changent rien d'utile : données d'exemple, conversions sans effet, protections que la consigne ne demande pas. J'ai trié à la main et gardé les cas où la consigne dit clairement le contraire.

**Constat.** Exemples : une campagne qui dépense exactement le minimum était écartée sans erreur ; un intervalle à 90 % passait pour 95 % (`py4.bootstrap`) ; une dépense de 0 était traitée comme négative ; une action inconnue avec un montant était exécutée (`py9.llm-actions`) ; des poids calculés avec une mauvaise formule passaient (`py7.debug-leakage`).

**Décision.** Un test de plus pour douze exercices, avec un message qui dit ce qui est attendu (`content/stricter.mjs`). Consigne, corrigé et anciens tests identiques. La version monte d'un cran ; l'ancien référentiel reste, donc les preuves passées gardent leur sens. Les 19 fautes visées rejoignent les mauvaises réponses que la CI doit refuser.

**Contrôle.** Chaque corrigé passe sur 150 tirages. Toutes les mauvaises réponses sont refusées sur trois tirages.

**JavaScript et SQL : rien à changer.** Même mesure sur 58 activités JavaScript d'ATLAS (1 469 programmes fautifs, 58 passent) et 19 exercices SQL (134 requêtes fautives, 27 passent). Je les ai lus : presque tous sont équivalents. Trois activités du clavier acceptent un dialogue ou un menu qui se ferme avec n'importe quelle touche, pas seulement Échap. Ces activités sont figées et la faute est rare : noté, pas modifié.

**HTML, CSS et tableur : rien à changer non plus.** 26 activités HTML/CSS : ce qui passe concerne le contenu déjà fourni ou l'apparence, que la consigne ne note pas. Feuilles de calcul : 2 678 formules fautives, 198 passent, surtout une plage qui déborde sur un titre ou une cellule vide. Dans une seule cellule, une plage qui commence une ligne trop bas peut passer, car le doublon ne tombe pas sur cette ligne. Recopiée dans toute la colonne, elle est refusée. Sur 470 fautes recopiées ainsi (20 tirages), 89 passent, et toutes donnent le bon résultat. Exercices Git : 288 variantes, 130 passent, aucune n'enfreint une consigne.

**Limites.** Tri fait par moi seul. Seize exercices (matplotlib, SciPy) n'ont pas été mesurés. Les tests ajoutés rendent ces exercices un peu plus stricts : un apprenant qui avait réussi l'ancienne version peut échouer s'il relance son code. À auditer.

## D-158 — Sur téléphone, les listes de modules sont repliées

**Problème.** L'accueil Python mesurait environ 23 800 px sur un téléphone, celui d'ATLAS 20 644 px : plus de vingt écrans à faire défiler.

**Décision.** Jusqu'à 640 px de large, les exercices d'un module sont repliés sous une ligne « 9 exercises ». Seul le module de la prochaine étape est ouvert. Toucher un module dans « All modules » l'ouvre, et ce que l'apprenant ouvre ou ferme reste ainsi jusqu'au rechargement de la page. Sur ordinateur, rien ne change.

**Mesure.** Python : 9 733 px. ATLAS : 8 419 px.

**Écarté.** Tout replier : la suite du travail serait cachée. Retenir l'état après rechargement : une donnée de plus à enregistrer pour peu de gain.

**Limites.** Vérifié sur un écran simulé, pas sur un vrai téléphone. La recherche du navigateur dans la page peut ne pas trouver un exercice replié ; la recherche d'Academy le trouve. Si l'écran change de taille, la liste s'adapte à la prochaine ouverture de la page. Huit fichiers de tests récents, jamais publiés, ouvrent maintenant l'exercice comme sur un téléphone (`tests/browser/phone.py`) ; aucun test publié n'est modifié.

## D-159 — Consignes longues en listes, code mis en évidence (Python et ATLAS)

**Problème.** Les exercices avancés donnaient leurs règles en blocs de 50 à 101 mots, sans liste. Un message d'erreur entier tenait sur une seule ligne. Nulle part le code n'était distingué du texte.

**Décision.** 37 consignes sont remises en page, une règle par ligne (`content/briefs.mjs`). Le texte d'origine (`instructions`) reste la référence et ne change pas : aucune règle, aucun test, aucune version ne bouge. Dans toutes les autres consignes, les indices et la documentation, le code apparaît comme du code (`code-text.mjs`) : environ 1 000 passages. Même affichage dans ATLAS : consignes, leçons, indices et étapes de construction.

**Contrôle.** Un test compare chaque nouvelle mise en page à l'original : aucun nombre, nom de code ou message perdu ni ajouté. Un autre refuse un bloc trop long. Affichage vérifié à 320 et 390 px.

**Écarté.** Réécrire `instructions` directement : la référence de contrôle aurait disparu.

**Limites.** Le test compare les noms et les nombres, pas le sens des phrases : la relecture du sens est la mienne seule. Deux textes à tenir ensemble si une règle change ; le test signale l'oubli d'un nom ou d'un nombre.

## D-160 — Tableur : les formules se voient dans les textes

**Problème.** Dans Finance, un dernier indice donnait jusqu'à sept formules à la suite, dans la même écriture que la phrase. Sur téléphone, on ne voyait plus où finit une formule et où commence la suivante.

**Décision.** `sheet/formula-text.mjs` reconnaît les formules et les plages (`$A$2:A2`) et les montre comme du code, une formule par ligne quand il y en a plusieurs. Utilisé dans les leçons, les questions, les indices et les corrections. Affichage seul : aucun texte, exercice ou corrigé ne change.

**Contrôle.** Un test lit tous les textes des exercices : aucun mot perdu, toutes les formules des feuilles trouvées, aucune fausse formule ailleurs dans Finance.

**Écarté.** Remettre en page les textes de Finance : mesurés, ils sont courts (16 à 21 mots en général, 60 au plus).

**Limites.** Un nom de cellule seul (`B2`) reste du texte. Une formule longue passe à la ligne sur téléphone.

## D-161 — Python : dire pourquoi l'option choisie est fausse

**Problème.** Les 23 exercices de lecture posent 124 questions à choix. Après une erreur, tout le monde lisait la même explication, qui ne parlait pas toujours de l'option cochée. Finance le fait depuis D-149.

**Décision.** Les 372 mauvaises options ont chacune leur raison (`python/content/why-wrong.mjs`), affichée avant l'explication générale. Questions, réponses et notation ne changent pas. Les raisons sont liées à la version de l'exercice.

**Contrôle.** Un test exige une raison pour chaque mauvaise option, aucune pour la bonne, 30 mots au plus et aucun doublon.

**Écarté.** Allonger l'explication commune : elle deviendrait un bloc que personne ne lit.

**Limites.** Le test vérifie la présence, pas la justesse : 372 textes écrits et relus par moi seul, à auditer.

## D-162 — Python : recopier la correction n'est plus une preuve

**Constat.** Dans les 23 exercices de questions, la correction s'affiche après une erreur. Il suffisait de cocher la bonne case et de revalider pour lire « Shown on your own » dans le passeport. Défaut présent dans QA9.

**Décision.** Nouvelle règle versionnée, `python-questions@1` : pendant 7 jours, une réponse juste à une question ratée compte « avec aide ». Ensuite, la même question peut redevenir une preuve. Ce qui était juste du premier coup le reste. Le message dit à partir de quel jour.

**Pourquoi une règle séparée.** Un test publié fixe la version 2 de la politique Python. Elle ne change pas.

**Données.** Rien n'est ajouté ni réécrit : la règle est calculée depuis les tentatives. Un ancien résultat peut donc passer de « seul » à « avec aide » à la lecture. QA9 relit les mêmes données comme avant.

**Défaut inverse, corrigé ensuite.** Un indice ouvert sur des questions ne s'effaçait jamais : il fallait réinitialiser un code qui n'existe pas. Il s'efface maintenant après 7 jours aussi. Une solution vue ne s'efface toujours pas.

**Audit des autres labs.** Finance compte déjà la reprise et la correction comme une aide. ATLAS n'affiche pas de correction.

**Aussi.** Refaire les mêmes questions ne s'affiche plus comme une réussite « on new data ».

**À auditer.** Le délai de 7 jours reprend celui des indices ; c'est un choix, pas une mesure.

## D-163 — Données abîmées et parcours au hasard : rien à corriger

**Méthode.** Une sauvegarde riche est chargée après y avoir faussé une valeur au hasard (type, date, liste, champ absent), dans Finance, Python ou ATLAS. L'application démarre, puis huit pages sont ouvertes : 607 essais. Par ailleurs, trois parcours au hasard de 25 minutes sur les trois labs : 8 183 actions.

**Résultat.** Aucun plantage ni page vide. Sur 45 essais comparés avant et après, les données enregistrées sont restées identiques. Une partie refusée est annoncée et l'écriture est bloquée.

**Limites.** Chromium seulement. Une valeur fausse mais plausible n'est pas signalée.

## D-164 — Quatre activités Python là où une compétence tenait à une seule

**Constat.** Quatre compétences n'avaient qu'un exercice : lire et réparer un motif, réparer et juger un programme avec un modèle de langage. Une révision ne pouvait donc jamais se faire sur autre chose que l'exercice déjà vu.

**Ajouté.**
- `py9.text-inside` (à réparer) : un numéro de commande trouvé à l'intérieur d'un autre code.
- `py9.text-kept` (5 questions) : ce qu'un motif garde, coupe ou oublie.
- `py9.llm-mixed` (à réparer) : l'adresse d'une cliente envoyée au modèle avec la question d'un autre client.
- `py9.llm-two-prompts` (6 questions) : deux versions comparées, dont la meilleure en apparence se trompe deux fois plus.

**Résultat.** Chaque compétence Python a au moins deux activités.

**Vérifié.** 13 mauvaises réponses typiques refusées, 5 autres écritures justes acceptées, réponses des questions sur les motifs recalculées par Python.

**À relire.** Textes, questions et 33 raisons écrits et relus par moi seul. Les chiffres du comparatif sont inventés.

## D-165 — ATLAS : un indice ne compte plus pour toujours

**Constat.** Dans les modules de pages, de Git et de formulaires, un seul indice ouvert classait l'exercice « With guidance » pour toujours. Or 20 compétences n'ont qu'un exercice : elles ne pouvaient plus jamais être montrées seul.

**Décision.** Règle versionnée `atlas-forms-help@1`, celle de Python : un indice ne compte plus si l'apprenant est reparti du code d'origine **et** si 7 jours ont passé. Une solution vue compte toujours.

**Ce que voit l'apprenant.** La page dit quoi faire et à partir de quel jour. Un indice effacé se referme ; rouvert, il compte de nouveau. Restaurer un ancien code ramène l'aide avec laquelle il a été écrit.

**Données.** Aucun format changé : la règle lit les départs et restaurations déjà enregistrés. Quand l'historique est raccourci, ces repères sont gardés plus longtemps. S'ils manquent, l'aide compte : jamais l'inverse. QA9 relit les mêmes données avec son ancienne règle.

**Écarté.** Les modules JavaScript 2 et 3 : leur format enregistre l'aide dans chaque tentative et le vérifie. Changer cela demande une migration.

**À auditer.** Une compétence tenue par un seul exercice reste « avec aide » si la solution a été vue. Le remède est un deuxième exercice, comme en D-164.

## D-166 — ATLAS module 11 : trois activités de débogage de plus

**Constat.** Chaque méthode de débogage n'était pratiquée qu'une fois, avec un cours qui annonçait le bug. C'est aussi pourquoi un indice fermait la compétence (D-165).

**Ajouté, avant le projet.**
- « Which version broke it? » : trouver, en peu d'essais, la version qui a cassé le prix. C'est la méthode de `git bisect`.
- « The cause, or only a coincidence? » : tous les paiements faux viennent de France, mais la cause est la livraison. Il faut aussi regarder les paiements justes.
- « Three complaints, one page » : trois plaintes mêlées, sans dire quelle méthode employer.

**Résultat.** Cinq compétences de plus ont deux activités. Il en reste 15 dans ATLAS avec une seule.

**Vérifié.** 16 programmes faux refusés au contrôle prévu, 6 autres solutions acceptées, sur plusieurs graines. Dans « Three complaints », chaque réparation ne valide que son contrôle. 300 semaines de paiements tirées : une seule cause au plus.

**Empreinte.** Celle du projet change car son rang passe de 6 à 9 ; avec l'ancien rang, elle est identique. Ce module n'est pas dans QA9.

**Limites.** Le code de la boutique est visible : dans « Which version », un calcul donnerait la réponse sans méthode. Textes relus par moi seul.

## D-167 — ATLAS modules 2B et 6 : un deuxième exercice pour quatre compétences

**Pourquoi ces quatre.** Prendre une valeur par sa place et donner une fonction servent dans tous les modules suivants. Écrire des contrôles et juger un lien sont les deux idées de qualité et de sécurité que l'on oublie le plus vite.

**Ajouté.**
- « Better than yesterday? » (2B) : la veille, le jour n, et zéro visite qui n'est pas un jour manquant.
- « Ask any question to a list » (2B) : écrire une fonction qui reçoit une fonction.
- « The answer is right, the list is damaged » (6) : contrôler la réponse et l'état de la liste après l'appel.
- « Where do you go after signing in? » (6) : la redirection piégée. Une adresse étrange mène à l'accueil, on ne la répare pas.

**Vérifié.** 28 programmes faux refusés au contrôle prévu, 6 autres solutions acceptées, sur cinq graines.

**Empreintes.** Les deux projets changent seulement de rang (7 → 9 et 6 → 8) ; avec l'ancien rang, elles sont identiques. Ces modules ne sont pas dans QA9.

**Reste.** 11 compétences ATLAS avec un seul exercice. La plupart sont la réparation de fin de module ou un geste très précis : pas prioritaires.

**Limites.** Textes relus par moi seul. Une vraie boutique vérifie aussi la page de retour sur son serveur : la solution le dit.

## D-168 — « Practise again » commence par ce qui a été réussi avec un indice

**Constat.** Depuis D-165, un exercice réussi avec un indice peut être montré seul après 7 jours. L'accueil ATLAS le proposait déjà parmi d'autres, sans le dire.

**Décision.** Ces exercices passent en premier, avec « with a hint » et une phrase qui dit ce qu'on y gagne. Un exercice dont la solution a été vue garde son rang normal.

**Défaut trouvé en le testant.** Après « Start again », l'indice restait affiché jusqu'à la page suivante alors qu'il ne comptait plus. L'aide est maintenant redessinée tout de suite, aussi après « Restore ».

## D-169 — ATLAS modules 7, 8 et 10 : quatre exercices sur des gestes courants

**Pourquoi.** Quatre compétences n'avaient qu'un exercice : réponses en retard, événements, accord du visiteur, touches du clavier. Ce sont des gestes de tous les jours, et chacun avait une deuxième idée à montrer.

**Ajouté.**
- « Ask once, remember the answer » (7) : garder une réponse vraie pour plus tard, et afficher toujours celle du choix actuel.
- « Which field stops people? » (8) : mesurer un formulaire en gardant le nom du champ, jamais ce qui est tapé.
- « Yes to figures, no to adverts » (8) : deux usages, deux réponses ; une case cochée n'est pas une réponse tant qu'elle n'est pas enregistrée.
- « A menu under a button » (10) : dans un menu, se déplacer n'est pas choisir.

**Écarté.** Les rôles `menu` et `menuitem` : le contrat de page les refuse, et l'élargir demanderait un nouveau contrat pour un seul exercice.

**Vérifié.** 35 programmes faux refusés au contrôle prévu, 4 autres solutions acceptées. Le menu est essayé avec de vraies touches dans Chromium.

**Empreintes.** Sept exercices changent seulement de rang ; avec l'ancien rang, elles sont identiques. Ces modules ne sont pas dans QA9.

**Limites.** Textes relus par moi seul. Le menu ne se ferme pas quand le focus en sort : la solution le dit. L'exercice sur l'accord enseigne un comportement, pas le droit.

## D-170 — Recherche : les mots de tous les jours pour le web, et la compétence travaillée

**Mesure.** Une centaine de mots essayés sur le vrai index. « RGPD », « dropdown », « regex », « mode sombre » ou « rupture de stock » ne trouvaient rien d'utile.

**Décision.**
- Une trentaine d'autres noms ajoutés, en anglais et en français.
- Un exercice ATLAS se trouve aussi par la compétence qu'il fait travailler.
- L'étiquette dit « JavaScript » au lieu de « Experimental JavaScript » pour les modules corrigés. Les modules 2 et 3 la gardent : un test publié la fixe.

**Limite.** La liste vient de mon jugement. « recursion » ne trouve rien : le sujet n'est pas enseigné.

## D-171 — Finance : « From a question to a number », choisir soi-même la mesure

**Constat.** Tous les exercices de Finance nomment ce qu'il faut calculer. Au travail, on reçoit une question ordinaire et un rapport plein de chiffres : choisir la mesure est la moitié du travail, et rien ne l'exerçait.

**Décision.** Une leçon ouvre le chapitre « Executive Decision-Making ». Douze questions du quotidien (« Pour un euro de marketing, combien vend toute la boutique ? »), un rapport de dix-sept lignes, trois niveaux :
1. choisir la mesure parmi quatre, puis calculer avec cinq lignes ;
2. une question, le rapport entier, sans liste de mesures ;
3. trois personnes, trois questions, trois domaines.

Chaque mauvaise mesure choisie dit à quelle question elle répond. Chaque erreur de calcul courante est expliquée.

**Écarté.** Une séance « mélangée » de cas existants : les énoncés nomment déjà la formule, elle n'aurait rien ajouté aux révisions.

**Vérifié.** Réponses recalculées par une autre formule sur 300 tirages. Un test vérifie que la mesure n'est jamais nommée avant la correction.

**Défaut trouvé en regardant la page sur téléphone.** Dans les tableaux de Finance, un montant pouvait se couper : « €45,00 » puis « 0 ». Onze exercices touchés, dont neuf anciens. Corrigé : aucun mot ni chiffre coupé à 390 px ; à 320 px, deux tableaux défilent dans leur cadre.

**À auditer.** La formulation des douze questions, et le nom « Retention rate » pour la part des clients du trimestre passé qui rachètent. Après un retour à QA9, un exercice de cette leçon laissé ouvert arrête l'enregistrement de Finance, comme pour toute leçon créée après QA9.

## D-172 — Téléphone : plus de mots ni de montants coupés, l'établi JavaScript reprend sa largeur

**Origine.** Le défaut trouvé avec D-171 (« €45,00 / 0 ») avait échappé à toutes les vérifications précédentes, qui cherchaient seulement un débordement de la page. Un détecteur de mots coupés a donc été passé à 390 et 320 px sur les pages communes, toutes les leçons et corrections de Finance (tableurs exclus), les 225 pages Python et les 122 pages ATLAS.

**Trouvé et corrigé.**
- **Établi JavaScript d'ATLAS** : deux bandeaux portaient des noms de zones d'une autre grille et créaient une seconde colonne. À 320 px, l'éditeur faisait 153 px de large et la page 39 000 px de haut. Une seule colonne maintenant ; l'éditeur double aussi de largeur sur ordinateur. C'est la page technique secondaire, pas celle des leçons.
- **Bibliothèque, « Academy words »** : « Missio / n », « Passp / ort ».
- **Finance** : une ligne pouvait finir par « − » et la suivante commencer par « €14 », ce qui se lit comme un gain. Le signe reste avec son montant.

**Laissé.** Quelques morceaux de code dans des phrases (`products?q`, `$G$9`) se coupent encore à 390 ou 320 px ; le sens ne change pas.

**Non vérifié.** Les écrans après une réponse en Python et ATLAS, et un téléphone réel.

## D-173 — ATLAS : emporter sa page en vrais fichiers

**Constat.** En Python, un projet s'exporte en .zip. Dans ATLAS, rien ne sortait de l'Academy, sauf une sauvegarde JSON : impossible d'ouvrir seul la page construite, ou de la montrer à quelqu'un.

**Décision.** Un bouton « Download this page (.zip) » sous chaque page d'ATLAS : `index.html`, `style.css`, `script.js`, les images utilisées et un `README.txt`. Il est absent là où il n'y a pas de page (module 2, Git).

**Honnêteté.** Le README sépare ce que l'apprenant a écrit de ce que l'exercice donnait, et demande de le dire à la personne à qui on montre la page. Le téléchargement ne compte jamais comme preuve.

**Sécurité.** Aucun code n'est exécuté pour fabriquer les fichiers : du texte entre, du texte sort. Le code tourne ensuite dans la page ouverte par la personne, hors de l'Academy, comme si elle l'avait copié elle-même. Le Runner, son contrat et la CSP ne changent pas. Limite : le code d'une sauvegarde reçue d'un inconnu serait emporté tel quel.

**Vérification croisée.** Les 477 scénarios de test des 69 exercices sont rejoués sur les pages téléchargées, avec leurs solutions et de vrais gestes, dans un navigateur sans Runner. Résultat attendu partout. C'est la première preuve directe que la page simulée se comporte comme une vraie, pour les solutions de référence. Le code d'un apprenant peut encore révéler un écart.

**Limites.** Sur un téléphone, ouvrir un .zip est peu pratique. Les pages de « Talk to a server » jouent un faux serveur, ce que dit le README. Les scénarios du module 3 ne sont pas rejoués ; son panier est ouvert et cliqué.

## D-174 — ATLAS : un tri faux dans Chrome réussissait tous les tests

**Comment c'est apparu.** Les pages téléchargées (D-173) permettent de comparer le moteur des exercices (QuickJS) à un vrai navigateur. 7 818 essais ont été joués des deux côtés : solutions, autres réponses, et solutions abîmées au hasard. Puis 101 expressions courantes ont été comparées.

**Trouvé.**
1. `sort((a, b) => a.price > b.price)`, l'erreur de tri la plus classique : QuickJS trie, Chrome laisse la liste en désordre. L'exercice « sorting » était **réussi** avec ce code.
2. `(a, b) => a.price < b.price ? -1 : 1`, courant et juste dans Chrome : l'ordre des ex æquo s'inversait ici.
3. `localeCompare` : « Zebra » avant « apple », « Étui » à la fin. Aucune leçon ne l'emploie, mais un apprenant peut le faire.
4. `toLocaleString` : le nombre revenait sans mise en forme, sans le dire.

**Décision.** Le Runner suit Chrome, ou s'arrête et explique. Analyse des menaces et contrat : `EVALUATION-CONTRACT.md`, section 8. La leçon sur le tri dit aussi pourquoi `>` ne suffit pas.

**Écarté.** Avertir sans refuser : l'exercice serait resté réussi avec un code faux. Un nouveau fichier du Runner : les listes de fichiers servis sont fermées, y compris dans des tests publiés.

**Vérifié.** Tri : 40 000 listes, aucun écart avec Chrome. Comparaison de textes : 60 000 paires, aucun écart, sur un alphabet de lettres accentuées, chiffres et signes courants. Les écarts restants des essais sont des refus expliqués, des éléments cachés, l'espace entre deux choix d'une liste, ou la touche Tab, volontairement non transmise.

**À savoir.** Un apprenant qui a réussi avec ce tri garde son résultat ; s'il relance les tests, ils échouent. Au-delà de 64 éléments, l'ordre des ex æquo d'une fonction incohérente peut différer. Firefox et Safari n'ont pas été comparés sur ce point. Le défaut existe dans QA9.

## D-175 — ATLAS : le correcteur des pages ignorait les règles de `body`

**Méthode.** Les Modules 0, 0A, 1 et 1B lisent le CSS eux-mêmes, sans navigateur. Des pages avec des règles tirées au hasard ont été lues par le correcteur et dessinées par Chrome, élément par élément.

**Modules 0 et 1 : aucun écart** sur 700 pages (sélecteurs, priorités, `@media`, bordures et marges).

**Modules 0A et 1B, trouvé :**
1. Une règle `body { … }` n'existait pas pour le correcteur. Un titre coloré par `body { color: teal; }` recevait « Nothing sets the colour ». Un lien bleu illisible sur `body { background: #111111; }` était accepté.
2. Un champ de saisie prenait la couleur du texte autour de lui. Dans un navigateur, il garde la sienne.
3. `color: inherit`, très courant, était refusé avec « check the spelling ».
4. Un bouton qui devient gras ou prend une bordure en bas sous la souris « ne changeait pas ».

**Décision.** Les quatre sont corrigés. `html` et `body` existent toujours pour les règles et les couleurs ; `parent()` ne les montre pas, donc les autres contrôles ne changent pas. Le contrôle devient permanent dans la CI, avec trois navigateurs.

**Conséquence.** Une page acceptée avec un fond sombre sur `body` peut être refusée si elle est relancée. Les résultats enregistrés restent.

**À savoir.** Le raccourci `border` et ses parties (`border-color`, `border-top`) ne sont pas recomposés dans les Modules 0A et 1B : aucun contrôle ne mesure une bordure. Les couleurs propres à `select` et aux cases à cocher changent selon le navigateur : non comparées.

## D-176 — Les tests d'isolation du Runner ATLAS entrent dans la CI

**Trouvé.** Le Runner est livré depuis `prototypes/atlas-js-isolation-poc/`. Ses 42 tests d'isolation (32 dans un navigateur, 10 dans Node) n'étaient jamais lancés par la CI, et une modification de ce seul dossier ne la déclenchait même pas. D-174 a modifié ce Runner : les tests ont été lancés à la main, 42 réussis.

**Décision.** La CI se déclenche aussi sur ce dossier. Une partie de plus, « atlas runner, isolation », avec Chromium, en une minute environ. Aucun contrôle existant n'est retiré ni allégé. Une PR complète compte donc 14 contrôles verts, 15 si le socle Python est touché.

**À savoir.** Firefox et WebKit ne lancent pas ces 32 tests ; les tests ATLAS ordinaires y passent.

## D-177 — Une ligne de code dans une phrase est mise en forme en entier

**Trouvé** en relisant les écrans sur un téléphone simulé. Dès la première leçon, `<p>Open every day.</p>` n'avait que son début dans le cadre du code. `const total = price * quantity;`, `function (a, b) { … }`, `button:hover` se confondaient avec la phrase. 935 passages étaient touchés, sur 3 284 textes : consignes, leçons, indices, en ATLAS et en Python.

**Décision.** `code-text.mjs` lit maintenant une expression entière : valeurs et signes, déclaration, `if`/`for`/`function` avec son bloc, balise avec son contenu, règle CSS, objet, attribut. Les textes ne changent pas, seule leur présentation change. Une formule en mots (« ROAS = revenue ÷ spend ») reste une phrase.

**Écarté.** Écrire des marques dans chaque texte : 3 284 textes à relire, dont une partie est figée.

**Vérifié.** 627 morceaux nouveaux, dont environ la moitié relus un par un, aucun ancien morceau perdu, aucun caractère perdu. Cinq leçons regardées à 390 pixels.

**À savoir.** C'est une lecture par règles : quelques cas restent dans la phrase, par exemple un `;` juste après un appel, ou un nom simple comme `sort` ou `push`.

## D-178 — Finance et la barre du téléphone relues à l'œil

**Trouvé** en refaisant sur un téléphone simulé le trajet leçon, exercice faux, tableur, passeport.

- **Passeport : 36 compétences sur 230 avaient plusieurs lignes** quand plusieurs chapitres les travaillent. Un seul exercice de marge brute donnait « 2 skills practised » et deux lignes identiques.
- **Une formule coupée au mauvais endroit devenait fausse.** « Gross profit = net revenue − COGS = units × (price − unit cost) » s'affichait avec « COGS = units × (price − unit cost) » seul sur sa ligne.
- La barre du haut montrait « ATLAS · Exper… » : le nom du laboratoire prenait la place du titre.
- L'historique affichait un code (`fin.gp@1-1`) au lieu du nom de l'exercice.
- Dans une phrase, `spend < 0` n'était pas mis en forme alors que `cpa(spend, conversions)` l'était.

**Décision.** Une compétence a une seule ligne, dans le premier chapitre qui l'enseigne ; ses preuves comptent toujours, d'où qu'elles viennent. Une formule est coupée d'abord avant un signe « = ». Sur téléphone, la barre ne garde que le titre. L'historique nomme l'exercice.

**Conséquence.** Le nombre de compétences pratiquées en Finance peut baisser à l'écran : il était trop haut. Aucune donnée enregistrée ne change.

## D-179 — Les quatre missions Finance : la place de la réponse ne la donne plus

**Trouvé.** Les options d'une mission ne sont pas mélangées : c'est un cas fixe. Dans « Experimentation Review » et « Run a quarter », la bonne réponse était **la première à chaque étape**, et presque toujours la plus longue. On pouvait réussir sans lire.

**Décision.** Cinq étapes passent en nouvelle version, avec un autre ordre et des longueurs proches : `mission.exp.tests@3`, `mission.exp.quality@4`, `mission.quarter.cash@3`, `mission.quarter.luck@2`, `mission.qbr.margin@2`. Les anciennes restent. Chaque mauvais choix des quatre missions reçoit sa raison. Un test refuse une mission dont la place ou la longueur donne la réponse.

**Aussi.** Le dossier des quatre expériences se lit en fiches sur téléphone : sa dernière colonne, les remarques de l'équipe, était hors de l'écran. La page Missions n'annonce plus comme « à venir » des cas qui existent déjà ; il ne reste que le plan SEO.

**À savoir.** Le calcul demandé n'a pas changé. Les résultats déjà obtenus restent acquis.

## D-180 — Sur tablette, le menu a des mots

**Trouvé** en regardant pour la première fois les écrans à 768 et 1 024 pixels. Le menu n'y montrait que sept icônes. Un doigt ne fait pas apparaître d'infobulle : il fallait deviner.

**Décision.** Le nom est écrit sous chaque icône, sans élargir la colonne (76 pixels). Il tient aussi quand le texte du navigateur est doublé. Rien d'autre n'était cassé sur les pages regardées : accueil, laboratoires, missions, passeport, bibliothèque, un exercice Finance, Python et ATLAS.

**À savoir.** Écran simulé seulement, sans vraie tablette.

## D-181 — Mission « The SEO plan »

**Pourquoi.** La page Missions annonçait un plan SEO à venir. C'est aussi le métier visé par le parcours, et aucun exercice ne reliait encore une position dans un moteur de recherche à un résultat en euros.

**Décision.** Une cinquième mission Finance, au chapitre Acquisition, en 50 minutes environ. Une agence propose d'améliorer trois pages de Harbor & Pine. Quatre calculs : lire le rapport sans le nom de la marque ; passer des clics aux euros ; retirer les clics que la publicité apporte déjà ; trouver le mois où le travail est remboursé. Puis un avis écrit.

**Le piège voulu.** La requête la plus cherchée mène à la table, et chaque commande de table perd €5,40. Les résultats par commande sont ceux de la mission « The delivery question ».

**Ce que la mission ne promet pas.** Une position est présentée comme un objectif, jamais comme une garantie. Les taux de clic par position sont inventés pour cette boutique et le disent.

**Vérifié.** Toutes les réponses et tous les chiffres de l'avis modèle sont recalculés dans `seo-mission.test.mjs` à partir de ce que l'apprenant lit. Les erreurs habituelles et chaque mauvais choix ont leur explication.

**À savoir.** Textes écrits et relus par moi seul. Après un retour à QA9, un exercice de cette mission resté ouvert empêche Finance d'enregistrer, sans perte (même limite que D-171).

## D-182 — Projet Python « Which pages should we improve first? »

**Pourquoi.** La mission SEO fait calculer trois recherches à la main. Le vrai travail commence avec le rapport complet : deux mois, 64 lignes, le nom de la marque écrit de six façons.

**Décision.** Un projet d'entraînement sur la page Projects, comme les trois autres de Harbor & Pine. Trois fonctions à écrire : reconnaître le nom de la boutique, faire les totaux par page, estimer le gain en euros. Puis un avis écrit.

**Ce que l'apprenant découvre.** La page la plus affichée (la table), la page la plus cliquée (le guide) et la page qui peut rapporter le plus (les étagères) sont trois pages différentes.

**Vérifié.** Chiffres recalculés sans Python. 17 erreurs habituelles refusées par les tests du projet (moyenne des positions non pondérée, taux arrondi trop tôt, deux mois comptés pour un…). Une autre écriture correcte donne la même sortie. Essai complet dans le vrai Runner, Chromium.

**À savoir.** Données inventées, produites par `tools/make-search-dataset.py`. Le Runner n'est pas touché.

## D-183 — ATLAS : la page dans une liste de résultats, et le cas « From a search to a sale »

**Pourquoi.** Aucun exercice d'ATLAS n'apprenait à écrire le titre et la description qu'on voit avant d'ouvrir une page. La mission SEO (D-181) et le projet Python (D-182) finissaient donc sans la page elle-même.

**Décision.**
- Une neuvième étape au Module 1B, après le projet pour ne pas changer les numéros déjà figés. L'apprenant répare la page des étagères : titre, description, un sujet et trois parties, texte des liens.
- L'aperçu montre d'abord une imitation du résultat de recherche. Elle suit le code.
- Une promesse se vérifie : chaque chiffre du résultat doit être dans la page. « Three days » et « 3 days » sont la même promesse. « best » est refusé, car rien ne le prouve.
- La page Missions a un second cas en quatre étapes : calculer à la main, lire le rapport, réparer la page, décider.
- La recherche comprend « seo », « google », « meta description ».

**Sécurité.** `page-engine.mjs` lit maintenant `<title>` et les `<meta>`. Leur texte passe par `escapeText`, dans un bloc écrit par Academy ; aucune adresse n'est un lien. CSP et bac à sable inchangés. Trois attaques ajoutées aux tests.

**Corrigé au passage.** Dans tout le Module 1B, un document complet (`<html>`, `<head>`) téléchargé en .zip se retrouvait à l'intérieur d'un autre. Le compteur aurait affiché « Activity 9 of 8 ».

**Vérifié.** 20 erreurs habituelles refusées avec leur explication, trois autres façons correctes acceptées, écrans regardés à 390 px et à 1280 px.

**À savoir.** La coupe à 60 et 160 signes est approximative. Les contrôles comparent des chiffres, pas le sens des phrases. Textes relus par moi seul.

## D-184 — Mission « Did the work pay? »

**Pourquoi.** Le cas SEO s'arrêtait au plan. Le cours explique la comparaison avec un témoin, mais l'apprenant ne vérifiait jamais une décision qu'il avait lui-même prise.

**Décision.** Une dernière étape, dix mois plus tard. L'agence écrit que les clics ont été multipliés par quatre, « grâce à nous ». Quatre calculs : la hausse ; la part due au travail, page par page, en comparant avec les pages non modifiées ; la valeur en euros ramenée à un mois ordinaire ; ce qu'il faut payer ensuite.

**Ce que l'apprenant découvre.** La phrase de l'agence est vraie et ne prouve rien. Une page a réussi, l'autre a seulement suivi la saison. L'argent déjà payé n'est pas une raison de continuer.

**Vérifié.** Réponses et chiffres de l'avis modèle recalculés par un test indépendant. Les contrôles existants ont refusé la première version (bonne réponse toujours la plus longue, boutique non annoncée comme fictive) ; corrigé avant tout commit.

**À savoir.** Chiffres inventés, un seul mois comparé : l'avis modèle le dit. Les pages « non modifiées » supposent la même saison pour tous les produits.

## D-185 — Python : un contrôle qui échoue dit ce que le code a donné

**Pourquoi.** 340 contrôles des exercices sur 1 356 n'avaient pas de message. L'apprenant lisait la condition attendue, jamais son propre résultat. Une centaine d'autres montraient une valeur seule, sans dire si c'était la sienne ou la bonne. C'est le moment où un débutant abandonne.

**Décision.** Comme `pytest`, le Runner lit le contrôle avant de l'exécuter. En cas d'échec, il montre la condition, la valeur de chaque côté, ce qui a été donné à la fonction et, pour une liste ou un dictionnaire, où est la première différence. Les tests écrits par l'apprenant dans ses projets en profitent aussi. Les messages déjà rédigés par un exercice ne changent pas.

**Ce qui ne change pas.** Aucun exercice, aucun test publié, aucune version. Chaque côté est calculé une seule fois, dans le même ordre. Le verdict reste celui de Python.

**Vérifié.** Ancien et nouveau `harness.py` comparés sur 2 390 programmes (bonnes réponses, mauvaises réponses, réponses abîmées automatiquement) : 8 594 contrôles, même verdict partout. 794 échecs montrent maintenant les valeurs.

**Sécurité.** `harness.py` est modifié, sans fichier ajouté au Runner. Un message reste sous 600 signes. Il est affiché comme du texte, jamais comme du HTML. Une valeur qui refuse de s'afficher ne casse pas le contrôle.

**À savoir.** 27 échecs sur 821 gardent la condition seule, car elle porte sur toute une boucle ou un « ou ». Les programmes abîmés viennent de règles automatiques, pas de vrais débutants. Relu par moi seul.

## D-186 — ATLAS : « NaN », « undefined », « null » et « [object Object] » expliqués

**Pourquoi.** 277 vérifications lancées sur 67 exercices avec le code de départ ou une solution abîmée, et 734 échecs lus. Les messages disent déjà le geste, l'attendu et l'obtenu. Mais une page qui affiche « Total: €NaN » n'aide pas quelqu'un qui n'a jamais vu ce mot.

**Décision.** Quand un de ces mots apparaît dans le résultat obtenu et pas dans l'attendu, une phrase dit ce qu'il signifie et où regarder. Une seule fois par vérification. Une fonction qui ne rend rien a sa propre phrase. Deux erreurs sans conseil en ont un : « not an object », et une erreur sur une ligne de la boutique causée par ce qu'une fonction de l'apprenant a rendu.

**Ce qui ne change pas.** Aucun correcteur, aucun exercice, aucune donnée enregistrée, rien dans le Runner.

**Python, même règle.** `np.float64(0.5)` s'affiche `0.5` dans les résultats des contrôles, et `nan` est expliqué une fois. Seul l'affichage change.

**Regardé et laissé.** Le grand atelier JavaScript (16 300 pixels de haut sur téléphone) reste la page de diagnostic voulue par D-011. Aucun exercice n'y mène : on n'y va que par son bouton, en bas de la page ATLAS.

**À savoir.** Seule la première raison probable est donnée ; la cause peut être ailleurs. Phrases relues par moi seul.

## D-187 — ATLAS : un second cas pour deux compétences qui n'en avaient qu'un

**Pourquoi.** Huit compétences d'ATLAS n'avaient qu'un exercice. On ne pouvait pas les retravailler sur un cas neuf : refaire le même prouve surtout la mémoire.

**Décision.** Deux exercices de plus, chacun après le projet de son module pour garder les numéros figés.
- *Repair the saved products* (Module 10) : quatre messages de clients. Des « × » sans nom, une place perdue après un retrait, un bouton qui change de nom au lieu de dire son état, un changement que personne n'entend. Aucun de ces défauts n'est celui du premier audit.
- *The phone number that disappeared* (Module 12) : une ligne partie sans que personne le dise. Le message qui paraît coupable ne l'est pas.

**Ce qui ne change pas.** Aucune compétence nouvelle, aucun exercice existant (empreintes identiques), rien dans le Runner ni dans le stockage.

**Vérifié.** 13 erreurs habituelles refusées pour la page, 7 pour la recherche ; une autre écriture correcte acceptée pour chacune ; les commandes Git comparées au vrai Git. Le point de départ ne donne aucun point.

**Restent à un seul exercice :** `decision-tool` et `debug-repair` (des projets), `forms-debug` (son test publié fixe la liste du module), `lists-debug`, `page-repair`, `page-search`.

**À savoir.** Après un retour à QA9, ces modules n'existent pas : rien n'est perdu, rien n'est affiché. Textes relus par moi seul.

## D-188 — ATLAS : deux autres pages à réparer, et des images qui se déforment vraiment

**Pourquoi.** Suite de D-187 : `lists-debug` (Module 5) et `page-repair` (Module 1B) n'avaient encore qu'un exercice.

**Décision.**
- *Repair the restock page* (Module 5) : aucune erreur dans la console, mais des résultats faux. Quatre remarques, deux causes : des prix gardés en texte, et la confusion entre ce qui est affiché et la liste entière.
- *Nobody receives the letter* (Module 1B) : une page d'inscription. Le défaut le plus coûteux ne se voit pas : le champ n'a pas de `name`, donc l'adresse n'est jamais envoyée.
- Les cinq dessins de la boutique portent `preserveAspectRatio="none"`. Avant, une mauvaise hauteur laissait des bandes vides alors que les leçons parlent d'une image écrasée. Trouvé en regardant la capture de la nouvelle page.

**Ce qui ne change pas.** Exercices existants (empreintes identiques), compétences, Runner, stockage. Le module ajouté à la fin garde les numéros figés.

**Vérifié.** 17 erreurs habituelles refusées, une autre écriture correcte acceptée pour chacune, chaque remarque reproduite dans un vrai navigateur (dont le contenu réellement envoyé par le formulaire, avant et après). Les images des solutions comparées avant et après : identiques, à un lissage de bord près.

**Limites.** Textes relus par moi seul. Dans un fichier .zip téléchargé avant cette version, les dessins gardent l'ancien comportement.

## D-189 — Module 1B : un guide que personne n'ouvre

**Pourquoi.** `page-search` était la dernière compétence d'ATLAS, hors projets et hors module figé par un test publié, avec un seul exercice. Elle ne montrait qu'une page produit. Or une recherche « comment faire » attend une réponse, pas un produit.

**Décision.** *A good guide that nobody opens* : un article dont le titre a été copié d'une autre page, dont la description promet 10 minutes au lieu de 12 heures, avec deux `<h1>` et des titres en gras. Les cinq règles de lecture sont maintenant communes aux deux exercices ; seuls les mots du sujet changent.

**Défaut corrigé au passage.** « One bottle » dans la description était lu comme le chiffre 1, donc refusé comme une promesse absente de la page. Cela touchait aussi le premier exercice. Le mot « one » n'est plus un chiffre à prouver ; « 1 » écrit en chiffre l'est toujours.

**Vérifié.** 9 erreurs habituelles refusées avec une phrase utile, deux autres écritures correctes acceptées, messages du premier exercice identiques (ses tests n'ont pas changé), aperçu regardé avant et après.

**Limites.** Les nombres de vues et de clics sont inventés. Les contrôles comparent des mots et des chiffres, pas la qualité de la phrase. Textes relus par moi seul.

**Restent à un seul exercice :** `decision-tool` et `debug-repair` (des projets), `forms-debug` (son test publié fixe la liste du module).

## D-190 — HTML et CSS : la même page, écrite autrement, est acceptée

**Pourquoi.** « One bottle » refusé à tort (D-189) posait la question pour toutes les leçons. J'ai réécrit automatiquement les solutions de 28 façons qui donnent la même page dans un navigateur : guillemets simples, balises en capitales, `rem`, `rgb()`, commentaires, mots dans un `<strong>`, fins de ligne Windows, etc.

**Trouvé, puis corrigé.** Deux refus injustes seulement :
- `rgb(27 98 87)`, l'écriture moderne sans virgules, était refusé. Dans une bordure, le conseil était même faux : « add a unit to 98: 98px ».
- `&euro;`, `&eacute;` et les autres noms courants restaient affichés tels quels, donc le prix ne correspondait plus.

**Écarts voulus.** `!important`, `:root` et `var()` restent hors du cours, avec un message qui le dit.

**Vérifié.** Les réécritures sont devenues un test permanent (`atlas/same-page.test.mjs`) sur les Modules 0A, 0, 1 et 1B. Aucun exercice n'a changé. Les caractères décodés passent toujours par `escapeText` avant d'être affichés.

**Limites.** Après un retour à QA9, une page qui utilise ces deux écritures y serait de nouveau refusée ; le texte de l'apprenant n'est pas touché. Les Modules 2 à 12 (JavaScript) ne sont pas couverts par ce test : ils ont leur liste d'autres bonnes réponses.

## D-191 — JavaScript et Python : le même code, écrit autrement

**Pourquoi.** Même question que D-190, pour le code : un correcteur strict ne doit refuser que ce qui est faux.

**Mesure.**
- JavaScript : 71 exercices des Modules 2B et 4 à 11, 1 282 réécritures (sans point-virgule, `i++`, fonctions fléchées, textes entre accents graves, `forEach`, `==`, `+texte`…). Aucun refus injuste. 1 021 passent ; les autres utilisent un outil absent de l'espace de travail (`innerHTML`, `onclick`…), ou changent vraiment le comportement, et sont annoncées.
- Python : 200 exercices, 2 104 réécritures (variables renommées, `format`, boucles à la place des compréhensions, `if __name__ == "__main__"`…). 16 refus, tous pour un paramètre renommé alors que les tests l'appellent par le nom de la consigne ; l'aide dit déjà de reprendre la ligne `def`.

**Corrigé : trois conseils JavaScript qui orientaient mal.**
- `DOMContentLoaded` et `window.onload`, présents dans la plupart des tutoriels : la page dit d'enlever l'enveloppe et de garder ce qu'elle contient.
- Une fonction demandée, écrite à l'intérieur d'une autre : la page disait qu'elle n'existait pas.
- `element.ariaInvalid = …` : la page donne la bonne écriture.

**Limites.** Réécritures automatiques, pas de vrais débutants. Mesure faite une fois avec TypeScript et Prettier, qui ne sont pas dans le projet : elle n'est pas un test permanent, contrairement à D-190. Les Modules 2 et 3 d'ATLAS ont été mesurés à part, dans le navigateur : 153 réécritures, aucun refus injuste ; leur phrase sur un outil absent ne parle plus de « isolated prototype ».

## D-192 — Tableur : dire quand un `ROUND` arrive trop tôt

**Pourquoi.** Même mesure que D-190 et D-191, sur les 21 exercices de tableur : 288 réécritures des formules (minuscules, espaces, `$`, `=+`, `;`, liste de cellules à la place d'une plage, noms français…). Tout ce qui est juste est accepté, et `SOMME` ou `MOYENNE` reçoivent le nom anglais. Un cas était mal expliqué : arrondir au milieu d'un calcul.

**Avant.** La cellule arrondie semblait juste, la suivante était refusée avec « a figure may be typed inside the formula » (faux), ou sans aucune phrase.

**Décision.** Si la formule devient juste une fois ses `ROUND` retirés, la correction le dit. Le verdict ne change jamais : seule la phrase change.

**Limite.** `IFERROR` et `COUNT` restent refusés dans les anciennes feuilles qui ne les enseignent pas, avec la liste des fonctions disponibles.

## D-193 — Finance : « 1.290 » n'est plus compté faux sans un mot

**Mesure.** 393 champs chiffrés, 2 cas chacun, 27 façons d'écrire la bonne réponse (unités, signe moins, espaces, virgules…).

**Trouvé.**
- « 1.290 », façon courante d'écrire 1290 dans plusieurs pays, était lu 1,29 et compté faux : 177 cas sur 195. « 1,290 » était déjà demandé à nouveau.
- « 1 290 », « 1'290 », « 1290. », « (45) » ou « ~0.4 » n'étaient pas comptés, avec une phrase générale.

**Décision.** « 1.290 » est demandé à nouveau quand la réponse attendue vaut au moins 1 000 ; rien n'est enregistré. Pour les autres écritures, la page donne la forme qu'elle sait lire : « Write 1290 ». Le refus des séparateurs reste : un test publié le fixe.

**Limites.** La question posée pour « 1.290 » laisse deviner que l'ordre de grandeur attendu est en milliers. Un `$` n'est jamais retiré : ce n'est pas la bonne monnaie. Défaut présent dans QA9.

## D-194 — Git simulé : trois écritures courantes acceptées

**Mesure.** 172 réécritures des 11 exercices Git (`checkout -b` pour `switch -c`, `--cached`, `reset HEAD`, messages entre guillemets simples, lignes vides…).

**Trouvé.** `git commit -m"Texte"`, `git merge --no-ff` et `--ff-only` répondaient « not part of this course », alors que ce sont de vraies commandes, courantes dans les tutoriels.

**Décision.** Le Git simulé les exécute, y compris `-am"Texte"` et `git pull --ff-only`. Les scènes et le travail au hasard sont comparés au vrai Git : même dossier, mêmes branches, mêmes commits, même succès ou échec. `-ma` reçoit une phrase claire : le vrai Git prendrait « a » pour message.

**Limites.** `&&` reste refusé avec « Write one command on each line ». `--rebase` reste hors du cours.

## D-195 — Deux exercices récents laissaient passer une faute

**Mesure.** La mesure de D-157 est refaite sur les 17 activités ATLAS ajoutées depuis : 373 fautes glissées dans 13 corrigés JavaScript, 17 passent. Je les ai lues, ainsi que celles des quatre pages HTML.

**Trouvé.**
- `atlas.forms-steps-days` : refuser le jour 1 passait, alors que la consigne dit « The first day is day 1 ».
- `atlas.forms-access-menu` : un menu qui s'ouvre avec n'importe quelle touche passait.

**Décision.** Une situation de plus pour chacun, et la faute rejoint les mauvaises réponses que la CI doit refuser. Les empreintes changent sans changer de version : ces deux exercices n'ont jamais été en ligne (absents de QA9).

**Laissé.** Les autres fautes qui passent ne changent rien d'utile. Dans un menu ouvert, une fermeture sur une autre touche qu'Échap reste non testée : le banc n'envoie que les flèches, Home, End, Tab et Échap.

## D-196 — Mission « Can the assistant write our product pages? »

**Pourquoi.** Le parcours annonce des compétences en IA, mais tout ce qui en parlait demandait d'écrire du Python. Rien pour quelqu'un qui dirige sans coder.

**Décision.** Une mission de quatre calculs et une recommandation, dans « Business Finance », avec des compétences déjà existantes :
1. comparer un texte écrit par un assistant à la fiche du produit : confirmé, contredit, ou absent de la fiche ;
2. compter les erreurs d'un essai de 40 textes, et ce que cela dit des 200 pages ;
3. trouver le prix d'un texte fini, relecture comprise : 4,25 € et non 0,10 € ;
4. chiffrer ce qui arrive si personne ne relit.

**Ce que l'apprenant découvre.** L'assistant fait économiser de l'argent si quelqu'un relit. Le brouillon est presque gratuit ; répondre de ce qu'il dit ne l'est pas.

**Vérifié.** Réponses et chiffres recalculés par un test indépendant ; 38 mauvaises réponses courantes et 9 options fausses expliquées ; parcours complet dans un navigateur.

**À savoir.** Tous les chiffres sont inventés : le cours dit de mesurer soi-même, sur ses propres cas. Aucun produit réel n'est nommé. Les suites d'une fausse garantie sont évoquées avec prudence, sans conseil juridique. Après un retour à QA9, un exercice de cette mission laissé ouvert arrête l'enregistrement Finance, sans perte (comme D-181).

**Au passage.** Dans les tableaux, une colonne de phrases se lit maintenant depuis la gauche, au lieu d'être alignée à droite comme des nombres.

## D-197 — La page Missions commence par un sommaire

**Pourquoi.** Relue sur téléphone : environ 4 400 px, sans rien dire au départ de ce qu'elle contient. La liste des missions sans code, la plus simple pour commencer, arrivait après 2 800 px.

**Décision.** Quatre lignes en haut, avec l'avancement réel (« 1 of 7 done ») et un saut vers chaque partie, au clavier aussi. Même présentation que le Passeport. « Finance & Analytics missions » devient « Missions without code » : c'est ce que l'apprenant veut savoir.

**Recherche.** « chatbot », « copywriter », « product description » et « fact check » trouvent maintenant les activités sur l'IA.

## D-198 — Mission « Should we win back quiet customers? »

**Pourquoi.** Relancer d'anciens clients avec un bon de réduction est une campagne courante, et facile à mal lire : on compte tous ceux qui reviennent. Aucune activité ne réunissait la rétention, le groupe témoin et le coût du bon.

**Décision.** Mission sans code, dans « Customer Economics ». Quatre étapes : qui est vraiment silencieux ; lire le test ; passer en euros ; comparer deux e-mails. Puis le conseil au propriétaire. La lettre ramène 20 clients de plus et fait perdre 416 € : les bons des 28 clients qui revenaient seuls coûtent plus que les lettres.

**Ce que la mission dit aussi.** L'écart de l'e-mail simple (40 contre 28 sur 400) peut tenir en partie au hasard : le corrigé le dit et garde un groupe sans message. L'e-mail ne part qu'aux personnes qui l'ont accepté.

**Limites.** Chiffres inventés. Textes relus par moi seul. La mission enseigne une conduite, pas le droit. Retour à QA9 avec un exercice de cette mission ouvert : même effet que D-196.

## D-199 — Le brief d'une mission nomme les leçons utiles

**Défaut.** Les leçons sur lesquelles une mission s'appuie n'étaient écrites que dans la page du chapitre. Depuis la page Missions, la recherche ou Today, un débutant ouvrait la mission sans le savoir. Défaut présent dans QA9.

**Décision.** Le brief liste ces leçons, avec leur durée, un lien, et « ✓ practised » dès qu'un exercice de la leçon est réussi. C'est un conseil, jamais un verrou.

**Limite.** « practised » veut dire un exercice réussi, pas la leçon maîtrisée.

**Suite.** Sur Today, « Deep work » proposait toujours la première mission du programme. Il propose maintenant la mission commencée, sinon celle dont le plus de leçons ont été pratiquées, sinon la première.

## D-200 — Les projets Python se lisent avant de se créer

**Défaut.** Dix projets guidés existaient, mais la page « Your projects » montrait un réglage d'éditeur, puis une liste déroulante réglée sur « Empty project ». Aucun but, aucun niveau, aucun lien depuis les modules. Les cas de la page Missions demandaient de retrouver un titre dans cette liste. Défaut présent dans QA9.

**Décision.** Chaque projet a une ligne dépliable : but, module à connaître avant, nombre de fichiers à écrire, consignes. « Start this project » le crée, « Continue » rouvre le même. Les modules et les cas de Missions mènent droit au bon projet. Le formulaire reste, pour ses propres idées.

**Écarté.** Créer le projet dès le clic sur un lien : un projet ne se supprime pas, un clic de curiosité laisserait une trace.

**Sûreté.** Un projet personnel qui porte déjà le nom n'est jamais touché : le guidé prend « -2 ».

**Limite.** L'ordre et les modules conseillés sont mon jugement. « Written » veut dire que le code manquant a été remplacé, pas que les tests passent.

**Recherche.** Elle ne trouvait aucun projet Python. Les dix y sont.

## D-201 — Un projet Python peut être terminé

**Défaut.** Le laboratoire ne savait pas dire qu'un projet est fini : « Run Harbor & Pine » et les cas restaient « Started » pour toujours, et le nouveau sommaire (D-197) n'aurait jamais affiché tout fait.

**Décision.** Un projet guidé est terminé quand trois choses déjà enregistrées sont vraies : plus de code manquant, une conclusion écrite, toute l'auto-évaluation cochée. L'écran dit ce qui reste. Aucun changement du format de sauvegarde, aucune migration.

**À auditer.** C'est le jugement de l'apprenant, et l'écran le dit (« by your own assessment ») : les tests du projet ne sont pas exigés, car leur résultat n'est pas enregistré. Rien n'entre dans le passeport.

## D-202 — Passeport vide et formules : moins à lire d'un coup

**Passeport.** Sans aucun exercice réussi, il affichait les longues règles de chaque laboratoire. Finance et Python disent maintenant une phrase ; leurs règles reviennent avec la première compétence, ou avec « Also show the skills not practised yet ». ATLAS garde ses règles visibles, dans leur petit cadre : trois tests publiés l'exigent, et je ne les modifie pas.

**Bibliothèque.** Plus de 70 formules en une seule liste : elles sont groupées par chapitre. La recherche cache les groupes vides.

## D-203 — Tableur : les fonctions de texte

**Manque.** Le tableur ne savait ni couper ni nettoyer un texte. Or un export publicitaire commence par là : noms tapés de trois façons, pays caché dans le nom de campagne, montants « 1,290.50 EUR ».

**Décision.** Une extension versionnée, `sheet-texts@1` : quatorze fonctions, plus `ISNUMBER` et `ISERROR` dans `IF`. Seules les feuilles qui la demandent la lisent ; les autres gardent leur grammaire mot pour mot. Contrat et sécurité dans `sheet/TABLES.md`. Une leçon et trois exercices l'utilisent.

**Réponse en texte.** Comparée lettre par lettre, car la casse et les espaces sont l'exercice ; le signe ␣ montre les espaces. Elle est enregistrée comme seule option du champ, avec `expected: 0` : une version plus ancienne refuse un `expected` qui n'est pas un nombre.

**Vérifié.** 281 formules comparées à LibreOffice : 251 identiques. Les 30 autres sont expliquées dans `TABLES.md`, dont 27 avec `TEXTBEFORE` ou `TEXTAFTER`, absents de cette version. Excel n'a pas été testé.

**Corrigé en route.** « pine » tapé dans la formule passait : le nom change maintenant dans les variantes.

**À auditer.** Textes relus par moi seul. Après un retour à QA9 avec un de ces exercices ouvert : même effet que D-196.

## D-204 — SQL : nettoyer et couper un texte

**Manque.** Même trou que dans le tableur (D-203) : aucune activité SQL ne lisait un texte.

**Décision.** Deux exercices entre « The first quarter » et « How many customers came back? » : « One channel, three spellings » (`LOWER`, `TRIM`, regrouper sur la valeur propre) et « The country inside the campaign name » (`INSTR`, `SUBSTR`, `CASE`). Le second demande une ligne `unknown` pour les noms sans signe, afin que le total reste juste. Ils ont leurs propres tables, `ads.sql` ; les exercices existants ne changent pas.

**Conseils.** Quand la ligne attendue et la ligne reçue se ressemblent, la page dit pourquoi : casse ou espace, décimales perdues, groupe coupé en plusieurs lignes. Cela vaut pour toutes les leçons SQL.

**Compare.** Une neuvième question : lire la première lettre d'un code avec les quatre outils.

**À auditer.** Textes relus par moi seul. Les deux exercices sont inconnus de QA9.

## D-205 — Tableur : compter avec des dates

**Manque.** Le tableur ne savait pas lire une date. Délais de livraison, revenus par mois et comparaison d'un jour avec le même jour de la semaine passée étaient donc impossibles.

**Décision.** Une extension versionnée, `sheet-dates@1` : huit fonctions, dont `EDATE`, `EOMONTH` et `WEEKDAY`. Comme dans un vrai tableur, une date est un nombre de jours ; seul l'affichage change. La réponse enregistrée reste un nombre, donc le format de sauvegarde ne bouge pas. `TODAY` est refusé : le résultat changerait chaque matin. Contrat dans `sheet/TABLES.md`.

**Leçon.** « Days, weeks and months in a sheet », trois exercices : livraisons en retard, trois mois à cheval sur la nouvelle année, semaine contre week-end. Les conseils nomment l'erreur : « +30 » pour un mois, `DAY(C2)-DAY(B2)`, semaine qui commence le dimanche.

**Vérifié.** 278 formules comparées à LibreOffice, toutes identiques. Excel n'a pas été testé.

**Corrigé en route.** Une division fautive recevait un conseil sur la variance, hors sujet : il ne sort plus que dans les feuilles d'origine.

**À auditer.** Textes relus par moi seul. Après un retour à QA9 avec un de ces exercices ouvert : même effet que D-196.

## D-206 — Mission : le rapport du lundi, de l'export brut au message

**Manque.** Chaque technique de tableur avait sa leçon, mais aucun travail ne les réunissait. C'est pourtant la tâche la plus courante d'un junior.

**Décision.** Neuvième mission, « The Monday report ». Le tableau de bord annonce +107 %. L'apprenant nettoie l'export (noms, remboursements, commande en double), compare deux vraies semaines, répartit par canal, puis lit le résultat : +31 %, dont la moitié de la semaine vient d'un seul hôtel. Il écrit ensuite au patron. C'est la première mission faite dans le tableur ; aucun nouveau format de sauvegarde.

**Correcteur.** Les essais de fautes ont montré de mauvais conseils sous `IF` (« Use D2 » pour un mot répété, « A$4 » par hasard). Ils ne sortent plus. Nouveaux conseils : ligne comptée deux fois, colonne oubliée, titre de colonne non utilisé, division à l'envers, date sans fin, `G:G`. Ils valent pour toutes les feuilles de tableaux. La note ne change pas.

**Correction des grandes feuilles.** Au-delà de douze cellules, les cellules à réparer viennent d'abord, les justes sont repliées.

**Test changé.** `why-not.test.mjs` (à moi, non publié) demandait que la place de la bonne réponse change dans une mission. Avec une seule question à choix, il refuse maintenant seulement la première place.

**À auditer.** Chiffres inventés, textes relus par moi seul. Après un retour à QA9 avec un exercice de cette mission ouvert : même effet que D-196.

## D-207 — Leçon : ce que coûte une promotion

**Manque.** La finance expliquait la contribution et une baisse de prix, mais rien n'apprenait à répondre à « on fait −20 % cette semaine ? ». C'est une des premières questions posées à un marketeur.

**Décision.** Leçon « What a promotion costs », trois exercices : commandes nécessaires pour gagner autant, promotion lue avec la semaine creuse qui suit, livraison offerte à partir d'un montant. Une compétence en trois facettes, six questions.

**Règle citée.** Dans l'Union européenne, le prix « avant » est normalement le plus bas des 30 derniers jours (directive 98/6/CE, article 6 bis). La leçon renvoie au juriste pour les exceptions. Vérifié le 26 décembre par une recherche web qui cite la directive consolidée ; les États peuvent prévoir d'autres règles (produits périssables, produits récents, baisses progressives).

**À auditer.** Chiffres inventés, textes relus par moi seul. Après un retour à QA9 avec un de ces exercices ouvert : même effet que D-196.

## D-208 — Deux leçons de canal : la valeur d'un clic et l'e-mail

**Manque.** On calculait un coût par clic, mais rien ne disait jusqu'où monter une enchère. L'e-mail, canal quotidien, n'avait aucune leçon.

**Décision.** « What is a click worth? » : prix maximum d'un clic, recherches à arrêter, enchère plus haute jugée sur ce qu'elle ajoute. « E-mail: read a newsletter in euros » : taux sur les e-mails arrivés, euros pour 1 000 e-mails, coût des lecteurs qui partent. Six exercices, douze questions, deux compétences. Les ouvertures sont présentées comme peu fiables.

**À auditer.** Chiffres inventés, textes relus par moi seul. La remarque sur les ouvertures est confirmée par des fournisseurs d'e-mail (recherche web du 26 décembre) ; la page d'Apple n'a pas été trouvée. Après un retour à QA9 avec un de ces exercices ouvert : même effet que D-196.

## D-209 — Mission de statistiques : « The bigger basket »

**Manque.** Douze leçons de statistiques, aucune mission. Or l'erreur la plus courante d'un rapport est un panier moyen qui monte à cause d'une seule commande.

**Décision.** Une histoire en quatre étapes : la grosse commande derrière la moyenne ; ce que le hasard explique ; panier moyen contre revenu par visiteur ; la taille de test qu'il faudrait. Conclusion honnête : cette boutique est trop petite pour prouver un gain de 2,5 centimes par visiteur (treize ans de test). On garde la version gratuite et on ne paie pas.

**Limites.** La formule de taille d'échantillon donne un minimum : elle ne tient pas compte de la puissance, et l'énoncé dit « at least ». Chiffres inventés, textes relus par moi seul. Retour à QA9 : même effet que D-196.

## D-210 — Mission d'analyse : « Who made the sale? »

**Manque.** Le chapitre avancé n'avait pas de mission. Additionner les ventes de plusieurs outils publicitaires est pourtant une erreur de tous les jours.

**Décision.** Trois outils réclament 3 600 commandes, l'entreprise en a 3 000. On additionne, on essaie deux règles de partage, puis on coupe chaque canal dans la moitié des régions. La décision se prend avec les deux bouts de l'intervalle : les publicités sociales gagnent même au plus bas, la recherche perd même au plus haut. On commence par les publicités sur le nom de l'entreprise, faciles à remettre.

**Limites.** L'intervalle ne compte que le hasard des commandes ; de vraies régions varient davantage. L'énoncé dit que les deux moitiés vendaient autant avant le test. Chiffres inventés, textes relus par moi seul. Retour à QA9 : même effet que D-196.

## D-211 — Projet Python : « Write the Monday report once »

**Manque.** La mission du lundi s'arrêtait au tableur. La suite naturelle est de ne plus refaire ce travail chaque semaine.

**Décision.** Un projet Python avec les mêmes commandes (dès la n° 701, ligne par ligne) et quatre semaines avant elles. Trois fonctions à écrire, neuf tests. Le programme donné écrit le rapport de n'importe quelle semaine et prévient quand l'export s'arrête trop tôt. Nouveau parcours « The report of every Monday » sur la page Missions : à la main, le message, puis le programme.

**Contrôle.** 22 erreurs habituelles essayées, toutes refusées ; une autre écriture juste passe. Ce banc a trouvé une faiblesse dans un de mes tests (modifier l'export d'origine n'était pas vu) : corrigé avant publication.

**Limites.** Chiffres inventés, textes relus par moi seul. Retour à QA9 avec ce projet commencé : son code accepte un modèle inconnu, donc le travail reste, sans sa consigne ni son corrigé (lu dans le code, non essayé).

## D-212 — ATLAS : le lien partagé, et le prix lu par les moteurs

**Manque.** Le Module 1B enseignait le titre et la description d'un résultat de recherche. Rien sur la carte d'un lien partagé (Open Graph), ni sur les données de produit (JSON-LD), deux tâches courantes d'un responsable de boutique en ligne.

**Décision.** Deux activités à réparer, « The link that shows no picture » et « The price that nobody changed », et une compétence. L'aperçu imite la carte et la ligne de prix. Les vieux avis inventés doivent être retirés.

**Sécurité.** Le moteur lit maintenant un seul type de script, celui des données : retiré du HTML, lu comme texte, jamais exécuté ni recopié dans l'aperçu. Quatre attaques ajoutées au test de l'aperçu, et toutes les anciennes rejouées avec la carte et la ligne de prix affichées. Le Runner n'est pas touché.

**Stockage.** 101 exercices de ce type existent : la limite par personne passe de 100 à 150. Elle ne change pas le format.

**Limites.** Ces contrôles ne remplacent pas l'outil d'un moteur ou d'un réseau. Données inventées, textes relus par moi seul. Retour à QA9 avec plus de 50 exercices ouverts : la section est refusée sans être touchée (limite déjà connue).

## D-213 — ATLAS : les liens d'une campagne

**Manque.** Le Module 8 apprenait à mesurer sur la page, pas à savoir d'où viennent les visites. Quatre personnes qui écrivent « Spring Sale » à leur façon créent quatre campagnes dans le rapport.

**Décision.** Une activité, « One campaign, four names » : une fonction nettoie les trois noms, respecte une adresse qui a déjà des valeurs ou un `#`, et refuse un nom vide ou dangereux, dont une adresse e-mail. La page compte aussitôt les campagnes du rapport.

**Contrôle.** 15 erreurs habituelles refusées sur cinq tirages, deux autres écritures justes acceptées. Le test « le départ ne gagne rien » accepte maintenant aussi « fonction absente », comme celui du Module 6 (test non publié).

**Limites.** Les accents sont refusés, pas convertis. Données inventées, textes relus par moi seul.

## D-214 — Mission « The open day » et son parcours

**Manque.** Le premier chapitre, celui des débutants, était le seul sans mission. Les deux activités D-212 et D-213 n'étaient reliées à rien.

**Décision.** Une mission qui n'utilise que ce chapitre : taux par canal, points et pourcentages, moyenne pondérée, ce que la journée laisse. Le total a grandi de moitié alors que la part des inscrits qui viennent a baissé de 10 points. Un parcours sur la page Missions relie la carte du lien, le nom des liens, les calculs et la réponse. La date et le lieu sont les mêmes partout.

**Contrôle.** Chaque chiffre est recalculé dans un test à part, à partir des seuls faits que voit l'apprenant. Les erreurs habituelles de chaque champ ont leur explication, et une raison existe pour chaque mauvais choix.

**Limites.** Chiffres inventés, textes relus par moi seul. Un petit échantillon (50 visites du café) : le corrigé le dit. Retour à QA9 : même effet que D-196.

## D-215 — SQL : suivre les clients et leurs visites

**Manque.** Le module SQL ne demandait jamais de suivre un groupe de clients dans le temps, ni de retrouver la dernière visite avant un achat. Ce sont deux demandes courantes à un analyste marketing.

**Décision.** Deux exercices. Les cohortes par mois du premier achat, avec 60 jours pour chacun : un mois trop récent reste vide, et non à 0. Puis la dernière visite avant chaque vente, avec une ligne « unknown » pour que le total reste juste. Un conseil nouveau : si une ligne est juste mais ses montants trop grands après un JOIN, la page dit de chercher des lignes comptées deux fois. Il vaut pour tous les exercices SQL et ne change pas la note.

**Contrôle.** 19 erreurs prévues refusées, 29 mutations automatiques : les 2 acceptées donnent le même résultat. Quatre autres écritures justes acceptées.

**Limites.** SQLite seulement. Données inventées, textes relus par moi seul. Les deux exercices sont inconnus de QA9.

## D-216 — Un laboratoire prévu n'est plus une impasse

**Constat.** En ouvrant l'Academy comme un débutant sur téléphone : la page Learn annonçait « SEO & GEO », « Paid Acquisition » ou « AI Engineering » avec « no content yet », alors que des leçons, missions et activités sur ces sujets existent dans les laboratoires ouverts.

**Décision.** Chaque laboratoire prévu liste ce qu'on peut déjà y faire (22 liens). Un appui sur sa ligne ouvre cette liste. Il reste « Planned » : rien n'est présenté comme fini. Le sommaire des Missions dit quels laboratoires chaque parcours utilise.

**Contrôle.** Un test compare chaque titre à son contenu réel ; un autre ouvre les 22 liens dans un navigateur. Sans ATLAS, ses liens ne sont pas proposés.

**Limites.** Le choix des liens est mon jugement. « Web Development » n'a pas de liste, car ATLAS le remplace.

## D-217 — Mission « Do AI assistants recommend us? »

**Pourquoi.** Les agences vendent maintenant de la « visibilité dans les réponses des IA ». Un futur responsable marketing recevra ces rapports ; aucun contenu n'apprenait à les lire.

**Contenu.** Quatre étapes et un avis au propriétaire : la moitié des questions de l'agence contient déjà le nom de la boutique (52,5 % devient 5 %) ; un écart de 7 % à 10 % peut venir du hasard ; trois commandes laissent 66 € par mois ; l'abonnement demande sept fois plus de visites.

**Contrôle.** Chaque chiffre est recalculé depuis l'énoncé ; 2 000 tirages montrent qu'un tel écart apparaît souvent sans aucun changement. Erreurs habituelles et mauvaises réponses expliquées. Essai complet dans le navigateur à 390 px.

**Limites.** Chiffres inventés. L'intervalle suppose des réponses indépendantes, ce qui est optimiste : la correction le dit. Aucun assistant réel n'a été interrogé. Textes relus par moi seul. Inconnue de QA9 (même retour arrière que D-196).

## D-218 — La page Missions, plus calme sur téléphone

**Constat.** 8 430 px à 390 px de large : chaque étape de chaque parcours donnait sa raison, son résultat et « Not started ».

**Décision.** Sur téléphone, seule l'étape suivante garde sa raison ; les autres gardent leur titre et ce qu'on y produit. « Not started » disparaît pour l'œil et reste lu par les lecteurs d'écran, comme dans la liste Python. L'étape suivante est aussi annoncée (`aria-current`). Rien ne change sur ordinateur.

**Résultat.** 7 477 px, avec une mission de plus. Replier les parcours a été écarté : le sommaire du haut mène déjà à chacun, et un parcours fermé cacherait ce qu'il propose.

## D-219 — Compter les réponses d'un assistant, puis en douter

**Pourquoi.** La mission de D-217 lit un rapport ; il manquait de savoir le produire. Deux activités au module 18 : « Who is in the answers? » (nom entier, une réponse compte une fois, questions qui contiennent déjà le nom écartées) et « 200 answers, or ten questions? » (tirer des questions, pas des réponses : l'intervalle passe de 6–14 % à 0–28 %).

**Contrôle.** Autres bonnes écritures acceptées, 15 erreurs types refusées. Banc d'erreurs automatiques : 55 variantes, 18 acceptées, toutes sur les données d'exemple ou trop petites pour changer le résultat (1 %). Navigateur : une erreur expliquée puis la bonne réponse, pour chacune.

**Limites.** Réponses inventées, aucun service appelé. Les bornes attendues ont une marge, car le tirage est au hasard. Inconnues de QA9.

## D-220 — Mission « Should the lamp cost more? »

**Pourquoi.** Le programme disait ce que coûte une remise, jamais comment décider d'une hausse de prix. C'est pourtant une décision courante, et la peur de perdre des clients y remplace souvent le calcul.

**Contenu.** Le bois ajoute 3 € par lampe. Étapes : ce que la hausse du coût enlève ; combien de ventes on peut perdre (23,4 %) ; un essai par région où la saison explique 8 points de la baisse de 17 % ; le mois en euros (le chiffre d'affaires baisse de 200 €, il reste 1 150 € de plus). L'avis demande un nombre et une date pour revenir en arrière.

**Contrôle.** Réponses recalculées depuis l'énoncé ; seuils retrouvés en comptant lampe par lampe ; doute de l'essai (environ −30 % à +15 %) retrouvé par 4 000 tirages. Erreurs habituelles, mauvaises réponses et page à 390 px essayées.

**Limites.** Chiffres inventés, textes relus par moi seul. La page dit de vérifier les règles du pays avant de montrer des prix différents, sans donner de droit. Inconnue de QA9 (même retour arrière que D-196).

## D-221 — Leçon « Stock: when to order, and how many »

**Pourquoi.** Une campagne peut vendre la dernière lampe un mardi et payer des clics toute la semaine. Le programme parlait de trésorerie, jamais du stock.

**Contenu.** Point de commande et stock de sécurité ; grosse commande à prix réduit contre lampes qui restent ; rupture pendant que la publicité continue. Ce troisième exercice porte sur une erreur fréquente : ajouter la publicité à la perte, alors qu'elle est payée aussi un jour normal.

**Contrôle.** Réponses recalculées par une autre méthode (le jour de commande est trouvé jour par jour). Aucune égalité entre les deux commandes sur 3 000 cas. Erreurs habituelles expliquées, page à 390 px essayée.

**Limites.** Méthode simple : la période la plus chargée de l'an dernier, sans loi statistique. Frais de stockage et de commande laissés de côté. Textes relus par moi seul. Inconnue de QA9.

## D-222 — Python, module 6 : les chiffres d'une boutique

**Pourquoi.** « Data analysis: a first look » n'avait que deux activités, dont une à cinq règles. Une marche manquait, et le stock (D-221) méritait sa version en Python.

**Contenu.** Les produits qui font l'argent (80 %), la semaine la plus chargée où qu'elle commence, le jour de la prochaine commande, et une réparation : une moyenne qui prend un jour de rupture pour un jour calme.

**Contrôle.** Sept autres bonnes écritures acceptées, 23 erreurs types refusées, 107 variantes automatiques : les 57 acceptées ne touchent que les données d'exemple, sont équivalentes, ou changent un calcul de 1 %. Essai dans le navigateur.

**Limites.** Écarter les jours de rupture sous-estime encore la demande : l'activité le dit. Un groupe de jours égaux garde le premier, règle écrite dans l'énoncé. Inconnues de QA9.

## D-223 — ATLAS 1B : la page où arrive une publicité

**Pourquoi.** La recherche « landing page » ne trouvait rien, alors que c'est la première chose qu'une campagne paye. Les activités existantes parlaient de la page vue de Google ou d'un partage, jamais d'après un clic payé.

**Contenu.** Une publicité promet 15 % jusqu'au 30 juin. La page dit « Welcome », demande un anniversaire et cache le prix sous le formulaire. L'apprenant remonte la promesse, le prix, la livraison et le retour, retire le menu, ne garde qu'un champ, écrit un bouton qui dit ce qui se passe, et retire « only 2 left » : il y en a 140. Compétence `web.page-landing.apply`. Lien depuis le laboratoire prévu « Paid acquisition », et recherche « landing page », « CRO ».

**Contrôle.** Deux autres bonnes écritures acceptées, 20 erreurs types refusées par le contrôle prévu, essai dans le navigateur : le prix passe de plus de 900 px à moins de 250 px du haut sur un téléphone, et le formulaire envoie seulement l'adresse.

**Limites.** Les règles lisent des mots, pas la qualité d'un texte. La fausse urgence est cherchée par une liste de tournures anglaises : une autre formule passerait. Chiffres inventés. Aucune promesse de résultat : la correction renvoie à la comparaison de deux versions. Relue par moi seul. Inconnue de QA9.

## D-224 — Mission « Should we pay for these clicks? » et le parcours « An advert that loses money »

**Pourquoi.** La page d'arrivée (D-223) ne dit pas si la publicité vaut son prix. Le propriétaire écrit : « Les publicités ne marchent pas pour les petites boutiques. On arrête ? » Rien ne reliait la page, la comparaison honnête et le compte en euros.

**Contenu.** Quatre calculs : ce que coûte une lampe vendue, ce que vaut un clic après la réparation (elle vend sept fois plus et perd encore un peu), les recherches une par une (« cheap lamp » prend presque tout le gain), puis une pause sur le nom de la boutique : l'outil compte 18 lampes, la publicité en ajoute 3. Enfin, la réponse au propriétaire. Un sixième parcours sur la page Missions relie la page (ATLAS), le partage des visiteurs (ATLAS), la mission et la réponse.

**Contrôle.** Chaque réponse et chaque chiffre des textes recalculés par un fichier séparé, y compris « 20 lampes auraient pu être 12 ou 30 ». Erreurs types nommées, chaque mauvaise option expliquée. Essai dans le navigateur, sur ordinateur et téléphone.

**Limites.** Chiffres inventés. Une seule semaine de pause : le texte dit que trois lampes d'écart peuvent venir du hasard. Les achats suivants du client ne sont pas comptés, c'est dit. Textes relus par moi seul. Inconnue de QA9 ; retour à QA9 : comme D-196.

## D-225 — Leçon « What customers say: surveys and the NPS »

**Pourquoi.** « satisfaction », « NPS » et « survey » ne menaient à rien d'utile, alors que ce chiffre est dans presque tous les comités. Il est aussi souvent mal lu : peu de réponses, surtout des habitués, et chaque petit mouvement expliqué.

**Contenu.** Dans le chapitre de statistiques, après les intervalles. Trois exercices : le score et la part de réponses, les clients silencieux (le score des réponses contre celui de tous les clients), la marge d'un changement. Compétences `stats.survey.*`.

**Contrôle.** Réponses recalculées par une autre formule (moyenne et variance de +100, 0 et −100), cas limites exclus par construction, erreurs types nommées. Navigateur : ordinateur et téléphone.

**Limites.** La marge suppose des réponses indépendantes et au moins une centaine. La pondération suppose que les silencieux d'un groupe pensent comme ceux qui parlent : la leçon le dit. Le texte dit que payer un bon avis public est « souvent » interdit, sans citer de loi. Relue par moi seul. Inconnue de QA9.

## D-226 — Python : un moteur de recherche peut-il trouver cette page ?

**Pourquoi.** « robots.txt », « sitemap » et « noindex » ne menaient à rien, alors qu'une seule ligne peut fermer la moitié d'une boutique. Le module suivant demande un audit complet d'emblée : une marche manquait.

**Contenu.** Dans « Web data: first steps » : les règles de robots.txt (« /la » a fermé toutes les lampes ; la règle la plus longue décide), la comparaison du sitemap avec les vraies pages, et une réparation : la première cause qui cache une page, dans l'ordre où un moteur la rencontre.

**Contrôle.** Quatre autres bonnes écritures acceptées, 19 erreurs types refusées, 88 variantes automatiques : les 32 acceptées ne touchent que le code donné ou les exemples. 900 tirages sans refus injuste. Essai dans le navigateur.

**Limites.** Les signes `*` et `$` de robots.txt sont laissés de côté, c'est dit. « La plus longue règle décide, à égalité allow gagne » est la règle de Google et de la norme RFC 9309 ; d'autres robots peuvent faire autrement. Rien ne va sur le réseau. Le test des activités du web, non publié, renvoie ces trois-là à leur propre fichier. Inconnues de QA9.

## D-227 — Leçon « How large is this market? »

**Pourquoi.** « market size » ne menait à rien. La phrase « il nous suffit de 1 % du marché » est l'erreur la plus fréquente d'un plan, et personne ne la compte.

**Contenu.** Chapitre exécutif. Descendre d'un pays à la part que la boutique peut servir, traduire « 1 % » en commandes et en visites, puis trois hypothèses avec leur minimum et leur maximum : laquelle vérifier d'abord ? Compétences `executive.market.*`.

**Contrôle.** Réponses recalculées par ailleurs ; commandes et visites entières ; l'hypothèse la moins sûre l'est toujours nettement. Erreurs types nommées, dont l'année comparée à un mois. Navigateur : ordinateur et téléphone.

**Limites.** Chiffres inventés, dits comme tels par le cadre fictif. « Le plus grand rapport » ne regarde pas ce que coûte la vérification. Relue par moi seul. Inconnue de QA9.

## D-228 — Projet Python « Which words waste our money? »

**Pourquoi.** La mission sur la publicité juge trois recherches à la main. Dans un vrai rapport, presque toutes les lignes ont trop peu de clics pour être jugées. Les spécialistes les lisent mot par mot : c'est le bon usage d'un petit programme.

**Contenu.** 77 recherches inventées, dont 73 de moins de 100 clics. Trois fonctions : découper, additionner par mot, compter ce qu'on arrête (chaque recherche une seule fois). L'apprenant écrit ensuite lui-même sa liste dans `BLOCKED`. Les chiffres ne suffisent pas : « bedside » perd 34 €, et ces gens veulent la lampe ; « kids » n'a aucune commande, et on n'en attendait qu'une. Dernière étape, facultative, du cas « An advert that loses money ».

**Contrôle.** Chiffres du corrigé recalculés sans Python ; 15 erreurs types refusées, dont l'ordre à égalité (un premier test la laissait passer par chance, corrigé) ; une autre écriture donne la même page ; essai dans le navigateur et avec pytest.

**Limites.** Données inventées. Pluriels non réunis, c'est dit. Les commandes attendues supposent que tous les clics se valent. Le corrigé rappelle qu'une partie de la perte est due au hasard. Inconnu de QA9 : même remarque que D-211.

## D-229 — Python : pourquoi cette page est-elle lente ?

**Pourquoi.** « page speed » et « core web vitals » ne menaient à rien. La cause la plus fréquente est une photo trop grande, et il suffit de peser la page pour la voir.

**Contenu.** « Eight seconds to see a lamp », dans « Web data: first steps ». Le temps de réception (kilo-octets contre mégabits : le piège du facteur 8), puis les images trop grandes pour leur place et ce qu'elles coûtent pour rien (largeur divisée par deux, poids divisé par quatre).

**Contrôle.** 300 tirages sans refus injuste ; 10 erreurs types refusées sur 60 tirages chacune ; 46 variantes automatiques, les 19 acceptées ne touchent que les données d'exemple et l'affichage. Une autre écriture passe, arrondie au centième.

**Limites.** Le poids en fonction de la surface est une estimation, c'est dit. Le serveur, les programmes et les mesures « Core Web Vitals » elles-mêmes ne sont pas enseignés : seulement annoncés comme absents. Inconnue de QA9.

## D-230 — Leçon « Is it worth buying? Payback, and money that comes later »

**Pourquoi.** Aucune leçon ne parlait d'un achat qui sert plusieurs années : retour sur investissement, argent reçu plus tard, emprunt. Un responsable marketing demande pourtant ce genre de budget.

**Contenu.** Chapitre budget. Une machine et le mois où elle est payée ; trois années ramenées à aujourd'hui, avec une fois sur deux environ un total simple qui dit oui et un calcul juste qui dit non ; une remise si l'on paie aujourd'hui, contre un an de délai. Compétences `budget.invest.*`.

**Contrôle.** Réponses recalculées autrement (mois par mois, année par année) ; 20 000 cas parcourus sans texte cassé ; erreurs types nommées, dont le total simple. Navigateur : ordinateur et téléphone.

**Limites.** Impôts, amortissement comptable et inflation laissés de côté. Le taux de l'emprunt sert seul de référence. Réponses au centime : arrondir chaque année séparément peut être refusé, la consigne le dit. Relue par moi seul. Inconnue de QA9.

## D-231 — Leçon « Carts that nobody pays for »

**Pourquoi.** « abandoned cart » et « checkout » ne menaient à rien. C'est un sujet quotidien du commerce en ligne, et deux erreurs y coûtent cher : compter tous les paniers comme des ventes perdues, et croire les commandes que l'outil de relance s'attribue.

**Contenu.** Chapitre clients. L'étape qui perd la plus grande part (environ une fois sur quatre, ce n'est pas celle qui perd le plus de monde) ; une relance envoyée à une moitié tirée au sort ; la même relance avec une remise, qui rapporte plus de commandes et souvent moins d'argent. Compétences `customer.carts.*`.

**Contrôle.** Réponses recalculées autrement ; 20 000 cas parcourus ; erreurs types nommées. Navigateur : ordinateur et téléphone. « upsell » mène aussi à la mission du panier plus gros.

**Limites.** Chiffres inventés. « Plus de la moitié des paniers ne sont jamais payés » est un ordre de grandeur courant, sans source citée. Le hasard sur la différence entre les deux moitiés est signalé, pas calculé (les leçons d'expériences le font). Relue par moi seul. Inconnue de QA9.

## D-232 — Une ligne par question

**Pourquoi.** 111 exercices de Finance posent deux ou trois questions de suite, dans un seul bloc gras. Sur téléphone, on perd la deuxième.

**Choix.** Chaque question commence une nouvelle ligne ; aucun mot ne change, donc aucun exercice, brouillon ni résultat n'est touché. Une question à l'intérieur de guillemets reste avec sa phrase.

**Contrôle.** Le texte de chaque exercice publié est identique une fois les lignes réunies (tous les générateurs, trois tirages, et toutes les questions rapides). 46 essais dans le navigateur.

**Au passage.** Cette vue a montré une consigne ambiguë dans la leçon des paniers (« Round to a whole number » semblait viser trois réponses) : corrigée avant la fusion.

## D-233 — ATLAS, module 6 : « A review that wants to be code » (XSS)

**Pourquoi.** « xss » ne menait à rien, alors que c'est la faille la plus courante d'un site qui affiche les mots de ses clients. Le laboratoire interdit `innerHTML` : l'exercice travaille donc sur un texte HTML, comme celui d'un courriel ou d'une page faite par un serveur.

**Contenu.** Écrire `reviewHtml(review)` : les quatre signes à échapper, dans le texte et dans un attribut, le `&` d'abord. Compétence `web.security-text.apply`. Rien ne s'exécute : la page montre le texte produit.

**Contrôle.** Le corrigé est lu par un vrai navigateur : les mêmes mots, une seule balise, un seul attribut. Huit erreurs types refusées, deux autres écritures acceptées. Le laboratoire n'accepte pas les expressions régulières, réponse la plus courante ailleurs : le message conseille maintenant `replaceAll`.

**Limites.** Ni adresses dans `href`, ni texte dans un script : autres contextes, non traités. Placé après le projet du module, pour ne pas toucher aux exercices figés. Aucun changement du moteur d'isolation. Inconnu de QA9.

## D-234 — Finance : « Pay a creator for a video? »

**Pourquoi.** « influencer », « social media », « tiktok » ne menaient à rien.

**Contenu.** Leçon `acq.creators`, à la fin du chapitre Acquisition, trois exercices : prix de 1 000 vues, produit donné compris ; commandes ajoutées, par les jours d'avant et d'après, face à ce que dit le code ; forfait ou part de chaque vente. Formules indépendantes, erreurs types, explications des mauvais choix.

**Limites.** Chiffres inventés. Avant/après suppose que rien d'autre n'a changé (dit). La mention « publicité » est rappelée sans citer de loi. Le hasard d'une semaine à l'autre n'est pas calculé. Inconnu de QA9.

## D-235 — « 2,5 régions » : nouvelle version de « Design a geo test »

**Défaut.** Dans `ana.geo-design`, publié et en ligne, un quart de dix régions donnait « 2,5 régions » : un tirage sur huit. La correction affichait 3.

**Correction.** Version 3, sans ces tirages, par le mécanisme des versions révisées. Les versions 1 et 2 ne changent pas : les anciens résultats restent lisibles. Un test vérifie maintenant, sur 200 tirages de chaque exercice servi, que toute réponse en nombre entier l'est.

## D-236 — Python : ce que cherchent les gens, et deux pages qui se gênent

**Pourquoi.** « keyword research », « search intent » et « cannibalisation » ne menaient à rien. La mission SEO compte l'argent ; il manquait le travail qui vient avant.

**Contenu.** `py9.intent` « What do these people want? » : ranger les recherches (la boutique, apprendre, acheter, pas clair), par mots entiers. `py9.rivals` « Two pages, one search » : trouver les recherches que deux pages se partagent, à partir de 20 %. Quinze réponses fausses refusées, deux autres écritures acceptées, 800 tirages sans échec.

**Recherche.** Quatorze familles de mots ajoutées (tests, appel à l'action, scraping, Monte-Carlo, GA4, Power BI, texte alternatif…) vers un contenu qui existait déjà.

**Limites.** Listes de mots en anglais, courtes : une partie des recherches reste « pas claire », et l'exercice le dit. Le seuil de 20 % est un choix. Deux pages sur une recherche ne sont pas toujours un problème (dit). Inconnu de QA9.

## D-237 — Python : « The assistant that looks by itself », la boucle d'un agent

**Pourquoi.** « agent » et « tool use » ne menaient à rien. Le module savait limiter les actions d'un modèle, pas construire la boucle qui les lui permet.

**Contenu.** `py9.llm-agent` : le modèle demande un outil, le programme l'exécute, ajoute la demande et le résultat à l'historique, recommence, et s'arrête après un nombre d'étapes. Outil inconnu ou en panne : le modèle reçoit l'erreur. Placé juste avant « the letter that gave orders ». Le modèle est une fonction préparée : aucun appel réseau, aucun coût.

**Contrôle.** Neuf réponses fausses refusées, deux autres écritures acceptées, 400 tirages.

**Limites.** Un seul outil par étape ; pas de vrai service, les noms des champs changent d'un service à l'autre (dit). Inconnu de QA9.

## D-238 — Finance : « The words of the finance team: EBITDA, depreciation, working capital »

**Pourquoi.** Ces trois mots reviennent dans toute réunion avec la finance, et ne menaient à rien.

**Contenu.** Leçon `bud.finance-words`, fin du chapitre Budget, trois exercices : une machine et trois chiffres ; deux boutiques que l'EBITDA compare mal (l'une loue, l'autre achète) ; l'argent qu'une croissance immobilise. Formules indépendantes, erreurs types, explications des mauvais choix.

**Limites.** Amortissement linéaire, sans valeur finale (dit). Ni emprunts ni impôts. Le besoin de fonds de roulement est supposé grandir comme les ventes. Chiffres inventés. Inconnu de QA9.

## D-239 — `py9.llm-doubt` : un contrôle dix-huit fois moins lourd

**Fait.** La CI de la PR 184 a refusé la solution modèle de `py9.llm-doubt` : plus de 5 secondes. Le garde-temps de ce test Node trace chaque ligne de Python ; ici, 0,8 seconde avec la trace et 0,13 sans. L'apprenant n'est donc pas touché ; la machine de CI était probablement chargée, ce qui n'est pas prouvé.

**Correction.** Le contrôle « même graine, même résultat » fait 40 séries d'un tirage au lieu de 12 séries de 60. Il est aussi sévère (les réponses fausses échouent sur 200 tirages) et ne pèse presque plus. L'exercice n'a jamais été publié : pas de nouvelle version. Le garde-temps ne change pas.

## D-240 — Finance, statistiques : « Talk to ten customers »

**Pourquoi.** « customer interview », « usability test », « user research » ne menaient à rien. Les chiffres disent où les gens partent, jamais pourquoi.

**Contenu.** Leçon `stat.interviews`, après les enquêtes : poser des questions qui ne contiennent pas la réponse, regarder sans aider. Trois exercices : la chance de rencontrer un problème avec quelques personnes ; compter les gens et non les phrases ; quoi réparer d'abord. La leçon répète qu'un petit groupe ne donne pas une part de tous les clients.

**Limites.** Suppose des personnes tirées au hasard (dit). L'ordre de réparation ignore la valeur des commandes et le coût du travail. Chiffres inventés. L'entretien lui-même ne se pratique pas dans l'application. Inconnu de QA9.

## D-241 — SQL : « How much is an average order? », la marche qui manquait

**Défaut de progression.** `WITH` était exigé dans six corrigés et expliqué pour la première fois dans le dernier indice d'une réparation.

**Contenu.** `py8.two-steps`, juste avant cette réparation : le code de départ fait la première étape ; l'apprenant la nomme, puis calcule la moyenne et le maximum. Six réponses fausses refusées (dont la moyenne par ligne), deux autres écritures acceptées (sous-requête, deux `WITH`), 300 tirages.

**Limites.** Un `WITH` à la fois ; pas de requête récursive. Les exercices suivants ne changent pas. Inconnu de QA9.

## D-242 — Python : lire, relire et écrire un fichier, une idée à la fois

**Défaut de progression.** Méthode : pour chaque notion, comparer le premier exercice qui l'emploie dans son corrigé et le premier qui l'explique. `with open`, `DictReader`, `DictWriter`, `int`/`float` sur du texte et le regroupement arrivaient ensemble dans `py1.csv-totals` ; aucun exercice ne lisait un fichier avant.

**Contenu.** `py9.file-lines`, `py9.file-rows`, `py9.file-write`, juste avant lui. Pièges tenus par les essais : dernière ligne sans fin, virgule dans un nom, colonnes dans un autre ordre, ancien fichier remplacé. 18 réponses fausses refusées, six autres écritures acceptées, 900 tirages.

**Limites.** Oublier `encoding` ou `newline` n'est pas refusé : sans effet dans l'Academy, dit dans la documentation de l'exercice. Séparateur virgule seulement (le point-virgule des tableurs français n'est pas traité ici). Inconnus de QA9.

## D-243 — Python : l'export d'un tableur français

**Contenu.** `py9.file-french`, après `py1.csv-totals` : point-virgule, « 1 234,50 » avec ses trois espaces possibles, signe invisible (BOM) collé au nom de la première colonne. Ce fichier n'était traité qu'en pandas, bien plus loin.

**Défaut corrigé.** Le conseil « le séparateur est peut-être `;` » exigeait `DictReader` sur la ligne même de l'erreur : jamais vrai dans un programme normal. Il lit maintenant le programme, et ne parle de colonne que si le nom est écrit sur la ligne (`totals[row["channel"]]` garde l'ancien conseil). Deux conseils de plus : signe invisible, milliers coupés par une espace. Défaut présent dans QA9.

**Limites.** Tableur non ouvert : fichier fabriqué selon le format connu. Encodage Windows ancien (cp1252) non traité. La lecture française des nombres est donnée, pas devinée.

## D-244 — ATLAS : `while`, `Math.floor` et `Array.isArray` sont dits là où il les faut

Même comparaison que D-242, sur les 91 activités à éditeur libre : quatre outils employés par un corrigé sans être nommés auparavant. Deux étaient indispensables : `while` avec `Math.floor` (« find the guilty order ») et `Array.isArray` (« data you did not write »). Deux phrases ajoutées aux leçons ; énoncés, corrigés et contrôles inchangés. `every` et `Math.min` restent des raccourcis facultatifs.

**Limites.** La comparaison lit des mots, pas la compréhension. Les modules 2 et 3 (JavaScript) n'ont pas été passés par elle.

## D-245 — Les mots du métier : un lexique, et leur sens dans la leçon qui les emploie

**Constat.** Même comparaison que D-242, côté Finance : les leçons définissent leurs mots, mais « blended CAC » ou « MER » apparaissent avant leur leçon, et l'onglet « Academy words » n'expliquait que l'Academy elle-même.

**Contenu.** Bibliothèque > Words : 62 mots (sigle, nom complet, nom français, définition, leçon), avec un filtre et la recherche générale. Dans une leçon ou l'énoncé d'une mission, « Words used here: LTV, CAC… » s'ouvre sur place, pour les mots qu'une autre leçon enseigne. Un essai refuse tout nouveau sigle de leçon sans définition.

**Choix.** Le nom français est donné parce que c'est celui du bureau ; l'interface reste en anglais. Piège signalé : dans le commerce, « taux de marge » se calcule souvent sur le coût, « taux de marque » sur le prix. Mots courants (power, scenario, variance…) jamais annoncés à côté d'une leçon : autre sens possible. Les mots du corrigé type d'une mission ne sont pas annoncés non plus.

**Limites.** Définitions et traductions relues par moi seul. NPS et MER n'ont pas de nom français établi : traduction descriptive. ROI et A/B test mènent à la leçon la plus proche. Le lexique ne couvre ni Python ni le web.

## D-246 — Finance : vendre à des entreprises, du contact au contrat

**Lacune.** Tout le parcours marketing était du commerce en ligne : ni prospect, ni devis, ni pipeline, ni taux de signature.

**Contenu.** `acq.leads`, à la fin du chapitre Acquisition : le prix d'un contrat selon la source (le prix d'un contact dit souvent l'inverse) ; ce que valent quatre devis ouverts, avec leurs chances et un devis muet compté 0 ; du but aux contacts nécessaires, puis le calendrier. Cinq mots ajoutés au lexique (B2B, lead, MQL, pipeline, win rate).

**Limites.** Chiffres inventés ; quatre devis ne font pas une moyenne (dit). La règle des 90 jours est un choix de l'énoncé. Marge du contrat, coût du commercial et notation des prospects laissés de côté. Relu par moi seul, inconnu de QA9.

**Surveillance.** `python/content.test.mjs` exécute tous les exercices Python en un seul essai, limité à 300 s. En CI : 145 à 165 s. Ici, machine chargée, il a dépassé la limite une fois, puis réussi seul. À découper avant environ 350 exercices.

## D-247 — Python et IA : « Same meaning, other words »

**Lacune.** `py9.llm-search` compte des mots communs ; la recherche par le sens, base des assistants d'entreprise, tenait en une phrase de documentation.

**Contenu.** `py9.llm-meaning`, juste après : similarité cosinus écrite à la main, page la plus proche, et `None` sous une limite, car il y a toujours une page « la plus proche ». Banc : une réponse fausse (rendre la première page assez proche) passait 1 fois sur 3 ; deux essais fixes la refusent désormais toujours.

**Limites.** Trois nombres écrits à la main, dit dans l'énoncé ; aucun vrai modèle appelé. Choix de la limite et découpage des longs textes non pratiqués. Inconnu de QA9.

## D-248 — Deux exercices de hasard allégés, pour la marge du grand contrôle Python

Mesure par exercice du contrôle limité à 300 s : `py9.llm-doubt` et `py9.stat-shuffle` prenaient 68 s sur 260, et une exécution de `stat-shuffle` approchait la garde de 5 s qui avait rendu la PR 184 rouge (D-239). Répétitions du programme de départ : 1 000 → 300 et 2 000 → 500 ; essais de `llm-doubt` : 1 000 → 400, bornes inchangées. Vérifié : 1 500 tirages simulés loin des bornes, 800 exécutions de chaque corrigé sans échec, réponses fausses refusées sur 200 tirages. Le grand contrôle, qui dépassait 300 s ici, prend 250 s. Exercices jamais publiés.

## D-249 — Le lexique couvre aussi le code

**Lacune.** Le lexique (D-245) s'arrêtait au métier, alors qu'un débutant bute autant sur « argument », « selector » ou « commit ».

**Contenu.** `code-words.mjs` : 51 mots (code, pages web, données, bases, Git, IA), avec nom français, définition et activité où le mot se pratique. Trouvés par le filtre de la Bibliothèque et par la recherche générale. Sans le laboratoire web, le mot reste lisible, sans lien. Un essai vérifie que chaque activité existe et parle du sujet ; onze montrent la chose sans dire le terme, et sont déclarées dans l'essai.

**Limites.** Définitions et traductions relues par moi seul. Pas de « Words used here » dans les activités de code. Affichage seulement, rien n'est enregistré.

## D-250 — Projet JavaScript « moteur de commandes » : les outils manquants sont montrés

**Mesure.** Même méthode que D-244, sur les modules JavaScript 2 et 3 : chaque notion est expliquée avant d'être demandée, sauf dans ce projet, qui exige `typeof`, `Array.isArray`, `isFinite`, `!` et l'essai de `null` sans les avoir montrés ; seul le dernier indice les nommait, et lire un indice compte comme une aide.

**Décision.** Un encart fermé « New here: look at a value before you trust it », sur la page de l'exercice : six outils et un exemple sur un autre objet (un colis). Le texte publié, les essais et la correction ne changent pas ; ouvrir l'encart n'est pas une aide. L'essai exécute l'exemple dans le vrai bac à sable.

**Limites.** Absent de l'ancienne page de diagnostic. Le projet reste long (cinq fonctions).

## D-251 — Essais navigateur : deux groupes coupés, et un contrôle que rien n'est oublié

**Fait.** Le groupe « pages » de la PR 186 a été arrêté à la limite de 15 minutes, à 90 % : aucun essai n'avait échoué. Il grandissait d'un fichier par exercice ajouté. « Atlas lessons, webkit » était à 13 min 23.

**Décision.** Couper, sans relever la limite ni retirer un essai : `pages` et `python lessons` ; `atlas lessons a-l` et `m-z` dans chacun des trois navigateurs. 10 groupes deviennent 14. Le nouveau `ci-parts.test.mjs` refuse un fichier d'essai absent de tous les groupes, ou présent dans deux.

**Conséquence.** Une CI complète a maintenant 18 vérifications (19 quand Python change), au lieu de 14 et 15.

## D-252 — Python : premiers pas avec les classes

**Lacune.** L'application mobile a une unité « Classes and objects » ; la carte du programme la notait « à pratiquer » depuis le début, et rien ne la pratiquait. Deux exercices web demandent pourtant de compléter une classe tirée de `HTMLParser`.

**Contenu.** Module `objects-first-steps`, sept activités avant les graphiques : un produit, un panier par client, une liste partagée par erreur (à réparer), un stock qui refuse de passer sous zéro, `@dataclass`, une classe tirée d'une autre, puis « classe, fonction ou dictionnaire ? ». Trois compétences. Trois mots au lexique. Deux conseils pour « takes no arguments » (oubli de `__init__` ou de `@dataclass`).

**Contrôles.** 150 tirages par corrigé, réponses fausses refusées sur 100 tirages, 12 autres bonnes écritures acceptées, réponses des questions calculées par Python. Mutations survivantes : seulement dans les lignes d'exemple.

**Limites.** Pas de `@property`, de méthode de classe ni de `Protocol`. Les types écrits ne sont pas vérifiés par Python (dit). Inconnu de QA9 : retour en arrière comme les autres modules nouveaux.

## D-253 — Python : du côté du serveur, premiers pas

**Lacune.** « web-backends » était prévue au programme et jamais pratiquée ; « webhook » et « backend » ne trouvaient rien. Un assistant écrit vite un serveur qui marche en démonstration et laisse tout passer.

**Contenu.** Module `server-first-steps`, six activités après les premières données web : répondre à une adresse, revérifier une commande sur le serveur (prix jamais lu dans le message), réparer l'accès à la commande d'un autre, ne traiter un paiement qu'une fois, vérifier une signature, puis lire un serveur écrit par un assistant. Trois compétences, deux mots au lexique, alias de recherche.

**Isolation.** Rien n'écoute le réseau : une requête est un texte donné à une fonction. Le Runner ne change pas.

**Contrôles.** 150 tirages par corrigé ; réponses fausses refusées ; autres écritures acceptées ; le code des questions est exécuté. `==` à la place de `compare_digest` est refusé en observant l'appel.

**Limites.** Ni Flask ni FastAPI installés (dit) ; mots de passe, sessions, limites de débit et injections SQL côté serveur non traités ici. Première place d'OWASP confirmée sur owasp.org (édition 2025, « maintains its position »).

## D-254 — Liens vers les modules Python : par leur nom, plus par leur rang

La page des laboratoires prévus visait « le module 18 ». En insérant les classes (D-252), le lien menait au mauvais module : trouvé par la passe complète et par la CI de la PR 187, avant fusion. Le rang est désormais calculé depuis l'identifiant.

## D-255 — IA : ce qu'un modèle de langage calcule

**Lacune.** « Tokens and transformers in code » était prévue et jamais pratiquée. Le parcours disait que la même question peut donner deux réponses, sans montrer pourquoi.

**Contenu.** Trois activités après « How a model writes » : couper un texte en jetons (et voir qu'une phrase française en demande plus), transformer des scores en chances selon la température puis tirer un mot, écrire le petit calcul d'attention. Une compétence, deux mots au lexique, alias de recherche.

**Contrôles.** Formules recalculées séparément dans les essais, 300 tirages par corrigé, réponses fausses refusées sur 150 à 200 tirages après l'ajout d'un cas pour les espaces de fin.

**Limites.** Vocabulaire et vecteurs écrits à la main ; découpe « le plus long d'abord », différente de celle des vrais modèles (dit) ; pas d'entraînement, ni de têtes multiples. Le « 7 morceaux contre 4 » vient de ce petit vocabulaire, pas d'une mesure.

## D-256 — Python : aller plus loin avec les fonctions

**Lacune.** Les deux dernières notions prévues sans pratique : « advanced-functions » et « code-quality ». Ce sont aussi les formes qu'un assistant écrit le plus.

**Contenu.** Module `functions-further`, cinq activités après les classes : une fonction donnée à une autre, `yield`, un décorateur, une règle copiée trois fois et trois montants pour une commande (à réparer), puis lire et juger le code d'un assistant. Quatre compétences, trois mots au lexique, alias de recherche.

**Contrôles.** 150 à 200 tirages par corrigé, réponses fausses refusées, autres écritures acceptées, questions exécutées. Le banc de mutations a montré qu'un arrondi oublié passait : un cas ajouté. 529 essais Node réussis.

**Limites.** Pas de `*args`, de décorateur à paramètres ni d'annotations de types vérifiées. La règle unique est contrôlée en changeant les deux constantes, pas en lisant le code.

**Programme.** Restent sans pratique dans l'atelier Python : deux notions « théorie seulement », `version-control` (pratiqué dans ATLAS) et `model-training-loop` (une étape d'entraînement existe, sous un autre nom).

## D-257 — Finance et marketing : les clients qui amènent des clients

**Lacune.** Parrainage, bouche-à-oreille, coefficient de viralité : rien dans le cours, et la recherche ne trouvait rien.

**Contenu.** Leçon `cust.referrals`, trois exercices : ce que coûte un ami invité avec les deux récompenses, combien seraient venus sans le programme, et si les vagues grandissent. Six questions, deux mots au lexique, lien depuis « Marketing strategy ».

**Choix.** Le coût réel ne compte que les amis amenés par le programme. La leçon conseille de dire que l'invitation est récompensée, sans citer de loi.

**Limites.** Chiffres inventés. Les taux restent constants d'une vague à l'autre, ce que la leçon dit. « Presque toutes les boutiques sont sous 1 » : jugement du métier, sans source.

## D-258 — SEO : plusieurs langues, et les redirections d'un déménagement

**Lacune.** `hreflang` et redirections : deux causes courantes de pertes de visites, absentes du cours.

**Contenu.** Deux activités après le sitemap. `py9.languages` : les versions d'une page doivent se nommer elles-mêmes et l'une l'autre. `py9.moved` : suivre une chaîne, repérer un cercle, raccourcir.

**Sources.** Google Search Central : lien vers soi-même et liens retour (« Localized versions »), dix sauts au plus (« Redirects », « Site moves »).

**Contrôles.** 200 tirages par corrigé. Le banc a trouvé une mauvaise réponse acceptée 2 fois sur 200 (deux sauts au lieu de tous) : cas fixe ajouté, 0 sur 300 ensuite.

**Limites.** Liste de codes volontairement courte. Les en-têtes HTTP, les versions dans le sitemap et l'adresse canonique ne sont que mentionnés ou absents.

## D-259 — Direction : le plan d'un trimestre

**Lacune.** Objectifs (OKR), priorités, feuille de route : quotidien d'une direction marketing, absent du cours et de la recherche.

**Contenu.** Leçon `exec.goals`, trois exercices : où en est l'objectif par rapport au temps passé, quelle idée passe d'abord (gain × chance ÷ semaines), quelle idée abandonner quand les semaines manquent. Trois sigles définis (OKR, ICE, RICE).

**Choix.** Un seul calcul de priorité, en euros par semaine ; ICE et RICE sont nommés, pas enseignés comme des vérités. La leçon rappelle que gains et chances sont des estimations.

**Limites.** Chiffres inventés, dépendances entre idées et compétences de chacun laissées de côté.

## D-260 — Python : regrouper des clients sans réponse connue

**Lacune.** Le cours n'enseignait que l'apprentissage avec réponses connues.

**Contenu.** `py9.model-groups`, dans « Your first model, by hand » : k-means en deux fonctions. L'activité dit qu'on choisit le nombre de groupes, que le programme en trouve toujours, et qu'il faut mettre les indices à la même échelle.

**Limites.** Choix du nombre de groupes, plusieurs départs et mesure de qualité seulement nommés. Rattachée aux compétences « boucles » et « listes », sans compétence propre.

## D-261 — Projet Python : la boutique déménage vers un nouveau site

**Pourquoi.** `py9.moved` et le sitemap donnent les gestes ; il manquait le travail entier, tel qu'on le confie vraiment : 46 anciennes pages, 40 nouvelles, 14 vieilles redirections.

**Contenu.** `harbor-pine-move`, proposé après « Web data: first steps ». Quatre fonctions à écrire, puis des décisions à la main dans `config.py`. Pièges : deux pages du même nom, un même nom pour deux sujets, une vieille redirection partant d'une page redevenue vraie, un cercle, un chemin mort.

**Choix.** Le programme ne décide pas tout : 15 pages attendent une personne. Envoyer vers l'accueil faute de mieux est déconseillé ; `None` assume la perte.

**Contrôles.** Chiffres recalculés en JavaScript, 16 erreurs habituelles refusées, une autre écriture acceptée, parcours dans une vraie page. L'essai en navigateur a trouvé un nom de fichier refusé par le chargeur (trait bas) que les essais Node ne voyaient pas : corrigé, et l'existence des fichiers est maintenant contrôlée.

**Limites.** Pas de vrai serveur ni de fichier de configuration (`_redirects`, `.htaccess`). Codes 301/404/410 traités dans l'activité, pas dans le projet. Projet absent de QA9.

## D-262 — ATLAS : le panier qui ne s'oublie plus

**Lacune.** Garder des données dans le navigateur (`localStorage`) : base du métier, absente.

**Choix.** Le Runner n'ouvre toujours aucun stockage. Le code de la boutique donne `openStore()`, un objet en mémoire avec `getItem` et `setItem` ; l'exercice dit qu'on écrit `localStorage` sur une vraie page. Aucun changement du Runner, du contrat ni de la CSP.

**Contenu.** Lire et réparer un panier abîmé, enregistrer chaque changement, continuer quand la mémoire refuse. Compétence `web.quality-storage.apply`. Onze programmes faux refusés, une autre écriture acceptée.

**Limites.** Pas de vrai rechargement de page dans l'exercice. Deux onglets ouverts : expliqué, pas pratiqué. Une seule activité pour cette compétence.

## D-263 — Python : montrer des exemples à un modèle, et mettre un site en ligne

**Méthode.** 60 mots du métier tapés dans la recherche : 27 ne donnaient rien. Alias ajoutés seulement quand le contenu existe (Flexbox, contraste, texte de remplacement, relecture en équipe…). Les autres restent sans résultat plutôt que de mener à côté.

**Contenu.** `py9.llm-examples` : choisir des exemples par étiquette sans prendre ceux de l'examen, et empêcher un client d'ajouter des lignes au prompt. `py9.srv-online` : six questions sur un journal de mise en ligne (DNS, certificat, retour en arrière, réglage manquant).

**Contrôles.** 200 tirages, sept réponses fausses refusées. Le contrôle « la bonne réponse est trop souvent la plus longue » a échoué puis été corrigé en étoffant les mauvaises réponses.

**Limites.** Aucun modèle réel ; l'effet des exemples est affirmé, pas mesuré. DNS réduit à une ligne nom → nombre. Toujours absents : SWOT, liens entrants, taux de change, TypeScript, React, Docker, CSRF, CORS.

## D-264 — Le déménagement du site entre dans le parcours « From a search to a sale »

Sixième étape, « Protect » : le projet D-261 n'était visible que dans la liste des modèles de projets. Les laboratoires prévus « SEO » et « AI engineering » citent aussi trois activités récentes. `SEARCH_CASE` n'existe pas dans QA9 : son test, non publié, passe de cinq à six étapes.

## D-265 — Python : garder les mots de passe, et limiter les essais

**Lacune.** Annoncée dans les limites de D-253.

**Contenu.** `py9.srv-password` : sel par personne, calcul lent, jeton imprévisible, même réponse pour tout refus. `py9.srv-limit` : cinq échecs en quinze minutes, par compte ; les essais refusés n'allongent pas l'attente.

**Sources.** Fiche « Authentication » d'OWASP, lue dans son dépôt : moins de 15 caractères est faible sans second facteur (8 avec), réponse générique, compteur lié au compte. Argon2id comme premier choix : fiche « Password Storage » vue par un résultat de recherche, non ouverte.

**Choix.** `slow_hash` est fourni et volontairement simple ; l'exercice dit de ne pas l'employer et de prendre une bibliothèque connue. Le module `random` est refusé par un test qui rejoue la même graine.

**Contrôles.** 150 tirages chacun, 18 réponses fausses refusées, 47 mutants dont 14 survivants, tous dans la démonstration, le code fourni ou des longueurs de jeton plus grandes.

**Limites.** Le temps de réponse trahit encore une adresse inconnue (dit dans l'exercice). Durée de session, déconnexion et cookies absents. Absent de QA9.

## D-266 — Finance : vendre dans une autre monnaie

**Lacune.** La recherche ne trouvait rien pour « exchange rate ».

**Contenu.** `fin.currency` : passer des livres aux euros dans le bon sens, voir ce que le taux fait au profit quand le prix ne bouge pas, distinguer la croissance des clients et l'effet du taux (« constant currency »). Trois exercices, six questions, une compétence en trois facettes.

**Choix.** Le taux est toujours écrit en phrase (« 1 euro = 0.85 pounds »), et l'erreur du sens est nommée dans la correction. Aucun pourcentage de frais n'est donné comme un tarif réel : la leçon renvoie à la grille du service.

**Contrôles.** Formule indépendante sur 300 cas, 20 000 cas sans erreur, trois exercices joués à 390 px.

**Limites.** Chiffres inventés ; couverture de change, TVA à l'étranger et prix psychologiques absents. Absente de QA9.

## D-267 — Finance et marketing : ce que l'on retiendra de vous

**Lacune.** Positionnement, SWOT et persona : absents, alors que le parcours annonce un métier du marketing.

**Contenu.** `exec.position` : ranger six faits en quatre boîtes ; croiser ce qui compte pour les clients et l'avance sur l'autre boutique ; lire un test de cinq secondes. Dans les cas tirés, ni la qualité la plus demandée ni la plus grande avance seule n'est la bonne réponse.

**Limites.** Faits et notes inventés. Le classement compte les faits par boîte : l'erreur précise n'est visible que dans la correction. Écrire sa propre phrase de positionnement n'est pas corrigé. Relu par moi seul.

## D-268 — Questions rapides : la longueur ne trahit plus la bonne réponse, leçon par leçon

**Défaut, de ma part.** Le garde-fou limitait à 35 % la part des questions où la bonne réponse est la plus longue, mais en moyenne sur toutes les leçons. Les anciennes, déjà réécrites, cachaient les nouvelles : jusqu'à 5 questions sur 6 dans « Stock » et « Surveys ».

**Correction.** Version 3 de 17 leçons, 37 questions : mauvaises réponses plus développées et plausibles. Questions, bonnes réponses et versions 1 et 2 inchangées. `fin.currency` et `exec.position`, jamais fusionnées, sont corrigées sur place.

**Garde-fou.** Un nouveau test regarde chaque leçon : la bonne réponse ne peut être nettement la plus longue (plus de 15 %) que dans un tiers des questions.

**Limite.** Réponses relues par moi seul. Le contrôle mesure la longueur, pas la plausibilité.

## D-269 — Questions Python : même contrôle, activité par activité

Même défaut que D-268. « Which number would you send? » laissait deviner 5 réponses sur 6. Mauvaises réponses étoffées dans trois activités absentes de QA9 ; questions, bonnes réponses, places et explications inchangées. Un test regarde désormais chaque activité.

## D-270 — Python : la fin d'une visite, et la page qui agit au nom d'un autre

**Lacunes.** Durée de session, déconnexion et cookies (limites de D-265) ; CSRF et CORS (D-263).

**Contenu.** `py9.srv-session` : fin après 30 minutes de silence ou 8 heures, fermeture de toutes les visites d'une personne sauf une. `py9.srv-cookie` : six questions sur une page étrangère qui annule une commande (GET qui change, `SameSite`, jeton CSRF, `HttpOnly`, CORS).

**Sources.** Fiches OWASP « Session Management » et « CSRF Prevention », lues dans leur dépôt : 2 à 5 minutes ou 15 à 30 minutes de silence selon le risque, `SameSite` comme défense complémentaire, aucun changement par GET.

**Contrôles.** 200 tirages, dix réponses fausses refusées, 26 mutants dont 6 survivants, tous dans la démonstration.

**Limites.** Aucun vrai navigateur ni cookie dans l'exercice. Les 8 heures sont un choix. Les protections par défaut des navigateurs sont citées sans détail. Absent de QA9.

## D-271 — ATLAS : le brouillon qui revient

Second exercice pour `web.quality-storage.apply`, qui n'en avait qu'un. Enregistrer un avis à chaque changement, le rendre à l'ouverture, refuser un brouillon de plus de 7 jours ou abîmé, tout effacer après l'envoi. Dix programmes faux refusés, une autre écriture acceptée. Runner inchangé.

**Limites.** Les 7 jours sont un choix. L'envoi au serveur n'est pas simulé : la note dit d'attendre sa réponse sur une vraie page.

## D-272 — Projet guidé : une journée au serveur de la boutique

Le module serveur avait onze exercices et aucun projet pour les réunir. L'apprenant écrit cinq règles (adresses, lecture d'une commande, enregistrement, propriétaire, annulation), puis le programme rejoue 142 requêtes inventées. Le rapport montre trois visiteurs très refusés à ne pas confondre : un hôtel dont le programme écrit mal ses quantités (879 € perdus), un curieux qui lit les commandes des autres, un robot. Les 23 erreurs habituelles essayées font échouer les tests ; une solution écrite autrement passe et donne le même rapport. Chiffres recalculés en JavaScript.

**Découverte.** Dans le navigateur, un fichier écrit par un programme n'était pas montré à l'apprenant (voir D-274). Mes consignes de deux projets (livraison gratuite, rapport du lundi, jamais publiés) demandaient d'ouvrir un tel fichier : corrigées. Ici, `LOOK_AT` affiche les requêtes d'un visiteur dans la console.

**Limites.** Pas de vrai serveur, ni deux requêtes en même temps. Le `price` envoyé est ignoré sans alerte. La limite « dix refus » du modèle est un choix. Inconnu de QA9.

## D-273 — Runner Python : le nom du cache suit les fichiers

**Défaut.** Le Runner Python répond depuis un cache qui porte un nom de version. D-185 a changé `harness.py` le 25 décembre sans changer ce nom. Un navigateur déjà passé par QA9 aurait gardé l'ancien fichier sans limite : pas de messages d'erreur détaillés, et aucun signe du problème.

**Preuve.** Passage QA9 → nouvelle version rejoué dans Chromium : avec l'ancien nom, trois chargements de suite gardent l'ancien fichier ; avec `…-v4`, le nouveau arrive.

**Décision.** Nom `…-v4`. `python/runner-cache.test.mjs` refuse désormais un fichier du cache modifié sans nouveau nom une fois la version publiée.

**À savoir.** La toute première ouverture après la mise à jour peut encore utiliser l'ancien Runner, comme pour QA5. Essai sur un serveur local, pas derrière Cloudflare. Le Runner ATLAS n'a pas de service worker.

## D-274 — Python : les fichiers écrits par un projet se voient

**Pourquoi.** Douze projets écrivent un rapport dans `outputs/`. Dans le navigateur, ce travail était invisible.

**Décision.** Après une exécution réussie, « Files written by this run » montre sous la console les fichiers créés ou changés, avec un bouton de téléchargement. Ils ne sont ni enregistrés dans le projet, ni comptés comme preuve. Message `written` ajouté au protocole 1 ; une ancienne Academy l'ignore, un ancien Runner ne l'envoie pas.

**Menaces regardées.** Le contenu vient du code de l'apprenant. Il est affiché comme du texte échappé et jamais ouvert comme une page. Au plus 12 fichiers, 200 000 signes chacun, 500 000 en tout ; chemins contrôlés dans le Runner puis dans Academy ; liens, fichiers cachés et binaires laissés de côté. Un message falsifié depuis Python (chemin `../../`, nom avec balise, second envoi) est nettoyé : c'est testé. Aucune permission, aucune origine et aucune règle CSP ne change.

**Limites.** Une image enregistrée est nommée, pas montrée. Relu par moi seul. Chromium en local, Firefox et WebKit en CI.

## D-275 — ATLAS : une adresse donnée par un client

Second exercice pour `web.security-text.apply`. Il comble une limite notée en D-233 : `javascript:` passe dans un `href` même quand le texte est échappé. L'apprenant écrit la liste de ce qui est accepté (`https://`, `http://`) et non celle de ce qui est interdit, puis échappe l'adresse. Onze programmes faux refusés, une autre écriture acceptée. Runner inchangé.

**Limites.** Le code produit une ligne de HTML, il n'est pas cliqué. Les adresses de courriel et les adresses internes sont refusées par la consigne. Une adresse acceptée peut mener à un faux site : c'est dit dans la note.

## D-276 — ATLAS : lire les liens d'une campagne

Second exercice pour `web.measure-links.apply`. Le premier fabrique les liens ; celui-ci les lit : retrouver `utm_source`, nettoyer le nom, compter visites, commandes et ventes par source, et montrer « unknown » au lieu de cacher ce qu'on ignore. Treize programmes faux refusés, une autre écriture acceptée. Runner inchangé.

**Limites.** Chaque commande est donnée à la visite où elle est payée : la note le dit et en montre le défaut. Le coût des actions n'est pas dans l'exercice. Seuls `+` et `%20` sont traités dans les adresses.

## D-277 — Marketing : écrire des mots qui vendent, et qui sont vrais

Copywriting, storytelling, appel à l'action et carte de chaleur ne donnaient aucun résultat dans l'outil. La leçon part d'un fait, cherche le bénéfice, le place là où il est lu, puis juge un texte sur les commandes qui restent et non sur les clics. Elle refuse les faux témoignages et la fausse urgence. Trois exercices, six questions, quatre mots de la Bibliothèque.

**Limites.** Chiffres et phrases inventés. L'apprenant classe et calcule : ses propres textes ne sont pas notés. Le tri entre fait, bénéfice et phrase vide est relu par moi seul. « Interdit dans beaucoup de pays » est dit sans citer de loi. L'effet du déplacement d'un bloc suppose que les gens s'arrêtent au même endroit : c'est dit.

## D-278 — SEO : les liens venus d'autres sites

« backlink » ne donnait aucun résultat. Le nouvel exercice Python `py9.links-in` prend le cas le plus rentable : les pages perdues que d'autres sites recommandent encore. L'apprenant compte les sites et non les liens, laisse de côté `nofollow`, `ugc` et `sponsored`, puis classe les redirections à faire. Onze réponses fausses refusées ; 150 tirages sans échec ; les seules mutations qui passent touchent la ligne d'affichage.

**Limites.** Liens inventés. Les moteurs peuvent tenir compte d'un lien `nofollow` ; ici il est laissé de côté par la consigne. La qualité d'un site n'est pas jugée. L'achat de liens est refusé dans le texte.

## D-279 — Statistiques : une alarme qui sonne n'est pas une preuve

« Bayes » ne menait qu'à la leçon sur les intervalles de confiance, et rien n'enseignait l'effet d'un taux de base faible. Or un responsable marketing achète des outils de ce type : fraude, départ d'un client, faux avis, texte écrit par une IA. La leçon fait compter des commandes avant tout pourcentage, choisit un réglage par son coût, puis montre le même outil utile sur une liste et trompeur sur une autre. Le test recalcule les réponses par la formule de Bayes, sans compter personne.

**Limites.** Taux inventés, supposés constants d'une liste à l'autre : en réalité un outil change aussi quand les gens changent. La vérification humaine est supposée parfaite dans le deuxième exercice, et c'est dit. La formule n'est pas demandée. La gêne d'un client accusé à tort n'est pas chiffrée, et c'est dit.

## D-280 — Relecture critique des leçons ajoutées : une affirmation fausse, trois corrections mal adressées

Relecture complète des leçons Finance et marketing ajoutées depuis QA9 et des quelque 190 questions dont les réponses ont été réécrites. Deux défauts trouvés, aucun en ligne :

- la leçon de copywriting affirmait qu'une lampe de 6 W « ne chauffe jamais » et que « vos enfants peuvent la toucher ». C'est faux et risqué, dans une leçon sur la vérité. Remplacé par une lampe à batterie, corrigé avant la fusion de la PR 196 ;
- trois corrections désignaient une réponse par sa place (« la deuxième est… ») alors que l'écran mélange l'ordre. Textes repris ; pour les deux leçons déjà fusionnées, par une version 4 et sans toucher aux précédentes. `content/answer-places.test.mjs` refuse maintenant cette formulation dans toutes les questions rapides.

**Limites.** Relecture faite par la même personne que l'écriture : ce n'est pas une revue indépendante. Les douze missions ajoutées ont été relues ensuite sur un seul cas chacune, avec les chiffres sensibles recalculés (dates, intervalles, seuils) : rien à corriger. Les textes et réponses des 128 activités Python du module 9 ont été relus aussi : rien à corriger. Les 101 activités web ajoutées ont été relues ensuite (textes, consignes, indices et notes) : une seule lacune, traitée en D-283.

## D-281 — Marketing : se faire connaître (couverture, répétition, notoriété)

Tout le chapitre Acquisition parlait de publicité qui vend tout de suite. Rien sur la publicité de marque, alors qu'un directeur marketing doit la défendre ou la refuser devant une direction. La leçon compte des personnes et non des affichages, mesure ce qu'un second média ajoute, puis compare une région avec campagne à une région sans, avec la marge du sondage.

**Limites.** Chiffres inventés. L'indépendance de deux médias est supposée et dite ; en réalité le recouvrement est souvent plus grand. Aucun « bon » nombre de répétitions n'est donné, faute de règle sûre. L'effet à long terme sur les ventes n'est pas calculé. La part de voix n'est pas enseignée.

## D-282 — Direction marketing : travailler avec une agence

Des missions montraient une agence qui vend, mais rien n'apprenait à en choisir une. La leçon couvre la demande écrite (le problème et non la solution), les façons de payer et ce que chacune récompense, l'embauche comparée à l'agence, le prix de la sortie et la propriété des comptes. Trois exercices, six questions, un mot de la Bibliothèque.

**Limites.** Tarifs, salaires et chances d'arrêt inventés, sans référence de marché. Aucun conseil juridique : le droit du travail et le droit des contrats ne sont pas traités. « Trois agences, pas plus » est un choix d'usage. L'embauche ne compte ni le recrutement ni le départ.

## D-283 — Git : un ordinateur que Git ne connaît pas

Trouvé pendant la relecture, puis vérifié avec le vrai Git : un élève qui l'installe est arrêté à son premier commit (« Please tell me who you are »), puis à son premier `git pull` après le travail d'un collègue (« Need to specify how to reconcile divergent branches »). Le module 12 ne le disait nulle part, car son ordinateur simulé était déjà réglé. Une activité, `forms-git-computer`, fait vivre les deux refus et apprend `git config` : nom, adresse, `--global`, `init.defaultBranch`, `pull.rebase`. Deux notes, dans la première activité et dans celle du travail à plusieurs, y conduisent.

**Contrat.** `atlas-git@1` est étendu avant sa première publication (absent de QA9). Les réglages n'existent que pour un exercice qui les demande, et les empreintes des onze autres n'ont pas changé. Menaces : rien n'est exécuté ni écrit hors de la mémoire ; noms de réglage limités à `section.nom`, 20 réglages, 200 caractères ; affichage par `esc`.

**Contrôles.** Quatre scénarios nouveaux comparés au vrai Git, 160 suites aléatoires à l'écriture sans écart, quatre défauts volontaires tous refusés (le dernier après un contrôle ajouté), dix erreurs d'élève expliquées, 320 px.

**Limites.** L'installation de Git, l'éditeur de texte qu'il ouvre parfois et la connexion à GitHub (mot de passe, clé) ne sont pas simulés. Certains ordinateurs inventent un nom au lieu de refuser. `pull.rebase true` est expliqué, pas joué. Revu seulement par son auteur.

## D-284 — Python : passer de cette page à son propre ordinateur

Même recherche que D-283, côté Python. Les projets à emporter donnent `python -m venv .venv` ou `cd …`, mais aucune activité n'apprenait à lire un terminal. Deux activités, à la fin du premier module de fichiers :

- `py9.file-walk`, fonction : suivre un chemin de dossier en dossier (`..`, `.`, adresse complète) et dire quel fichier `open` lira vraiment ;
- `py9.file-computer`, lecture : le premier soir dans un terminal. Commande absente, fichier cherché ailleurs, paquet absent, environnement virtuel, fenêtre rouverte le lendemain, dossier à ne pas envoyer.

Deux compétences nouvelles : `files-and-paths.write` et `modules-and-packages.read`. Le plan de cursus disait ce dernier sujet « théorie seulement » (à confirmer par Théo) : je l'ai pratiqué par lecture, sans rien installer.

**Défauts trouvés en route.** Mes tests aléatoires ont refusé ma propre solution (`a//..`) : corrigée. Et une capture sur téléphone a montré qu'une réponse contenant du code se coupait en colonnes, dans toutes les questions Python ; ce défaut venait d'un changement de ce week-end, absent de QA9. Corrigé, avec un test ; 31 activités de lecture parcourues, aucun autre cas.

**Limites.** Transcription écrite à la main pour un Mac, avec une note pour Windows ; les messages de fichier et de module ont été comparés à un vrai Python sous Linux, pas ceux de `zsh`. Aucun ordinateur Mac ou Windows essayé. Les adresses Windows sont seulement expliquées.

## D-285 — Web : le site qui marchait sur mon ordinateur

Suite de D-283 et D-284. Chaque activité web tient dans une page ; rien ne disait comment en faire un site de plusieurs fichiers, ni pourquoi il perd ses images une fois en ligne. `forms-quality-online`, à la fin du module 6 : l'élève écrit le contrôle qui lit chaque lien. Bon dossier, majuscules, adresse de son propre disque, dossier qui ouvre son `index.html`. Le texte montre comment relier `style.css` et `script.js`, et ce qu'est un hébergement.

**Contrôles.** Treize erreurs plausibles refusées par le contrôle prévu, une autre bonne solution acceptée, moteur réel, 390 px.

**Limites.** Aucun vrai hébergement essayé. Les adresses avec `?`, les espaces codés `%20` et le point seul ne sont pas traités. Le cas d'un site placé dans un sous-dossier (GitHub Pages) est seulement expliqué. L'espace web compte 138 activités pour 150 places dans le stockage : à surveiller avant tout nouveau module.

## D-286 — Finance : vendre par une place de marché ou un revendeur

Aucune leçon ne parlait de vendre ailleurs que sur son propre site, alors que c'est une décision courante d'un responsable marketing. Leçon `acq.resale`, chapitre 3 : ce que laisse une vente avec commission et abonnement ; du prix public TTC au prix de gros ; et les ventes qui ont seulement changé de place, avec la part au-delà de laquelle la place de marché n'ajoute rien. Trois mots dans la Library.

**Contrôle de route.** La même recherche que le défaut de D-284 (texte coupé en colonnes sur téléphone) a été faite sur 358 écrans de Finance, réponses fausses comprises, et 110 activités web : aucun autre cas.

**Limites.** Chiffres inventés ; « entre 30 et 50 % » pour un revendeur est un ordre de grandeur courant, sans source citée. La règle européenne sur le prix imposé est dite en une phrase, sans texte de loi. La part de clients déplacés vient d'une enquête, et la leçon le dit. Retours, publicité payée sur la place de marché et TVA d'autres pays laissés de côté.

## D-287 — Finance : se comparer aux autres

« 1,8 % de conversion, est-ce bien ? » Le mot « benchmark » n'apparaissait que deux fois, sans explication. Leçon `exec.benchmark`, chapitre 9 : la part de marché (grandir et perdre du terrain à la fois), la comparaison à visiteurs égaux (le total trompe, les groupes disent la vérité), et l'écart à combler en premier, compté en euros. Les deux réponses sortent aussi souvent l'une que l'autre dans chaque exercice à choix.

**Limites.** Chiffres et études inventés. Aucune source réelle de comparaison n'est conseillée. Le troisième exercice compte les retours sur les commandes d'aujourd'hui, et ne chiffre ni le travail à faire ni les retours des commandes ajoutées.

## D-288 — SQL : changer une base sans rien perdre

En relisant la liste complète des 419 activités web et Python, un vrai trou : tout le SQL du cours ne fait que lire. `UPDATE … WHERE`, `DELETE`, `ROLLBACK` n'étaient enseignés nulle part, alors qu'un mot oublié change toute une table. Trois activités dans le module « serveur » :

- `py9.sql-every-price`, lecture : 214 prix changés d'un coup, comment revenir, pourquoi regarder avec `SELECT` d'abord, `= NULL`, une remise passée deux fois, la copie de la base ;
- `py9.sql-price` : changer un seul prix et garder l'ancien, les deux ou rien, dans une transaction ;
- `py9.sql-forget` : une cliente demande à être oubliée ; effacer la personne et garder les montants.

**Contrôles.** La fenêtre des questions est rejouée ligne par ligne sur une vraie table de 214 produits, réponses identiques. Seize réponses fausses refusées, quatre autres bonnes écritures acceptées, 60 graines par exercice, dix mutants tués.

**Choix.** Un test déjà publié fixe le module 6 à 15 activités : je ne l'ai pas modifié, les activités sont placées dans un module absent de QA9.

**Limites.** SQLite seulement ; ni verrous ni accès simultanés. Le droit des données est réduit à une règle de bon sens, avec renvoi à un comptable ou un avocat. Les copies et les exports sont cités, pas traités. Les index et la lenteur d'une requête restent absents.

## D-289 — Mission : la place de marché veut tous nos produits

Seizième mission, écrite pour mettre la leçon D-286 au service d'une décision. « 400 ventes en deux mois ! » : une vente, puis l'essai produit par produit (un produit perd de l'argent sous un bon total), puis les ventes qui ont seulement changé de place, corrigées de la saison grâce aux produits restés hors de l'essai, puis un autre plan avec la commission à ne pas dépasser. La réponse modèle est « non, pas tout », chiffrée, et juste envers l'autre partie.

**Contrôles.** Chaque chiffre retrouvé par un second calcul à partir des tableaux lus par l'élève. Une garde existante a refusé ma première version : la bonne réponse était trop souvent la plus longue. Réécrite.

**Limites.** Cas inventé. La comparaison suppose que les trois produits auraient suivi la même saison que les autres : c'est dit. Les petits nombres peuvent être de la chance : dit aussi. Le texte de l'élève n'est pas noté par la machine.

## D-290 — Web : la page qui demande un devis

La compétence « page d'arrivée » n'avait qu'un exercice : une compétence prouvée une seule fois ne dit pas grand-chose. `forms-page-quote` la reprend pour des entreprises, avec une idée nouvelle : remplacer « des centaines de clients satisfaits » par un fait que l'on peut vérifier. Comme dans la première, tout est déjà écrit sur la page, au mauvais endroit.

**Contrôles.** Dix-huit erreurs plausibles refusées par le contrôle prévu avec le bon message, une autre bonne page acceptée.

**Limites.** Les règles lisent des mots et des chiffres : une vantardise hors de la liste passe. Entreprise et chiffres inventés. L'exercice dit de demander l'accord d'un client avant de le nommer, il ne peut pas le vérifier.

## D-291 — SQL : le rapport qui lit toute la table, et des synonymes surveillés

**L'exercice.** `py9.sql-slow` : un rapport juste mais lent. L'apprenant crée un index et réécrit la condition pour que la base puisse s'en servir. Le correcteur lit le plan de SQLite, pas la forme de la requête : une autre écriture qui lit seulement le mois est acceptée.

**La recherche.** Un mot écrit dans deux lignes de synonymes ne menait plus qu'à la dernière, sans erreur nulle part ; les deux sujets sont maintenant trouvés. « ajax » et trois autres mots visaient un nom qui n'existe pas dans la recherche. Un test parcourt désormais toutes les destinations dans la page.

**Contrôles.** 60 tirages sans échec, huit mauvaises réponses refusées, deux autres bonnes réponses acceptées. Les mutants survivants ne changent que les données d'exemple. Le même genre de doublon a été cherché dans tout le code : cinq cas aux valeurs identiques, sans effet.

**Limites.** SQLite seulement ; index sur plusieurs colonnes et coût des écritures seulement cités. La durée n'est pas mesurée, seul le plan est lu.

## D-292 — Mission : la lampe qui chauffe trop

Aucune activité ne parlait de crise, alors qu'un directeur marketing en écrit souvent le premier message. Dix-septième mission : quatre messages de clients, un fournisseur qui demande d'attendre, 500 lampes vendues. L'apprenant mesure le problème lui-même (le nombre de plaintes mesure ceux qui écrivent, pas les lampes dangereuses), compare les deux erreurs possibles, compte les réponses lieu par lieu, chiffre le rappel, puis écrit au propriétaire et aux acheteurs. La réponse modèle dit le danger et « débranchez » avant de parler d'argent.

**Contrôles.** Chaque chiffre recalculé dans un test séparé, erreurs habituelles nommées, parcours complet à 390 px. La règle européenne citée (choix entre au moins deux solutions : réparation, remplacement, remboursement ; modèle d'avis de rappel) a été vérifiée par une recherche : règlement (UE) 2023/988, articles 36 et 37, et règlement d'exécution 2024/1435.

**Limites.** Cas et chiffres inventés ; 6 lampes sur 40 est un petit essai, c'est dit. Pas un conseil juridique : l'autorité à prévenir, les délais et le modèle d'avis ne sont pas détaillés. Le texte de l'apprenant n'est pas noté.

## D-293 — Leçon « Hire someone: the need, the cost, a fair choice »

Le recrutement manquait, et la leçon sur l'agence s'arrêtait à « une agence ou une personne ? ». Trois exercices : le coût réel de la première année (charges, mise en route), le choix entre deux personnes avec des poids écrits avant l'entretien, puis le poste paie-t-il avec l'estimation prudente ? Trois réponses possibles au dernier : recruter, essayer d'abord, ne pas recruter.

**Limites.** Chiffres inventés ; les charges varient selon le pays et le salaire, c'est dit. Le mois d'apprentissage compté pour moitié est une convention. « Les études sont d'accord » sur l'entretien structuré est dit sans source dans la leçon. Pas de droit du travail, ni de licenciement. Relu par l'auteur seulement.

## D-294 — Débogage : une deuxième page à réparer

`forms-debug-stock`, deuxième activité de la compétence « réparer un programme à partir des plaintes ». D'autres causes que la première : des textes pris pour des nombres (une cause, deux plaintes), un zéro ignoré, la position d'une liste triée utilisée dans une autre, et un message jamais effacé que personne n'a signalé. Chaque réparation ne fait passer que ses propres contrôles.

## D-295 — Runner web : dire ce qui manque

**Défaut.** En écrivant une autre bonne réponse à D-294, un seul écouteur pour toute la liste, façon très courante, j'ai vu qu'elle échouait sans explication : `event.target.tagName` valait `undefined`. Une quarantaine de noms connus de tous les navigateurs (`closest`, `dataset`, `matches`, `parentElement`, `children`, `type`, `hidden`…) étaient dans le même cas. Un programme juste pouvait donner une page fausse, sans un mot. Le défaut existe dans QA9.

**Correction.** `tagName` et `nodeName` donnent la vraie valeur, en lecture seule. Les autres noms s'arrêtent avec le message habituel et un conseil.

Le premier laboratoire JavaScript (Modules 2 et 3) avait le même défaut, avec le même remède.

**Menace.** Aucune nouvelle fonction de l'hôte n'est exposée : `tagName` lit la balise d'un élément de la page virtuelle déjà lisible, les autres ne font que lever une erreur. `LIMITS`, l'isolation et les contrats de page sont inchangés.

**Limites.** Un programme qui teste `if (element.closest)` s'arrête désormais avec un message au lieu de continuer. Un test non publié (Module 10) attendait `undefined` pour `hidden` : il attend maintenant le message. `document.body`, `document.title` et les propriétés rares de l'événement ne sont pas traités.

## D-296 — Runner web : quatre-vingts habitudes essayées une par une

Suite de D-295 : j'ai fait exécuter quatre-vingts lignes que l'on trouve partout, et lu chaque réponse.

- `addEventListener(…, { once: true })` était accepté et ignoré : la fonction repartait à chaque clic. Il fonctionne maintenant, et l'essai le prouve avec trois clics.
- `document.body`, `document.title`, `getElementsByClassName`, `createTextNode`… valaient `undefined` ou donnaient un message vague : message et conseil.
- `console.error`, `warn`, `info`, `debug`, `table` arrêtaient le programme : ils écrivent comme `log`.
- Conseils faux corrigés : `Date.now()` répondait « Did you mean Math? », `new Set` proposait un objet au lieu de `filter`, `$`, `confirm`, `Intl` et `structuredClone` recevaient « mettez des guillemets ».

**Limites.** Essais faits sur une page de liste seulement. `console.table` écrit une ligne simple, pas un tableau. `document.cookie` reste `undefined`. Les conseils sont relus par moi seul.

## D-297 — Chaque activité JavaScript essayée avec une réponse juste écrite autrement

Vingt-neuf activités (premiers pas, étapes, qualité, serveur, mesure, menu au clavier) n'avaient pas encore cette vérification. J'ai écrit 51 réponses justes, comme les écriraient un développeur pressé, un débutant ou un assistant : aucune n'est refusée à tort. Un test exige maintenant au moins une telle réponse pour chaque activité JavaScript des modules web.

Les écritures refusées ont révélé cinq conseils à reprendre : `??` (l'ancien conseil faisait perdre un vrai 0, je m'y suis pris moi-même), les valeurs par défaut, `const [a] =`, la copie d'objet avec `...`, et le nom `top`, refusé sans explication.

**Limites.** Réponses et conseils écrits par l'auteur des activités. Le périmètre du langage ne change pas : `??`, `switch`, la déstructuration restent refusés, comme le demandent des tests publiés.

## D-298 — « Which carrier should we choose? », deuxième outil d'aide à la décision

`forms-case-carrier`, deuxième activité de la compétence `web.decision-tool.apply`, qui n'en avait qu'une. Trois transporteurs, un prix par mois et un prix par colis. La page nomme le moins cher, ou garde celui d'aujourd'hui, puis refait le calcul avec moitié moins et deux fois plus de colis : si le choix change, l'estimation mérite une vérification avant de signer.

**Contrôles.** Treize programmes faux refusés, deux autres réponses justes acceptées, 400 tirages sans égalité ambiguë.

**Limites.** Prix inventés. Pas de contrat, de poids ni de délai de livraison. L'activité n'est pas une étape du parcours « livraison ».

## D-299 — Python : les lignes qui marchent ailleurs, mais pas ici

Même méthode que D-296, dans le vrai Python de l'atelier : 53 lignes venues de tutoriels ou d'assistants.

**Constat.** `input("Your name? ")`, la première fonction de presque tous les cours, donnait « I/O error » sans conseil. Un conseil existait, mais écrit pour le message du Python d'un ordinateur (`EOFError`) ; celui de l'atelier est différent (`OSError 29`), et le test utilisait le mauvais. `requests` répondait qu'il fallait ajouter le paquet ; `pip install`, « il manque deux points » ; `flask` ou `sklearn`, « vérifiez l'orthographe » ; `df.append`, « ce tableau n'a pas de colonne append ».

**Décision.** `python/workspace-slips.mjs` dit pourquoi la ligne s'arrête et quoi écrire : réseau fermé, terminal, carnet Jupyter, secret, programme lancé par un autre, Excel, noms que pandas a changés. `plt.show()` n'affiche plus d'avertissement au-dessus d'un graphique correct. Aucune ouverture : le réseau et les paquets restent fermés. Le défaut existe dans QA9.

**Limites.** `os.system()` ne fait rien et ne dit rien. La liste de paquets est la mienne.

## D-300 — SQL écrit pour une autre base

**Constat.** 83 requêtes courantes de MySQL, PostgreSQL, SQL Server et BigQuery, essayées dans SQLite. Une quarantaine s'arrêtaient avec un conseil vague ou faux : `LEN` et `NVL` renvoyaient vers les dates, `QUALIFY` vers une virgule oubliée, `ILIKE` vers une faute de frappe. Quatre donnaient un résultat faux sans erreur.

**Décision.** `python/sql-dialects.mjs` nomme la base d'origine et l'écriture à utiliser ici. Chaque équivalent est exécuté par un test. Après un essai raté, la page signale aussi quatre écritures qui passent sans erreur : `= NULL`, `CAST(… AS DATE)` qui ne garde que l'année, les dates 31/01/2026 comparées comme des textes, et `+` pour joindre des textes.

**Limites.** SQLite seulement : les équivalents ne disent rien de la vitesse. `GREATEST` et `MAX(a, b)` traitent NULL différemment selon les bases, ce n'est pas dit. `julianday` donne une différence en jours avec des décimales si l'heure est présente.

## D-301 — Tableur : les fonctions d'Excel et de Google Sheets qui manquent ici

**Constat.** 95 formules essayées. `LET` proposait `LEFT`, `DAYS` proposait `DAY`, et une cinquantaine de vraies fonctions (`SUMPRODUCT`, `FILTER`, `IFS`, `PMT`…) recevaient « fonction inconnue » suivi de 35 noms.

**Décision.** `sheet/elsewhere.mjs` dit quoi écrire ici : les produits un par un, un IF dans l'autre, la soustraction de deux dates. Une formule refusée reste refusée : la grammaire ne change pas. Le test publié du tableur passe sans modification ; un exemple d'un test non publié change de fonction inconnue.

**Limites.** Pas de fonction ajoutée. Excel et Google Sheets non ouverts : la liste vient de ma connaissance.

## D-302 — Git et HTML : la même méthode

**Constat.** 128 commandes tapées dans le Git simulé, 53 lignes de HTML et 85 écritures CSS. Le CSS répondait déjà bien. Git disait « commande inconnue » pour `reflog`, et rien d'utile pour `nano`, `touch`, `cd` ou un tiret long copié. HTML demandait de fermer `<link>` et de vérifier l'orthographe de `<video>`.

**Décision.** Git dit ce que fait une vraie commande laissée de côté et quoi écrire ici ; pour `push --force`, il explique que ce que les autres ont envoyé serait effacé. HTML distingue une vraie balise d'ailleurs d'une faute de frappe, et ne demande plus de fermer une balise qui ne se ferme pas. Aucune commande ni balise n'est acceptée en plus ; les codes de sortie comparés au vrai Git ne changent pas.

## D-303 — Lire un projet et une page React/TypeScript

**Constat.** Les assistants répondent le plus souvent en React et TypeScript, avec un `package.json`, un `Dockerfile` et des contrôles GitHub. Rien dans Academy n'aidait à les lire.

**Décision.** Deux exercices de lecture, douze questions, dans « serveur : premiers pas » : `py9.srv-project` (les fichiers autour du code) et `py9.srv-react` (props, état, types, valeur absente, donnée reçue d'un serveur). Une raison par mauvaise réponse, quatre mots au glossaire, recherche. Pas de laboratoire React : ce serait un grand chantier et un nouvel exécuteur.

**Vérification.** La page et ses réponses ont été exécutées une fois avec React 19 et TypeScript 7, hors d'Academy : « pier » donne bien « No lamp found. », le message TS2322 est le vrai, un prix en texte casse `toFixed`.

**Limites.** Lecture seulement. Le module est un module Python, choisi parce qu'il sait poser ces questions. Le Dockerfile et le fichier de contrôles (abrégé) n'ont pas été exécutés.

## D-304 — Les mots du métier mènent quelque part

**Constat.** 210 mots courants du marketing, de la finance et de la donnée ont été tapés dans la recherche. Environ 55 ne donnaient rien (« MRR », « deliverability », « competitor analysis », « prompt engineering »…), alors que le sujet existait le plus souvent sous un titre plus simple.

**Décision.** Ces mots, et leur équivalent français quand il est courant, sont reliés au sujet existant. Un test vérifie la destination, et non la seule présence d'un résultat. Restent sans réponse, volontairement : génération d'images, droit d'auteur, communauté, « clean room », Airflow. Aucun contenu n'en parle, et la recherche le dit.

## D-305 — Trois sujets absents : enchères automatiques, lancement, essai gratuit

**Constat.** La même liste a montré trois vrais manques pour un futur directeur marketing.

**Décision.** Trois leçons et neuf exercices : `acq.bidding` (quel ROAS demander, juger une cible plus basse sur ce qu'elle ajoute, le nom de la boutique qui embellit le rapport), `exec.launch` (ventes prises aux autres produits, commandes payées d'avance, remboursement avec les mois ordinaires), `cust.trial` (coût du gratuit par client payant, carte bancaire au départ ou non, part qui doit payer).

**Vérification.** Calculs refaits par une seconde méthode dans les tests, une réponse pour chaque erreur courante, neuf exercices joués sur un écran de téléphone simulé.

**Limites.** Chiffres inventés. Aucun outil publicitaire ouvert ; le temps d'apprentissage « deux ou trois semaines » est un ordre de grandeur. « Compter la moitié » des commandes d'avance est une prudence, dite comme telle. Aucun conseil juridique sur les abonnements. Relu par son seul auteur.

## D-306 — Arbre de décision, validation croisée, et les mots techniques

**Constat.** 290 mots techniques, en anglais et en français, ont été tapés dans la recherche. Près de 80 ne donnaient rien. La plupart ont leur sujet sous un autre titre. Deux manquaient vraiment au parcours « premier modèle ».

**Décision.** `py9.model-tree` : trouver la question qui sépare le mieux les clients ; le programme affiche ensuite un petit arbre lisible. `py9.model-folds` : cinq examens au lieu d'un, chaque fois sur des clients jamais vus. Environ 90 mots reliés, 25 destinations vérifiées par un test.

**Vérification.** Aucune des fautes glissées une à une dans les fonctions demandées ne passe, après ajout d'un cas (limites essayées dans le désordre). Les fautes restantes touchent le programme donné ou sont équivalentes.

**Limites.** L'arbre compte les erreurs, là où scikit-learn mesure le mélange des groupes (dit). Forêt aléatoire et recherche de réglages seulement nommées. Kubernetes, AWS et « cloud » mènent à la lecture d'un projet : le sujet lui-même n'est pas enseigné.

## D-307 — D'abord le petit modèle

**Décision.** Un exercice de plus dans « un modèle de langage dans votre programme » : `py9.llm-route`. Une réponse déjà donnée, sinon le petit modèle, sinon le grand, sinon une personne ; les deux appels sont payés. C'est la première cause de facture trop haute d'un assistant, et rien n'en parlait.

**Limites.** Modèles simulés, prix inventés. Garder une réponse n'est juste que si elle vaut pour tout le monde : dit dans la documentation de l'exercice, non contrôlé par les tests.

## D-308 — Une affirmation fausse corrigée dans la leçon sur les enchères

**Constat.** Relecture de D-305 avec les pages d'aide de Google Ads. La leçon disait qu'un changement de cible fait recommencer l'apprentissage. [Google dit le contraire](https://support.google.com/google-ads/answer/10433846?hl=en). Le vrai motif d'attendre est le délai entre le clic et la commande.

**Décision.** Texte corrigé, et le minimum donné par Google (15 commandes en 30 jours pour une cible de ROAS, [source](https://support.google.com/google-ads/answer/6268637?hl=en)) ajouté. L'exclusion du nom de la marque dans une campagne automatique existe bien ([source](https://support.google.com/google-ads/answer/14505308?hl=en)). Une question rapide dit encore « the machine is still learning » : elle est fusionnée, sa formulation reste acceptable, elle n'est pas modifiée en place.

**Limite.** Vérifié sur des extraits de recherche, pas sur les pages entières. Les règles d'un autre outil publicitaire peuvent différer.

## D-309 — Relecture des affirmations sans source

**Méthode.** Les affirmations que mes propres limites notaient « sans source » ont été cherchées sur le web.

| Affirmation du parcours | Résultat |
|---|---|
| Plus de la moitié des paniers ne sont jamais payés | Confirmé : 70 % en moyenne ([Baymard](https://baymard.com/research/cart-abandonment-rate)) |
| L'entretien structuré prédit mieux que la conversation libre | Confirmé dans l'ensemble ([Sackett et al.](https://www.gwern.net/doc/statistics/meta-analysis/2021-sackett.pdf)) ; une étude ancienne trouve l'inverse dans une de ses analyses, et les résultats varient beaucoup |
| Un revendeur garde 30 à 50 % | Plausible (40 à 55 % selon des blogs de vendeurs) : source faible |
| Le français demande plus de morceaux que l'anglais | Cohérent avec [une étude](https://arxiv.org/abs/2305.15425) sur d'autres langues ; l'écart dépend du modèle |
| Un titre est coupé vers 60 caractères | Ordre de grandeur courant ; [Google](https://developers.google.com/search/docs/appearance/title-link) ne donne pas de nombre, il coupe selon la largeur |
| Changer une cible fait recommencer l'apprentissage | **Faux** : corrigé (D-308) |

**Ajout.** La leçon sur l'essai gratuit parle maintenant du droit de changer d'avis (14 jours) et de la [fonction de rétractation en ligne](https://www.hoganlovells.com/en/publications/eu-consumer-protection-law-update-new-mandatory-withdrawal-button-what-online-traders-need-to-know) exigée dans l'Union européenne depuis le 19 juin 2026.

**Limites.** Lu dans des extraits de recherche. La transposition varie selon les pays ; rien trouvé de propre à la France. « Presque toutes les boutiques ont un K sous 1 » n'a pas été vérifié.

## D-310 — Après la vente : retours, messages, et outils qui ne comptent pas pareil

**Constat.** L'école part d'une boutique en ligne, mais ne parlait ni des retours, ni du service client, ni des écarts entre la caisse, l'outil d'analyse et les publicités. Ce sont trois sujets de chaque semaine.

**Décision.** Trois leçons, neuf exercices, dix-huit questions : `cust.returns` (coût réel d'un retour, page à réparer d'abord, retours gratuits ou non), `cust.help` (messages pour 100 commandes, cause à supprimer, assistant IA jugé avec ses mauvaises réponses), `ana.tools` (part vue par l'outil, commandes comptées deux fois, fausse baisse due au bandeau). La recherche de « service client » mène maintenant à la bonne leçon.

**Vérification.** Chaque attendu recalculé autrement ; dans tous les exercices à choix, les deux réponses sortent à peu près aussi souvent.

**Sources.** Remboursement : [Your Europe](https://europa.eu/youreurope/citizens/consumers/shopping/returns) et [article 13 de la directive](https://www.legislation.gov.uk/eudr/2011/83/article/13). Commandes absentes de l'outil : pages de [vendeurs d'outils](https://analyzify.com/hub/ga4-revenue-not-match-Shopify), source faible.

**Limites.** Chiffres inventés, aucun outil d'analyse ouvert. Le compte au jour du clic est confirmé par [Google](https://support.google.com/google-ads/answer/9549009?hl=en) ; non vérifié pour les autres régies. Pas de conseil juridique.

## D-311 — À qui est cette image ?

**Constat.** D-304 laissait sans réponse « copyright », « image generation » et leurs voisins. Une équipe marketing publie des images tous les jours, et des images faites par IA de plus en plus.

**Décision.** Leçon `acq.images` : ce qu'un contrat de photographe donne, photo d'un client, prix réel d'une image faite par IA (avec les heures), affiches permises ou non, image qui montre un tapis plus épais qu'il n'est. Dans ce dernier exercice, la bonne réponse ne dépend pas du gain : une image fausse ne se garde pas, même quand elle rapporte.

**Sources.** Étiquetage : l'article 50 du règlement européen sur l'IA s'applique depuis le 2 août 2026 ([aiactblog](https://www.aiactblog.nl/en/posts/article-50-transparency-deadline-2-august-2026), [Lewis Silkin](https://www.lewissilkin.com/insights/2026/07/24/the-eus-new-ai-labelling-rules-what-every-organisation-needs-to-know-102ne35)). Image de produit trompeuse, avec ou sans étiquette : [Bird & Bird](https://brandwrites.twobirds.com/post/102ng3r/when-marketing-meets-genai-update-what-do-the-final-eu-ai-act-transparency-gui). Droits non présumés cédés en France : [analyse de Philippe Mouron](https://halshs.archives-ouvertes.fr/halshs-02451571v1/file/MOURON%20Philippe%20-%20Cession%20droits%20photographies%20-%20Dalloz%20IP-IT%20-%20HAL.pdf).

**Limites.** Lu dans des extraits de recherche, pas dans les textes officiels. La leçon dit que les règles sont neuves et renvoie vers quelqu'un qui sait. Prix inventés. La protection d'une image faite par IA n'est pas traitée.

## D-312 — Mission « The best month ever »

**Décision.** Une dix-huitième mission, qui réunit les promotions, les retours et les outils : un mois record (+53 %) laisse moins d'argent que le précédent. Quatre étapes, puis une lettre à quelqu'un de fier de son résultat. Le piège central : les retours des dernières semaines ne sont pas encore arrivés.

**Limites.** Chiffres inventés ; les quatre semaines sont supposées se ressembler (dit) ; loyer et salaires laissés de côté (dit). La lettre n'est pas notée automatiquement.

## D-313 — SQL : la campagne qui paraissait la meilleure

**Décision.** `py8.returns` : taux de retour par campagne, en gardant seulement les commandes qui ont eu leurs 30 jours. Sans cette règle, la campagne la plus récente paraît toujours la meilleure. L'exercice fait aussi voir une condition dans `ON` plutôt que dans `WHERE`, et `COUNT(DISTINCT …)`.

**Vérification.** Neuf mauvaises requêtes refusées, une autre bonne écriture acceptée, passage dans le vrai espace de travail.

**Limites.** SQLite seulement : `date(x, '+30 days')` s'écrit autrement ailleurs (non dit dans l'exercice).

## D-314 — Choisir un prix, et publier sans payer

**Constat.** Une mission parlait d'une hausse de prix, aucune leçon n'apprenait à en choisir un. « social media » menait aux créateurs payés, « engagement rate » à une leçon sur l'abandon d'un site.

**Décision.** `fin.pricing` : prix plancher avec la TVA, trois prix comparés par ce qu'ils laissent, lot lampe et ampoule. `acq.social` : taux d'engagement (« % de quoi ? »), heures derrière « gratuit », type de publication à garder. Dans l'exercice sur deux publications, celle qui a le plus de réactions n'est jamais la préférée : c'est le piège voulu, donc à connaître pour l'audit.

**Sources.** Prix personnalisé par un programme, à annoncer dans l'Union européenne : [Charles Russell Speechlys](https://www.charlesrussellspeechlys.com/en/insights/expert-insights/commercial/2020/enforcement-and-modernisation-directive-eu-20192161-the-omnibus-directive/). Petite part des abonnés touchée : [Socialinsider](https://www.socialinsider.io/blog/social-media-statistics-2026/), chiffres très variables d'une source à l'autre, donc aucun chiffre donné.

**Limites.** Trois villes supposées semblables (dit). TVA à 20 % seulement. Chiffres inventés.

## D-315 — Les longs chapitres en groupes, et la prochaine leçon

**Constat.** Les ajouts du week-end ont porté le chapitre Acquisition à seize leçons, en une seule liste : sur téléphone, plus de 3 600 px sans un seul repère. Business Finance en compte vingt.

**Décision.** `content/groups.mjs` range les chapitres longs en groupes titrés. Seul l'affichage change : ni les identifiants, ni l'ordre du programme, ni le travail enregistré. Dès qu'un exercice a été fait dans un chapitre, une ligne propose la première leçon non commencée. Un test vérifie que chaque leçon figure une seule fois, jamais avant celle sur laquelle elle s'appuie dans le même chapitre, et qu'un chapitre de plus de neuf leçons a des groupes.

**Limites.** Le tri et les titres sont mon jugement. « Commencée » veut dire une réponse donnée, pas une leçon acquise. Tablette et téléphone simulés.

## D-316 — Un modèle qui classe, et ce qui va vraiment ensemble

**Constat.** Le parcours jugeait un modèle par oui ou non. En entreprise, l'équipe n'a que 200 appels : c'est l'ordre qui compte. « recommendation » et « cross-sell » ne menaient à rien d'utile en Python.

**Décision.** `py9.model-rank` : part des départs atteinte par les premiers appels, puis part des paires bien ordonnées (l'AUC, écrite à la main). `py9.model-together` : le « lift », avec la carte cadeau que tout le monde achète pour piège.

**Contrôles.** Banc de mutation : 88 programmes faussés, 30 survivants, tous dans le code donné ou équivalents. 50 passages au hasard sans échec. Une autre bonne réponse testée pour chacun.

**Limites.** AUC comptée paire par paire : lente au-delà de quelques milliers de clients, non dit dans l'exercice. Données inventées.

## D-317 — Des noms pour les couleurs, et la version nuit

**Constat.** Presque toute feuille de style écrite aujourd'hui, par une personne ou par une IA, commence par `:root { --… }`. Le parcours refusait cette écriture, et « dark mode » menait aux réglages d'Academy.

**Décision.** Deux activités à la fin du Module 1B : `forms-page-names` et `forms-page-night`, avec la compétence `web.page-themes.apply`. Le lecteur CSS du cours n'est pas élargi : une étape séparée remplace les noms par leurs valeurs, puis tout repasse par le même filtre. Analyse des menaces dans `atlas/IMAGES-TABLES-FORMS.md`.

**Contrôles.** 20 erreurs plausibles, chacune expliquée ; 12 essais hostiles ; couleurs comparées à Chromium, de jour et de nuit, sur des feuilles tirées au hasard. Deux tests non publiés ont changé de compte (14 → 16 activités).

**Limites.** Une page très claire de nuit est refusée au-dessus d'un seuil choisi par moi. `light-dark()` refusé. Firefox et WebKit : CI seulement.

**Vérifications jointes (suite de D-309).** Prix imposé à un revendeur : [CMS](https://cms.law/en/deu/legal-updates/10-key-aspects-of-the-revised-eu-competition-law-in-the-field-of-distribution-vber-vgl2), un prix conseillé ou maximum est permis ; la leçon le dit maintenant. Avis payés pour être bons : [CMA](https://assets.publishing.service.gov.uk/media/67eeb64fe9c76fa33048c790/CMA208_-_Fake_reviews_guidance.pdf) et règle américaine de la FTC ; rien trouvé de propre à l'Union européenne. Lu dans des extraits de recherche.

## D-318 — Le bilan, le travail qui attend, et la boutique du quartier

**Constat.** 170 mots de métier essayés dans la recherche d'Academy. « balance sheet », « kanban », « sprint », « local seo » ou « burn rate » ne menaient à rien, et aucune leçon n'en parlait. Un directeur marketing les rencontre pourtant chaque mois.

**Décision.** Trois leçons, neuf exercices : `bud.balance` (bilan, flux de trésorerie, mois de trésorerie restants), `exec.flow` (loi de Little, limite de travaux en cours, date donnée avec son risque), `acq.local` (fiche sur les cartes, avis honnêtes, visites réelles). Le groupe « Words, pictures and posts » devient « Be seen without buying each click ».

**Sources.** Classement local : [aide de Google](https://support.google.com/business/answer/7091?hl=en). Avis payés ou demandés aux seuls clients contents : interdits par la [règle de Google](https://support.google.com/contributionpolicy/answer/7400114?hl=en). Lu dans des extraits de recherche.

**Contrôles.** Chaque réponse recalculée autrement dans `content.test.mjs` ; 405 tests Node et 89 tests navigateur.

**Limites.** Chiffres inventés. Bilan réduit à six lignes, sans impôt ni dividendes. « Le travail attend plus qu'il n'avance » et « un rythme moyen est manqué une fois sur deux » sont des ordres de grandeur. Aucun outil de tableau (Jira, Trello) ouvert. Restent sans leçon : HubSpot, Google Tag Manager, délivrabilité des e-mails, Airflow, schéma en étoile.

## D-319 — Un programme juste mais trop lent

**Constat.** Aucun exercice Python ne parlait de vitesse : une boucle dans une boucle est pourtant le défaut le plus courant d'un programme écrit vite, par une personne ou par une IA. « big o » menait à un tri ; « recursion » et « binary search » à rien.

**Décision.** Trois exercices : `py9.fn-fast` (réparer un rapport qui relit la liste des clients pour chaque commande), `py9.fn-half` (recherche dans une liste triée), `py9.fn-tree` (catégories dans des catégories). La vitesse se juge en comptant les lectures, jamais au chronomètre : le résultat ne dépend pas de l'appareil. Compétence ajoutée : `python.advanced-functions.apply`.

**Contrôles.** 44 programmes faussés, 13 survivants, tous dans les données d'exemple. 120 passages au hasard sans échec. Autres bonnes réponses testées (`bisect`, récursion, générateur, pile). Dans le navigateur, une boucle sans fin dans les exemples arrêtait le programme avant les tests : la fiche d'aide l'explique maintenant.

**Limites.** « De la même durée dans un petit et un grand dictionnaire » est une moyenne. Le tri et ses algorithmes ne sont pas écrits à la main. Un élève peut obtenir le bon résultat de `fn-half` avec `bisect` : accepté.

## D-320 — Deux pertes silencieuses : l'e-mail non vu, le site en panne

**Constat.** La leçon e-mail comptait ce qui est « arrivé », sans dire que « livré » ne veut pas dire « vu ». Rien ne parlait de SPF, DKIM, DMARC, ni d'une panne.

**Décision.** `cust.inbox` (taux de plaintes, service où le message disparaît, partie muette de la liste) et `exec.incident` (coût d'une panne, sens de « 99,9 % », où le temps s'est perdu). Six exercices.

**Sources.** [Règles de Google](https://support.google.com/a/answer/14229414?hl=en-GB) : trois preuves dès 5 000 messages par jour vers Gmail, moins de 0,1 % de plaintes, jamais 0,3 %, désinscription traitée en 48 h. [Règles de Microsoft](https://techcommunity.microsoft.com/blog/microsoftdefenderforoffice365blog/strengthening-email-ecosystem/4399730). Lu dans des extraits. Délai de 72 heures : [article 33 du RGPD](https://gdpr-text.com/read/article-33/).

**Contrôles.** Réponses recalculées autrement ; tests Node et 91 tests navigateur, à 390 px compris.

**Limites.** Chiffres inventés ; les réglages du domaine sont expliqués, pas pratiqués ; comparer les services suppose des lecteurs semblables (dit).

## D-321 — Un entrepôt de données où les descriptions changent

**Constat.** « star schema » et « data warehouse » ne menaient qu'au SQL en général. Or l'erreur la plus fréquente d'un rapport d'entreprise y est absente du parcours : le passé qui change parce qu'un produit a changé de famille.

**Décision.** `py8.star` : table de ventes, table de produits avec une ligne par période, chiffre d'affaires selon la famille du jour de la vente, ventes sans description gardées sous « unknown ».

**Contrôles.** Huit mauvaises réponses refusées, une autre bonne réponse acceptée, 40 passages au hasard sans échec, 82 tests navigateur.

**Limites.** SQLite seulement ; périodes supposées sans chevauchement ; dbt, Airflow et les lacs de données restent seulement nommés.

## D-322 — Le premier chargement a doublé : mesuré, annoncé, plafonné

**Mesure.** Chromium en taille de téléphone, processeur ralenti quatre fois, HTTP/2 et brotli comme chez Cloudflare.

| | QA9 | QA12 |
|---|---|---|
| Fichiers, poids compressé | 123, 1,05 Mo | 300, 2,32 Mo |
| Première visite, 4G (10 Mbit/s) | 1,6 s | 2,9 s |
| Première visite, 4G lente (1,6 Mbit/s) | 6,4 s | 13,4 s |
| Deuxième visite, 4G | 0,9 s | 1,2 s |
| Deuxième visite, 4G lente | 1,9 s | 3,2 s |

**Cause.** Le contenu ajouté ce week-end : toutes les leçons arrivent avec la première page.

**Décision.** Ne pas découper avant la publication. Le contenu est lu de façon immédiate par l'accueil, la recherche, le passeport et les sauvegardes : les rendre différés toucherait toutes les pages d'un coup. À la place : au-delà de 2,5 s, l'écran d'attente dit pourquoi c'est long et que la fois suivante sera plus courte ; un test refuse de dépasser 2,4 Mo sans décision.

**À faire après la publication, en premier.** Charger les textes d'ATLAS et de Python à l'ouverture de leur laboratoire (environ 1,2 Mo sur 2,3), en ne gardant au départ que les titres.

**Limites.** Serveur local ; ni Cloudflare, ni vrai téléphone.

## D-323 — Une mission sur la trésorerie

**Constat.** Dix-huit missions, aucune sur le compte en banque. C'est pourtant la première raison pour laquelle un budget marketing rentable est refusé.

**Décision.** `mission.winter`, « Good orders, empty account » : trouver le mois le plus bas, ajouter une commande d'hôtel payée en février, ajouter des publicités de Noël rentables, combler le trou (acompte, délai du fournisseur, petit prêt), essayer le mauvais cas, puis écrire au patron.

**Contrôles.** Chaque chiffre retrouvé dans un second modèle (une liste de mouvements datés) ; 354 tests Node, 12 tests navigateur, à 390 px compris.

**Limites.** Chiffres inventés, hors TVA ; compte vu à la fin du mois seulement (dit) ; taux de 9 % arbitraire ; la lettre n'est pas notée.

## D-324 — Des textes qui gelaient la page

**Constat.** Les 1 186 expressions régulières de l'application ont été passées dans un détecteur de lenteur (`recheck`, hors dépôt), puis attaquées pour de vrai avec un texte de quelques milliers de caractères. Quatre lecteurs bloquaient la page plus de six secondes : l'aide CSS (accolade oubliée), l'aide aux boucles Python, l'aide aux boucles JavaScript, et l'affichage d'un contrôle Python raté, dès 26 lignes contenant « is: ». S'y ajoute le lecteur de noms de couleurs de D-317 : jusqu'à 0,6 s pour 956 caractères, multiplié à chaque nom.

**Décision.** Les espaces sont réduits avant la lecture, l'ambiguïté du contrôle est levée, et un nom en échec n'est plus recalculé. Aucun verdict ne change.

**Contrôles.** `slow-text.test.mjs` : ces textes, tous sous la seconde (0,09 s au total). 1 010 tests Node (racine, Python, ATLAS), 27 tests navigateur de la page. L'aperçu de D-317 a reçu 3,3 millions de feuilles hostiles tirées au hasard : aucune adresse, aucun script n'en sort.

**Limites.** Cent autres motifs restent quadratiques : 0,2 s au pire pour 12 000 caractères. Les motifs fabriqués à l'exécution n'ont pas été analysés. Le code de l'apprenant dans le Runner a déjà sa propre limite de temps. QA9 garde ces gels.

## D-325 — Une progression abîmée ne bloque plus un exercice

**Constat.** Une vraie progression Finance a été abîmée au hasard, un endroit à la fois ; 354 versions que le chargement accepte ont été ouvertes dans Chromium, sur chaque page. L'application n'est jamais tombée et rien n'a été perdu. Mais 37 dégâts dans l'énoncé gardé d'un exercice ouvert rendaient cet exercice muet pour toujours : un clic, et rien.

**Décision.** À l'ouverture, `openedItem` vérifie que l'énoncé gardé est affichable. Sinon il est refait à partir du générateur et du numéro de cas figés : même exercice, mêmes aides déjà comptées. Un énoncé affichable n'est jamais remplacé, même ancien. La règle de chargement ne change pas : la durcir aurait rendu toute une sauvegarde illisible pour un seul exercice.

**Contrôles.** Tous les exercices Finance passent la vérification avant et après enregistrement ; 419 tests Node ; second tirage de 319 dégâts : aucun plantage, un seul texte « undefined », pour un résultat attendu de 1e308.

**Limites.** Finance seulement : ni Python, ni ATLAS n'ont subi ce tirage. Une réponse attendue fausse mais bien formée est crue. Chromium seulement.

## D-326 — Une sortie quand le travail Python ou ATLAS est illisible

**Constat.** Une sauvegarde illisible n'est jamais écrasée : c'est voulu. Mais seule la Finance offrait une suite. Pour Python et ATLAS, plus rien ne pouvait être enregistré sur l'appareil, sans fin. Et le message Python disait « Export it » : cet export n'aurait contenu que des listes vides.

**Décision.** Même modèle que la Finance (`rescue.mjs`) : télécharger le texte tel quel, puis, sur demande, copier la sauvegarde sous une clé à part dans la même base, relire la copie, et seulement alors repartir. L'original n'est retiré que s'il est encore identique à la copie. Un travail écrit par une version plus récente n'est pas mis de côté : recharger la page suffit. L'onglet doit avoir le droit d'écrire.

Au passage : le nom de l'erreur ATLAS était perdu (parenthèse mal placée), sans effet visible jusqu'ici.

**Contrôles.** Navigateur réel : cinq parcours (Python, ATLAS, ancienne sauvegarde Python, versions plus récentes), texte téléchargé identique, copie présente, nouvel enregistrement possible, 320 px. 1 015 tests Node, 28 tests navigateur.

**Limites.** La copie mise de côté n'entre pas dans la sauvegarde globale : d'où le téléchargement proposé d'abord. Aucun outil ne la répare. Si une vieille sauvegarde Python lisible (avant IndexedDB) existe encore, c'est elle qui revient, et non une page vide. Chromium en local ; Firefox et WebKit en CI (`test_atlas_rescue.py`).

## D-327 — Un appui trop rapide à l'ouverture ne casse plus rien

**Constat.** Neuf marches au hasard de près de trois minutes (environ 14 000 actions, téléphone, ordinateur, et douze jours plus tard) : un seul défaut, au tout début. Un appui sur le thème ou la recherche, pendant que le navigateur décide quel onglet enregistre, lançait le dessin d'une page sans données : erreur de script. Trois fois sur 175 ouvertures précipitées, processeur ralenti.

**Décision.** Tant que rien n'est ouvert, `render()` ne dessine pas ; l'ouverture dessine ensuite la page demandée. L'appui est donc honoré.

**Contrôles.** 212 ouvertures précipitées sans erreur ; un test qui retarde l'ouverture d'une seconde et demie, rouge avant, vert après.

**Limites.** Un exercice demandé avant l'ouverture n'existe pas à l'écran à ce moment : non traité.

## D-328 — Relecture complète du Runner web : trois écarts avec un vrai navigateur

**Constat.** Le Runner JavaScript a changé souvent depuis QA9, sans jamais être relu d'un bloc. Relecture ligne par ligne du DOM virtuel, du code invité, du moteur, du filtre de syntaxe et du Runner Python. Puis des programmes tirés au hasard (écouteurs, focus, éléments retirés, masqués ou désactivés, gestes de l'utilisateur), joués ici et dans un vrai Chromium. Trois défauts :

1. Vider un conteneur par `textContent` enlevait un bouton de la page, mais le bouton gardait le focus et recevait encore les touches. `replaceChildren()` et `remove()` étaient justes. Un apprenant qui perd le focus de cette façon n'était donc pas averti : c'est précisément ce que le Module 10 enseigne.
2. `localeCompare` avec `{ numeric: true }` transformait un nombre en une seule valeur. À partir de sept chiffres environ, deux numéros de commande voisins étaient jugés égaux.

3. Case à cocher : le focus arrivait après le clic, et `preventDefault()` sur ce clic était ignoré (présent dans QA9).

**Décision.** Une case refusée revient à son état. Le focus part avec l'élément, quelle que soit la façon de le retirer. Un nombre dans un texte se compare par sa longueur, puis chiffre par chiffre.

**Contrôles.** Un test pour chacun, rouge sans la correction. 200 000 comparaisons de textes avec de longs numéros : aucun écart avec le moteur de Chrome (30 054 avant). Programmes au hasard comparés à Chromium (chiffre corrigé en D-329 : 4 500 différents, 6 écarts admis). 33 tests d'isolation, 437 tests Node ATLAS, tests navigateur des Modules 4 et 10.

**Cherché et non trouvé.** Un contournement du filtre par `<!--` et un texte sur plusieurs lignes : quatre formes essayées, toutes refusées.

**Limites.** Relecture par l'auteur du code. Ce n'est pas un audit indépendant. La comparaison au hasard porte sur Chromium seul, et laisse de côté deux différences voulues : Tab n'est pas transmis au code, et après un focus perdu, Tab repart du haut de la page. L'outil de comparaison n'est pas dans le dépôt.

## D-329 — Un tirage au hasard qui tournait en rond, et ce qu'il cachait

**Constat.** Le générateur de nombres au hasard de deux tests et de plusieurs de mes outils perdait des chiffres et se répétait après 10 466 tirages. Les « 2 600 programmes » annoncés d'abord en D-328 contenaient des répétitions. Générateur corrigé, tout a été rejoué. Défauts trouvés ensuite :

1. **Aperçu des pages HTML et CSS** (présent dans QA9) : le style de base de l'aperçu l'emportait sur `* { … }`. La première ligne de beaucoup de feuilles de style, `* { margin: 0; padding: 0 }`, restait en partie sans effet, alors qu'elle agit dans une vraie page.
2. **Correcteur des pages :** un fond posé sur `<html>` derrière un `<body>` transparent n'était pas lu, ni `:first-child` sur `<html>`.
3. **Exercice Finance ouvert :** un graphique abîmé, ou un résultat attendu abîmé, passait encore le contrôle de D-325.

Et dans l'ancien laboratoire JavaScript (Modules 2 et 3, présents dans QA9), quatre différences silencieuses avec un navigateur : `event.target === addButton` était toujours faux ; un clic ne remontait pas vers les parents ; la même fonction donnée deux fois à un bouton partait deux fois (les deux laboratoires) ; `textContent = null` écrivait « null ». Une réponse juste au projet du panier, avec un seul écouteur et `event.target`, était donc refusée.

**Décision.** Le style de base passe sous celui de l'apprenant (`@layer`, `:where()`). Les deux laboratoires suivent le navigateur. `event.cancelBubble`, que le Runner relit après chaque fonction, ne peut pas être remplacé par le code de l'apprenant.

Choix gardé : `textContent = undefined` affiche « undefined » avec son explication. Un navigateur laisse la page vide, ce qui aide moins un débutant.

**Contrôles.** 4 500 programmes tous différents, comparés à Chromium : 6 écarts, tous admis (focus relu dans la même instruction qu'un élément désactivé ou masqué ; le navigateur attend l'image suivante). Dix séries de feuilles de style au hasard sans écart. 968 progressions abîmées de plus, dont trois ont montré le point 3. Un test pour chaque correction ; ceux de l'aperçu et des Modules 4 à 12 vérifiés rouges avant.

**Limites.** Comparaisons au hasard dans Chromium seul ; les tests ajoutés sont aussi joués dans Firefox et WebKit en CI, sauf ceux du dossier du Runner. Il n'y a pas de phase de capture. Un fichier emporté contient maintenant `:where( )`, expliqué par un commentaire. Relu par moi seul.

## D-330 — La feuille de calcul comparée à un vrai tableur, au hasard

**Constat.** Environ 32 500 formules tirées au hasard, avec le générateur corrigé en D-329, calculées ici et dans LibreOffice 24.2. Trois défauts :

1. **Cellule vide** (feuilles avec tableaux, pas encore publiées) : `IF(A3="","à remplir","fait")` répondait toujours « fait ». C'est l'une des formules les plus écrites dans un tableur. Une cellule vide passée par `IFERROR` ou une recherche devenait « 0 » dans un texte.
2. **Moyenne** (présent dans QA9) : `AVERAGE(B1,B2,B3)` comptait une cellule vide comme 0, alors que `AVERAGE(B1:B3)` la sautait. Même chose pour `MIN` et `MAX`.
3. **Arrondi** (présent dans QA9) : `ROUND(8.325,2)` donnait 8,32 au lieu de 8,33. Sur les 10 000 montants de 0,005 à 99,995, 572 perdaient un centime.

**Décision.** Une cellule vide est égale à un texte vide et à 0, et reste vide jusqu'au bout du calcul. Seule dans une cellule, elle s'affiche 0, comme dans un tableur. `ROUND` garde 15 chiffres avant d'arrondir.

**Contrôles.** Quatre tests, tous rouges avant la correction. 422 tests Node de Finance et 13 tests navigateur des feuilles. Les réponses attendues des exercices ne changent pas.

**Limites.** Excel et Google Sheets n'ont pas été ouverts. L'outil de tirage n'est pas dans le dépôt. Les refus expliqués (nombre de caractères négatif, critère sans nombre, `ROUND(x,-2)`) restent différents d'un vrai tableur, volontairement. Relu par moi seul.

## D-331 — Ce que Git répond, et pas seulement ce qu'il fait

**Constat.** Le Module 12 était comparé au vrai Git sur l'état du dossier, jamais sur le texte des réponses. En comparant aussi les commandes de lecture, dans un module pas encore publié :

1. `git diff HEAD~1 -- b.txt` était refusé, alors que c'est la forme conseillée partout.
2. `git log main..x` répondait que la branche n'existait pas ; `git diff x...main`, `--stat` et `--name-only` manquaient.
3. `git log -- a.txt` ne montrait jamais une fusion, et `git log -- a.txt b.txt` gardait seulement les commits qui touchent les deux fichiers.
4. `git status` : un dossier nouveau s'écrit sur une ligne (`css/`) ; pendant un `revert`, la page conseillait de finir une fusion ; un fichier supprimé d'un côté était annoncé « modifié des deux côtés ».
5. `git switch` ne disait pas quels fichiers modifiés vous suivent, ni `git reset` lesquels restent à enregistrer.

**Décision.** Tout est aligné sur le vrai Git. Aucun exercice ne change : ils jugent l'état du dossier, resté identique.

**Contrôles.** Un nouveau test joue 26 lectures dans quatre scènes, et une suite de `switch` et de `reset`, dans les deux Git. 260 suites au hasard sur l'état : un écart, un `restore --staged` sur un fichier en conflit, déjà connu. 769 tests Node, 15 tests navigateur du module.

**Limites.** Un seul Git comparé, celui de ce conteneur. Un `diff` pendant un conflit garde la forme simple. Les messages d'erreur restent parfois plus courts. Relu par moi seul.

## D-332 — Les iPhone qui ne vont pas plus loin qu'iOS 15

**Constat.** Depuis QA9, 22 lignes ajoutées dans 13 fichiers utilisaient des écritures que Safari ne lit qu'à partir de la version 16 ou 16.4 (`(?<!…)`, `toSpliced`, `with`). Dans un module, un seul mot inconnu suffit : rien ne s'ouvre. Un iPhone resté à iOS 15 aurait perdu tout le site avec QA12, y compris la Finance. Le message aurait conseillé de vérifier la connexion. QA9 ne contenait aucune de ces écritures.

**Décision.** Ces lignes sont réécrites avec des mots plus anciens. Le plancher devient Safari 15.4 (mars 2022), et un test relit chaque fichier livré pour le tenir. En dessous, la page dit maintenant que le navigateur est trop ancien.

**Contrôles.** Ancien et nouveau code comparés : 295 000 textes pour la mise en forme et les formules, 60 000 erreurs Python, 32 000 programmes Python, 40 000 requêtes SQL et 40 000 programmes JavaScript abîmés au hasard. Aucun écart. Le test est rouge sur l'ancien code. 863 tests Node, 252 tests Node Python, 7 tests navigateur du démarrage.

**Limites.** Aucun vieil iPhone, ni aucun Safari 15, n'était disponible : le plancher vient des tables de compatibilité que je connais, et la liste des écritures surveillées est la mienne. Le laboratoire Python peut demander un navigateur plus récent ; dans ce cas il le dit et le reste du site s'ouvre.

## D-333 — Tout le site dans le moteur de l'iPhone

**Constat.** La CI essayait ATLAS dans WebKit, le moteur de Safari. Finance, missions, passeport, sauvegarde et leçons Python n'y avaient jamais tourné, alors que beaucoup d'apprenants lisent sur un téléphone. Premier essai complet : environ 490 tests, trois échecs.

1. **« Try again » demandait deux appuis.** Quand un fichier n'arrive pas, WebKit s'en souvient et ne le redemande pas au premier rechargement. Mesuré de seize façons (connexion coupée ou erreur 503, avec ou sans en-tête de cache) : toujours le même résultat. Chromium et Firefox n'ont pas ce défaut. La page redemande maintenant le fichier manquant avant de se recharger. S'il n'arrive toujours pas, elle reste ouverte et le dit.
2. **« The first time takes longer » pouvait ne jamais s'afficher** : la phrase dépendait d'une animation. C'est maintenant une simple minuterie.
3. Un test publié ne sait pas simuler un stockage lent dans WebKit. La page y est juste. Le test publié reste intact et tourne toujours dans Chromium ; un équivalent, écrit pour tous les moteurs, le remplace dans WebKit.

**Décision.** Trois groupes de plus dans la CI : chaque fichier de test passe désormais dans Chromium et dans WebKit, et un contrôle le vérifie. Aucune protection n'est retirée. Dépôt public : ces minutes de CI ne coûtent rien.

**À savoir.** La mémoire du navigateur utilisée par Finance est deux fois plus petite dans WebKit. D'après la mesure de capacité faite dans Chrome, l'historique y tiendrait environ 4 000 exercices au lieu de 8 000 (estimation, non mesurée).

**Limites.** Le WebKit de Playwright est proche de Safari, mais ce n'est pas Safari, et aucun iPhone n'a été utilisé. En CI, Firefox reste limité à ATLAS et à l'isolation Python ; les autres pages y ont été essayées une fois le 27 décembre : 500 tests passés, aucun échec, 6 non concernés. Relu par moi seul.

## D-334 — Sept jours sans visite sur un iPhone, et tout s'efface

**Constat.** Safari supprime ce qu'un site a enregistré après sept jours d'utilisation du navigateur sans visite de ce site ([annonce de WebKit](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/)). Le moteur est le même pour tous les navigateurs d'iPhone et d'iPad. L'Academy n'en disait rien : une semaine de vacances peut effacer toute la progression. Présent aussi dans QA9.

**Décision.** Sur ces appareils, la page Backup le dit et conseille d'enregistrer un fichier avant une pause. Le rappel de première sauvegarde, sur Today, le dit aussi. Les autres navigateurs ne voient rien de plus.

**Contrôles.** Un test sur neuf navigateurs, un test de page avec et sans iPhone.

**Limites.** C'est un avertissement, pas une protection : la vraie réponse est d'enregistrer la progression sur un serveur, avec un compte. À décider avec Théo, avant une ouverture au public. Je m'appuie sur l'annonce de 2020 et des rapports de bogues. Je n'ai rien vérifié sur un iPhone. Un site ajouté à l'écran d'accueil a son propre compteur ; je ne le conseille pas ici, faute d'essai.

## D-335 — Promenades au hasard dans le moteur de l'iPhone

**Méthode.** Douze promenades de cinq minutes dans WebKit (environ 34 000 clics, saisies et touches) : téléphone et grand écran, progression vide ou riche, date avancée de 40 jours.

**Résultat.** Aucune erreur de script, aucune page sans titre. Un défaut : page « Your projects », le nom d'un long projet choisi dans la liste sortait de sa boîte et élargissait la page de 18 à 59 px. Mesuré sur les 15 choix : 3 en cause. Chromium n'a pas ce défaut. Ma première correction (`overflow: hidden`) n'avait aucun effet ; onze variantes mesurées, `contain: paint` règle le problème dans toutes les listes du site.

**Contrôle.** Un nouveau test choisit chaque modèle sur un écran de téléphone, dans les deux moteurs.

**Limite.** WebKit de Playwright sous Linux : le vrai Safari dessine les listes autrement et n'avait peut-être pas ce défaut.

## D-336 — Graphiques et tests statistiques : des conseils faux

**Pourquoi.** Seize exercices utilisent matplotlib ou SciPy. Ils n'avaient jamais été mesurés : ces bibliothèques manquaient ici (limite de D-145 et D-157). Je les ai installées hors du dépôt.

**Correction des réponses : rien à changer.** 503 programmes fautifs, 161 acceptés. Je les ai lus : aucun ne contredit la consigne (données d'exemple, conversions sans effet, rapport d'une fonction fournie).

**Conseils après une faute : à corriger.** 204 programmes contenant une faute courante. Python propose le nom le plus proche, et l'Academy le répétait :

| L'apprenant écrit | Ancien conseil | Nouveau |
|---|---|---|
| `ax.ylabel("Sales")` | Did you mean clabel? | Add set_ before the name: ax.set_ylabel(…) |
| `ax.ylim(0, 100)` | Did you mean relim? | ax.set_ylim(…) |
| `ax = plt.subplots()` | « a list has .append() » | Two things: fig, ax = plt.subplots() |
| `stats` sans import | vérifier l'orthographe | from scipy import stats |

Une trentaine de fautes ont maintenant un conseil propre (`python/chart-slips.mjs`), seulement si le programme utilise ces bibliothèques. Les bonnes propositions de Python restent.

**Contrôle.** Mêmes conseils avec les versions exactes de l'atelier (matplotlib 3.10.8, SciPy 1.18.0) et avec les dernières. 24 tests.

**Limites.** Fautes choisies par moi, pas relevées chez de vrais apprenants. `stats.t.pff` : la page cite les quatre fonctions possibles, sans choisir. Présent aussi dans QA9.

## D-337 — Les habitudes d'un autre langage

**Constat.** L'Academy enseigne JavaScript, SQL, le tableur et Python. Un apprenant mélange donc. Python 3 ne connaît pas ces noms et propose le plus proche, ou rien : `math.min(…)` donnait « Did you mean sin? », `items.length` donnait « a list has .append() », et `row.length` conseillait `d["length"]`. Même liste d'essais pour 20 sortes de valeurs : environ 3 400 appels.

**Décision.** `python/borrowed-names.mjs` donne l'écriture de Python, avec le nom de la variable de l'apprenant : `len(items)`, `name.upper()`, `"word" in email`, `", ".join(names)`, `sum(prices)`, `min(…), without math`. Environ 320 des appels essayés ont un conseil propre. Les autres gardent l'ancien, souvent parce que le nom n'a pas de sens sur cette valeur.

**Prudence.** `row.count` sans parenthèses reste lu comme une clé. Avec NumPy dans le programme, le conseil sur les tableaux reste. Un objet de l'apprenant n'est pas concerné.

**Contrôle.** 23 tests, plus tous les anciens tests de conseils, inchangés.

**Limites.** Liste choisie par moi. Python 3.13 ici, 3.14 dans l'atelier : les propositions de Python peuvent varier, mais ces conseils passent avant elles.

## D-338 — Les habitudes de Python, de SQL ou du tableur, dans l'atelier JavaScript

**Constat.** L'essai inverse de D-337, avec 134 lignes et les vrais messages du Runner, qui en refuse 127. Le conseil était souvent vague, parfois faux. 88 de ces lignes ont maintenant un nouveau conseil :

| Ligne | Avant | Maintenant |
|---|---|---|
| `items.count(2)` | Did you mean round? | The number of items is items.length… |
| `items.size()` | Did you mean slice? | items.length, sans parenthèses |
| `raise Error("x")` | Did you mean false? | throw Error("…") |
| `from math import sqrt` | Did you mean for? | rien à importer ici |
| `name.upper()` | « not a function », vérifier l'orthographe | .toUpperCase() |
| `x = a if n else b` | « Look for a missing + » | total > 50 ? "free" : "paid" |
| `if (n == 3): x = 1` | aucun conseil | le bloc va entre { } |

**Décision.** `atlas/js-borrowed.mjs`, lu avant la recherche du nom le plus proche. Une méthode que l'apprenant a écrite dans son propre objet n'est pas concernée.

**Contrôle.** 28 fautes jouées dans le Runner, et les écritures proposées y sont jouées aussi : elles marchent toutes. Les anciens tests de conseils sont inchangés.

**Limites.** Liste choisie par moi. Le Runner n'est pas touché. `n // 2` ne donne aucune erreur, car `//` ouvre un commentaire : rien n'est dit. Le défaut existe dans QA9.

## D-339 — Les fautes de requête que SQLite explique mal

**Constat.** 119 requêtes fautives ou inhabituelles, jouées dans SQLite. Les mots des autres bases étaient déjà expliqués. Les fautes de débutant, souvent non : SQLite dit `near ","` ou `incomplete input`, et le conseil restait général.

| Requête | Avant | Maintenant |
|---|---|---|
| `WHERE stock = None` | aucune colonne None, un texte va entre guillemets | None vient de Python : IS NULL |
| `SELECT COUNT DISTINCT name` | SQL s'est arrêté à DISTINCT | COUNT(DISTINCT name) |
| `WHERE price = MAX(price)` | utiliser HAVING après GROUP BY | (SELECT MAX(price) FROM products) |
| `SELECT products.name FROM products p` | « products n'est pas dans FROM » | son nom court est p : p.name |
| `WHERE price > 10 AND` | le texte finit trop tôt | rien ne suit AND |

**Décision.** `python/sql-habits.mjs` lit la forme de la requête. Il se tait si deux causes sont possibles. Quatre fautes silencieuses sont aussi reconnues, seulement après un contrôle raté : `status = 'paid' OR 'sent'`, `10 < price < 30`, `name + ' '`, `= 'L%'`.

**Contrôle.** 46 fautes jouées dans SQLite, et la requête écrite selon chaque conseil y passe. Aucune solution du cours n'est soupçonnée par les règles silencieuses. Anciens tests inchangés.

**Limites.** Liste choisie par moi. SQLite de cette machine, pas exactement celui de l'atelier : si un message change, l'ancien conseil général revient. Le défaut existe dans QA9.

## D-340 — Les signes d'ailleurs dans une formule

**Constat.** 57 formules essayées dans le tableur. Les noms de fonctions français ou étrangers étaient déjà bien expliqués. Une quinzaine de signes ne l'étaient pas : `=IF(B2>2 and B3>2,1,0)` répondait « IF needs three parts », et `==`, `!=`, `=>`, `&&`, `²`, `√` donnaient seulement « Unexpected character ».

**Décision.** Le conseil donne l'écriture à utiliser, selon le niveau de la feuille : deux IF l'un dans l'autre au début, AND(…) ensuite. La grammaire ne change pas : une formule refusée reste refusée.

**Contrôle.** 21 formules, et chaque écriture proposée est calculée par le tableur. Anciens tests inchangés. **Limite.** Liste choisie par moi ; le défaut existe dans QA9.

## D-341 — Le terminal Git répond aux mots que les gens essaient

**Constat.** 129 commandes essayées dans l'atelier Git. La plupart étaient bien expliquées. Il manquait `git save`, `git undo`, `git add everything`, `--one-line`, `HEAD-1`, `del`, `copy`. Et `git remove` proposait `git remote`.

**Décision.** Le message de Git reste, une phrase dit quelle commande fait ce travail. Un nom de branche inconnu reçoit la commande qui la crée. `git reset --hard HEAD~50` dit maintenant, comme le vrai Git, que cette révision est inconnue.

**Contrôle.** 18 nouveaux cas, comparaison avec le vrai Git inchangée et réussie (71 tests). **Limite.** Mots choisis par moi ; le défaut existe dans QA9.

## D-342 — Le CSS bien orthographié, et faux quand même

**Constat.** Environ 160 écritures essayées. Une trentaine recevaient « check the spelling » alors que l'orthographe est bonne : `text-align: middle`, `display: center`, `margin: center`, `padding: 10px, 20px`, `font-weight: 700px`, `align-items: top`. Un sélecteur ou un `@media` mal écrit recevait toujours la même phrase.

**Décision.** `atlas/css-slips.mjs`, lu en dernier : les conseils déjà précis ne changent pas. Il donne le mot juste, ou la propriété qui fait ce travail. Pour `visibility` ou `z-index`, il dit que c'est du CSS valide, mais hors du cours. Rien de refusé n'est accepté, rien d'accepté n'est refusé.

**Contrôle.** 44 écritures fausses, et chaque correction proposée passe dans le même analyseur. Anciens tests inchangés. **Limite.** Liste choisie par moi ; le défaut existe dans QA9.

## D-343 — Les balises et les attributs inventés

**Constat.** 66 morceaux de HTML essayés dans les pages d'ATLAS. L'essentiel était bien expliqué. Mais `<bold>` proposait `<ol>`, `<a link="…">` proposait `lang`, `< h1>` était compté comme une balise jamais ouverte, et un commentaire jamais fermé cachait le reste de la page sans un mot.

**Décision.** Une petite table donne la vraie balise et le vrai attribut. Une même balise inconnue n'est plus signalée deux fois. `<paragraph>` garde son ancien message : l'exercice « repair » demande justement de trouver la bonne balise.

**Effet sur la notation.** Un seul cas change : un commentaire ouvert, jamais fermé, et suivi de balises est maintenant un problème. Avant, ces balises disparaissaient déjà de la page.

**Contrôle.** 19 fautes, et chaque correction proposée donne une page sans problème. Anciens tests inchangés. **Limite.** Liste choisie par moi. Les modules 0 et 1, plus anciens, gardent leur message court.

## D-344 — Les habitudes qui tournent sans erreur en JavaScript

**Constat.** `items[-1]`, `items.size`, `Math.max(items)`, `total // 2`, `10 < price < 30`, `found === []` et `n === NaN` ne donnent aucune erreur. Le contrôle échoue, et rien ne dit pourquoi.

**Décision.** Sept formes de plus dans `atlas/js-logic-slips.mjs`, avec sa règle : seulement après un contrôle raté, et silence au moindre doute. `.size` n'est signalé que sur un nom rempli par une liste, car une chemise a aussi une taille.

**Contrôle.** Aucune solution du cours n'est soupçonnée, ni aucune des 134 autres bonnes réponses gardées pour les tests. **Limite.** Liste choisie par moi ; absent de QA9.

## D-345 — Trois pièges de Python, et un seul endroit pour les fautes silencieuses

**Constat.** D-339 avait ajouté quatre formes SQL silencieuses dans `check-help.mjs`. Or `logic-slips.mjs` fait déjà ce travail, avec le numéro de la ligne, et connaissait déjà le `+` entre deux textes. Deux mécanismes pour une même chose : mon erreur.

**Décision.** Les trois formes nouvelles vont dans `logic-slips.mjs`, l'ajout de `check-help.mjs` est retiré. Trois pièges de Python s'y ajoutent : `def add(item, basket=[])`, `good = bad = []` ou `[[0] * 3] * 3`, et `if "a" and "b" in text`.

**Contrôle.** Chaque piège joué dans Python et SQLite pour vérifier ce que dit la phrase. Aucune solution du cours n'est soupçonnée. **Limite.** Liste choisie par moi ; absent de QA9.

## D-346 — Les premiers modules disent aussi la ligne et la cause

**Constat.** Les modules 0 et 1, ouverts par tous les débutants, ont leur propre lecteur de HTML. `<h1>` écrit deux fois au lieu d'être fermé donnait « found 2 ». `<heading>` était « removed », sans la bonne balise. Un commentaire jamais fermé donnait « found 0 ».

**Décision.** Le lecteur des modules suivants relit la page et ajoute jusqu'à trois notes : la ligne, la cause, ce qu'il faut écrire. Une balise n'est proposée que si elle fait partie de ces leçons.

**Notation inchangée.** Les notes ne comptent pas dans la réussite. Une page qui passait passe toujours, même avec une balise mal fermée ; elle reçoit maintenant la note. C'est un choix : durcir une notation publiée ne se fait pas en silence.

**Contrôle.** Huit fautes testées, avec leur résultat avant et après. Aucune solution et aucun code de départ des 14 exercices ne reçoit de note. **Limite.** Absent de QA9.

## D-347 — Le CSS juste qui ne change rien

**Constat.** `card { … }` sans point, `.crad`, `align-items` sans `display: flex`, `margin: 0 auto` sans largeur : tout est valide, rien ne se passe, et ni le navigateur ni l'Academy ne disaient pourquoi. C'est l'impasse la plus courante en CSS.

**Décision.** `atlas/css-no-effect.mjs` lit la page après un contrôle raté, quand elle n'a pas d'autre faute. Trois familles : la règle ne touche aucune balise, la propriété ne peut rien faire à cet endroit, ou une autre règle gagne. Deux notes au plus. Ce qui est déjà dans le code de départ n'est pas signalé. Vaut pour les modules 0, 1, 0A, 1B et les pages suivantes. Dans les pages des modules 0A, 1B et suivants, la même note dit qu'un lien ou un `label` vise un `id` absent, ou qu'une balise `<a>` n'a pas d'adresse. La notation ne change pas.

**Contrôle.** 33 exemples, soumis à un vrai Chromium : la page a la même image avec et sans la ligne, et une autre image quand le conseil est suivi. Aucune solution du cours ne reçoit de note. **Limite.** Une règle battue n'est signalée que dans deux cas nets : écrite deux fois, ou écrite plus bas pour une classe ou un id. Une règle générale battue par une plus précise est du bon CSS. Absent de QA9.

## D-348 — Une colonne nettoyée, puis oubliée

**Constat.** `df["city"].str.strip()`, `df["price"].fillna(0)` ou `df.drop(columns=["note"])`, seuls sur leur ligne, ne changent rien. Le conseil « keep the result » existait pour `name.strip()`, pas pour une colonne ni pour `drop`.

**Décision.** Ces formes sont lues, et la ligne à écrire est donnée. `query` est laissé de côté : c'est aussi un nom courant pour interroger une base.

**Contrôle.** Aucune solution du cours n'est soupçonnée. **Limite.** Absent de QA9.

## D-349 — Un clic ne se perd plus quand un enregistrement se termine

**Constat.** CI de la PR 222, Firefox : un clic sur « Restore » sans effet. Cause : la fin d'un enregistrement redessine la liste des versions ; si le doigt est posé à ce moment, le bouton appuyé n'existe plus au relâchement et le navigateur n'envoie pas de clic. Today et Learn avaient déjà cette protection, pas les listes de versions d'ATLAS ni de Python.

**Décision.** `pointer.mjs` : ces listes attendent que le doigt soit levé et le clic arrivé. Rien d'autre ne change.

**Contrôle.** Un test appuie, laisse l'enregistrement finir, puis relâche : rouge sans la protection dans le module JavaScript, vert avec. **Limite.** Défaut rare, présent dans QA9.

## D-350 — Le clavier garde sa place pendant un enregistrement

**Constat.** Après D-349, neuf ateliers comparés avant et après un enregistrement automatique : quels boutons sont remplacés ? Aucun dans huit d'entre eux. Dans les leçons JavaScript, « Show hint » et « Show a solution » étaient refaits au premier enregistrement, sans changement. Une personne au clavier, posée dessus, était renvoyée au début de la page.

**Décision.** Ces boutons ne sont refaits que si leur contenu change.

**Contrôle.** Un test au clavier, rouge avant, vert après. **Limite.** Chromium seulement pour la mesure ; absent de QA9.

## D-351 — Les pièges de SQL qui ne donnent aucune erreur

**Constat.** Un `WHERE` sur la table de droite annule un `LEFT JOIN`. `COUNT(*)` y compte 1 pour un client sans commande. `COUNT(a) / COUNT(*)` donne 0. Une colonne oubliée dans `GROUP BY` prend une valeur au hasard. SQLite ne dit rien, et ces erreurs arrivent aussi à des professionnels.

**Décision.** `python/sql-traps.mjs` lit la requête après un contrôle raté et reconnaît dix-huit formes, avec la correction à écrire. Silence au moindre doute : par exemple quand le groupe est un identifiant, ou avec `MAX`, car SQLite rend alors la bonne ligne.

**Contrôle.** 19 requêtes jouées dans SQLite : aucune erreur, et un autre résultat une fois corrigées. 15 requêtes justes laissées tranquilles, aucune solution du cours soupçonnée. **Limite.** SQLite seulement ; formes choisies par moi ; absent de QA9.

## D-352 — Python et pandas : ce qui change une copie

**Constat.** `df[df["price"] > 2]["price"] = 0` s'exécute et ne change rien : pandas modifie une copie. Même chose avec `inplace=True` sur une colonne, avec la ligne d'un `iterrows()`, ou avec `for p in prices: p = p * 2`. Le contrôle échoue, sans raison visible.

**Décision.** Six familles de plus dans `python/logic-slips.mjs` : copie modifiée, nom de boucle modifié, comparaison avec `nan` ou `None`, `^` pris pour une puissance, `is` pris pour `==`, `return print(…)`.

**Contrôle.** Dix paires faux/juste ; les quatre formes de copie jouées dans un vrai pandas 3.1.2 : table inchangée, puis changée avec la correction. Aucune solution du cours soupçonnée. **Limite.** Le cours embarque pandas 3.0.2, pas 3.1.2 ; absent de QA9.

## D-353 — Ne pas accuser un code juste écrit autrement

**Constat.** Les règles de D-351 et D-352 ne soupçonnaient aucune solution du cours. Mais essayées sur 33 programmes justes écrits avec d'autres habitudes, elles en accusaient sept à tort : `GROUP BY LOWER(city)`, une jointure écrite dans `WHERE`, `a ^ 1`…

**Décision.** Ces règles se taisent maintenant dans ces cas. Les conseils sur `UPDATE` et `DELETE` sans `WHERE` disent « For some rows only », car changer toutes les lignes peut être voulu.

**Contrôle.** Même épreuve pour les règles plus anciennes : 57 programmes Python, une soixantaine en JavaScript. Restent deux cas rares en JavaScript (`grid[-1]` sur un objet, `if (a = next())`). Ces conseils ne changent jamais la note. **Limite.** Programmes écrits par moi.

## D-354 — L'isolation du JavaScript est attaquée dans les trois moteurs

**Constat.** En relisant le récapitulatif : « tous les tests passent dans WebKit » était faux. Les 37 tests qui attaquent la barrière entre le code de l'apprenant et l'application ne tournaient que dans Chromium (D-176). Or un iPhone utilise WebKit.

**Décision.** Un contrôle de plus en CI : les mêmes tests dans Firefox et WebKit. `ci-parts.test.mjs` refuse qu'il disparaisse. Rien d'autre ne change.

**Contrôle.** Premier essai sur une branche jetable (`claude/try-isolation`) : 37 réussis sur 37 dans chacun des deux moteurs, aucun sauté. La barrière tenait donc déjà. Une PR complète compte maintenant 23 contrôles. **Limite.** WebKit de Playwright, pas le Safari d'un iPhone.

## D-355 — Le paquet à publier est essayé dans le moteur de l'iPhone

**Constat.** La répétition générale (le vrai paquet, trois adresses séparées, les en-têtes de production) ne tournait que dans Chromium. C'est pourtant ce que recevront les iPhone.

**Décision.** Un contrôle de plus quand le paquet change : les mêmes six tests dans Firefox et WebKit. Le test publié garde ses exigences dans Chromium. Une seule adaptation, pour WebKit : il refuse bien qu'un autre site affiche le Runner, mais son message ne nomme pas l'adresse autorisée.

**Contrôle.** Essai sur branche jetable : 11 réussis sur 12 au premier passage ; le douzième était ce message. JavaScript, formulaires, Python, sauvegarde et rechargement marchent dans les deux moteurs. **Limite.** Une simulation : ni Cloudflare Access, ni un vrai iPhone.

## D-356 — Pandas, NumPy, SciPy et matplotlib dans le moteur de l'iPhone

**Constat.** Ces bibliothèques n'avaient tourné que dans Chromium. Et deux tests du Module 7 et du projet 7 disaient « le contrôle scientifique lance celui-ci », alors qu'il ne les lançait pas : ils n'étaient joués qu'à la main.

**Décision.** Le banc scientifique complet et ces leçons tournent aussi dans Firefox et WebKit, et les deux tests oubliés dans les trois moteurs. `ci-parts.test.mjs` refuse qu'un test compte sur ce contrôle sans y figurer.

**Contrôle.** Essai sur branche jetable : tout passe du premier coup, projets 2 à 7 compris, avec les mêmes chiffres de référence. Dans WebKit, sur la machine de CI : pandas prêt en 3,5 s, un graphique en 2,7 s, SciPy en 4,4 s. **Limite.** Une machine de CI a plus de mémoire qu'un téléphone, et son réseau est local : un vrai iPhone peut être plus lent ou manquer de mémoire.

## D-357 — Toucher un champ n'agrandit plus toute la page sur iPhone

**Constat.** Safari agrandit la page quand on touche un champ écrit en moins de 16 px, et ne la réduit pas ensuite ([explication](https://weblog.west-wind.com/posts/2023/Apr/17/Preventing-iOS-Textbox-Auto-Zooming-and-ViewPort-Sizing)). Mesure au format téléphone : cellules du tableur 13 px, éditeurs de code 14 px, réponses et recherche 15 px. Presque tous les exercices étaient donc touchés, QA9 compris.

**Décision.** Sur un écran tactile, aucun champ sous 16 px. Le zoom de la page n'est pas bloqué : des personnes en ont besoin. À la souris, rien ne change. Le réglage « Code size » le dit : sur un écran tactile, jamais moins de 16.

**Contrôle.** `test_touch_fields.py` ouvre le tableur, trois ateliers et les pages avec un champ ; relu à l'écran. **Limites.** Environ 34 signes de code par ligne sur un téléphone, au lieu de 40. L'agrandissement lui-même n'a pas été vu : il faut un vrai iPhone. Les champs des pages écrites par l'apprenant, dans l'aperçu, gardent sa taille.

## D-358 — Écrire une formule sur un téléphone

**Constat.** Les éditeurs de code ont une rangée de signes au-dessus du clavier. Le tableur n'en avait pas. Pourtant `=`, `:`, `(` et `$` sont cachés derrière une ou deux touches sur un clavier de téléphone, et une formule du cours en demande jusqu'à quinze.

**Décision.** La même rangée pour les cellules, avec les signes d'une formule, `=` en premier. Aucun nom de fonction : ce serait donner la réponse. Sur ordinateur, rien ne change.

**Contrôle.** Un test écrit `=SUM(C2:$C$4)` avec les signes et une référence touchée dans la feuille ; la ligne du dessus et le résultat suivent, le clavier reste ouvert. **Limite.** Écran tactile simulé ; le vrai clavier d'un téléphone n'a pas été essayé.

## D-359 — Des zones assez grandes pour un doigt

**Constat.** Tous les boutons des pages et de cinq ateliers mesurés au format téléphone. Un vrai défaut : dans le tableur, toucher une case insère sa référence, mais seul le texte réagissait, soit 20 px sur 32. Un doigt posé au bord ne faisait rien. Les titres à déplier et les cases à cocher faisaient 23 px.

**Décision.** Toute la case réagit, à la souris aussi. Sur écran tactile, titres, cases à cocher et curseurs de réglage sont plus hauts.

**Contrôle.** Un test touche deux coins d'une case : rouge avant, vert après. **Limite.** Mesures dans Chromium, sans vrai doigt. L'aperçu des pages de l'apprenant n'est pas concerné.

## D-360 — Le téléphone tenu à l'horizontale

**Constat.** Jamais regardé avant ce jour. À 844 × 390, l'accueil, le tableur, un formulaire et une leçon JavaScript se lisent bien, sans débordement ; le menu de gauche défile jusqu'à Settings. Un doute : dans Safari, `100vh` compte la barre du navigateur, et le bas du menu peut rester caché dessous.

**Décision.** Le menu prend la hauteur réellement visible (`100dvh`, lu par Safari depuis la version 15.4 ; l'ancienne valeur reste avant, pour les autres). **Limite.** Effet non observable ici : il faut un vrai iPhone.

## D-361 — Relecture des leçons Finance : une erreur corrigée

- **Pourquoi :** personne d'autre n'a relu ces leçons. J'ai relu les leçons et missions Finance et marketing (explication, exemple, erreurs fréquentes, réponse modèle), et recalculé une partie des exemples et des missions.
- **Trouvé :** dans « Small samples: Fisher's exact test », l'exemple listait les répartitions « x = 1 … 11 ». La valeur 1 est impossible : 12 conversions et 10 personnes dans le témoin en laissent au moins 2. Le résultat (p = 0,03) était juste, vérifié avec SciPy. L'erreur existe aussi dans QA9. Corrigé, avec la raison. Dans « The normal distribution », « one week day in 44 » devient « one day in 44 ».
- **Laissé :** « Harbor Pine » sans « & » dans la leçon sur le positionnement et ses exercices. Les exercices fusionnés ne se modifient pas, et le calcul n'en dépend pas.
- **Limite :** même relecteur que l'auteur. Règles cherchées sur le web le 27 décembre et retrouvées telles que la leçon les dit : images faites par IA à signaler (août 2026), fonction de rétractation en ligne (juin 2026), seuils de plaintes de Google (0,1 % et 0,3 %), 15 conversions pour un ROAS cible sur Search et Shopping. Les autres règles de droit citées n'ont pas été revérifiées ce jour, et rien ici n'est un avis juridique.

## D-362 — Relecture des leçons web et des aide-mémoire Python et SQL

- **Lu :** l'explication et la note de solution de chaque activité web (de la première balise aux études de cas), et tout l'aide-mémoire Python, SQL, statistiques et IA. Relus ensuite, vers 19 h : énoncés, consignes et indices de toutes les activités web. Vers 20 h : intitulés de tous les tests relus, rien à corriger. Pas relu : le détail affiché quand un test échoue.
- **Trouvé :** un écart d'une unité. Dans « Find the one that breaks everything », la note dit « twenty would be enough for a million ». Avec le premier essai sur la liste entière, il en faut 21 (1 + 20) ; le chiffre pour 100 commandes, huit (1 + 7), est juste.
- **Trouvé aussi :** dans « Two versions, fairly », la consigne écrit `records("ordered", …)` alors que la fonction s'appelle `record`. Un apprenant peut copier le mauvais nom ; le navigateur lui dit alors que ce nom n'existe pas, et l'exemple au-dessus est juste.
- **Décision :** ne pas corriger dans QA12. Une nouvelle épingle pour deux mots ne vaut pas de déplacer une version déjà vérifiée. À corriger dans la version suivante.
- **Limite :** même relecteur que l'auteur ; lecture seule, les exemples n'ont pas tous été exécutés.
