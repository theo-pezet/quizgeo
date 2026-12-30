# Skilltrail — passation technique

État au 30 décembre 2026. À lire en premier par toute nouvelle session. Ce fichier donne l'état et les règles ; en cas d'écart, le dépôt et les consignes les plus récentes de Théo font foi. À mettre à jour après chaque étape importante.

## 1. Qui fait quoi

- **Théo** : propriétaire et chef produit. Décide du produit, du public, des dépenses et de chaque mise en ligne. Suit souvent depuis son téléphone.
- **Claude** : ingénieur en chef et développeur depuis le 30 décembre. ChatGPT ne fait plus partie de l'organisation.
- **OpenCode** : développeur, sur l'ordinateur de Théo. Reçoit des missions écrites, que Théo colle. Il écrit **et lance** ses tests ; Claude relit ensuite.
- Avec Théo : français, tutoiement, réponses courtes, sans jargon. Produit et contenus en anglais.
- Pas de date de lancement : la qualité avant la quantité.

## 2. Références

| Objet | Référence |
|---|---|
| En ligne (QA privée) : QA13 | `f212475bdbf1cc5524bc4b7a26f6ad73b1480ea0`, aussi la tête de `academy/checkpoint-qa` au 30 décembre |
| Produit épinglé par QA13 | `2e028c37c2c6caad61d943e3ea38b29be6f95bfa` |
| Retour arrière historique : QA12 finale | `9c8712bebd2b0b10d6e916447c031af67fb2a813` |
| QA13.1, avant les deux derniers lots | `c6ad9da37413d1ed38c47552374f43d541667f64` |
| QA13.1, provenance (LIVE-005) | `5118ae5f831b2e158b24bb94971fe8c470eabfec` |
| **QA13.1, candidat à relire (LIVE-006)** | `e5a0f2f90c287aea0d4e878424bc2af9925cd383`, branche `academy/qa13-python-storage-provenance-fix-01`, CI 20/20 |
| Mobile (`main`) | `49feebd64c5d05c6631214e4619bb0eb91815af4` |

## 3. Prochaine action : relire QA13.1

Comparer `f212475b` à `e5a0f2f9`, **en entier**. Vérifier d'abord que la branche n'a pas avancé et demander à Théo le rapport d'OpenCode.

Déjà vérifié par Claude (Node, IndexedDB simulé) :

- QA13 en ligne : le travail Python fait pendant une panne d'IndexedDB n'est plus visible au retour, alors que la page affiche « Saved on this device ». Il reste dans `localStorage`. Code d'origine : `python/idb.mjs`, écrit par Claude en décembre.
- `c6ad9da3` : récupère ce travail, mais fusionne une copie modifiée (cas A et B) et peut bloquer la sauvegarde complète sans sortie.
- `5118ae5f` : A et B corrigés ; 39 tests de stockage passent. **Régression** : sur un navigateur sans IndexedDB, une copie QA13 en format 2 sans marqueur devient non modifiable. Une coupure entre le marqueur et le texte crée un faux conflit.
- CI de `5118ae5f` : une erreur Playwright à la fermeture (`Browser.close: Response has been disposed`), 431 tests réussis dans ce job.

`e5a0f2f9` est censé corriger la régression et le faux conflit, et ajouter les boutons « Add this work », « Keep it aside » et « Continue with this copy ». **Son code n'a pas encore été relu.** À contrôler :

1. Navigateur sans IndexedDB, travail QA13 : l'enregistrement marche, sur plusieurs ouvertures.
2. Coupure entre marqueur et texte, y compris à la première écriture.
3. Cas A, B et témoin ; profil QA13 après une panne, avec et sans historique de migration.
4. Après chaque bouton : la sauvegarde complète redevient possible et le reste après rechargement ; rien n'est effacé ; la question revient si la copie change encore.
5. Double clic, onglet en lecture seule, disque plein, échec pendant « Add this work ».
6. LIVE-001 et 002 : résumé et éditeur Python, délai de démarrage du moteur JavaScript. Le Runner JavaScript change depuis QA13 (3 fichiers).
7. Lancer la suite de tests, pas seulement ceux du lot.

**Une version n'est bloquée que pour :** perte de données, fausse réussite, sécurité, ou parcours principal cassé. Le reste va dans une liste.

## 4. Mettre en ligne

1. Paquet : une nouvelle branche épingle le nouveau produit dans `academy/tools/build-qa.py` et `verify-qa.py`, avec `fixes: []`. Lire `academy/DEPLOY-QA.md`.
2. PR vers `academy/checkpoint-qa`, tous les contrôles verts, puis fusion. Le commit à taguer **doit** être un ancêtre de cette branche, sinon le déploiement s'arrête.
3. Donner à Théo le lien de création de version, tag `academy-qa/deploy-AAAA-MM-JJ-nom`, puis le lien du workflow `academy-qa-deploy.yml`. **Lui seul** crée le tag et approuve.
4. Lire le journal : tous les contrôles externes doivent être bons. Ils ne vont pas derrière la connexion ; Théo vérifie sur son appareil.
5. Avant : lui demander de télécharger une sauvegarde.

## 5. Programme, dans l'ordre

1. Finir et livrer QA13.1.
2. Premières minutes d'un débutant (« Your first page », « Your first line ») : refaire les parcours sur ordinateur et en taille téléphone, corriger ce qui bloque. Puis trois vrais débutants, trouvés par Théo.
3. Sauvegarde en ligne : un plan écrit à 0 €, avec les choix à faire. Aucune construction sans accord. Point de départ : `docs/engineering/weekend-2026-12-25/PROPOSITION-PROGRESSION-SERVEUR.md`.
4. Lien mobile–Academy : un essai sur une seule compétence, le ROAS. Le mobile est lu, jamais modifié.
5. Passeport : preuves datées, « non évalué » différent de « mauvais », puis une liste « à retravailler maintenant ».
6. Radar (théorie et pratique) et vidéos YouTube choisies : en dernier. Aucun crédit pour un visionnage.

Pas de nouvelle vague de contenu avant d'avoir observé des apprenants. Domaines prévus ensuite : SEO/GEO, Paid Acquisition, Marketing Strategy, AI Engineering, CMO Leadership.

## 6. Règles

- **Jamais sans accord de Théo :** mettre en ligne, dépenser ou activer un service payant (budget supplémentaire : 0 €), modifier le mobile, Personal Alpha, Cloudflare ou Access.
- Jamais : secret ou donnée personnelle dans le dépôt (il est public), force push, historique réécrit, test affaibli pour obtenir du vert, sauvegarde effacée ou écrasée, contournement d'une approbation.
- Le code de l'apprenant reste isolé (Pyodide, QuickJS-WASM). Un exercice publié ne change que par une nouvelle version.
- Un seul développeur à la fois sur un même lot. Une auto-relecture n'est pas un contrôle indépendant : le dire.
- Pousser le travail régulièrement : la machine cloud peut être effacée.

## 7. Travail autonome pendant l'absence de Théo — proposé, pas encore accepté

Cadre proposé : Claude développe, teste et fusionne dans `academy/checkpoint-qa` quand tout est vert ; aucun déploiement ; un point court par jour ; un réveil horaire, supprimé au retour. **Demander à Théo son accord et ses dates avant de commencer.** OpenCode ne travaille pas sur Academy pendant ce temps.

## 8. Questions ouvertes pour Théo

- Quel premier public viser ?
- La promesse affichée dans Learn, la présentation des montants en euros, le libellé « Partly available » : trois choix laissés en attente depuis le week-end du 25 décembre (voir `RECAP.md`).
- Progression enregistrée sur un serveur : oui ou non, et sous quelles conditions ?

## 9. Outils

- Plugins souhaités par Théo dans le cloud : Ponytail (coût et code plus court), Graphify (carte du code), éventuellement agent-skills. Ils s'ajoutent à son compte sur claude.ai/customize/plugins et se chargent au démarrage d'une session. Ceux de son ordinateur ne suivent pas.
- La session ne peut pas créer de tag ni supprimer de branche distante. Le GraphQL de GitHub est indisponible : utiliser `gh api repos/...`.

## 10. Où lire la suite

`academy/AGENTS.md`, `academy/QA.md`, `academy/BACKUP.md`, `academy/python/STORAGE.md`, `academy/atlas/STORAGE.md`, `academy/DEPLOY-QA.md` (sa mention « prepared, not deployed » pour QA13 est dépassée), et `docs/engineering/weekend-2026-12-25/` pour l'historique et les décisions.
