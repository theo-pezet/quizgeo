# ATLAS Module 1B — Images, tableaux et formulaires

Sept activités, un projet, puis une activité sur les résultats de recherche une seconde page à réparer et un guide mal annoncé, entre les Modules 1 et 2. Aucune leçon d'ATLAS ne parlait d'images, de tableaux, d'étiquettes de formulaire ni des états `:hover` et `:focus`, alors que toute boutique en a besoin.

| Exercice | Idée |
|---|---|
| `forms-page-pictures` | `alt` utile, `alt` vide, place réservée |
| `forms-page-fit` | `max-width`, `object-fit`, `aspect-ratio`, `figure` |
| `forms-page-table` | `caption`, `th`, `scope`, chiffres à droite, défilement |
| `forms-page-fields` | `label`, `type`, `name`, `autocomplete`, `required` |
| `forms-page-choices` | boutons radio, `fieldset`, `select`, aide reliée |
| `forms-page-states` | `:hover`, `:focus-visible`, `:disabled`, contraste |
| `forms-page-repair` | six plaintes de clients, six causes |
| `forms-page-product` | projet : une page produit complète |
| `forms-page-search` | `<title>`, description, plan de titres, texte des liens |
| `forms-page-letter-repair` | un formulaire qui n'envoie rien : champ sans `name`, `type`, étiquette, contraste, image, liste |
| `forms-page-guide` | un bon article que personne n'ouvre : titre copié d'une autre page, fausse promesse, titres en gras |
| `forms-page-share` | le lien partagé : `og:title`, `og:description`, `og:image` et son `alt`, `og:url` |
| `forms-page-data` | données d'un produit (JSON-LD, schema.org) : prix, stock, image, faux avis à retirer |
| `forms-page-landing` | la page d'arrivée d'une publicité : promesse, prix, délai et retour avant le formulaire, une seule action, un seul champ, aucune fausse urgence |
| `forms-page-quote` | la page de devis pour les entreprises : promesse, offre, preuve vérifiable à la place des vantardises, deux champs obligatoires, un seul formulaire (D-290) |
| `forms-page-names` | des noms pour les couleurs (`--brand`, `var()`), une seule valeur à changer |
| `forms-page-night` | la version nuit (`prefers-color-scheme`), les mots encore lisibles, `color-scheme` |

## Contrat `atlas-page@1`

- L'apprenant écrit un seul texte : un bloc `<style>`, puis le HTML. `page-engine.mjs` le lit avec l'analyseur des Modules 0 et 1, puis ses propres listes d'éléments, d'attributs et de propriétés. Les Modules 0 et 1, et leur aperçu, ne changent pas (test dédié).
- Chaque contrôle rend une phrase qui décrit le problème, ou un texte vide. Cette phrase est le fait enregistré dans la tentative ; le verdict est toujours recalculé.
- Même espace de travail, stockage (`skilltrail.atlas.forms` v1), aides et passeport que les Modules 2B et 4 à 11. Politique `atlas-page-durable@1`. Aucun moteur JavaScript n'est nécessaire.

- `item.address` : l'aperçu montre d'abord une imitation d'un résultat de recherche. Le titre et la description y passent toujours par `escapeText`, dans un bloc écrit par Academy. Aucune adresse n'est un lien.

## Menaces et protections

| Menace | Protection |
|---|---|
| Script, gestionnaire d'événement | Listes fermées, page réécrite depuis l'arbre, `sandbox=""`, `script-src 'none'` |
| Appel réseau, suivi par une image | `src` n'accepte que cinq noms de fichiers ; le dessin est remplacé par un `data:` écrit par Academy. `url()`, `@import`, `srcset`, `data:` refusés |
| Formulaire qui envoie des données | `action` et `method` jamais dessinés, `sandbox` sans `allow-forms`, `form-action 'none'` |
| Navigation vers un autre site | `href` n'accepte que `#id` |
| Page qui sort de son cadre | iframe sans origine partagée |

La seule différence de CSP avec les Modules 0 et 1 est `img-src data:`. 31 attaques sont essayées dans `page.test.mjs`, et une page hostile dans un vrai navigateur.

## Limites

- Les contrôles lisent le code, pas l'écran. Ils ne savent pas si un `alt` dit vrai ; l'exercice le dit.
- Une balise fermante facultative (`</td>`, `</li>`) est exigée : le message donne la ligne.
- Résultat de recherche : la coupe à 60 et 160 signes est approximative (les vrais résultats coupent à la largeur). Les contrôles comparent les chiffres du résultat avec ceux de la page, pas le sens des phrases.
- `:invalid`, `srcset`, `<picture>` et les polices ne sont pas enseignés.
- Le bac à sable bloque l'envoi avant la validation du navigateur : le message « champ obligatoire » n'apparaît pas dans l'aperçu.
- La limite d'exercices enregistrés passe de 50 à 100. Une version antérieure du site refuse, sans l'effacer, un travail qui touche plus de 50 de ces exercices.

## Lien partagé et données de produit (D-212)

- `item.share` : l'aperçu montre d'abord une imitation de la carte d'un lien partagé. Les textes passent par `escapeText` ou `escapeAttr`. L'image n'est jamais chargée : si l'adresse écrite est celle de l'exercice, Academy montre un de ses propres dessins ; sinon, « No picture ».
- `item.offer` : une ligne de plus sous le résultat de recherche, avec le prix et le stock lus dans les données.
- Un seul script est lu : `<script type="application/ld+json">`, sans autre attribut. Le moteur le retire du HTML avant toute lecture, le garde comme texte dans `page.data`, et le passe à `JSON.parse`. Il n'est ni exécuté ni recopié dans l'aperçu. Tout autre `<script>` reste une balise refusée.
- La virgule en trop est dite une seule fois : les autres contrôles lisent les données comme si elle n'y était pas.
- Limite : ce lecteur ne connaît que ce que l'exercice demande. Il ne remplace pas l'outil d'un moteur de recherche.

## Couleurs nommées et version nuit (D-317)

- `item.themes` : seuls ces exercices lisent `--nom`, `var()`, `:root` et `prefers-color-scheme`. Partout ailleurs, ils restent refusés comme avant (test dédié). Contrat `atlas-page@1` inchangé pour les exercices existants.
- `page-themes.mjs` ne fait que réécrire du texte : chaque nom est remplacé par sa valeur, pour le jour ou pour la nuit. Le résultat passe ensuite par le même lecteur et les mêmes listes fermées. L'aperçu n'est écrit qu'à partir de ce résultat filtré.
- Menace : faire entrer par un nom ce qui est refusé en direct (`url()` coupée en deux, `position: var(--x)`, fermeture de `<style>`, échappements). Douze essais, jour et nuit, dans `page-themes.test.mjs` : rien n'arrive dans l'aperçu.
- Menace : des noms qui s'appellent en chaîne et gonflent le texte. Quarante noms au plus, 200 signes par valeur, six niveaux.
- Les boutons Jour et Nuit ne changent que l'aperçu. Les contrôles lisent toujours les deux.
- `test_atlas_page_styles.py` compare les couleurs lues avec celles d'un vrai navigateur, dans les deux modes.
- Limites : les noms sont tous dans `:root` ; `:root` compte ici comme `html` (dans un navigateur, il pèse un peu plus) ; `light-dark()`, `@property`, et un bouton jour/nuit dans la page ne sont pas enseignés.
