# ATLAS Module 10 — Une boutique utilisable par tous

Six activités, une réparation et un projet : contenus qui s'ouvrent, annonces, place du focus, flèches du clavier, menu sous un bouton (`menu`, D-169), dialogue. Une seconde page à réparer (`saved`, D-187) suit le projet, pour ne pas changer les numéros figés. Même espace de travail, correcteur et stockage que les Modules 4 à 9 (`FORMS.md`, `LISTS.md`).

| Fichier | Rôle |
|---|---|
| `access-curriculum.mjs` | Exercices, modèles de référence, scénarios |
| `forms-protocol.mjs` | Contrat `atlas-js-forms-access@1` (copie identique côté Runner) |
| `access.test.mjs`, `tests/browser/test_atlas_access.py` | Tests |

## Contrat `atlas-js-forms-access@1`

- Choisi par le document seul. Il contient tout `atlas-js-forms@2`. Les pages des Modules 4 à 9 ne gagnent rien : un test le vérifie (événement refusé, attributs refusés, mêmes lectures).
- **Attributs :** `hidden`, `tabindex` (`0` ou `-1`), `aria-controls`, `aria-expanded`, `aria-selected`, `aria-pressed` (boutons seulement, `true` ou `false`), rôles `dialog`, `tablist`, `tab`, `tabpanel`.
- **Code apprenant :** propriété `hidden`, `document.activeElement`, événement `keydown` avec `event.key`.
- **Gestes :** `key` avec sept touches (flèches, Home, End, Escape), plus Tab et Maj+Tab. Une touche part de l'élément qui a le focus et remonte vers ses parents. Sans focus, personne ne l'entend.
- **Focus :** un élément masqué, désactivé ou retiré le perd et ne peut pas le recevoir, comme dans un navigateur.
- **Lectures en plus :** `hidden`, `expanded`, `selected`, `pressed`, `tabindex`, `label`, `within` (nom du bouton qui a le focus dans l'élément).
- `LIMITS`, le moteur, les CSP et le stockage sont inchangés. Un Runner plus ancien refuse le document et rien n'est enregistré.

## Menaces

| Risque | Réponse |
|---|---|
| Le code apprenant lit ce que la personne tape | Seules sept touches nommées sont transmises. Une lettre, Entrée ou une combinaison avec Ctrl, Alt, Cmd ou Maj ne l'est jamais. L'aperçu n'écoute que ses propres éléments |
| Une page piège le clavier | Tab n'est jamais donné au code. `focus()` n'est suivi que si la personne est déjà dans l'aperçu |
| La page rend le reste d'Academy muet | `aria-modal` et `aria-hidden` sont refusés |
| Un attribut porte du code | Liste fermée. `onkeydown`, `style` et les autres sont refusés, dans la page comme dans `setAttribute` |
| Boucle entre focus et touches | Une touche ne déclenche qu'un envoi. Les limites de temps et d'appels s'appliquent à l'écouteur |
| Résultat forgé | Clés exactes, valeurs fermées, longueurs bornées ; un élément absent n'a aucune valeur |

## Ce que l'aperçu ajoute

Le focus y est montré comme le code l'a laissé : s'il est perdu, il est perdu aussi à l'écran. Un bouton créé de nouveau n'est pas confondu avec l'ancien. Un clic donne le focus au bouton, même dans Safari.

## Limites

- Aucun lecteur d'écran réel n'a été essayé. Les tests vérifient les états et le focus, pas ce qu'un lecteur prononce.
- Le dialogue est un `div role="dialog"`, sans blocage de la page derrière. La leçon le dit et renvoie vers `<dialog>` et `showModal()`.
- `document.addEventListener` n'est pas disponible : le message explique d'écouter l'élément qui contient les boutons.
- Entrée et Espace ne sont pas transmises : elles cliquent déjà le bouton.
