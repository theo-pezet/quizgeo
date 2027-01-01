# Skilltrail — passation technique

État au 1er janvier 2027. À lire en premier par toute nouvelle session. Ce fichier donne l'état et les règles ; en cas d'écart, le dépôt et les consignes les plus récentes de Théo font foi. À mettre à jour après chaque étape importante.

## 1. Qui fait quoi

- **Théo** : propriétaire et chef produit. Décide du produit, du public, des dépenses et de chaque mise en ligne. Suit souvent depuis son téléphone.
- **Claude** : ingénieur en chef et développeur depuis le 30 décembre. ChatGPT ne fait plus partie de l'organisation.
- **OpenCode** : développeur, sur l'ordinateur de Théo. Reçoit des missions écrites, que Théo colle. Il écrit **et lance** ses tests ; Claude relit ensuite.
- Avec Théo : français, tutoiement, réponses courtes, sans jargon. Produit et contenus en anglais.
- Pas de date de lancement : la qualité avant la quantité.

## 2. Références

| Objet | Référence |
|---|---|
| En ligne (QA privée) : QA13.1, depuis le 30 décembre | `0fdd7ffe1e84135409d037b543372358bff9131b`, tête de `academy/checkpoint-qa`, tag `academy-qa/deploy-2026-12-30-qa13-1`, 43 contrôles externes sur 43 |
| Produit épinglé par QA13.1 | `e5a0f2f90c287aea0d4e878424bc2af9925cd383` |
| Retour arrière : QA13 | `f212475bdbf1cc5524bc4b7a26f6ad73b1480ea0`, tag `academy-qa/deploy-2026-12-29-qa13` |
| **QA13.2, préparée, pas fusionnée** | [PR 238](https://github.com/theo-pezet/quizgeo/pull/238), branche `academy/qa13-2-packaging`, produit `0c5627d002b8baf6a0a993d94e8ae0e985bf06f1` |
| **Lot suivant, hors QA13.2** | [PR 239](https://github.com/theo-pezet/quizgeo/pull/239), branche `academy/known-limits` (prendre la tête de la branche) |
| Résultat visible, seul (contenu dans la PR 238) | [PR 237](https://github.com/theo-pezet/quizgeo/pull/237), branche `academy/result-in-view` |

## 3. Prochaine action : QA13.2

1. PR 238 : tous les contrôles étaient verts le 31 décembre. Les relire avant la fusion.
2. Théo télécharge une sauvegarde, puis fusionne la PR 238. Elle contient la PR 237.
3. Avec son accord, créer le tag `academy-qa/deploy-AAAA-MM-JJ-qa13-2` sur le commit de fusion. Lui seul approuve le déploiement.

Contenu de QA13.2 :

- Le résultat vient à l'écran après « Run » (Python et ATLAS).
- Passeport : date de la dernière pratique, essai raté distinct de « jamais travaillé », liste « Work on these again » pour les trois labs.
- L'historique d'un exercice ATLAS ne se referme plus quand la page est redessinée.
- Essai mobile–Academy : la leçon `acq.roas-mer` nomme son unité mobile. Rien n'est synchronisé.

Limites connues, non bloquantes :

- Python sur ordinateur : après une erreur, il faut remonter pour modifier le code.
- Audit des premières minutes, point 5 : dans Practice, le champ de réponse est sous le bord de l'écran. À observer avec de vrais débutants avant de toucher à la mise en page.
- Corrigés dans la PR 239, pas dans QA13.2 (la liste complète est dans la PR). Les plus graves : un labo qui finissait de charger interrompait la réponse ou le code en cours de frappe (présent aussi en ligne) ; une réponse Finance tapée était perdue si la page se rechargeait ; après une restauration sur téléphone, le résultat restait hors de l'écran ; la sauvegarde complète restait bloquée quand l'ancienne copie Python avait disparu ; le témoin d'enregistrement restait sur « Loading… ».
- PR 239 : la CI de `1e902c14` est entièrement verte (46 sur 46). Un commit de test le suit : lire la CI de la tête avant la fusion. Clic perdu corrigé : dans le laboratoire JavaScript d'ATLAS, la fin d'une exécution redessinait la page pendant l'appui sur un bouton (même code en ligne et dans QA13.2). Une sauvegarde réussie ne redessine pas cette page, et Python n'est pas concerné. À surveiller : `test_dom_module3_assistance_stale_stop…` a échoué deux fois dans la CI sous WebKit le 31 décembre (base de données disparue), jamais ici en 40 passages. Cause non prouvée ; un nouvel échec dira aussi ce que la page affichait.
- Sous Windows, 5 tests Node Python (conseils d'erreur, SQL, stabilité) et 13 tests `git-real` échouent aussi sans ces changements. Ils passent dans la CI. Le test du paquet y est très lent : se fier à la CI.

## 4. Mettre en ligne

1. Paquet : une nouvelle branche épingle le nouveau produit dans `academy/tools/build-qa.py` et `verify-qa.py`, avec `fixes: []`. Lire `academy/DEPLOY-QA.md`.
2. PR vers `academy/checkpoint-qa`, tous les contrôles verts, puis fusion. Le commit à taguer **doit** être un ancêtre de cette branche, sinon le déploiement s'arrête.
3. Donner à Théo le lien de création de version, tag `academy-qa/deploy-AAAA-MM-JJ-nom`, puis le lien du workflow `academy-qa-deploy.yml`. **Lui seul** crée le tag et approuve.
4. Lire le journal : tous les contrôles externes doivent être bons. Ils ne vont pas derrière la connexion ; Théo vérifie sur son appareil.
5. Avant : lui demander de télécharger une sauvegarde.

## 5. Programme, dans l'ordre

1. QA13.1 : livrée le 30 décembre.
2. Premières minutes d'un débutant : le défaut principal est corrigé dans QA13.2. **Reste : trois vrais débutants, trouvés par Théo.**
3. Sauvegarde en ligne : plan écrit, `docs/engineering/PLAN-SAUVEGARDE-EN-LIGNE.md`. Aucune construction sans les décisions de Théo.
4. Lien mobile–Academy : l'essai ROAS est dans QA13.2. Décider ensuite de l'étendre ou de l'enlever. Le mobile est lu, jamais modifié.
5. Passeport : première version dans QA13.2.
6. Radar (théorie et pratique) et vidéos YouTube choisies : en dernier. Aucun crédit pour un visionnage.

Pas de nouvelle vague de contenu avant d'avoir observé des apprenants. Domaines prévus ensuite : SEO/GEO, Paid Acquisition, Marketing Strategy, AI Engineering, CMO Leadership.

## 6. Règles

- **Jamais sans accord de Théo :** mettre en ligne, dépenser ou activer un service payant (budget supplémentaire : 0 €), modifier le mobile, Personal Alpha, Cloudflare ou Access.
- Jamais : secret ou donnée personnelle dans le dépôt (il est public), force push, historique réécrit, test affaibli pour obtenir du vert, sauvegarde effacée ou écrasée, contournement d'une approbation.
- Le code de l'apprenant reste isolé (Pyodide, QuickJS-WASM). Un exercice publié ne change que par une nouvelle version.
- Un seul développeur à la fois sur un même lot. Une auto-relecture n'est pas un contrôle indépendant : le dire.
- Pousser le travail régulièrement : la machine cloud peut être effacée.

## 7. Travail autonome pendant l'absence de Théo

Accepté par Théo du 30 décembre 2026 au 2 janvier 2027 : Claude avance seul (code, tests, branches, PR). Sans lui : aucune fusion, aucun tag, aucun déploiement, aucune dépense, ni Cloudflare, ni mobile.

## 8. Questions ouvertes pour Théo

- Quel premier public viser ?
- La promesse affichée dans Learn, la présentation des montants en euros, le libellé « Partly available » : trois choix laissés en attente depuis le week-end du 25 décembre (voir `RECAP.md`).
- Progression enregistrée sur un serveur : trois décisions, à la fin de `PLAN-SAUVEGARDE-EN-LIGNE.md`.
- Essai ROAS : étendre « Seen on mobile » à d'autres leçons, ou l'enlever ?

## 9. Outils

- Plugins souhaités par Théo dans le cloud : Ponytail (coût et code plus court), Graphify (carte du code), éventuellement agent-skills. Ils s'ajoutent à son compte sur claude.ai/customize/plugins et se chargent au démarrage d'une session. Ceux de son ordinateur ne suivent pas.
- La session ne peut pas créer de tag ni supprimer de branche distante. Le GraphQL de GitHub est indisponible : utiliser `gh api repos/...`.

## 10. Où lire la suite

`academy/AGENTS.md`, `academy/QA.md`, `academy/BACKUP.md`, `academy/python/STORAGE.md`, `academy/atlas/STORAGE.md`, `academy/DEPLOY-QA.md` (sa mention « prepared, not deployed » pour QA13 est dépassée), et `docs/engineering/weekend-2026-12-25/` pour l'historique et les décisions.
