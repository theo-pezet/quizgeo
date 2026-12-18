# ATLAS — Sécurité du rendu et isolation (ATLAS FOUNDATION 01)

**Date :** 2026-12-18  
**Périmètre :** prototype local Module 0 (HTML/CSS inerte), `academy/atlas/*`, `academy/labs-atlas.mjs`, tests `academy/atlas/atlas.test.mjs` et `academy/tests/browser/test_atlas.py`.  
**Hypothèse fondamentale :** tout texte HTML/CSS saisi par l'apprenant est **non fiable**. Le prototype ne l'insère jamais dans le DOM principal, ne l'exécute pas et ne lui donne accès ni au réseau, ni au stockage/cookies, ni au DOM de l'Academy.

## 1. Modèle de menace et exigences

| Menace | Exigence de cette tranche | Contrôle implémenté |
|---|---|---|
| Exécution de JavaScript apprenant (inline, attribut, URL, SVG, iframe) | Aucune exécution | Parseur ne conserve pas `<script>` ; sanitizer retire attributs `on*` et balises actives ; iframe `sandbox=""` sans `allow-scripts` ; CSP interne `script-src 'none'` ; CSP parente inchangée (`script-src 'self'`) |
| Réseau (images, CSS, polices, iframes, fetch, navigation) | Aucune requête depuis le contenu apprenant | Allowlist HTML sans `img`/`link`/`video`/`audio`/`iframe` ; suppression de `src`/`srcset`/`href` externe ; CSS sans `@import`, `@font-face` ni `url()` ; CSP interne `default-src 'none'`, `connect-src 'none'`, `img-src 'none'`, `font-src 'none'`, `frame-src 'none'` |
| Accès stockage/cookies/DOM parent | Aucun accès | Origine opaque de `srcdoc` + `sandbox=""` (sans `allow-same-origin`) ; aucun script ne s'exécute ; tests navigateur vérifient `SecurityError` sur `localStorage`/`parent.document` et aucun accès cookie |
| Formulaire actif, envoi, navigation externe, popup, téléchargement | Aucun | Balises `form/input/button/select/textarea/option` supprimées avec leur sous-arbre ; liens limités à `#fragment` interne existant ou texte ; `sandbox=""` sans `allow-forms`/`allow-popups`/`allow-top-navigation`/`allow-downloads` ; CSP `form-action 'none'`/`base-uri 'none'` |
| Rendu HTML non fiable dans le DOM principal | Jamais | Le seul rendu est un document `srcdoc` sérialisé par `render.mjs` après sanitizer allowlisté, dans une iframe sandboxée ; l'interface utilise `esc()` pour tout texte de contenu |
| Redirections automatiques (`meta http-equiv=refresh`, `base`, navigation script) | Aucune | `meta`/`base`/`link` hors du corps sérialisé ou supprimés ; contenu `head` apprenant ignoré (wrapper généré par l'Academy) ; aucun script ; sandbox |
| Déni de service local (HTML/CSS énormes, milliers de nœuds/règles) | Borné et signalé | Limites `atlas/limits.mjs` : 20 000 caractères HTML/CSS, 400 nœuds, 20 attributs/balise, 200 caractères/valeur/sélecteur/attribut, 100 règles, 20 déclarations/règle, 8 jetons de classe, 3 indices |
| Injection via texte/attributs sérialisés (`<`, `>`, `&`, guillemets, entités) | Neutralisée | Décodeur d'entités borné puis ré-échappement systématique du texte (`escapeText`) et des attributs (`escapeAttr`) ; aucune sous-chaîne brute du code apprenant n'est recopiée dans le `srcdoc` |
| Évasion CSS (fermeture de `<style>`, commentaires, échappements, fonctions) | Neutralisée | Parseur CSS dédié ; refus de `\`, `<`, `>`, `{`, `}`, `;`, `:`, `[`, `]`, `@` dans les valeurs ; fonctions limitées à `rgb/rgba/hsl/hsla` ; sérialisation canonique uniquement |
| Fuite de données personnelles / télémétrie | Aucune | Aucun backend, aucun appel réseau, aucun secret, aucune donnée réelle ; état Module 0 en mémoire seulement |

## 2. Architecture d'isolation retenue

```
texte apprenant (textarea)
   │
   ▼
parseHtml / parseCss (déterministes, sans DOM ni eval)
   │  arbre + diagnostics + limites
   ├──────────────► evaluate.mjs / checks.mjs (contrôles pédagogiques, purement locaux)
   │
   ▼
sanitizeHtml / sanitizeCss (allowlist → fragment reconstruit, texte/attributs échappés)
   │
   ▼
renderPreviewDocument : <!doctype html> + <meta CSP strict> + <style>sûr</style> + <body>sûr</body>
   │
   ▼
<iframe sandbox="" referrerpolicy="no-referrer" srcdoc="…">  ← origine opaque, aucun script/formulaire/navigation/popup/download
```

- **CSP interne** (`PREVIEW_CSP`) : `default-src 'none'; script-src 'none'; style-src 'unsafe-inline'; img-src 'none'; font-src 'none'; media-src 'none'; object-src 'none'; connect-src 'none'; frame-src 'none'; form-action 'none'; base-uri 'none'`.
- **CSP parente inchangée** : `academy/_headers.example` et `serve-python.py` ne sont pas modifiés (`frame-src` reste limité au Runner Python, `script-src 'self'`, `style-src 'self' 'unsafe-inline'`, etc.). Une iframe `srcdoc` sandboxée a été vérifiée comme fonctionnelle sous cette CSP locale ; aucun changement Cloudflare/Access/Workers.
- **`sandbox=""` vide** : pas de `allow-scripts`, `allow-same-origin`, `allow-forms`, `allow-popups`, `allow-top-navigation`, `allow-downloads`, `allow-modals`, `allow-pointer-lock`, `allow-presentation`.
- **Aucun recours au Runner Python** comme moteur de rendu HTML/CSS/JS ; le Runner reste inchangé et isolé sur sa propre origine.

### Options comparées (résumé)

| Option | Décision | Raison |
|---|---|---|
| `innerHTML` / iframe non sandboxée | Refusée | XSS, accès au DOM et au stockage Academy, réseau, formulaires |
| Shadow DOM / `DOMParser` seul | Refusée | pas une frontière de sécurité (scripts, réseau, parent DOM accessibles) |
| Runner Python comme moteur de rendu | Refusée | moteur inadapté, protocole/CSP Python, interdit par la mission |
| Nouvelle origine statique dédiée + iframe | Non retenue pour Module 0 | 0 € possible mais ajout Worker/configuration/accessibilité et changement infra interdit ici ; à réévaluer pour du JS exécutable futur |
| `iframe sandbox=""` + `srcdoc` + sanitizer allowlisté + CSP interne | **Retenue** | forte isolation pour HTML/CSS inerte, 0 €, aucun changement d'infrastructure, testée sur 3 moteurs |
| Backend / headless distant / service payant | Refusée | > 0 €, backend distant, dépendance externe |

## 3. Risques concrets évalués et traitement

| Vecteur | Traitement dans le prototype | Preuve négative |
|---|---|---|
| Attributs événementiels (`onload`, `onerror`, `onclick`, `onmouseover`) sur balises, `html`/`body`, SVG | Comptés/retirés par `sanitizeAttributes` ; aucun attribut `on*` sérialisé ; wrapper `html/body` inspecté pour diagnostic | Test unitaire HTML (comptage + absence de `on*`) ; test navigateur `window.__atlasXss` reste `undefined` |
| URL dangereuses (`javascript:`, `data:`, `vbscript:`, `http(s)`) | `href` autorisé uniquement sur `<a>` et seulement `#fragment` ; toute autre URL comptée `unsafeUrls` et retirée | Test unitaire (`External`/`JS`/`Data` deviennent `<a>` sans href) ; test navigateur aucune requête, aucun `javascript:` dans l'iframe |
| SVG (scripts, événements, `foreignObject`, namespaces) | Balise `svg` non allowlistée : sous-arbre entièrement ignoré, aucun rendu SVG | Tests unitaires et navigateur : `dangerous == 0`, aucun `onload` |
| Iframes / objects / embeds | Balises non allowlistées supprimées avec leur contenu ; CSP `frame-src 'none'` et sandbox | Test navigateur : aucun `<iframe>` dans l'aperçu, aucune requête vers port synthétique |
| Formulaires / inputs / boutons / `formaction` | Sous-arbres `form/input/button/select/option/textarea` supprimés ; `form-action 'none'` | Test navigateur : `form/input/button` absents de l'iframe, aucune soumission/popup/download |
| CSS `url()`, `background-image`, `@import`, `@font-face`, `expression()`, `behavior`, échappements, propriétés inconnues | Allowlist de propriétés et validateurs de valeurs ; `@`-rules refusées et signalées ; sérialisation uniquement des règles valides | Test unitaire CSS (toutes les constructions absentes de `sanitizeCss`) ; test navigateur `backgroundImage == "none"`, aucun `@import`/`expression`/`url` dans l'iframe, aucune requête |
| Redirections (`meta refresh`, `base`, `link`) | `head` apprenant ignoré, wrapper généré par l'Academy ; `meta` interdit dans le corps ; aucun script ; sandbox | Test unitaire payload avec `meta http-equiv=refresh`/`link` : absents du rendu ; test navigateur aucun changement d'URL/popup |
| Navigation externe / clics | Liens externes réduits à du texte sans `href` ; seuls les `#fragment` internes sont conservés ; sandbox sans top-navigation/popups | Test navigateur : clic sur le seul lien survivant (`#ok`) ne change pas l'URL parente ; aucune requête externe |
| Téléchargements / dialogues / popups | Aucun attribut `download`/`target` ; sandbox sans `allow-downloads`/`allow-modals`/`allow-popups` | Test navigateur : listes `downloads`, `dialogs`, `popups` vides |
| Stockage/cookies/DOM parent | Origine opaque via sandbox sans `allow-same-origin` ; aucun script ; aucun accès depuis le sanitizer/sérialiseur | Test navigateur dans l'iframe : `localStorage.setItem` et `parent.document` lèvent `SecurityError`, cookie inaccessible/vide ; clés `localStorage` parentes inchangées et aucune clé ATLAS |
| Échappement de balises/attributs | Arbre parsé puis resérialisé ; texte et attributs ré-échappés ; aucune chaîne source recopiée | Test unitaire sur entités/guillemets et payloads malformés/`</script>` dans du texte |
| Ressources excessives | Limites `limits.mjs` ; troncature/arrêt signalés ; échec du contrôle de sécurité | Test unitaire sur HTML/CSS surdimensionnés et arbre de nœuds excessif, sans exception |

## 4. Tests négatifs et preuves exécutées

- **Unitaires Node** (`node --test academy/atlas/atlas.test.mjs` et suite complète Node) : sanitizer HTML (scripts, événements, URL, SVG, iframe, formulaire, images, styles, `head`, malformed, entités), sanitizer CSS (`@import`, `@font-face`, `@media`, `url`, `expression`, `behavior`, `background-image`, sélecteurs interdits, propriétés inconnues, valeurs dangereuses), limites, prévisualisation CSP, contrat d'aide/preuves et schéma/fusion ; **263/263 tests Node passent, 0 échec, 0 ignoré**.
- **Navigateur trois moteurs** (`PY_BROWSERS=chromium,firefox,webkit pytest academy/tests/browser/test_atlas.py`) : **21/21 passed** (7 tests × 3 moteurs), dont le test négatif `test_atlas_malicious_content_is_sanitized_and_cannot_escape_the_sandbox` qui injecte un payload combiné script/événements/URL/SVG/iframe/formulaire/meta refresh/CSS url/@import/expression et vérifie : aucune requête vers les cibles synthétiques, aucun dialogue/popup/download, `window.__atlasXss` absent dans le parent et dans l'iframe, aucune balise dangereuse/attribut événementiel/style dans l'iframe, CSP interne présente, `localStorage` et `parent.document` inaccessibles (`SecurityError`), clés de stockage parentes inchangées, URL parente inchangée après clic sur lien interne. Le test positif vérifie aussi que le CSS sûr de la solution s'applique réellement dans l'iframe (box-sizing, padding, bordure, marge, couleur) — pas de faux aperçu.
- **Non-régression** : suites Finance/FORGE existantes et contrat registre exécutées localement (voir rapport `ATLAS-FOUNDATION-01-REPORT.md` pour les résultats exacts et les logs).

## 5. Limites et réserves honnêtes

- **Pas de JavaScript apprenant** dans cette tranche : tout script est refusé et le sandbox est vide. Le futur module JavaScript nécessitera une architecture d'exécution dédiée (décision d'arbitrage) ; le prototype ne prétend pas exécuter du JS.
- **Sous-ensemble HTML/CSS volontairement limité** : images, SVG, médias, formulaires actifs, iframes, styles inline et `@media`/`@keyframes`/`@font-face` ne sont pas rendus. Toute fonctionnalité future devra étendre l'allowlist avec tests négatifs dédiés, sans jamais affaiblir le sandbox ni charger de ressources externes.
- **Pas d'audit d'un moteur de navigateur réel** : le sanitizer est notre code allowlisté, testé contre des payloads synthétiques ; il ne remplace pas une revue de sécurité indépendante ni une garantie contre une faille 0-day du navigateur (le sandbox/CSP restent la défense en profondeur).
- **CSP interne via `<meta>`** : une iframe `srcdoc` n'a pas d'en-têtes HTTP propres ; la CSP parente et le sandbox restent actifs. Aucun changement CSP n'a été apporté à Academy.
- **Pas de validation sur site hébergé** : le prototype n'est pas déployé (aucun merge, tag, déploiement, changement Cloudflare/Access). La validation sur QA6 hébergée reste celle de la direction technique.
- **Aucun test lecteur d'écran réel** : l'éditeur est un textarea natif avec labels et raccourci clavier testés, mais CP-006 reste ouvert/NOT TESTED ; aucun lecteur d'écran n'était disponible.
- **Pas de stockage durable** : l'état reste en mémoire ; aucune revendication de sauvegarde ou de récupération tant que le contrat `skilltrail.atlas` / global v2 n'est pas approuvé et testé.
