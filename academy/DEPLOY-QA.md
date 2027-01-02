# Academy QA — deployment procedure

Three Cloudflare Workers, **static assets only** (no Worker code, no KV, R2,
D1, Durable Objects or AI; Workers Free; static-asset requests are not billed):

| Worker | Address | Exposure |
|---|---|---|
| `skilltrail-qa` (Academy) | https://skilltrail-qa.theo-pezet.fr (custom domain) | Protected by the existing Access app "Skilltrail Academy - QA Sandbox". `workers_dev` and preview/version URLs **off** (set on every deploy) |
| `skilltrail-qa-runner` (Python runner) | https://skilltrail-qa-runner.fico0012.workers.dev | Public static files (Pyodide, verified wheels, runner code; no personal data). Framing limited to Academy QA by CSP `frame-ancestors`; messages accepted only from that origin. **Not authentication.** Preview URLs off |
| `skilltrail-qa-js-runner` (ATLAS JavaScript runner, from QA8) | https://skilltrail-qa-js-runner.fico0012.workers.dev | Public static files (QuickJS-WASM engine and runner code; no personal data), on its own origin. Same framing and message limits as the Python runner. **Not authentication.** Preview URLs off |

Personal Alpha (`skilltrail.theo-pezet.fr`) is in no configuration here.

## How a release works

1. Someone with write access pushes a tag `academy-qa/deploy-<label>` on a
   commit of `academy/checkpoint-qa` (variants: `deploy-runner-<label>`,
   `deploy-js-runner-<label>`, `deploy-academy-<label>`).
2. Workflow **Academy QA deploy** starts and **waits for Théo's approval**
   (GitHub environment `academy-qa`). Branch pushes and pull requests never
   start it, and they never see the token.
3. After approval it: checks the commit is on `academy/checkpoint-qa`;
   installs wrangler 4.174.0 from `academy/deploy/package-lock.json`; fetches
   Pyodide 314.0.8 and the 15 wheels, each checked against the lock-file
   sha256; builds both bundles (`tools/build-qa.py`); refuses to continue
   unless `tools/verify-qa.py` passes (manifests, separation, origins, CSPs,
   and **no product difference from the pinned approved product commit**:
   audited Forge 8841fca for QA3, CONSOLIDATION P4 011d770 for QA4,
   consolidation QA5 P5 08452ac for QA5, FORGE review P6 855d41b for QA6,
   Sentier V2 Integration 05 P7 2c0485a for QA7 on the packaging branch only);
   the build also generates
   `academy/version.json` from `release.json` and verify checks its exact
   correspondence (UX-003);
   deploys the runner, checks it from outside, deploys Academy, checks both
   from outside (`tools/check-qa-live.py`).
4. The job summary records `release.json` (source commit, product commit,
   origins, packages) and each Worker's **version id**; each Cloudflare
   version carries the tag and commit as its message.

The workflow **Academy QA package** (on pushes to the build tools) builds
and verifies the same bundles without any credential: use it as a dry run.

## One-time setup (Théo, about 10 minutes)

**A. Cloudflare API token** — dash.cloudflare.com → My Profile → API Tokens →
Create Token → *Create Custom Token*:
- Name: `skilltrail-qa-deploy`
- Permissions: **Account → Workers Scripts → Edit** (nothing else)
- Account Resources: Include → *your account only*
- TTL: an end date a few weeks away (renew it for later releases)
- Create, then copy it **straight into GitHub (step B)**. Never paste it in a
  chat, a file or a commit.

Note: this permission covers every Worker of the account (Cloudflare has no
per-Worker scope for asset uploads). That is why only the protected GitHub
environment holds it, and why it should expire.

**B. GitHub environment** — github.com/theo-pezet/quizgeo → Settings →
Environments → New environment `academy-qa`:
- Required reviewers: `theo-pezet`
- Deployment branches and tags: *Selected branches and tags* → Add rule →
  **Tag**: `academy-qa/*`
- Environment secret `CLOUDFLARE_API_TOKEN`: the token from step A
- Environment variable `CLOUDFLARE_ACCOUNT_ID`: `7721dd316f7a677f8ad48d8a98f5c3ec`
- Optional, recommended: Settings → Rules → Rulesets → New tag ruleset,
  target `academy-qa/*`, restrict creations/deletions, bypass: you only.

## First release

1. Create the tag (from a terminal, or GitHub → Releases → *Draft a new
   release* → new tag `academy-qa/deploy-2026-12-qa1` on target
   `academy/checkpoint-qa` → *Publish*; a release with that tag is enough):
   `git tag academy-qa/deploy-2026-12-qa1 origin/academy/checkpoint-qa && git push origin academy-qa/deploy-2026-12-qa1`
2. Actions → *Academy QA deploy* → **Review deployments → Approve**.
3. **Once only — attach the custom domain** (the token has no zone
   permission on purpose): Workers & Pages → `skilltrail-qa` → Settings →
   Domains & Routes → Add → Custom domain → `skilltrail-qa.theo-pezet.fr`.
   The Access app already covers that hostname, so it is protected from the
   first second. (On this first run, the workflow's last check fails until
   this is done; rerun it, or run `python3 academy/tools/check-qa-live.py`.)
4. Verify in a browser: open https://skilltrail-qa.theo-pezet.fr → Access
   one-time PIN → Academy → Python Workspace → run an exercise.

Later releases: steps 1, 2 and 4 only.

## Rollback

- Fastest, from GitHub: push a tag `academy-qa/rollback-academy-<version-id>`
  or `academy-qa/rollback-runner-<version-id>` (version ids are in earlier
  job summaries, or Workers & Pages → Worker → Deployments), approve.
- From the dashboard: Workers & Pages → Worker → Deployments → the earlier
  version → *Rollback* (free, instant).
- By rebuilding: tag an earlier commit of `academy/checkpoint-qa` with
  `academy-qa/deploy-<label>` (the build is reproducible).
- Roll back the runner and Academy together when a release changed both
  (their origins and protocol must match).

## Removing access

Delete the token (My Profile → API Tokens) and the environment secret when
QA is paused. Deleting the two Workers removes the sites; the Access apps
and DNS are not touched by this procedure (the custom domain's DNS record
goes with the Worker's domain).

## Release log

| Date (UTC) | Tag | Source | Runner version | Academy version | Result |
|---|---|---|---|---|---|
| 2026-12-16 15:36 | `academy-qa/deploy-2026-12-16-qa1` | 9ba1c29 | ec9c7660-ca4c-431f-b850-c0f374da02a7 | — (not deployed) | Runner uploaded; its check ran before workers.dev had propagated (error 1042) and stopped the job before Academy, by design. Checks now wait up to 4 minutes. |
| 2026-12-16 15:4x | `academy-qa/deploy-2026-12-16-qa2` | 42da58f (product 8841fca) | fbdfffe2-a73d-46d9-b8ee-d3299ab9d2f9 | 72518303-fcbc-4a35-981a-bd679da1d3fc | Success, 19/19 external checks (runner headers, CSP, MIME, config, wheel, separation; Academy anonymous → Access on `/`, a data file and a script; Academy absent from workers.dev). Custom domain attached once after the Academy Worker was created (workers.dev and previews confirmed off first). |
| 2026-12-16 17:5x | `academy-qa/deploy-2026-12-16-qa3` | 1ec7768 (product 8841fca + QA-001…004, `deploy/qa-fixes.json`) | 5596937b-5a81-4626-a63a-b5d2e29bbb21 | a898c8ee-b877-4445-8e90-1422b37b0aca | Success, 19/19 external checks; the custom domain stayed attached through a redeploy. Real-browser check (Chrome, desktop): see below. |
| 2026-12-17 14:43 | `academy-qa/deploy-2026-12-17-qa4` | 8c3be69 (product 011d770; packaging 0f930d0) | 0207e6c2-7c63-46e3-9f3e-1443a487e45c | 6da81e36-075b-48dd-9009-dba8e3f7ae9e | Success, approved by the founder in environment `academy-qa`; build/verify passed (product 011d770 + fixes [], source 8c3be69); Runner then Academy; 19/19 external checks (Academy → Access, absent from workers.dev). See QA4 section below. |

The first run was also stuck in "queued" with no runner assigned for 50 minutes; cancelling and re-running it fixed that (no change needed in the workflow).

## QA3 check in a real browser (2026-12-16, Chrome desktop only)

- QA-001 migration: the browser still had the faulty v1 runner cache; without any manual clearing, Python was ready in 2.2 s, the runner cache became v2 and v1 was deleted; `/index.html` on the runner loads again.
- Starts: 5/5 successful (4 in a row with page reloads, ready in 2.1–2.3 s); 0 failed. CTR printed `CTR: 2.72 %` every time; CTR tests 2/2; NumPy + pandas run in 3.9 s (packages included).
- QA-002: with tabs A (writing) and B (read-only, code typed), no resume offer while A was open; after closing A, B offered "Resume saving here"; after it, the typed code was the head revision (`import`), all earlier revisions kept.
- Saving: the editor's code matched the database after an autosave.
- Multi-file project (Campaign template, own copy): run and own tests executed across files (the template's `NotImplementedError` stub and 2/4 own tests are expected).
- Not checked: Firefox, Safari, mobile; a cold start on a machine that never opened the runner (covered by the first-ever QA check and by CI).

## QA4 deployment (2026-12-17, GitHub Actions, approved in `academy-qa`)

- Workflow **Academy QA deploy** run 50078658780 on tag `academy-qa/deploy-2026-12-17-qa4`, source `8c3be697dfac7302d194e922322eafa7b5129949` (product P4 `011d770ee7ea62d0e789ff08e8c7466b6960a7c4`; packaging `0f930d0f8c1e411bb4a7e4c996a462fc41c38135`), completed success at 2026-12-17 14:43:42 UTC after founder approval of environment `academy-qa`.
- Build and verify before upload: `academy 96 2497804 bytes`, `runner 28 45387616 bytes`; `QA bundles verified: product 011d770ee7ea62d0e789ff08e8c7466b6960a7c4 + fixes [], source 8c3be697dfac7302d194e922322eafa7b5129949`.
- Runner deployed first: version `0207e6c2-7c63-46e3-9f3e-1443a487e45c`; 15/15 runner external checks passed before Academy deployment.
- Academy deployed second: version `6da81e36-075b-48dd-9009-dba8e3f7ae9e`; final external checks 19/19 passed (runner headers, CSP, MIME, config, wheel and separation; Academy `/`, `/python/runner-origin.json` and `/academy.mjs` anonymously redirected to Cloudflare Access; Academy not served on workers.dev). Independently re-run locally with `tools/check-qa-live.py --wait 60`: 19/19 passed, exit 0.
- No Access, DNS, payment, workflow, mobile or Personal Alpha change; no new feature. Authenticated QA4 browser check through Access (Backup page, global export/import, native restores) remains for the owner; not performed by this automated deployment.

## QA5 packaging and deployment (2026-12-18)

- **QA5 deployed:** source `218c07f101d7ab160419a44613abf748604054b3` (`academy/checkpoint-qa`), tag `academy-qa/deploy-2026-12-18-qa5`, product P5 `08452ac9f57e4e140230a4354863c99c8d38eee1` (consolidated CORE 01 / FORGE 6 / FORGE 7 + UX-003), packaging `c558d04767e87116ac809caac18d80f8eb13b747`. Workflow **Academy QA deploy** run #5 (`50300815113`), success (created 2026-12-18T13:02:40Z, updated 13:05:10Z), 21/21 external controls passed. Independent Chrome recette by the technical direction: CTR 2/2, historical pandas 3/3, new NumPy exercise 4/4, SEO/API/Churn projects executed, historical incomplete project 2/4 as designed, historical passports kept, global export succeeded, tab write isolation confirmed — QA5 operational with reservations. The public Runner serves `sw.js`/`runner.mjs` matching the local QA5 files (cache `v3`, inert `.html` support).
- Branches historiques : `academy/qa5-candidate` / `academy/qa5-packaging` furent intégrées pour produire `218c07f…` (QA5). `academy/forge-final-gate` a porté les correctifs FORGE final gate (QA-005, QA-006, Review 03, UX-005) et la branche `academy/qa6-packaging` a épinglé explicitement le produit P6 `855d41b5b82263d1eaf2f795fadee6c4d7813ae5` avec release `qa6` ; ces deux branches ont ensuite été intégrées dans la source QA6 `e96fda55…` et déployées (voir section QA6 ci-dessous), le produit P5 déployé n'étant pas réutilisé pour QA6.
- `build-qa.py` / `verify-qa.py` en QA6 (`release: qa6`) épinglent P6 `855d41b…`, refusent les overrides `QA_PRODUCT_COMMIT` non autorisés, conservent les gardes dirty-tree/exclusion des fichiers non suivis, gardent `qa-fixes.json` vide et vérifient bundles statiques, séparation, origines, CSPs, manifestes, dépendances et limites free-tier. UX-003 `academy/version.json` est généré depuis `release.json` (`release: qa6`, source packaging HEAD, produit P6, Pyodide 314.0.8, packages numpy/pandas/matplotlib/scipy/tzdata) et vérifié indépendamment par `verify-qa.py` et les tests négatifs packaging. (QA5 deployment above used release `qa5` with P5 `08452ac…`.)
- **QA5-PKG-001 hardening of `verify-qa.py`:** manifests are checked for consistency but are never the source of truth. The verifier independently reconstructs the exact Academy expected inventory from the approved pinned product Git tree blobs (committed-file filter identical to the build, plus generated `version.json`, `python/runner-origin.json`, `_headers`), and the exact Runner inventory from approved pinned product runner source blobs, generated `config.json`, approved `_headers` templates with the pinned origin substitutions, Pyodide core files and the dependency-closure wheels checked against both their `pyodide-lock.json` sha256 and the local runtime file (Pyodide version `314.0.8`). It rejects any added, missing or modified file even when the manifests are recomputed, altered CSP/generated metadata, duplicate manifest entries or bundle paths, symlinks/junctions, altered Runner scripts or wheels, and any non-empty `qa-fixes.json`. Both `_headers` are compared byte-for-byte with the approved templates plus substitutions. **Guarantees and limits:** this protects the distributed bundle against local tampering, stale/forged manifests and inconsistent metadata; it assumes the Git object database for the pinned product/HEAD is intact, that this reviewed `verify-qa.py` and its pinned constants are trusted, and that the ignored local Pyodide runtime was fetched as expected (core runtime files are compared with that local runtime; wheels use lock sha256). It is not a signature or remote attestation and cannot protect against a total compromise of the build chain, repository history, reviewer or verifier script itself. QA6 applies the same hardening against pinned P6 `855d41b…` with `qa-fixes.json` empty.
- Confirmed QA4→QA5 defect fixed in P5: profiles created under QA4 kept the old cached `runner.mjs` from the Runner Service Worker (which did not accept inert `.html` project files). `academy/python-runner/sw.js` bumps its cache name to `v3`. On the very first Runner load immediately after deployment, a QA4 profile may still run the cached QA4 `runner.mjs` until the new Service Worker activates; a reload/successive load uses QA5. This residual first-load behaviour is covered in the QA5 gate report (`QA5-RELEASE-GATE-REPORT.md` at the worktree root).
- QA4→QA5 isolation, synthetic persistent-profile upgrade/backup/recovery/rollback evidence, local Chromium/Firefox/WebKit checks, repeated CP-014/warm-start passes and scientific benchmark results are recorded in `QA5-RELEASE-GATE-REPORT.md` (not committed to keep P5 and packaging SHAs fixed).
- Rollback: the existing Worker version/tag rollback below still applies. Rolling back code does **not** automatically restore older browser data: Finance `localStorage` and Python IndexedDB remain as currently stored (data schemas are unchanged, so QA4 code can read current data); restoring an older snapshot requires the versioned backup files and their normal import UI. Roll back Runner and Academy together and expect a Service Worker refresh/reload when switching between QA4 and QA5 runner caches.

## QA6 packaging and deployment (2026-12-18)

- **QA6 deployed:** source `e96fda55d79c4b41de68b8067cc2713c630588b5` (`academy/checkpoint-qa`), tag `academy-qa/deploy-2026-12-18-qa6`, product P6 `855d41b5b82263d1eaf2f795fadee6c4d7813ae5` (QA5 P5 + QA-005 / QA-006 / Review 03 save-state and temporal-validity fixes + UX-005 `.html` ZIP help), packaging release `qa6` with the pinned P6 product and the QA5-PKG-001 integrity checks preserved. Workflow **Academy QA deploy** [run 50357671098](https://github.com/theo-pezet/quizgeo/actions/runs/50357671098), success on 2026-12-18 after environment approval; **21/21 external controls passed**. Worker versions: Academy `244e5cef-65a7-484d-bd05-8a216ea74180`, Runner `6eb92213-2377-41be-8101-d3fb30f1a52e`.
- Independent Chrome recette by the technical direction on hosted QA6: Python start in 2.1 s, CTR 2.72 %, reading HTML files in a SEO project, persistence after reload, write isolation between tabs, examined historical evidence preserved — **QA6 operational with reservations**.
- **Reservations:** the old cached Runner scenario was not reproduced on hosted QA6; Firefox, Safari and physical mobile devices were not retested on this hosted version; CP-006, CP-014, UX-002 and UX-004 remain monitored under their documented statuses. QA5/QA4 historical entries above are unchanged.
- **ATLAS foundation (branch `academy/atlas-foundation`):** local Module 0 prototype only — not merged, not packaged, not deployed; public activation stays blocked pending approval of its recovery/native storage contract and public packaging decision.

## QA7 packaging candidate (not deployed)

- **Status:** branch `academy/qa7-packaging-candidate` created from the accepted product P7 `2c0485a9c939d772fee549236d3d8edc46cb5a4a` (Sentier V2 Integration 05, all approved work of PR #52, #53/#54 and #55; #53 is already included in #54). The branch adds packaging tooling only (`release: qa7`, pinned product P7, `qa-fixes.json` empty); no merge, tag, deployment, workflow change, Cloudflare change, mobile change or Personal Alpha change.
- **Preserved controls:** `build-qa.py` / `verify-qa.py` keep the product SHA pin, clean tracked-tree guard, untracked-file exclusion, ancestry check, independent Git diff recomputation, empty QA fixes, independent inventory reconstruction from pinned product blobs and local integrity references, byte-exact CSP templates, Academy/Runner separation and Cloudflare Workers Free limits (20,000 files, 25 MiB each). Unauthorized `QA_PRODUCT_COMMIT` overrides and old QA5/QA6 product pins are refused; QA6 remains reproducible from its historical source `e96fda55d79c4b41de68b8067cc2713c630588b5` and product P6 `855d41b5b82263d1eaf2f795fadee6c4d7813ae5`.
- **Inventaire Academy :** 149 fichiers avec les 3 licences OFL des polices (`fonts/JetBrainsMono-OFL.txt`, `fonts/Nunito-OFL.txt`, `fonts/NunitoSans-OFL.txt`) incluses explicitement avec leurs octets Git approuvés (QA7-PKG-001) ; aucun autre fichier TXT n’est copié.
- **Experimental components:** the hosted Academy bundle keeps `atlas/js-runner-origin.json` exactly `{"runnerOrigin": null}`, retains only the Python Runner in its `frame-src`, and contains no JavaScript Runner, QuickJS, prototype or development artifact; the Runner likewise contains only the Python Runner sources, Pyodide runtime and verified wheels. ATLAS HTML/CSS and experimental JavaScript modules remain in the product behind their existing loopback and explicit opt-in gates (products unchanged); no hosted ATLAS/JavaScript access or new public endpoint is added. JavaScript durable credit remains zero (product unchanged; targeted tests).
- **QA6 history:** the QA6 deployment section above and the historical tools on `academy/checkpoint-qa` (`e96fda55…`) are unchanged; QA7 packaging does not alter them.

## QA8 packaging (never deployed on its own; included in QA9)

- **Product P8** `4036c4ce20ed7f1e250c42691ab392e851ef34da`: QA7 + JavaScript Module 2 passport (#57) + DOM Module 3 `@5` (#58) + ATLAS-HOST-01. `qa-fixes.json` stays empty; earlier product pins (QA5, QA6, QA7) are refused.
- **ATLAS becomes available on the private QA site** (Modules 0–3). The repository keeps `atlas/hosted.mjs` at `null`; only `build-qa.py` writes the two exact https origins, and `verify-qa.py` compares them byte for byte. Any other origin stays disabled.
- **Third bundle `js-runner`**, rebuilt from an explicit file list (no probe or test file), with its own `_headers`. Deployment order: Python runner, JavaScript runner, Academy. Rollback tag: `academy-qa/rollback-js-runner-<version-id>`.
- **Before deployment:** `deploy/test_qa_hosted_browser.py` runs the built bundle on three local TLS origins with the exact headers. It does not check Cloudflare itself.
- **Rollback to QA7:** roll back Academy alone. QA7 ignores ATLAS data without deleting it, but cannot import a global v2 backup that contains ATLAS.

## QA9 (deployed 2026-12-24)

- **Deployed:** tag `academy-qa/deploy-2026-12-24-qa9`, source `d247bf75e773e8d5e12950b0244069484c9e2ac2`, run `51639980010`, approved by the founder, 43/43 external checks. Workers: Academy `ba751ec6-672a-43c9-b715-cfd8d89e6e58`, Python runner `296b5bc7-372c-4bdf-82ea-6a02c7884cc7`, JavaScript runner `96c4880e-9c58-4b74-8186-eb08d48c43ef`. Real use behind Access: not tested yet.

- **Product P9** `478d2dc2bad8dc6f53c68db2d86b2a2d9bac0f61`: QA8 + ATLAS Module 4 (forms and interactive apps). Same three Workers, same CSP and same limits.
- **JavaScript Runner inventory:** four more files (`forms-runtime.mjs`, `forms-dom.mjs`, `forms-guest.mjs`, `shared/forms-protocol.mjs`). The QA8 product pin is refused.
- **Rollback:** the previous deployed version is QA7 (see QA8 section). If a QA8 build is ever used, the QA9 JavaScript Runner still serves it. Module 4 work stays on the device. QA8 ignores Module 4 work inside an imported backup: keep the backup file.

## QA10 (prepared, not deployed)

- **Product P10** `18b8ff41169da9f5c3806012233d61935dfef5d7`: QA9 + one page per exercise for Modules 2 and 3, ATLAS Module 5 (lists and data), Module 6 (quality, security and speed), clearer ATLAS home page, module preloading. Same three Workers, same CSP and same limits. No new file in the JavaScript Runner; three of its files changed (page contract version 2). The QA9 product pin is refused.
- **Order matters:** the JavaScript Runner goes first. It still serves the QA9 page.
- **Rollback to QA9:** roll back Academy alone. Module 5 and 6 work stays on the device, and QA9 keeps it without counting it.

## QA11 (prepared, not deployed)

- **Product P11** `697eaa888eba9358c9feebee1e712c2bc6d748c7`: QA10 + the "Run Harbor & Pine" path, a Python project on the shop's orders, instructions at the top of Python projects, a shorter Passport and Python home, unsaved Finance text offered again after a reload, and the results of the month first in "Run a quarter". Same three Workers, same CSP and same limits.
- **It replaces QA10:** publish one or the other. From QA9, the deployment goes straight to QA11.
- **Order matters:** the JavaScript Runner goes first. It still serves the QA9 page.
- **Rollback to QA9:** roll back Academy alone. New work stays on the device, and QA9 keeps it without counting it.

## QA12 (prepared, not deployed)

- **Product P12 final** `42e421644c2c4355c4ed51a7def45840d743d5fe`: QA12 reviewed content (QA11 + ATLAS Module 7 "Talk to a server", ATLAS Module 8 "Measure and improve", code keys above the phone keyboard, a short lesson before the first HTML and CSS exercises, JavaScript errors that say what to do, a Learn page that opens what it lists, a shorter Passport, exercise lists and results that use the width of a phone, more precise advice on Python errors, passed ATLAS exercises offered again after a week, earlier HTML and CSS versions that can be restored, a Backup page that starts with its button, lessons shown before the code in ATLAS and Python, one explanation per cause of failure, Settings and Finance lists that fit a phone, failed Python checks that say what must be true, and `py6.export` version 2 (its random check could refuse a right answer), and negative answers that can be typed on a phone number pad. Same three Workers, same CSP and same limits.
- **It replaces QA10 and QA11:** publish only the latest one. From QA9, the deployment goes straight to QA12.
- **Order matters:** the JavaScript Runner goes first. It still serves the QA9 page.
- **QA12 final fixes included in the product:** `forms` evidence provenance schema v2 (frozen assistance level per attempt, explicit v1 migration; legacy uncertain attempts are `with-help` + new evaluation required), HTML-valid number-field sanitization, Python Runner worker-generation recovery with Service Worker cache `skilltrail-python-runner-314.0.8-v5` (QA9 v3 profiles refresh), and restored WebKit save-indicator coverage. The former QA12 pin `22ce0cf1e4244314b015231836d54748dfad0806` and old QA12 publication links are obsolete.
- **Rollback to QA9:** roll back Academy, Python Runner and JavaScript Runner together to the QA9 Worker versions. QA9 keeps all device data intact: it does not rewrite or destroy `forms` v2 or other newer records. Because QA9 does not understand ATLAS `forms` v2, it refuses the ATLAS section with its documented newer-version message and leaves it untouched until the updated QA12 final is restored (keep the original backup file; v1 backups remain readable by QA9). Check that the QA9 Python Runner cache `v3` is served after rollback; a first load can briefly keep the newer cache until the Service Worker refreshes.

## QA13 (deployed 2026-12-29)

- **Product P13** `2e028c37c2c6caad61d943e3ea38b29be6f95bfa`: QA13 accepted after review 02 and retry 03, including on-demand loading of Python, ATLAS and backup/search modules, lab retry intents that keep unsaved work, read-only ATLAS drafts that block an automatic Python reload, deterministic Python lab opening, and a Forms reevaluation notice stable across merge order. Same three Workers, same CSP and same limits.
- **It replaces QA12 final:** publish only the latest one. From QA12 final, the deployment goes straight to QA13.
- **Runners unchanged in source:** the Python Runner and JavaScript Runner executable files are identical to QA12 final. Only the SHA-bound generated configuration (`servedSha` in `academy/atlas/js-runner-origin.json`, `runner/config.json` and `js-runner/config.json`) changes with the packaging commit. The Python Runner Service Worker cache remains `skilltrail-python-runner-314.0.8-v5` (D-273: no cached Python file changed).
- **Rollback to QA12 final:** roll back the three Workers to the QA12 final versions together (or rebuild the reproducible QA12 final commit `9c8712bebd2b0b10d6e916447c031af67fb2a813`, tag `academy-qa/deploy-2026-12-28-qa12-final`). QA12 final reads the same storage schemas and rejects nothing that QA13 writes; keep an original backup file before any rollback.

## QA13.1 (deployed 2026-12-30)

- **Product P13.1** `e5a0f2f90c287aea0d4e878424bc2af9925cd383`: QA13 plus QA13-LIVE-001 to 006. Python work saved while IndexedDB is unavailable is found again when it returns; an older copy of uncertain origin is never merged or overwritten without the learner's choice on the Backup page (`Add this work`, `Keep it aside`, `Download this copy`; `Continue with this copy` where IndexedDB was never used).
- **JavaScript Runner changed:** `runner.js`, `worker.js` and `forms-runtime.mjs` no longer count the engine's start in the learner's one second. Deploy the three Workers together. The Python Runner is unchanged; its cache stays `skilltrail-python-runner-314.0.8-v5`.
- **Rollback to QA13:** roll back the three Workers together (or rebuild `f212475bdbf1cc5524bc4b7a26f6ad73b1480ea0`, tag `academy-qa/deploy-2026-12-29-qa13`). The Python document format is unchanged and QA13 ignores the new markers, but QA13 does not show work left in the older local copy: keep a backup file before any rollback.

## QA13.2 (deployed 2027-01-01)

- **Product P13.2** `0c5627d002b8baf6a0a993d94e8ae0e985bf06f1`: QA13.1 plus these changes. The result comes into view after a run (Python and ATLAS). The passport dates each practised skill, tells a failed try from "never tried" and lists the exercises to work on again. The history of an ATLAS exercise stays open when the page is drawn again. The ROAS lesson names its mobile unit (trial, nothing is synced).
- **Runners unchanged in source:** only the SHA-bound generated configuration changes. Deploy the three Workers together.
- **Rollback to QA13.1:** roll back the three Workers together (or rebuild `0fdd7ffe1e84135409d037b543372358bff9131b`, tag `academy-qa/deploy-2026-12-30-qa13-1`). No stored data changes: QA13.2 computes the new views from what QA13.1 already saves.

## QA13.3 (deployed 2027-01-01)

- **Product P13.3** `8031f2eeb15154c0c5efd050f90c2887235afea1`: QA13.2 plus the fixes of pull request 239. A lab that finishes loading, or a program that ends, no longer takes the cursor or the click of the learner. A typed Finance answer comes back after a reload of the tab. A missing older Python copy no longer blocks the full backup. On a phone, results, corrections and errors come into view.
- **Runners unchanged in source:** only the SHA-bound generated configuration changes. Deploy the three Workers together.
- **Rollback to QA13.2:** roll back the three Workers together (or rebuild `77a321bcf456a1c958d10b328a8b9ad1dc254003`, tag `academy-qa/deploy-2027-01-01-qa13-2`). The saved formats and the backup format are unchanged; the unsent Finance answers stay in the tab and QA13.2 ignores them.

## QA13.4 (prepared, not deployed)

- **Product P13.4** `0565cd58ea147a3d9337375928b47f7f75d08856`: QA13.3 plus the fixes of pull request 241. An import of Python work or of a project says "Imported" only once the browser confirmed the save. A cut database is reopened instead of being reported as another tab. The Python result is shown beside the code, with a button to the line of the error. Code, outputs and sheets are left alone by a page translator. The library keeps its search and its open formula while Python loads. Spreadsheet cells and sliders have names for screen readers.
- **Python Runner changed:** `runner.mjs`, `worker.mjs` and `harness.py` no longer count the start of Python or the arrival of pandas in the learner's time. Its cache becomes `skilltrail-python-runner-314.0.8-v6`. The JavaScript Runner is unchanged in source. Deploy the three Workers together.
- **Rollback to QA13.3:** roll back the three Workers together (or rebuild `d047b7758613e66748b0331cd7e58f25c3d1184f`, tag `academy-qa/deploy-2027-01-01-qa13-3`). The saved formats and the backup format are unchanged.

## QA14 (prepared, not deployed)

- **Product P14** `0862ec50fcfe908d630eeee1a6841e231b54c365`: QA13.4 plus the fixes of pull request 243. Dates and times of the code history, of the attempts and of the Passport follow the learner's clock. Long lines of code can be read with the keyboard in Safari. Headings of Practice are in order, and areas to open are at least 24 px high. On a phone, the bottom bar no longer hides what the keyboard reaches or the end of a result.
- **Runners unchanged in source since QA13.4:** coming from QA13.3, the Python Runner changes as said above. Deploy the three Workers together.
- **Safari pages left open during the deployment:** close the tab and open the Academy again. Python and ATLAS may refuse to open in the old page.
- **Rollback:** roll back the three Workers together to the version deployed before (QA13.4, or QA13.3 if QA13.4 was not deployed: rebuild `d047b7758613e66748b0331cd7e58f25c3d1184f`, tag `academy-qa/deploy-2027-01-01-qa13-3`). The saved formats and the backup format are unchanged.

## QA15 (prepared, not deployed)

- **Product P15** `b827d483b47ef81554838f823b8821d9b821123f`: QA14 plus the fixes of pull request 244. A laboratory opens after an update even in a Safari page left open. After months of Python practice, the whole backup is possible again: the oldest versions of the code stay on the device only, and the page says so. Today and the Passport stay usable with thousands of results.
- **Runners unchanged in source since QA13.4:** coming from QA13.3, the Python Runner changes as said for QA13.4. Deploy the three Workers together.
- **Safari pages left open during this deployment:** close the tab and open the Academy again. The repair works from the next deployment on.
- **Rollback:** roll back the three Workers together to the version deployed before (from QA13.3: rebuild `d047b7758613e66748b0331cd7e58f25c3d1184f`, tag `academy-qa/deploy-2027-01-01-qa13-3`). The saved formats and the backup format are unchanged.

## QA16 (prepared, not deployed)

- **Product P16** `6b475c521e8a9f730f1958560deb9461ca536a94`: QA15 plus the fixes of pull request 247. What goes wrong is said and can be repaired: laboratories, Python and packages lost on the way, a whole backup that is refused, projects exported and imported back, pages left open for days.
- **The Python Runner changes** (`index.html`, `runner.mjs`, `worker.mjs`, `harness.py`, `sw.js`): cache `skilltrail-python-runner-314.0.8-v7`. Deploy the three Workers together. The new cache also repairs a Firefox browser that kept half a file of Python. The offline copy refuses a Pyodide file whose size differs from `SIZES` in `sw.js`: change these sizes with the Pyodide version.
- **Rollback:** roll back the three Workers together to the version deployed before. The saved formats and the backup format are unchanged.

## Known anomalies

- **CP-014** (open/monitored): the browser test `test_project_workspace` failed once in three full local runs of `academy/tests/browser/test_python.py` (Chromium, 2026-12-16), then passed alone and in two further full runs; CI passed. Cause not established (no assertion text kept). QA5 repeated targeted passes are in `QA5-RELEASE-GATE-REPORT.md`; ten consecutive executions and the full final matrix are in `FORGE-FINAL-GATE-01-REPORT.md`. If it happens again, keep the full pytest output.
- **QA-005 / QA-006 / Review 03** (fixed and deployed in QA6): first Runner load after QA4→QA5 deployment in an existing QA4 profile can execute the cached QA4 `runner.mjs`, which rejects `.html` project files (`bad project file`) until Service Worker `v3` activates. The fix presents the cache cause provisionally and reports the real persistence state of the code from that run: IndexedDB confirmation permits a reload suggestion; a pending write says `Saving… Do not reload yet`; a read-only tab or write failure says that code is not saved and points to `Export (.zip)` (which protects only the current unsaved file in the editor, not earlier unsaved edits in other files) before reload. Any newer edit invalidates the old reload advice and blocks an old asynchronous confirmation from applying to the new content; the editor save indicator reports newer edits separately. An actionable message is kept if the problem persists after reloading. The old-cache first-load scenario was not reproduced on hosted QA6. See `PROTOCOL.md` and the review reports.
- **CP-006 / UX-002 / UX-004** remain open; no real screen reader/device was available for CP-006 (NOT TESTED).
