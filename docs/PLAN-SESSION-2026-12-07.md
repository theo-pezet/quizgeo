# Plan de la session du 7 décembre 2026

État au 6 décembre : la 1.7.24 est publiée (priorités 1, 2 et 3 de l'audit
qualité). Une seule version à la fin de la session, comme convenu.

## 0. Signalements (si Théo en a envoyé)

Les rapports indiquent maintenant la forme affichée (variante n, « check »,
« typed »). Les corriger en premier.

## 1. Nouveau chapitre Python : les erreurs (demande de Théo)

But : un chapitre qui réunit tous les types d'erreurs, que Théo ne connaît
pas encore. Aujourd'hui, ils sont éparpillés dans une quinzaine d'unités
(comptage du 6 décembre, dans les exercices Python) :

| Erreur | Mentions | Où |
|---|---|---|
| TypeError | 82 | py-2, py-3, py-4, py-5, py-10, py-12… |
| ValueError | 44 | py-2, py-7, py-8, py-13, py-concepts-1… |
| KeyError | 33 | py-4, py-7, py-10, py-11, py-12… |
| SyntaxError | 25 | py-3, py-4, py-concepts-1, py-concepts-2… |
| NameError | 19 | py-4, py-7, py-oop-1, py-outils-1… |
| IndexError | 18 | py-4, py-7, py-start-4, py-regex-1 |
| ZeroDivisionError | 12 | py-audit-1, py-pratiques-1, py-test-1 |
| AttributeError | 9 | py-4, py-concepts-2, py-oop-1 |
| FileNotFoundError, PermissionError, FileExistsError | 10 | py-13, py-pratiques-1 |
| IndentationError | 3 | py-3, py-start-3, py-concepts-1 |
| ModuleNotFoundError | 3 | py-concepts-2 |
| UnboundLocalError | 2 | py-3 |
| AssertionError, RuntimeError | 7 | py-pratiques-1, py-7 |
| HTTPError, ConnectionError (requests) | 17 | py-12, py-http-1 |
| try / except / finally / raise | 81 | py-7, py-12, py-13, py-advanced-1… |

Plan proposé (à valider avec Théo avant d'écrire, comme 20 exemples) :

1. **Le plan du chapitre** : 3 ou 4 unités, de la plus simple à la plus avancée.
   - Lire un message d'erreur (traceback : dernière ligne = type + message,
     remonter à la ligne en cause).
   - Erreurs avant l'exécution : SyntaxError, IndentationError.
   - Les erreurs les plus courantes : NameError, TypeError, ValueError,
     IndexError, KeyError, AttributeError, ZeroDivisionError.
   - Fichiers, modules et réseau : FileNotFoundError, PermissionError,
     ModuleNotFoundError, erreurs de requests.
   - Gérer les erreurs : try / except / else / finally, raise, erreurs
     personnalisées, la hiérarchie (Exception, LookupError…).
2. **Rassembler** : les cartes et questions existantes sur ces erreurs sont
   rattachées au nouveau chapitre (ou dupliquées si elles servent aussi leur
   unité d'origine). Décider avec Théo : déplacer ou copier.
3. **Compléter** : une carte par type d'erreur (définition, exemple de code
   qui la provoque, comment la corriger), puis des exercices « quelle erreur
   affiche ce code ? », « corrige la ligne », « quel except attrape ça ? ».
4. **Valider 20 exemples avec Théo**, puis écrire le reste. Chaque variante a
   son explication (le test variant-explains l'impose).

## 2. Suite de l'audit (si le temps le permet)

- Priorité 4 : explications des 1 782 variantes qui héritent encore, sujet
  par sujet (`python3 tools/audit_variants.py --list`).
- Priorité 7 : EAS Update. La dépendance doit passer par le workflow
  « Ajout de dépendances (temporaire) », car l'espace de travail n'a pas
  accès à npm. À tester sur le téléphone avant de compter dessus.

## 3. Fin de session

Une seule version (1.7.25), avec la liste de ce qui a changé.
