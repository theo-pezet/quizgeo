# ATLAS Module 12 — Git

Onze activités et un projet. ATLAS enseignait à écrire des pages, jamais à en garder les versions ni à travailler à plusieurs.

| Exercice | Idée |
|---|---|
| `forms-git-first` | `init`, `add`, `commit`, un message utile |
| `forms-git-staging` | une idée par commit, `diff` |
| `forms-git-read` | `log`, `show`, l'historique d'un fichier |
| `forms-git-undo` | `restore`, `restore --staged` |
| `forms-git-ignore` | `.gitignore`, une clé déjà enregistrée |
| `forms-git-branches` | deux travaux en même temps |
| `forms-git-conflict` | lire et résoudre un conflit |
| `forms-git-share` | `push` refusé, `pull`, branche partagée |
| `forms-git-back` | `reset` avant l'envoi, `revert` après |
| `forms-git-week` | projet : une semaine complète |
| `forms-git-lost` | seconde recherche dans l'historique, après le projet pour garder les numéros figés (D-187) |
| `forms-git-computer` | un ordinateur neuf : `config`, le premier commit et le premier `pull` refusés (D-283) |

## Contrat `atlas-git@1`

- L'apprenant écrit une liste de commandes. `git-engine.mjs` les joue depuis la première ligne, en mémoire, sur un petit dossier fictif. Rien n'est exécuté : ni shell, ni fichier, ni réseau, ni moteur JavaScript.
- Les contrôles lisent le résultat (dossier, commits, serveur), jamais le texte des commandes. Toute méthode qui donne le bon résultat passe.
- Même espace de travail, stockage, aides et passeport que les autres modules. Politique `atlas-git-durable@1`.

## Fidélité au vrai Git

`git-real.test.mjs` joue les mêmes commandes dans le vrai Git et compare, après chaque ligne : fichiers, zone d'attente, conflits, branches, messages, contenu de chaque branche, serveur, statut court, réussite ou refus. Il couvre 8 scénarios, les 10 solutions et 12 suites aléatoires fixes. Pendant l'écriture, environ 3 500 suites aléatoires ont été jouées ; elles ont fait corriger une douzaine d'écarts. Dans la dernière série, 718 suites sur 720 donnaient le même résultat.

**Les réponses aussi (D-331).** Depuis le 27 décembre, le test compare aussi le texte de 26 commandes de lecture (`status`, `diff`, `log`, `show`, `branch`) dans quatre scènes, sans les numéros, les dates ni les conseils. Au hasard, hors dépôt : 3 150 lectures, dont 16 différentes (un conflit lu par `diff`, un message d'erreur raccourci). `git log main..x`, `git diff x...main`, `--stat` et `--name-only` sont acceptés.

**Écarts connus :** un `merge` refusé alors que la zone d'attente contient un fichier absent du dossier ; `git add` d'un dossier devenu vide ; `restore --staged` d'un fichier en conflit absent de `HEAD`. Les noms des commits sont calculés autrement (ils restent les mêmes à chaque lecture). Le texte des réponses est proche de l'original, parfois raccourci.

**Hors du cours, annoncé comme tel :** `stash`, `rebase`, `tag`, `clone`, `cherry-pick`, `pull.rebase true`, `--force`, `--amend`.

**Ordinateur neuf (D-283).** `setup.newComputer` ouvre un dossier sans aucun réglage : `commit`, une fusion et un `pull` divergent sont refusés comme dans le vrai Git tant que le nom, l'adresse ou `pull.rebase` manquent. Les autres exercices gardent leur ordinateur déjà réglé, et leur départ n'a pas changé d'un octet. `git config` accepte `section.nom` avec `--global`, `--local`, `--list`, `--unset` ; 20 réglages, 200 caractères. Rien n'est écrit hors de la mémoire. Quatre scénarios sont comparés au vrai Git, et 160 suites aléatoires l'ont été à l'écriture, sans écart. Le vrai Git de la comparaison n'a pas le droit de deviner un nom d'après le système ; sur certains ordinateurs, il en invente un et laisse passer le commit.

## Menaces et protections

| Menace | Protection |
|---|---|
| Lire ou écrire un vrai fichier | Le dossier est un objet JavaScript ; chemins absolus, `..` et `.git` refusés |
| Exécuter une commande du système | Aucune exécution ; `|`, `&&`, `;`, `$(…)` et `` ` `` refusés avec une phrase |
| Bloquer la page | 80 commandes, 30 fichiers, 80 commits, 400 lignes de réponse ; règles `*` comparées en temps linéaire (un essai avait bloqué la première version) |
| Injecter du HTML par un nom ou un message | Tout passe par `esc` ; CSP inchangée |
| Noms spéciaux (`__proto__`, `constructor`) | Refusés |

## Limites

- Pas de vrai éditeur de fichiers : `echo` réécrit le fichier. La leçon le dit.
- On peut corriger une ligne déjà jouée, ce qu'un vrai terminal ne permet pas. La page le dit.
- Aucun apprenant réel n'a essayé ce module.
