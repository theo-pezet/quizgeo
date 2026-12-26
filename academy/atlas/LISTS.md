# ATLAS Module 5 — Listes et données

Cinq activités, un projet, puis une seconde page à réparer (`list-restock` : aucune erreur, mais des résultats faux) (boutique Harbor & Pine : catalogue, recherche, tri, panier, stock limité). Suite du Module 4, dont il partage l'espace de travail, le correcteur et le stockage (`FORMS.md`).

| Fichier | Rôle |
|---|---|
| `lists-curriculum.mjs` | Exercices, modèles de référence, scénarios |
| `forms-page.mjs` | Briques de page et d'action communes aux Modules 4 et 5 |
| `forms-protocol.mjs` | Contrats `@1` et `@2` (copie identique côté Runner) |
| `lists.test.mjs`, `tests/browser/test_atlas_lists.py` | Tests |

## Contrat `atlas-js-forms@2`

- Choisi par le document seul (`contract`). Une page `@1` ne gagne rien : ni `createElement`, ni `append`, ni lecture de liste. Un test le vérifie.
- Ajouts : `document.createElement` (9 balises), `append`, `appendChild`, `replaceChildren`, `remove` ; un bloc de données JSON ; le texte des lignes (`items`) dans les lectures ; l'action `press` (« le bouton X de la ligne N »).
- `LIMITS` est inchangé. Limites propres à `@2` : 1 500 éléments créés, 600 écouteurs et 5 000 appels par action. Temps, mémoire, pile et taille de page restent ceux de `@1`.
- Un Runner plus ancien refuse le document (`invalid-document`) : la page le dit et n'enregistre rien.

## Menaces

| Risque | Réponse |
|---|---|
| Une balise créée exécute du code | Liste fermée de balises, sans lien, image, cadre, style ni script. Seul attribut posé : `type="button"` |
| Du texte devient du HTML | Pas de `innerHTML`. `append` d'un texte crée un nœud texte |
| Le bloc `<script type="application/json">` s'exécute | Type exact exigé, contenu relu par `JSON.parse`, un seul par page. Il n'est jamais dessiné ni renvoyé par le Runner |
| Croissance sans fin | Limites par action, puis validation finale de la page. Dépassement non rattrapable par `try/catch` |
| Longue session en direct | Au-delà de 1 000 éléments conservés, ceux sortis de la page depuis plus de 5 actions sont oubliés |
| Référence forgée (`data-ref`) | Motif strict, bouton présent dans la page uniquement, page `@2` uniquement |

## Correcteur et données

- Les tests remplacent les données : un nom écrit en dur échoue. Les cas limites (aucun produit, un seul, stock épuisé) sont testés à chaque fois.
- 30 programmes faux échouent au contrôle prévu sur cinq graines ; deux solutions écrites autrement réussissent.
- Les identifiants commencent par `atlas.forms-list-` : la page QA9 accepte déjà ce format et conserve ces enregistrements en cas de retour arrière, sans les compter.
- Politique `atlas-lists-durable@1` : même règle que le Module 4, panneau séparé dans le passeport.

## Limites

- Un vrai navigateur accepte un `<p>` dans un `<ul>` ; ici c'est une erreur expliquée.
- Dans un formulaire, un vrai bouton créé enverrait le formulaire. Ici il est toujours de type `button`.
- Pas de `querySelectorAll`, `dataset`, `className` ni `insertBefore`.
- Après un clic qui redessine la liste, le focus reste à la même position, pas sur le même produit.
