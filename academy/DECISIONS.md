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
