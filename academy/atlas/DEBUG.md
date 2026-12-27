# ATLAS Module 11 — Débogage : de la plainte à la cause

Huit activités et un projet. Les Modules 2, 4 et 5 font déjà réparer une page dont les bugs se voient. Ici, on part de ce que dit un client et on apprend des méthodes.

| Exercice | Méthode | Bug de départ |
|---|---|---|
| `forms-debug-guilty` | Couper en deux, compter ses essais | Un export s'arrête à cause d'une commande sur cent |
| `forms-debug-trace` | Comparer pas à pas, chercher la cause commune | Le stock du soir est faux |
| `forms-debug-shared` | Trouver qui modifie les données | `const copie = liste`, `sort`, prix modifié dans l'objet |
| `forms-debug-twice` | Compter les fonctions qui répondent | `addEventListener` dans la fonction de dessin |
| `forms-debug-cases` | Chercher ce que certains clients ont de différent, réparer sans casser | Majuscules, `null`, ancienne réponse |
| `forms-debug-version` | Garder deux limites, comme `git bisect` | Une version sur cent a cassé le prix, et toutes les suivantes sont fausses |
| `forms-debug-payments` | Vérifier aussi les lignes justes avant d'accuser | Un point commun qui n'est pas la cause |
| `forms-debug-members` | Choisir soi-même la méthode | Trois plaintes : zéro pris pour « rien », bouton attaché deux fois, prix modifié dans l'objet partagé |
| `forms-debug-monday` | Quatre plaintes et un bug que personne n'a signalé | Page sans aucun message d'erreur |
| `forms-debug-stock` | Deux plaintes, une cause ; puis le bug que personne n'a signalé | Textes pris pour des nombres, zéro ignoré, position d'une liste triée, message jamais effacé (D-294) |

Même contrat de page (`atlas-js-forms@2`), Runner, correcteur et stockage que le Module 5 : rien de nouveau côté sécurité. Politique `atlas-debug-durable@1`.

## Choix

- Chaque plainte a son contrôle. Réparer un bug fait passer son contrôle et lui seul : un test le vérifie pour le projet. Le bug non signalé n'apparaît que dans le sien.
- Dans `guilty`, le code de la boutique est visible, mais sa règle est un calcul : il faut essayer. Le nombre d'essais permis est le double du strict nécessaire, plus deux.
- 53 programmes faux échouent au contrôle prévu, sur cinq graines. Dix-huit solutions écrites autrement : seize passent, deux utilisent une écriture hors du langage du cours et reçoivent un conseil.

- Les trois dernières activités (D-166) donnent un deuxième exercice à cinq compétences. Le projet reste le neuvième.

## Limites

- Un programme qui recopie le calcul de l'export trouve la commande sans méthode. Le passeport est un carnet personnel, pas un certificat.
- Les outils du navigateur (points d'arrêt, réseau) ne peuvent pas être pratiqués ici. Le module travaille avec `console.log` et la page.
- Aucun apprenant réel n'a essayé ce module.
