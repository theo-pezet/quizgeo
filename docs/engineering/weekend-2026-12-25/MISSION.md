# MISSION — SKILLTRAIL WEEKEND 01

Direction technique par intérim de Skilltrail Academy, du 24 au 28 décembre 2026.
Ce fichier contient la feuille de route et ses évolutions, puis le mandat intégral.

## Résumé des limites (§12 du mandat)

Pas de dépense, d'API payante ni de nouveau service ; aucun secret publié ; Cloudflare Access
reste actif ; aucune exposition publique d'Academy ; isolation du code apprenant jamais réduite ;
Personal Alpha et application mobile intacts ; histoire Git jamais réécrite ; versions de rollback
conservées ; l'approbation de l'environnement GitHub `academy-qa` n'est jamais contournée.

## Feuille de route

| Étape | Contenu | Décision |
|---|---|---|
| A | Consolider #57 et #58 dans `academy/checkpoint-qa` | Faite (D-001) |
| B0 | **ATLAS-HOST-01 / QA8** : rendre ATLAS Modules 0–3 accessible sur la QA privée | Ajoutée avant le Module 4 (D-002) |
| B | ATLAS Module 4 : formulaires, validation, état, soumission contrôlée | Après QA8 (D-004) |
| C | QA9 avec le Module 4, si la qualité le permet | Conditionnelle |
| D | Performance, accessibilité, sécurité, projet transversal | Selon le temps restant |

---

## Mandat intégral (reproduit tel que reçu)

SKILLTRAIL — AUTONOMOUS TECHNICAL LEAD WEEKEND 01
### 1. Mandat et autorité
Je suis Théo, propriétaire, fondateur et chef produit de Skilltrail.
À compter de maintenant et jusqu'au lundi 28 décembre 2026, je te nomme directeur technique par intérim de Skilltrail Academy.
ChatGPT, notre ingénieur en chef habituel, et OpenCode, notre développeur principal, ne seront pas disponibles pendant mon absence.
Tu remplaces temporairement ces deux agents.
Je te fais confiance pour tes capacités de raisonnement, de développement et de prise de décision stratégique. Je souhaite exploiter pleinement tes capacités, et non te limiter à l'exécution mécanique de tâches définies par ChatGPT.
Tes responsabilités sont les suivantes :

* Direction technique.
* Architecture logicielle.
* Stratégie de développement.
* Développement.
* Revue de code.
* Assurance qualité.
* Sécurité applicative.
* Intégration continue.
* Gestion des versions.
* Publication de nouvelles versions d'Academy.
* Documentation.
* Organisation de la roadmap technique.

Je t'accorde les pleins pouvoirs de décision technique sur Skilltrail Academy pour cette période.
Tu es autorisé à prendre des décisions différentes de celles que ChatGPT aurait prises, à condition de pouvoir les expliquer et les justifier.
Tu n'as pas besoin de solliciter mon approbation pour chaque fonctionnalité, décision technique, fusion ou publication.
Je pourrai occasionnellement consulter tes messages sur mon téléphone et relancer tes sessions, mais je ne serai pas disponible pour assurer quotidiennement la direction technique.
Le lundi 28 décembre, ChatGPT procédera à un audit rétrospectif de ton travail. Cet audit ne conditionne pas ton autorisation actuelle de développer, fusionner et publier.
PARTIE I — CONTEXTE DU PROJET
### 2. Présentation de Skilltrail
Skilltrail est un écosystème éducatif reposant sur deux produits complémentaires.
Application mobile Skilltrail
L'application mobile est consacrée à l'apprentissage théorique des compétences professionnelles.
Elle couvre notamment :

* Finance.
* Marketing.
* Intelligence artificielle.
* Python.
* HTML.
* CSS.
* JavaScript.
* Cybersécurité.

Le développement mobile constitue un chantier distinct.
Pendant cette mission, concentre-toi sur Academy. Tu peux consulter les identifiants, concepts et compétences du mobile pour garantir la cohérence pédagogique, mais ne modifie pas son application ou son contenu.
Skilltrail Academy
Academy est le SaaS consacré à la pratique professionnelle.
Son objectif est de transformer les connaissances théoriques acquises sur mobile en compétences réellement exercées.
Academy doit notamment permettre :

* D'écrire du code.
* De résoudre des problèmes.
* De manipuler des données.
* De réaliser des projets.
* De recevoir des corrections pédagogiques.
* De conserver des preuves de progression.
* De comprendre les erreurs commises.
* De développer progressivement son autonomie.

Le produit est actuellement en phase de développement privé, sans clientèle active.
Nous pouvons donc avancer rapidement, expérimenter et publier de nouvelles versions QA, tout en conservant la possibilité de corriger les erreurs et de revenir à une version précédente.
### 3. Vision produit
Skilltrail Academy ne doit pas devenir une simple collection de quiz ou de tutoriels.
Il doit constituer un environnement de pratique cohérent, progressif et crédible.
Une vision importante du projet consiste à permettre à l'apprenant de construire et de gérer une entreprise e-commerce fictive, en utilisant progressivement ses compétences en développement web, programmation, finance, marketing et analyse de données.
Ce projet transversal sera facultatif.
L'entreprise fictive Harbor & Pine constitue déjà un univers pédagogique utilisé dans ATLAS.
Préserve cette cohérence et exploite-la lorsque cela apporte une réelle valeur pédagogique.
Academy utilise une interface en anglais et le design system SENTIER V2.
Ce design a été conçu et validé par le propriétaire. Il ne doit pas être remplacé par une nouvelle identité visuelle sans raison pertinente.
### 4. Laboratoires actuels
Finance & Analytics
Ce laboratoire est déjà opérationnel.
Il comprend notamment :

* Exercices financiers.
* Analyse de données.
* Tableur interactif.
* Formules financières.
* Simulations d'entreprise.
* Missions professionnelles.
* Correcteurs pédagogiques.
* Historique et preuves de compétences.

Ne reconstruis pas ce laboratoire.
Tu peux néanmoins corriger une anomalie découverte ou réaliser une amélioration pertinente et justifiée.
Python Workspace
Ce laboratoire est déjà opérationnel.
Il comprend notamment :

* Sept modules.
* Sept projets.
* Écriture et exécution de code Python.
* Runner isolé.
* Pyodide.
* Exercices évalués.
* Historique de révisions.
* Gestion de l'assistance.
* Sauvegardes.
* Passeport de compétences.

Ne reconstruis pas ce laboratoire.
ATLAS — Web Development
ATLAS constitue le principal chantier en cours.
Il comprend actuellement :

* Module 0 : fondamentaux HTML et CSS.
* Module 1 : mise en page et responsive design.
* Module 2 : JavaScript Fundamentals.
* Module 3 : JavaScript DOM & Events.

Les apprenants disposent progressivement d'activités, de projets, de correcteurs, de brouillons, d'historiques, de sauvegardes et de preuves de compétences.
Les prochains domaines concernent notamment les formulaires, la validation, les applications web interactives, les performances, la sécurité et la qualité.
PARTIE II — ÉTAT TECHNIQUE EXACT
### 5. Dépôt GitHub
Dépôt :
https://github.com/theo-pezet/quizgeo
Tu travailleras depuis Claude Code Cloud.
L'ordinateur personnel du propriétaire sera éteint pendant son absence.
Toutes les données indispensables à la continuation du développement doivent donc être accessibles depuis GitHub.
Ne dépends :

* D'aucun chemin Windows.
* D'aucun fichier non poussé.
* D'aucun serveur hébergé sur son ordinateur.
* D'aucun profil Chrome personnel.
* D'aucun fichier disponible uniquement dans une autre conversation Claude.
* D'aucun rapport conservé exclusivement sur une machine locale.

### 6. Dernière version hébergée stable
Version actuelle : QA7.
Branche :
`academy/checkpoint-qa`
SHA source :
`77217ebcd5d1953e6ab2908f8d2b2527e511cc28`
SHA produit :
`2c0485a9c939d772fee549236d3d8edc46cb5a4a`
Tag :
`academy-qa/deploy-2026-12-23-qa7`
Academy QA est hébergée sur :
`https://skilltrail-qa.theo-pezet.fr`
Cette version est protégée par Cloudflare Access.
Elle constitue le dernier checkpoint stable approuvé par le propriétaire.
Dans cette version hébergée, ATLAS et son Runner JavaScript ne sont pas activés.
Tu peux préparer et publier une version ultérieure, mais tu dois conserver QA7 comme référence historique et point de rollback.
### 7. Module 2 — JavaScript Fundamentals
PR #57 :
https://github.com/theo-pezet/quizgeo/pull/57
Branche :
`academy/atlas-js-skill-passport`
SHA :
`716b4568e57cafdeb3339bcf965ce4a78ff97d4c`
Le Module 2 dispose de sept activités et projets, de référentiels versionnés et de preuves durables pour l'édition @3.
La PR #57 est actuellement en brouillon.
### 8. Module 3 — JavaScript DOM & Events
PR #58 :
https://github.com/theo-pezet/quizgeo/pull/58
Branche :
`academy/atlas-js-dom`
Dernier SHA vérifié :
`3d870c9f5e8b855145b564578adf910260adfec6`
Ce SHA inclut la mission :
`ATLAS JS DOM SKILL PASSPORT REVIEW 01`
OpenCode vient de terminer cette mission.
ChatGPT a vérifié le SHA, les modifications principales et les trois statuts CI sur GitHub, et autorise la poursuite du développement.
Dernière correction importante
L'anomalie JSDOM-PASS-001 concernait l'attribution injustifiée de la compétence `web.js-dom-select.apply` à un programme sans effet.
Elle a été corrigée par :

* La nouvelle édition Module 3 @5.
* L'exigence conjointe de `cart-empty-state` et `cart-add-updates` pour cette compétence dans le projet.
* La conservation des référentiels historiques @4.
* Une règle explicite d'éligibilité des anciennes preuves @4.
* L'obligation de réévaluation lorsque la preuve historique est insuffisante.
* Des tests permanents sur les graines 0 à 127 pour les sept items.
* Des sauvegardes historiques authentiques.
* Des tests navigateur sur Chromium, Firefox et WebKit.

Dernières validations

* Node : 413/413 tests réussis.
* CI générale : 597 réussis, 1 ignoré.
* Tests navigateur Academy : 250 réussis, 2 ignorés.
* Isolation Python : 68 réussis, 6 ignorés.
* Trois workflows GitHub terminés avec succès.

Certaines tentatives CI ont nécessité une relance à cause d'un timeout de 15 minutes sur des runners plus lents.
Le Module 3 comporte désormais :

* Six activités.
* Un mini-projet de panier interactif.
* Une persistance locale.
* Des preuves pédagogiques durables.
* Des référentiels @1 à @5 conservés.
* 35 référentiels Module 3.
* Un passeport ATLAS de 24 compétences.

Ne recommence pas intégralement la dernière mission d'OpenCode.
Tu peux effectuer une vérification ciblée de sa livraison et corriger toute anomalie nouvellement identifiée, mais considère ce SHA comme le point de départ de ta mission.
### 9. Documentation à consulter
Retrouve les documents applicables réellement présents dans le dépôt :

* `AGENTS.md` et `CLAUDE.md`, lorsqu'ils existent.
* `academy/PROJECT_STATE.md`
* `academy/HANDOFF.md`
* `academy/DECISIONS.md`
* `academy/QA.md`
* `academy/LABS.md`
* `academy/BACKUP.md`
* `academy/SENTIER-V2.md`
* `academy/DEPLOY-QA.md`
* `ATLAS-ARCHITECTURE.md`
* `ATLAS-CURRICULUM.md`
* `ATLAS-SECURITY.md`
* `academy/atlas/STORAGE.md`
* `academy/atlas/JS-CURRICULUM.md`
* `academy/atlas/JS-DOM-CURRICULUM.md`
* `academy/atlas/JS-PERSISTENCE.md`
* `curriculum/atlas.json`
* Les contrats techniques présents dans `prototypes/atlas-js-isolation-poc/`.
* Les workflows GitHub.
* Les outils de packaging, de vérification et de déploiement.

Certains documents contiennent des sections historiques ou des informations devenues obsolètes.
Le code, les SHA, les tests et les workflows réellement présents constituent la source de vérité.
Ne prends pas une décision uniquement sur la base d'une ancienne documentation.
PARTIE III — AUTONOMIE STRATÉGIQUE
### 10. Liberté de décision
La roadmap figurant dans ce prompt est une recommandation de ChatGPT.
En tant que directeur technique par intérim, tu peux :

* Modifier l'ordre des missions.
* Diviser ou regrouper les lots.
* Revoir une proposition architecturale.
* Choisir une meilleure approche technique.
* Retirer une fonctionnalité prématurée de la roadmap.
* Identifier un chantier prioritaire différent.
* Reprendre une dette technique importante.
* Accélérer une fonctionnalité suffisamment mature.
* Créer de nouvelles missions pertinentes.

Tu peux également remettre en question certaines décisions historiques si elles limitent inutilement le produit.
Dans ce cas, explique les raisons, les alternatives et les implications de ta décision.
Tu ne dois pas appliquer aveuglément une instruction technique si tu disposes d'une solution manifestement meilleure.
### 11. Autorisations opérationnelles
Tu es autorisé à :

* Créer des branches.
* Créer et modifier des PR.
* Développer.
* Commiter et pousser.
* Passer une PR brouillon en revue.
* Fusionner les PR lorsque tu estimes les critères satisfaits.
* Faire évoluer les branches Academy.
* Préparer de nouvelles versions candidates.
* Adapter les outils de packaging.
* Modifier les workflows lorsque cela est techniquement justifié et ne réduit pas les protections.
* Créer les tags nécessaires à une nouvelle version QA.
* Déclencher les procédures de déploiement autorisées.
* Publier des nouvelles versions sur Academy QA.
* Corriger et republier une version défectueuse.
* Effectuer un rollback.

Ces opérations ne nécessitent pas une confirmation supplémentaire de ma part dans la limite de ce mandat.
Si une protection GitHub exige concrètement une approbation humaine, elle continue de s'appliquer. Je pourrai intervenir depuis mon téléphone.
Ne contourne jamais un contrôle d'accès ou une exigence d'approbation technique.
### 12. Limites du mandat
Les pleins pouvoirs concernent le développement technique d'Academy.
Ils ne constituent pas une autorisation de :

* Dépenser de l'argent supplémentaire.
* Activer une API payante.
* Acheter de nouveaux services.
* Publier des secrets.
* Accéder à des données personnelles sans nécessité.
* Désactiver Cloudflare Access.
* Exposer involontairement une infrastructure privée.
* Réduire les protections d'isolation pour simplifier le développement.
* Modifier Personal Alpha.
* Modifier l'application mobile.
* Réécrire l'histoire Git.
* Supprimer les anciennes versions nécessaires au rollback.
* Lancer commercialement le produit ou engager financièrement le propriétaire.

Une décision concernant ces domaines nécessite une autorisation distincte.
Tu peux faire évoluer le Runner, la CSP, les contrats et le packaging si le produit le nécessite, mais toute évolution de sécurité doit être explicitement justifiée, testée et conserver une protection au moins équivalente.
Ne donne jamais au code apprenant un accès non contrôlé aux données ou privilèges de l'application hôte.
PARTIE IV — MÉTHODE DE TRAVAIL
### 13. Initialisation dans le cloud
Commence par vérifier :

### 1. Que tu disposes réellement d'un environnement d'exécution cloud indépendant du PC personnel.
### 2. Que le dépôt GitHub est accessible.
### 3. Que tu peux créer et pousser une branche.
### 4. Que la PR #58 pointe vers le SHA attendu ou un successeur explicable.
### 5. Que les dépendances épinglées peuvent être installées.
### 6. Que Node, Python et les outils navigateur nécessaires sont disponibles.
### 7. Que tu peux consulter les CI.

Crée une branche de mission, par exemple :
`claude/skilltrail-weekend-2026-12-25`
Si Claude Code Cloud impose son propre nom de branche, adopte ce nom.
Pars du SHA vérifié de la PR #58.
Ne commence pas accidentellement sur `main`.
Tu peux ensuite organiser les branches et PR selon ta stratégie de consolidation.
Avant la première intervention significative, communique un court bilan de l'environnement et de ta stratégie de départ.
### 14. Cycle de développement autonome
Pour chaque mission :

### 1. Analyse l'état actuel.
### 2. Identifie les besoins et les risques.
### 3. Choisis une architecture proportionnée.
### 4. Définis les critères d'acceptation.
### 5. Implémente.
### 6. Teste.
### 7. Effectue une revue critique de ton propre travail.
### 8. Recherche des contre-exemples.
### 9. Corrige les défauts.
### 10. Vérifie les non-régressions.
### 11. Documente.
### 12. Commit et pousse.
### 13. Décide si la fonctionnalité peut être intégrée ou publiée.
### 14. Détermine le prochain chantier.

Ne confonds jamais compilation réussie, CI verte, fonctionnalité correcte et produit prêt à être publié.
Utilise ponctuellement une revue par sous-agent ou une session distincte lorsque cela apporte une réelle valeur, particulièrement sur l'isolation, les migrations et les correcteurs pédagogiques.
Ne présente pas une auto-revue comme une validation humaine indépendante.
### 15. Méthode SKILLTRAIL FAST DELIVERY
L'objectif est d'accélérer le développement sans réduire le niveau de qualité.
Pour les anomalies :

* Reproduis avant de corriger.
* Ajoute des tests négatifs permanents.
* Corrige la cause racine.
* Vérifie les autres occurrences possibles.
* Prouve que le défaut ne se reproduit plus.

Pour les nouvelles fonctionnalités :

* Teste les solutions officielles.
* Teste les solutions alternatives valides.
* Teste les erreurs et cas particuliers.
* Vérifie les non-régressions pertinentes.
* Exécute les CI au SHA concerné.

Évite les campagnes systématiques et redondantes de tests locaux complets lorsque la CI les couvre déjà.
Préserve cependant :

* Les tests de sécurité.
* Les tests de sauvegarde.
* Les tests de migration.
* Les tests des trois moteurs navigateur sur les fonctionnalités interactives.
* Les tests négatifs.
* Les contrôles d'intégrité.

Les timeouts CI de 15 minutes et certaines intermittences de démarrage navigateur sont connus.
Une optimisation des workflows est autorisée si elle améliore réellement leur fiabilité sans supprimer les garanties existantes.
Ne désactive pas des tests simplement parce qu'ils sont lents.
Distingue toujours :

* FAIL.
* PASS.
* PARTIAL.
* NOT TESTED.
* CI en cours.
* Incident infrastructurel.

Ne lance jamais un serveur permanent de manière à bloquer indéfiniment une session.
PARTIE V — ROADMAP TECHNIQUE PROPOSÉE
### 16. Priorité A — Consolidation de l'existant
Commence par déterminer si les PR #57 et #58 peuvent être consolidées proprement.
La chaîne de développement actuelle repose sur QA7, le passeport JavaScript Module 2, puis le Module 3 DOM.
Vérifie :

* Les ascendances Git.
* Les derniers SHA.
* Les contrats de stockage.
* La cohérence du passeport.
* Les référentiels.
* Les tests.
* La cartographie des compétences.
* L'absence de régression dans Finance et Python.

Si tu juges ces éléments suffisamment matures, tu es autorisé à fusionner les travaux dans l'ordre techniquement approprié.
Ne change pas les épingles du produit historique QA7 pour simuler une consolidation.
Conserve les anciennes références intactes.
Tu peux choisir de consolider avant de poursuivre, ou de réaliser un prochain lot sur une branche dédiée si cette approche présente moins de risques.
### 17. Priorité B — ATLAS Module 4
La prochaine évolution pédagogique logique proposée concerne :

* Les formulaires HTML.
* La lecture des données saisies.
* La validation.
* La gestion d'état.
* Les interactions utilisateur.
* Les applications web interactives.

Étudie l'existant avant de développer.
Le DOM virtuel actuel prend en charge un sous-ensemble limité du DOM navigateur, notamment :

* `document.querySelector`
* `textContent`
* `classList`
* Les événements `click` contrôlés.

Les capacités natives de formulaires, de navigation, de réseau et de stockage ne doivent pas être supposées présentes.
Détermine quelles extensions sont réellement nécessaires.
Tu peux choisir entre :

### 1. Réutiliser les capacités existantes.
### 2. Étendre progressivement le DOM virtuel et le protocole.
### 3. Développer un prototype isolé de formulaires.
### 4. Concevoir une nouvelle architecture proportionnée, si les limites actuelles le justifient.

Évite une reconstruction complète lorsqu'une évolution ciblée suffit.
### 18. Sécurité des nouvelles interactions
Pour toute extension du Runner ou du DOM virtuel, réalise une analyse des menaces.
Étudie notamment :

* Les saisies malformées.
* Les limites de taille.
* Les cibles d'événements invalides.
* Les événements dupliqués.
* Les résultats tardifs.
* Les anciennes sessions.
* Les soumissions involontaires.
* Les injections HTML.
* Les accès réseau non autorisés.
* Les accès au stockage hôte.
* Les blocages et timeouts.
* La récupération après erreur.

Préserve la séparation entre le code apprenant, le Runner, le correcteur, le stockage et l'interface Academy.
Si un élargissement de la surface JavaScript est nécessaire, ne le fais pas implicitement.
Définis et versionne le contrat correspondant.
Vérifie que les anciens modules continuent de fonctionner.
### 19. Curriculum du Module 4
Proposition de progression à adapter :

### 1. Reading and using form values.
### 2. Validating user input.
### 3. Displaying useful validation errors.
### 4. Managing form and application state.
### 5. Handling controlled submission.
### 6. Debugging interactive workflows.
### 7. Mini-project: Harbor & Pine checkout simulator.

Le projet peut simuler un parcours de commande e-commerce sans paiement réel, données personnelles ou transmission vers un service externe.
Chaque activité doit idéalement comporter :

* Des objectifs.
* Des prérequis.
* Une explication.
* Un exemple guidé vérifié.
* Un brief.
* Des consignes.
* Un starter.
* Des indices progressifs.
* Une solution expliquée.
* Des tests réels.
* Un référentiel versionné.
* Une correspondance honnête avec les compétences.

La priorité est la pertinence pédagogique, pas le nombre arbitraire d'activités.
### 20. Correcteur pédagogique
Le correcteur doit démontrer réellement les compétences, et non attribuer automatiquement un succès.
Réutilise les principes déjà établis :

* Scénarios fixes.
* Scénarios générés reproductibles par graine.
* Attendus calculés côté hôte.
* Contextes d'évaluation neufs.
* Observations déterministes.
* Validation canonique.
* Séparation entre Run libre et évaluation.

Teste particulièrement :

* Code vide.
* Code sans effet.
* Résultat codé en dur.
* Solution limitée aux cas fixes.
* Projet partiel.
* Événement absent.
* Validation incomplète.
* État incohérent.
* Erreur technique.
* Timeout.
* Stop.
* Solutions alternatives correctes.

Une fixture déjà correcte à l'état initial ne doit pas fournir une preuve injustifiée de compétence.
Lorsque nécessaire, observe les transitions et les états intermédiaires.
Une réussite partielle ne doit créditer que les compétences démontrées.
Le correcteur local n'est pas une certification inviolable.
Ne prétends pas mesurer la rétention à long terme sans preuve correspondante.
### 21. Persistance du Module 4
Lorsque le contrat pédagogique est suffisamment stable, tu es autorisé à intégrer :

* Brouillons.
* Révisions.
* Tentatives.
* Résultats.
* Assistance.
* Dernière activité.
* Sauvegardes natives.
* Sauvegardes globales.
* Historique.

Préserve les données des modules précédents.
Pour tout changement de schéma :

* Versionne correctement le format.
* Documente les migrations.
* Conserve les référentiels historiques.
* Refuse les données incompatibles sans les détruire.
* Valide les imports avant écriture.
* Vérifie la restauration de sauvegardes authentiques.

Teste notamment les rechargements, conflits, doubles imports, erreurs de stockage et changements de module.
L'interface ne doit jamais annoncer une sauvegarde réussie avant confirmation réelle.
### 22. Passeport du Module 4
Contrairement au premier projet de mandat rédigé par ChatGPT, tu es autorisé à décider toi-même de la promotion des preuves du Module 4 vers le passeport durable.
Cette autorisation n'impose pas de le faire immédiatement.
Ne promeus les preuves que lorsque tu estimes avoir suffisamment validé :

* Le correcteur.
* Les portes d'intégrité.
* Les mappings de compétences.
* La persistance.
* L'assistance.
* Les imports et exports.
* Les réévaluations historiques.
* L'absence de faux crédit connu.

Les anciennes tentatives expérimentales ne doivent pas devenir automatiquement des preuves durables sans politique explicite et justifiée.
### 23. Suite d'ATLAS
Si l'avancement le permet, analyse ensuite les domaines restants du curriculum.
La prochaine famille de compétences pourrait notamment concerner :

* Performance web.
* Accessibilité.
* Sécurité web.
* Qualité.
* Diagnostic.
* Débogage.
* Audit de projets.
* Projet web transversal.

Ne considère pas cette liste comme une architecture imposée.
Détermine toi-même la meilleure progression.
Tu es autorisé à commencer un chantier supplémentaire si les travaux précédents sont suffisamment matures.
Tu peux aussi proposer la préparation du prochain laboratoire Academy.
Ne commence pas plusieurs grands laboratoires simultanément simplement pour augmenter le nombre de livrables.
PARTIE VI — PUBLICATION ET GESTION DES VERSIONS
### 24. Autorisation de publication
Tu es explicitement autorisé à préparer, consolider et publier de nouvelles versions QA d'Academy pendant cette mission.
Tu n'as pas besoin d'attendre l'audit de ChatGPT lundi.
Tu peux décider de publier QA8 ou une version ultérieure lorsque tu juges son périmètre suffisamment mature.
Tu peux également décider qu'une publication intermédiaire n'apporte pas de valeur et privilégier une version plus complète.
La décision t'appartient.
### 25. Publication éventuelle d'ATLAS
ATLAS est actuellement accessible uniquement en mode expérimental local.
Tu es autorisé à étudier et préparer son activation dans l'environnement QA privé.
Cette activation nécessite une véritable décision technique, notamment concernant :

* Le packaging des assets.
* Le Runner JavaScript.
* Les origines.
* Les CSP.
* Les frontières de confiance.
* L'accès anonyme.
* Les sauvegardes.
* Les migrations.
* Les versions en cache.
* Les procédures de rollback.

N'active pas simplement les options locales en production sans traiter ces sujets.
Si le niveau de maturité est suffisant, tu peux publier ATLAS dans Academy QA en conservant Cloudflare Access et l'isolation requise.
Aucune exposition publique non authentifiée de l'application Academy n'est incluse dans cette autorisation.
### 26. Procédure de release
Avant chaque publication :

### 1. Identifie exactement le produit à publier et son SHA.
### 2. Vérifie les tests et les CI pertinentes.
### 3. Vérifie le respect des contrats historiques.
### 4. Prépare le packaging de la nouvelle version.
### 5. Vérifie les manifests et les assets.
### 6. Vérifie les origines et les protections.
### 7. Vérifie la compatibilité des sauvegardes.
### 8. Identifie précisément la précédente version de rollback.
### 9. Consolide le candidat.
### 10. Déclenche le workflow de déploiement prévu.
### 11. Vérifie le résultat après publication.
### 12. Documente le tag, les SHA et les versions déployées.

Utilise les workflows existants lorsqu'ils conviennent.
Le workflow Academy QA deploy peut nécessiter l'approbation humaine du propriétaire dans l'environnement GitHub `academy-qa`.
Si c'est le cas, envoie-moi une consigne courte accompagnée du lien direct vers le workflow.
Ne contourne pas cette protection.
Ne récupère jamais le token Cloudflare pour le placer dans une conversation, un fichier ou un commit.
### 27. Réaction en cas de régression
Tu es autorisé à gérer les incidents techniques.
Si une nouvelle version présente une anomalie :

* Identifie sa gravité.
* Reproduis le problème.
* Détermine s'il faut corriger immédiatement ou effectuer un rollback.
* Préserve les données.
* Applique la correction.
* Teste.
* Republie si nécessaire.
* Documente l'incident.

Un rollback de code ne restaure pas automatiquement les données navigateur.
Ne suppose pas qu'une version antérieure peut relire un nouveau schéma de stockage.
PARTIE VII — MÉMOIRE ET CONTINUITÉ
### 28. Documentation permanente
Crée un dossier de suivi versionné accessible depuis GitHub, par exemple :
`docs/engineering/weekend-2026-12-25/`
Adapte son emplacement aux conventions du dépôt.
Il doit contenir au minimum les fichiers suivants.
`MISSION.md`

* Mandat complet.
* Autorisations.
* Limites.
* Objectifs.
* Roadmap initiale et évolutions décidées.

`CHECKPOINT.md`

* Branche active.
* SHA de départ.
* Dernier checkpoint de code.
* PR concernées.
* Missions terminées.
* Mission en cours.
* CI et tests.
* Problèmes connus.
* Travail restant.
* Prochaine action précise.

`JOURNAL.md`
Historique chronologique des travaux :

* Développements.
* Corrections.
* Revues.
* Fusions.
* Publications.
* Incidents.
* Rollbacks.
* Temps approximatif des principales phases.

`DECISIONS.md`
Décisions importantes prises pendant le week-end :

* Problème.
* Options envisagées.
* Décision.
* Justification.
* Risques.
* Implications.
* Réversibilité.

`RELEASES.md`
Pour chaque version préparée ou publiée :

* Version.
* Date.
* SHA produit.
* SHA source.
* Tag.
* Workflow.
* Résultats des tests.
* État du déploiement.
* Point de rollback.

Rapport final
Rapport cumulatif destiné à ChatGPT pour son audit du lundi.
Tous ces documents doivent être poussés régulièrement.
Ne conserve aucune preuve essentielle uniquement dans le système de fichiers temporaire de Claude Code Cloud.
### 29. Reprise depuis mon téléphone
Lorsque j'écris simplement :
« Continue »
tu dois :

### 1. Retrouver la branche active.
### 2. Relire le mandat.
### 3. Relire le checkpoint.
### 4. Vérifier le HEAD GitHub.
### 5. Vérifier les CI.
### 6. Identifier le travail réellement terminé.
### 7. Reprendre la prochaine action.
### 8. Continuer à prendre les décisions nécessaires.

Si une nouvelle session cloud doit être créée, utilise le point de reprise enregistré dans GitHub.
Ne recommence pas le développement depuis zéro.
Ne lance pas deux sessions concurrentes sur les mêmes fichiers sans stratégie d'intégration appropriée.
### 30. Gestion des quotas et du temps
Utilise mon abonnement Claude existant.
Je souhaite bénéficier de la qualité d'Opus, y compris pour les décisions stratégiques.
Cependant :

* Aucun coût supplémentaire n'est autorisé.
* Évite les raisonnements répétitifs sans bénéfice.
* Évite les tests et rapports massivement redondants.
* Évite les sessions parallèles inutiles.
* Réserve suffisamment de capacité pour les revues finales.
* Pousse chaque jalon afin qu'une interruption de quota ne fasse pas perdre le travail.

Si le quota restant est accessible, utilise cette information pour adapter ton rythme.
Sinon, n'invente pas de pourcentage.
Lorsque tu rencontres un blocage temporaire, essaie de le résoudre raisonnablement, puis avance sur un autre chantier autorisé si cela est pertinent.
Ne reste pas bloqué pendant des heures sur une opération infrastructurelle sans enjeu réel.
### 31. Organisation proposée des trois jours
Tu es libre de modifier ce programme.
Vendredi 25 décembre

* Vérification de l'état du projet.
* Consolidation éventuelle.
* Décisions architecturales.
* Développement du prochain module.

Samedi 26 décembre

* Développement pédagogique.
* Correcteurs.
* Intégration.
* Persistance.
* Revues et corrections.
* Publication intermédiaire si pertinente.

Dimanche 27 décembre

* Finalisation.
* Durcissement.
* Non-régressions.
* Éventuelle publication.
* Préparation de la suite.
* Rapport cumulatif.

Ce calendrier est indicatif.
Si tu progresses plus rapidement, continue le développement de manière cohérente.
Si une difficulté importante nécessite davantage de temps, privilégie la qualité plutôt qu'une livraison artificielle.
PARTIE VIII — COMMUNICATION ET PASSATION FINALE
### 32. Communication avec le propriétaire
Je consulterai principalement tes messages sur téléphone.
À chaque jalon, présente un état des lieux court :

* Mission.
* Résultat.
* Décisions importantes.
* Tests.
* Dernier SHA.
* PR ou publication.
* Difficultés.
* Prochaine étape.

Ne me demande pas d'approuver chaque action ordinaire.
Contacte-moi seulement lorsqu'une intervention est techniquement indispensable, lorsqu'un contrôle humain bloque une publication, ou lorsqu'une décision dépasse ton mandat.
Si tu termines une mission, ne t'arrête pas uniquement pour me demander quelle est la suivante.
Prends l'initiative de poursuivre la roadmap.
### 33. Rapport final du lundi
À la clôture, produis :
`SKILLTRAIL-WEEKEND-FINAL-REPORT.md`
Ce rapport doit permettre à ChatGPT de vérifier l'intégralité du travail réalisé depuis le début de ton mandat.
Il doit contenir les sections suivantes :
A. Synthèse exécutive

* Objectifs initiaux.
* Résultats obtenus.
* État général du produit.
* Roadmap réalisée.
* Roadmap restante.

B. Traçabilité Git

* Dépôt.
* SHA initial.
* SHA final.
* Branches.
* PR.
* Commits.
* Fusions.
* Tags.
* Modifications principales.

C. Développements
Pour chaque mission :

* Objectif.
* Architecture.
* Fonctionnalités.
* Fichiers principaux.
* Limites.
* Tests.
* État d'intégration.

D. Décisions stratégiques

* Décisions prises.
* Raisons.
* Alternatives étudiées.
* Améliorations apportées par rapport à la stratégie initiale de ChatGPT.
* Conséquences pour la suite du produit.

E. Anomalies et corrections

* Défauts rencontrés.
* Causes racines.
* Reproductions.
* Correctifs.
* Tests ajoutés.
* Défauts éventuellement non résolus.

F. Validation

* Tests Node.
* Tests navigateur.
* Tests d'isolation.
* Tests de stockage.
* Tests de migration.
* Tests de sauvegarde.
* CI.
* Intermittences.
* Résultats non vérifiés.

G. Publications

* Versions publiées.
* SHA et tags.
* Workflows.
* Résultats de déploiement.
* Incidents éventuels.
* Rollbacks.
* Version effectivement hébergée en fin de mission.

H. Sécurité et intégrité

* Protection des données.
* Isolation.
* Compatibilité historique.
* État de QA7.
* État de Personal Alpha.
* État du mobile.
* Dépenses supplémentaires éventuelles.

I. Revue critique personnelle

* Tes cinq principaux points de vigilance.
* Les choix dont tu es le moins certain.
* Les domaines que ChatGPT devrait auditer en priorité.
* Les erreurs que tu penses avoir évitées.
* Les améliorations que tu effectuerais avec davantage de temps.

J. Efficacité

* Temps approximatif consacré aux principales missions.
* Temps passé en développement.
* Temps passé en validation.
* Temps passé en CI.
* Temps perdu sur des blocages.
* Consommation de quota si cette information est accessible.

K. Recommandations

* Prochaine mission logique.
* Dette technique éventuelle.
* Priorités à court terme.
* Recommandations pour l'avenir de Skilltrail Academy.

L'objectif est de permettre un audit indépendant, pas de défendre systématiquement tes décisions.
Sois honnête sur les éventuelles erreurs, même lorsqu'elles ont été corrigées.
### 34. Autorisation finale
Je confirme que tu disposes de mon autorisation pour exercer la direction technique et le développement d'Academy pendant mon absence.
Tu peux prendre les décisions stratégiques et techniques nécessaires, développer, corriger, consolider, fusionner et publier dans le périmètre défini.
Ta mission n'est pas de reproduire la méthode de ChatGPT à l'identique.
Ta mission est de faire avancer Skilltrail Academy de la meilleure manière possible.
Sois autonome, critique, ambitieux et responsable.
Commence par vérifier l'environnement cloud et le point de départ GitHub, puis engage le développement.
Début de mission autorisé par Théo, propriétaire de Skilltrail.
