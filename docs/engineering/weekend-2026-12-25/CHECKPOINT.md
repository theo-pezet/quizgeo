# CHECKPOINT

- **Mis à jour :** 2026-12-24, 18:10 UTC
- **En ligne :** QA9 (`d247bf7`, produit P9 `478d2dc`), 43/43 contrôles externes
- **Branche active :** `claude/weekend-after-qa9`, depuis `academy/checkpoint-qa` = `d247bf7`
- **Consigne de Théo (24 déc.) :** travailler au maximum dans le cloud, sans le solliciter (quota de l'abonnement largement disponible, aucun achat) ; il approuve tout lundi 28 et attend un récapitulatif du 24 au 27. Reprise automatique toutes les heures.

| Mission | État |
|---|---|
| Consolidation #57/#58, QA8, Module 4, QA9 | Terminées ; QA9 en ligne |
| Modules 2 et 3 : une page par exercice, textes simplifiés | [PR 61](https://github.com/theo-pezet/quizgeo/pull/61), branche `claude/weekend-after-qa9`. Fusionner quand la CI est verte (WebKit surtout) |
| Module 5, préchargement, accessibilité, accueil ATLAS | [PR 62](https://github.com/theo-pezet/quizgeo/pull/62), branche `claude/atlas-module-5` (contient la PR 61). Fusionner ensuite |
| Module 6 : qualité, sécurité et vitesse | Développé, branche `claude/atlas-module-6` (contient la PR 62). Fusionner après la PR 62 |
| Paquet QA10 | Après les fusions : un seul tag et une seule approbation lundi |
| Rapport final | Lundi 28 décembre |

**Règles pour la suite :** PR vers `academy/checkpoint-qa`, fusion quand la CI est verte. Aucun déploiement avant lundi : un seul tag et une seule approbation, donnés par Théo (la session ne peut pas créer de tag).

**NOT TESTED :** usage réel de QA9 en ligne, téléphone physique, apprenant.
