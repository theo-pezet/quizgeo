# ATLAS Module 2B — Listes et objets, pas à pas

Huit activités et un projet, entre les Modules 2 et 3. Le Module 2 présente tableaux, objets et boucles dans une seule activité, alors que tous les modules à partir du 5 en dépendent.

| Exercice | Idée | Erreurs visées |
|---|---|---|
| `forms-steps-place` | Prendre par la place, `length`, liste vide | Partir de 1, dépasser d'une place |
| `forms-steps-object` | Lire et modifier une propriété | Changer une copie du nombre, stock négatif |
| `forms-steps-loop` | Compter, garder le meilleur | `return` dans la boucle, garder le dernier |
| `forms-steps-find` | Trouver, ou `null` | Abandonner au premier, `=` au lieu de `===` |
| `forms-steps-build` | Construire avec `push` | Modifier la liste reçue |
| `forms-steps-functions` | `filter` et `map` | Oublier le `return` intérieur |
| `forms-steps-days` | Place calculée : la veille, le jour n | Compter les jours depuis 0, prendre 0 pour « rien » |
| `forms-steps-parcels` | Écrire une fonction qui reçoit une fonction | Poser toujours la même question, limite écrite en dur |
| `forms-steps-evening` | Projet : listes dans des objets | Ne plus compter la quantité, égalités |

L'apprenant écrit seulement des fonctions. Le code de la boutique (`harness`), visible, les appelle et écrit leur résultat dans la page. Aucune notion de DOM n'est donc nécessaire. Même contrat de page (`atlas-js-forms@2`), Runner, correcteur et stockage que le Module 5. Politique `atlas-steps-durable@1`.

## Choix

- **Numéro 2B.** Les numéros des autres modules figurent dans des travaux enregistrés, des sauvegardes et des documents : ils ne bougent pas. `inModuleOrder` donne la place à l'écran.
- Un `return` oublié fait échouer le code de la boutique, pas celui de l'apprenant : le message le dit et ne propose plus une ligne qui n'existe pas dans son code.
- 53 programmes faux échouent au contrôle prévu et 18 solutions écrites autrement passent, sur cinq graines.

## Limites

- Aucun apprenant réel n'a essayé ce module.
- `reduce`, `sort` et les objets utilisés comme compteurs restent pour plus tard.
