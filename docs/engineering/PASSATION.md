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
| En ligne (QA privée) : QA13.3, depuis le 1er janvier (soir) | `d047b7758613e66748b0331cd7e58f25c3d1184f`, tête de `academy/checkpoint-qa`, tag `academy-qa/deploy-2027-01-01-qa13-3`, 43 contrôles externes sur 43 |
| Produit épinglé par QA13.3 | `8031f2eeb15154c0c5efd050f90c2887235afea1` ([PR 239](https://github.com/theo-pezet/quizgeo/pull/239), livrée par la [PR 240](https://github.com/theo-pezet/quizgeo/pull/240)) |
| Retour arrière : QA13.2 | `77a321bcf456a1c958d10b328a8b9ad1dc254003`, tag `academy-qa/deploy-2027-01-01-qa13-2` |
| **Lot suivant** | [PR 241](https://github.com/theo-pezet/quizgeo/pull/241), branche `academy/solidity-1`, posée sur la PR 239 |

## 3. Prochaine action

**Programme du week-end (jusqu'au dimanche 3 janvier, minuit).** Théo valide et met en ligne lundi 4. Chaque lot est un vrai lot vérifié, pas un numéro.

| Lot | Contenu | État |
|---|---|---|
| QA13.4 | [PR 241](https://github.com/theo-pezet/quizgeo/pull/241), paquet [PR 242](https://github.com/theo-pezet/quizgeo/pull/242) | prêt, CI verte |
| QA14 | Accessibilité et finitions : [PR 243](https://github.com/theo-pezet/quizgeo/pull/243) (46 sur 46), paquet [PR 245](https://github.com/theo-pezet/quizgeo/pull/245) | prêt, CI verte (48 sur 48) |
| QA15 | Usage long : [PR 244](https://github.com/theo-pezet/quizgeo/pull/244), paquet [PR 246](https://github.com/theo-pezet/quizgeo/pull/246) | prêt, mais un test WebKit instable (voir plus bas) |
| QA16 | Suite des audits : [PR 247](https://github.com/theo-pezet/quizgeo/pull/247), branche `academy/qa16-audits`. Pas de paquet avant la fin du lot | en cours |

**Lundi, le plus simple :** fusionner seulement la PR 246 (elle contient QA13.4, QA14 et QA15), un tag, une mise en ligne. Fermer puis rouvrir les onglets Safari déjà ouverts.

QA15 devait vérifier la justesse des exercices. L'audit n'a rien trouvé de bloquant (45 600 tirages calculés, 524 réécritures de 205 solutions Python), le lot est donc devenu « usage long » :

- labo qui s'ouvre après une mise à jour, même dans un onglet Safari resté ouvert (`lazy-import.mjs`) ;
- sauvegarde complète possible après des mois de Python (`pythonWithinLimit` : les plus vieilles versions restent sur l'appareil, l'écran le dit ; rien n'est effacé) ;
- Today et passeport utilisables avec des milliers de résultats.

Contrôlé sans défaut : agrandissement à 400 %, texte à 200 %, contrastes forcés, annonces, réseau coupé, imports Python abîmés ou piégés, travail de la version en ligne ouvert par la nouvelle puis retour (Chromium et WebKit), limites de Finance et d'ATLAS (elles raccourcissent déjà leur historique).

À décider, non changé : trois fautes d'accord dans des corrigés calculés (« 1 people » `bud.cost-forecast`, « 1 weeks » `exec.flow-time`, « 1 hours » `exec.incident-cost`) ; plus de 5 Mo de Python écrits en moins de 30 jours : sauvegarde complète toujours refusée.

Suite du week-end : lire la CI (`ci.sh` dans les outils, avec les SHA), corriger les vrais échecs, puis continuer QA16 sur `academy/qa16-audits`. Un contrôle « test » en échec avec « browser: cancelled » n'est pas un échec : un envoi plus récent a annulé le précédent. Ne plus rien ajouter à QA15, sauf échec de la CI : le paquet épingle sa tête. `repin.py` (outils) fait l'épinglage ; dossiers des paquets : `qa14pkg` et `qa15pkg` dans les outils. Déjà audité : balises piégées à l'import, horloge fausse, compte très rempli (Firefox, WebKit). Les pistes notées le 1er janvier (projets Python, zip, formulaires et JavaScript d'ATLAS, réserve de Finance pleine) ont été regardées dans la nuit du 1er au 2 : voir ci-dessous.

**QA16, fait dans la nuit du 1er au 2 janvier :**

- projet Python exporté en .zip : deux points de suite dans un nom (`week..1.csv`) ou un chemin long faisaient échouer l'export sans message ; un projet de 30 fichiers ne pouvait pas être réimporté ; le fichier d'entrée choisi était oublié ;
- « Run » sur un code inchangé gardait une copie entière à chaque fois : les vieilles versions disparaissaient (30 par fichier, 40 par exercice) et un gros CSV rendait la sauvegarde impossible. Il reste une seule version, à la date du dernier passage ;
- les vieilles versions d'un fichier supprimé d'un projet ne bloquent plus la sauvegarde complète ;
- formulaires d'ATLAS : chaque enregistrement recorrigeait tout l'historique (0,6 s avec 1 150 essais sur cet ordinateur, 0,05 s maintenant).

Contrôlé sans défaut : historique JavaScript d'ATLAS rempli, réserve de Finance pleine (Chromium et WebKit : l'erreur est affichée et l'export contient le dernier essai), règles de noms entre projets et lanceur Python.

**Test WebKit instable, cause non trouvée.** `test_global_v2_partial_failures_per_engine_recover_after_reload` a échoué une fois dans la PR 244 et une fois dans la PR 246 : la page Backup ne s'est pas ouverte en 20 s. Les mêmes commits (`b827d483`, `f57510b7`) sont verts dans leur autre passage de CI. Pas reproduit ici : 110 séries de rechargements rapides, 16 séries avec données, 2 passages du test. Depuis QA16, un nouvel échec dira ce que la page affichait. Les PR 244 et 246 restent donc rouges : rien n'a été relancé. Lundi, relancer le contrôle en échec de la PR 246 avant de la fusionner ; s'il échoue encore, chercher la cause d'abord.

**2 janvier, 10 h, tâche planifiée (arrêtée : la session principale avait repris le verrou).**

- Échec réel de la CI sur `3518df34` (`test_review_snt_ws_001…`) : relancer un code inchangé réécrivait une version déjà gardée. Corrigé et poussé, `387278a3` : rien n'est ajouté ni réécrit. CI de ce commit pas encore lue. `academy/qa16-backup-way-out` part d'avant ce commit : le reprendre.
- Test WebKit : la page Backup affichait « Importing a module script failed ». Séries de 8 passages en CI (run 53276057978) : serveur de test actuel, 1 lot en échec sur 4 ; file d'attente agrandie, 1 sur 4 ; connexions gardées ouvertes (`protocol_version = "HTTP/1.1"`), 0 sur 4. Indice en faveur du serveur de test, pas une preuve (1 sur 4 est trop rare) : à répéter avant de changer `conftest.py`.
- Défaut réel, présent en ligne : si une **dépendance** de Backup ou de Search échoue une fois (essai : `atlas/css.mjs`, `python/content/module0.mjs`), « Try again » échoue toujours, jusqu'au rechargement. `6b981659` ne couvre que `global-backup.mjs` lui-même. Proposition sur `academy/qa16-reload-offer` (sans PR) : après une seconde tentative ratée, « Reload the page », avec la liste du travail non enregistré. Chromium 5 sur 5 ; WebKit non vérifié.
- Même branche : Today et Reviews ne se redessinent qu'après une heure d'absence. `fb4b64db` le fait à chaque retour sur l'onglet : choisir l'un des deux.

Autre échec corrigé (test seulement) : `test_a_laboratory_opens_after_an_update` lisait la page pendant son rechargement.

Pistes restantes : gros fichiers supprimés récents (toujours comptés dans la sauvegarde complète) ; fichier de projet très accentué proche de 2 Mo (la limite du zip compte des octets, celle du projet des caractères).

Un paquet par lot, chacun posé sur le précédent. Une seule session à la fois : verrou `git rev-parse --git-path skilltrail-autonomie.lock` dans le dossier `academy-result-in-view`. Une tâche planifiée relance le travail chaque heure quand l'ordinateur est allumé.

**Outils de test sur l'ordinateur de Théo.** Le dossier temporaire a été vidé en partie le 1er janvier à 21 h (cause non trouvée). Les outils sont maintenant dans `C:/Users/fico0/Documents/Projet par défaut/academy-test-tools` (ne pas utiliser l'ancien dossier `Temp`). Depuis `academy/tests/browser` : `bash "$T/t.sh" chromium|webkit|firefox fichier…` (`LIMIT=290` pour une suite longue). Une ou deux suites à la fois, quelques fichiers chacune : un délai dépassé coupe la suite sans rien afficher.

### La PR 241 en détail

1. QA13.3 est en ligne. Théo vérifie sur son appareil (les contrôles externes ne passent pas la connexion). Elle corrige des frappes et des clics perdus.
2. Ensuite, la PR 241 (CI verte, 46 sur 46), empaquetée en QA13.4 par la PR 242. Contenu :
   - base de données du navigateur coupée : rouverte une fois, le travail est réécrit (Python, ATLAS) ; plus de fausse alerte « changed in another tab » pendant la frappe ;
   - sur ordinateur, le résultat est sous le code et un bouton mène à la ligne de l'erreur ;
   - le chargement de pandas et le redémarrage de Python ne comptent plus dans le temps de l'apprenant ;
   - lecteur d'écran : les cases d'un tableur disent leur valeur, les curseurs leur nom.
   - import d'un travail Python ou d'un projet : « Imported » n'est dit qu'une fois l'enregistrement confirmé (perte possible, présente en ligne) ;
   - page traduite par le navigateur : code, sorties et tableurs laissés tels quels ;
   - bibliothèque : la recherche et la formule ouverte ne disparaissent plus quand Python finit de charger.
   - Le Runner Python change : cache `…-v6`, noté dans `DEPLOY-QA.md`.
3. Contrôles faits le 1er janvier sans défaut à corriger : verrou entre onglets, retour arrière du navigateur, place du clavier après une action, première ouverture (environ 1,1 Mo compressé, près de 6 s à 1,6 Mbit/s), stockage qui refuse tout (aucun écran ne prétend avoir enregistré), écritures trop récentes pour iOS 15.

Contenu de QA13.2 (toujours présent) :

- Le résultat vient à l'écran après « Run » (Python et ATLAS).
- Passeport : date de la dernière pratique, essai raté distinct de « jamais travaillé », liste « Work on these again » pour les trois labs.
- L'historique d'un exercice ATLAS ne se referme plus quand la page est redessinée.
- Essai mobile–Academy : la leçon `acq.roas-mer` nomme son unité mobile. Rien n'est synchronisé.

Limites connues, non bloquantes :

- Python sur ordinateur : après une erreur, il faut remonter pour modifier le code (corrigé dans la PR 241).
- Audit des premières minutes, point 5 : dans Practice, le champ de réponse est sous le bord de l'écran. À observer avec de vrais débutants avant de toucher à la mise en page.
- Corrigés dans QA13.3 (PR 239) (la liste complète est dans la PR). Les plus graves : un labo qui finissait de charger interrompait la réponse ou le code en cours de frappe (présent aussi en ligne) ; une réponse Finance tapée était perdue si la page se rechargeait ; après une restauration sur téléphone, le résultat restait hors de l'écran ; la sauvegarde complète restait bloquée quand l'ancienne copie Python avait disparu ; le témoin d'enregistrement restait sur « Loading… ».
- PR 239 : la CI de la tête `8031f2ee` est entièrement verte (46 sur 46). Clic perdu corrigé : dans le laboratoire JavaScript d'ATLAS, la fin d'une exécution redessinait la page pendant l'appui sur un bouton (même code en ligne et dans QA13.2). Une sauvegarde réussie ne redessine pas cette page, et Python n'est pas concerné. À surveiller : `test_dom_module3_assistance_stale_stop…` a échoué deux fois dans la CI sous WebKit le 31 décembre (base de données disparue), jamais ici en 40 passages. Cause non prouvée ; un nouvel échec dira aussi ce que la page affichait.
- Sous Windows, 5 tests Node Python (conseils d'erreur, SQL, stabilité) et 13 tests `git-real` échouent aussi sans ces changements. Ils passent dans la CI. Le test du paquet y est très lent : se fier à la CI.

## 4. Mettre en ligne

1. Paquet : une nouvelle branche épingle le nouveau produit dans `academy/tools/build-qa.py` et `verify-qa.py`, avec `fixes: []`. Lire `academy/DEPLOY-QA.md`.
2. PR vers `academy/checkpoint-qa`, tous les contrôles verts, puis fusion. Le commit à taguer **doit** être un ancêtre de cette branche, sinon le déploiement s'arrête.
3. Donner à Théo le lien de création de version, tag `academy-qa/deploy-AAAA-MM-JJ-nom`, puis le lien du workflow `academy-qa-deploy.yml`. Claude peut aussi pousser le tag, seulement sur un oui explicite. **Théo seul** approuve.
4. Lire le journal : tous les contrôles externes doivent être bons. Ils ne vont pas derrière la connexion ; Théo vérifie sur son appareil.
5. Avant : lui demander de télécharger une sauvegarde.

## 5. Programme, dans l'ordre

1. QA13.1 livrée le 30 décembre, QA13.2 et QA13.3 le 1er janvier.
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

En cours du vendredi 1er au dimanche 3 janvier 2027 : Théo demande un travail continu, sans question, quand l'ordinateur est allumé. Mêmes limites que du 30 décembre au 1er janvier : Claude avançait seul (code, tests, branches, PR), sans fusion, tag, déploiement ni dépense, et sans toucher à Cloudflare ni au mobile.

## 8. Questions ouvertes pour Théo

- Quel premier public viser ?
- La promesse affichée dans Learn, la présentation des montants en euros, le libellé « Partly available » : trois choix laissés en attente depuis le week-end du 25 décembre (voir `RECAP.md`).
- Progression enregistrée sur un serveur : trois décisions, à la fin de `PLAN-SAUVEGARDE-EN-LIGNE.md`.
- Essai ROAS : étendre « Seen on mobile » à d'autres leçons, ou l'enlever ?

## 9. Outils

- Plugins souhaités par Théo dans le cloud : Ponytail (coût et code plus court), Graphify (carte du code), éventuellement agent-skills. Ils s'ajoutent à son compte sur claude.ai/customize/plugins et se chargent au démarrage d'une session. Ceux de son ordinateur ne suivent pas.
- Sur l'ordinateur de Théo, la session peut pousser un tag (fait pour QA13.2) ; une session cloud ne le pouvait pas. Ne pas supprimer de branche distante sans accord. Le GraphQL de GitHub est indisponible : utiliser `gh api repos/...`.

## 10. Où lire la suite

`academy/AGENTS.md`, `academy/QA.md`, `academy/BACKUP.md`, `academy/python/STORAGE.md`, `academy/atlas/STORAGE.md`, `academy/DEPLOY-QA.md` (sa mention « prepared, not deployed » pour QA13 est dépassée), et `docs/engineering/weekend-2026-12-25/` pour l'historique et les décisions.
