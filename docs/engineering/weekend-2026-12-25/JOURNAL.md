# JOURNAL

## 2026-12-24
- Point de départ vérifié : SHA de #57, #58, QA7 et du tag conformes au mandat ; ascendance linéaire. Suite Node à `3d870c9` : 413/413.
- #57 fusionnée (`f7973e0`), puis #58 (`4edf9a1`). Arbre obtenu identique à `3d870c9`.
- ATLAS-HOST-01 : activation hébergée par descripteur (`4036c4c`). Tests ATLAS et racine Academy : 293/293.
- Packaging QA8 à trois bundles (`5fe5830`). Build et vérification réussis ; 59 contrôles négatifs réussis.
- Test navigateur du vrai bundle : 5/5 sous Chromium. Deux premières versions de mes assertions étaient fausses (format de console ; page parente dont la CSP bloquait l'iframe avant le Runner) : tests corrigés, produit inchangé.
- Le CDN jsDelivr est refusé par le réseau de la session ; les paquets Pyodide viennent de l'archive GitHub officielle, SHA-256 conformes.
