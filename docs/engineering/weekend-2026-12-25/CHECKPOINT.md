# CHECKPOINT

- **Mis à jour :** 2026-12-25, fin de matinée (UTC)
- **En ligne :** QA9 (`d247bf7`, produit P9 `478d2dc`), 43/43 contrôles externes
- **Prête à publier :** QA12, branche figée `academy/qa12-ready`, produit `c3ad398` (voir `RELEASES.md`). Elle remplace QA11 et QA10
- **Branches ouvertes :** `claude/friday-*` (branches de travail). PR 61 à 111 fusionnées, sauf la 82, remplacée par la 83
- **Avant lundi :** QA12 prête contient les PR 61 à 111. Refaire l’épingle et avancer `academy/qa12-ready` après chaque lot dont la CI est verte
- **Consigne de Théo (24 déc.) :** travailler au maximum dans le cloud, sans le solliciter (quota de l'abonnement largement disponible, aucun achat) ; il approuve tout lundi 28 et attend un récapitulatif du 24 au 27. Reprise automatique toutes les heures.
- **Rythme (Théo, 25 déc. matin) :** 6 % du quota hebdomadaire utilisés depuis jeudi 22 h ; il vise 100 % lundi à minuit (remise à zéro lundi 3 h, heure de Paris). Il faut environ trois fois plus de travail par heure : enchaîner les missions sans s'arrêter entre deux, préparer la suivante pendant la CI, choisir des chantiers plus grands. Le compteur n'est pas visible depuis la session : se recaler quand Théo donne un chiffre. La qualité et les limites du mandat passent avant le quota.
- **Chantiers :** stockage Finance, relecture critique, cas transversal, Module 10 (accessibilité) : faits. En cours : solidité dans des conditions réelles (D-068 à D-077 : clavier, vitesse, long historique, horloge, session expirée, parcours au hasard).

| Mission | État |
|---|---|
| Consolidation #57/#58, QA8, Module 4, QA9 | Terminées ; QA9 en ligne |
| Modules 2 et 3 (une page par exercice), Modules 5 et 6, paquet QA10 | Fusionnés (PR 61, 62, 63) |
| Parcours « Run Harbor & Pine » dans Missions | Fusionné (PR 64) |
| Pages longues, finitions téléphone, projet Python Harbor & Pine | Fusionnés (PR 65, 66, 67) |
| Projets Python, texte Finance, « Run a quarter », paquet QA11 | Fusionnés (PR 69 à 72) |
| Module 7, téléphone, premières leçons, aide aux erreurs, page Learn, passeport | Fusionnés (PR 73 à 80) |
| Module 8, exercices à refaire, historique HTML, page Backup, paquet QA12 | Fusionnés (PR 81) |
| Listes Finance, dates de sauvegarde, notes QA12 (hors QA12) | Fusionnés (PR 83) |
| Leçon d’abord (ATLAS), documentation près de la consigne (Python), CI allégée | Fusionnés (PR 84, 85) |
| Leçons ATLAS relues, `py6.export`, réponses négatives, questions sans biais, lecture Python | Fusionnés (PR 86 à 111) |
| Suite | PR 111 (Passeport long, deux appareils pleins) à fusionner quand sa CI est verte ; lire le parcours au hasard Firefox et WebKit (branche jetable `claude/walk-engines`) |
| Leçons ATLAS relues, `py6.export`, réponses négatives, questions sans biais, lecture Python | Fusionnés (PR 86 à 110) |
| Suite | PR 111 (Passeport long, deux appareils pleins) à fusionner quand sa CI est verte, puis `claude/friday-39` (D-078) |
| Parcours au hasard Firefox et WebKit | Téléphone : 5 parcours finis, environ 19 000 actions, aucun défaut (alertes : consignes qui emploient « undefined »). Ordinateur, dix jours plus tard : relancé |
| Rapport final | Lundi 28 décembre |

**Règles pour la suite :** PR vers `academy/checkpoint-qa`, fusion quand la CI est verte. Aucun déploiement avant lundi : un seul tag et une seule approbation, donnés par Théo (la session ne peut pas créer de tag).

**NOT TESTED :** usage réel de QA9 en ligne, téléphone physique, apprenant.
