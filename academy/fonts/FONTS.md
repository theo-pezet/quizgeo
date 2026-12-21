# Polices locales — Sentier V2 (Academy)

Les polices du design system Sentier V2 sont auto-hébergées dans `academy/fonts/`
et servies par la même origine que l'application. Aucun CDN, service payant,
appel réseau externe ni `@import` distant n'est utilisé (CSP Academy
`default-src 'self'`, 0 € supplémentaire).

## Familles et rôles

| Rôle | Famille | Graisses | Fichier variable | Licence |
|---|---|---|---|---|
| Titres (`--font-head`) | Nunito | 800–900 | `nunito-latin-var.woff2`, `nunito-latin-ext-var.woff2` | SIL OFL 1.1 (`Nunito-OFL.txt`) |
| Corps (`--font-body`) | Nunito Sans | 400–800 | `nunito-sans-latin-var.woff2`, `nunito-sans-latin-ext-var.woff2` | SIL OFL 1.1 (`NunitoSans-OFL.txt`) |
| Code, cellules (`--font-mono`) | JetBrains Mono | 400–700 | `jetbrains-mono-latin-var.woff2`, `jetbrains-mono-latin-ext-var.woff2` | SIL OFL 1.1 (`JetBrainsMono-OFL.txt`) |

Chaque famille est découpée en sous-ensembles `latin` et `latin-ext` avec
`unicode-range` (copiés de la feuille CSS Google Fonts du 2026-12-21) : le
navigateur ne télécharge que les sous-ensembles nécessaires. Le sous-ensemble
`latin` couvre le français courant et l'euro (`U+20AC`).

## Origine et intégrité

Fichiers récupérés le 2026-12-21 depuis `fonts.gstatic.com` via la feuille CSS
`fonts.googleapis.com/css2?family=...` (Google Fonts, polices OFL) puis copiés
localement, sans altération :

| Fichier | Octets | SHA-256 |
|---|---:|---|
| `nunito-latin-var.woff2` | 39 128 | `ba344451eab25b217a165363b1982048a5e5830a0daf36577973955a04cac793` |
| `nunito-latin-ext-var.woff2` | 35 588 | `2c8d792869818ecb253a46bc3c63c7013df7aac2f69291c3c85e5cdc94160960` |
| `nunito-sans-latin-var.woff2` | 49 648 | `c9746ad68c8a1a94e9d8981ae5093fd4df05b6809e8b5afecd08df1a3bdb7e62` |
| `nunito-sans-latin-ext-var.woff2` | 43 656 | `82f3d1ef00b007dda2ba6ba96b0590defd6953295fea2f666cc1f41c9c379170` |
| `jetbrains-mono-latin-var.woff2` | 31 432 | `83c005d49d8a6a50474c73a5a36ac0468076e9c4a29da7bdb14995d80560a5be` |
| `jetbrains-mono-latin-ext-var.woff2` | 11 624 | `db5ff4db83e580426280e9337a58dc57d3a83784a1b03ad80914651594441d52` |
| `Nunito-OFL.txt` | 4 385 | `580df76c95a1ec5ab878ceb25bb3d85c6a076804e9c970c8c6972aea775fdf65` |
| `NunitoSans-OFL.txt` | 4 393 | `efbb0c9e864cef973982d9a17567e6be5c3d1759695574586f3f18c7ecca064b` |
| `JetBrainsMono-OFL.txt` | 4 399 | `b2fe5e8987594e9ffd1d2ca52a2f5d73eb8335243893c5d6254b5ad69269591d` |

Licences (SIL Open Font License 1.1, texte intégral conservé) :

- **Nunito** — Copyright 2014 The Nunito Project Authors
  (https://github.com/googlefonts/nunito).
- **Nunito Sans** — Copyright 2016 The Nunito Sans Project Authors
  (https://github.com/Fonthausen/NunitoSans).
- **JetBrains Mono** — Copyright 2020 The JetBrains Mono Project Authors
  (https://github.com/JetBrains/JetBrainsMono).

## Limites connues

- Le build autonome mono-fichier (`tools/build-standalone.mjs`, non modifié)
  n'incorpore ni les polices ni `theme-init.js` : ouvert depuis `file://`, il
  utilise les piles de repli système et applique le thème via `academy.mjs`.
  Le site servi (origine Academy) et la CI chargent les polices locales.
- Les tests permanents `academy/sentier-v2.test.mjs` et
  `academy/tests/browser/test_sentier_v2.py` vérifient les fichiers, licences,
  empreintes de chargement local, familles calculées et contrastes.
