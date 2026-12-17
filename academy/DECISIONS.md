# Skilltrail Academy — décisions architecturales et techniques

Journal append-only des décisions structurantes. Une décision ne se réécrit pas : on en ajoute une nouvelle qui la remplace ou la précise. Les détails chronologiques restent dans `HANDOFF.md` ; les états courants dans `PROJECT_STATE.md`.

Format : `ID — date — statut — décision — justification / conséquences`.

## D-001 — 2026-12-16 — Acceptée

**Déploiement QA statique, isolé et approuvé.**

- Academy QA et le Runner Python sont deux Workers Cloudflare en assets statiques uniquement, sans code Worker, stockage ni ressource payante.
- Le Runner reste sur une origine distincte, avec CSP stricte et messages validés ; Academy QA reste derrière Cloudflare Access.
- Le déploiement ne part que d'un tag `academy-qa/*`, dans l'environnement GitHub `academy-qa` avec approbation ; aucun déploiement depuis une branche ou une PR.
- `verify-qa.py` vérifie les manifestes, les origines, les CSP et l'égalité avec la base produit auditée `8841fca`, hors corrections QA listées dans `qa-fixes.json`.

**Conséquences :** Personal Alpha n'est pas concerné ; toute correction produit ultérieure doit être arbitrée par rapport à cette base auditée. Voir `DEPLOY-QA.md`.

## D-002 — 2026-12-17 — Acceptée

**Base de la mission de consolidation.**

- La branche locale `academy/consolidation` part de `academy/checkpoint-qa` au commit `ff1983778734e5f15f47d6b1136bc64016e2fa6d`.
- Aucune fusion vers `main`, Forge, Summit, Bedrock ou QA ; aucun push, déploiement ou changement Cloudflare pendant la mission.
- Le garde-fou `verify-qa.py` reste intact : une nouvelle version produit nécessitera plus tard un nouvel arbitrage de sa base auditée.

**Conséquences :** les corrections CP-002, CP-003 et CP-005 sont développées et testées localement sur la branche dédiée, puis soumises à revue indépendante.

## D-003 — 2026-12-17 — Acceptée

**Référentiels d'évaluation immuables pour les preuves Python.**

- Les référentiels d'évaluation Python (`academy/python/referentials.mjs`) sont figés par clé `exercice@version` : correspondance entre les tests/questions attendus et les compétences qu'ils prouvent.
- Une nouvelle tentative enregistre `evaluationRef` ; une tentative historique sans ce champ est résolue par son couple `exerciseId` + `version` si un référentiel figé existe. Une référence ou une compétence inconnue n'est ni créditée ni supprimée : elle est signalée séparément dans le passeport et les revues.
- Les référentiels historiques ne sont jamais modifiés. Toute évolution des tests ou objectifs d'un exercice incrémente sa version et ajoute une nouvelle entrée ; les anciennes preuves restent interprétées avec leur entrée d'origine.
- Un manifeste versionné (`python/referentials.manifest.json`) enregistre l'empreinte SHA-256 de chaque entrée ; le test et `tools/python-referentials-manifest.mjs` détectent modification, suppression ou entrée non enregistrée. C'est un garde-fou d'intégrité contre les accidents, pas une certification cryptographique des compétences.
- Les politiques `python@1` et `python@2` restent des lectures calculées des mêmes faits ; elles ne réécrivent ni les référentiels ni les tentatives.
- Le format de sauvegarde Python reste compatible : `evaluationRef` est un champ optionnel additif ; aucune migration de masse n'est nécessaire.

**Conséquences :** les tests qui modifient les objectifs ou ajoutent des tests à un exercice ne peuvent plus changer silencieusement le sens des preuves passées. Voir `QA.md` et `python/STORAGE.md`.

## D-004 — 2026-12-17 — Acceptée

**`month_to_date` le premier jour du mois (CP-005).**

- Pour `report_periods(today)`, `month_to_date` vaut `None` lorsque `today.day == 1` : aucun jour du mois courant n'est encore terminé.
- Les autres jours, la période va du 1er du mois à la veille, bornes incluses ; les autres périodes (`week`, `previous_week`, `rolling_28`) gardent leur contrat.
- L'exercice `py5.periods` passe en version 2 ; le référentiel `py5.periods@1` reste figé et les preuves v1 restent interprétées avec lui.

**Conséquences :** plus d'intervalle inversé le 1er du mois ; une nouvelle tentative v2 est évaluée avec ses nouveaux tests (premier jour, 1er janvier, année bissextile, bornes, changement d'année).

## D-005 — 2026-12-17 — Acceptée

**Résultats statistiques indéfinis explicites (CP-002).**

- Un relative lift calculé avec un taux de contrôle nul est indéfini : `None` en Python, seul contrat de relative lift exposé aujourd'hui. Il n'est jamais présenté comme 0 ; les générateurs JavaScript existants gardent un taux de contrôle strictement positif.
- Une variance groupée nulle rend le z-test non applicable : `z` et `p` valent `None`/`null` avec une raison explicite ; le test n'est jamais présenté comme non significatif. L'écart absolu et l'intervalle de Newcombe, mathématiquement définis, restent calculés ; le test exact de Fisher reste une méthode distincte.
- En Python, les échantillons invalides (non entiers, effectifs négatifs ou nuls, conversions hors bornes, valeurs non finies) lèvent `ValueError`.
- En JavaScript, les appelants de `twoPropZTest` vérifient explicitement `pValue !== null` avant toute comparaison numérique ; les générateurs Finance existants, à taux de contrôle strictement positif, restent inchangés.

**Conséquences :** `py4.ab-test` passe en version 2 avec un nouveau référentiel ; le modèle et les tests du projet 3 suivent le même contrat ; les résultats ordinaires restent inchangés aux tolérances prévues.
