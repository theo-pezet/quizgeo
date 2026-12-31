# Python workspace storage, format 2 (IndexedDB) — migrated from format 1 (`skilltrail.python.v1`)

**Where (tranche 4).** The Python workspace keeps one validated document in IndexedDB, database `skilltrail-python`, object store `kv`, on Academy's origin (never the runner's):
- `state`: `{ text, rev }` — the document below as JSON, and a revision number checked on every write;
- `meta`: where the data came from (`migratedFrom: { key, sha256, at, chars }`), `verified`, `verifiedAt`.

It is independent of the Finance Lab save (`skilltrail.academy.finance.v3`) and shares only the tab lock, so one tab writes at a time. Finance data are never read or written by this code, and Python data never enter the Finance save.

```json
{
  "schema": "skilltrail.python", "version": 2,
  "exercises": { "py0.ctr": { "head": "<revision id>", "revisions": [ { "id": "…", "at": "ISO date", "kind": "autosave|run|test|reset|import|start", "code": "…" } ] } },
  "attempts": [ { "id": "…", "exerciseId": "py0.ctr", "version": 1, "evaluationRef": "py0.ctr@1", "at": "…", "seed": 123, "mode": "tests|questions", "passed": 2, "total": 2, "ok": true, "passedTests": ["…"], "failed": [], "context": { "review": "python.dictionaries.write" } } ],
  "help": [ { "id": "…", "exerciseId": "py0.ctr", "type": "hint-1|hint-2|hint-3|solution", "at": "…" } ],
  "reviews": { "utm-url-cleaner": { "checked": [0, 2], "at": "…" } },
  "projects": {
    "campaign-report": {
      "id": "campaign-report", "entry": "main.py", "template": "campaign-report", "updatedAt": "…",
      "files": { "report/kpis.py": { "type": "python|test|data|readme", "head": "<id>", "revisions": [ { "id": "…", "at": "…", "kind": "autosave|run|test|reset|import|start|restore", "content": "…" } ] } },
      "deleted": [ { "path": "old.py", "at": "…", "file": { "type": "…", "head": "…", "revisions": ["…"] } } ]
    }
  }
}
```

`context` (optional) records that an attempt was made in a Python Review. `template` names the course template a project started from. `deleted` keeps the last 20 deleted files with their history (restorable).

## Évaluation : référentiels figés (CP-003)

- Un référentiel d'évaluation est la correspondance immuable `test/question attendu → compétence` d'un exercice, pour une version donnée. Il vit dans `academy/python/referentials.mjs`, indexé par `<exerciseId>@<version>`.
- Les nouvelles tentatives enregistrent `evaluationRef` (ex. `py0.ctr@1`) ; le champ doit correspondre à `exerciseId@version`. Il est ajouté par l'interface lors de chaque tentative (question ou tests).
- Une tentative historique sans `evaluationRef` est résolue par son couple `exerciseId` + `version` dans les référentiels figés, sans utiliser les objectifs actuels de l'exercice. Si aucune entrée n'existe, ou si un référentiel connu pointe vers une compétence inconnue, la tentative reste conservée mais n'est pas créditée : elle est listée dans `unresolved` (signalé dans le passeport et les revues).
- Ne jamais modifier une entrée existante. Pour faire évoluer les tests ou objectifs d'un exercice : incrémenter `version`, ajouter une nouvelle entrée, puis enregistrer la nouvelle empreinte avec `node academy/tools/python-referentials-manifest.mjs --write` (le script refuse toute modification ou suppression d'une entrée historique). `referentials.test.mjs` échoue si la définition courante diffère de l'entrée figée ou si le manifeste `referentials.manifest.json` ne correspond plus.
- `evaluationRef` est optionnel pour la compatibilité : le format de sauvegarde reste 2, les anciennes sauvegardes s'importent sans migration et les tentatives historiques ne sont jamais réécrites.
- **Correspondance historique vérifiée au 2026-12-17 :** les exercices Python actuels sont tous en version 1 et leur historique Git n'a connu que des ajouts d'exercices, de modules et de compétences ; aucun nom de test ni mapping objectif→compétence d'un exercice existant n'a été retiré ou modifié. Le corps du test `py4.bootstrap/test_reproducible` a été précisé dans `1573ad0` sans changer son nom ni sa compétence ; les templates de projets ne sont pas auto-évalués. Limite : le référentiel fige les noms de tests/questions et leur compétence, pas le code source des tests.

## Migration from format 1 (`localStorage`)

Run once per browser, by the tab holding the write lock (`python/idb.mjs`):
1. **Nothing in IndexedDB and a format-1 save exists:** the old text is validated first (an unreadable save is not migrated and stays untouched; the page says so). Then the document **and** the record of its origin (sha256 of the old text) are written in **one transaction**: an interruption leaves either nothing or both.
2. **Verify:** the stored text is read back and compared (or validated, if the workspace has already written); only then is `meta.verified` set and a marker written in `localStorage` (`skilltrail.python.migration`: date, sha256, where the old copy is kept).
3. **The format-1 key is never deleted** by this code. It stays as an archive until a later, explicit action.
4. **Idempotent:** with a document in IndexedDB, nothing is migrated again.
5. **An older Academy tab that still writes format 1** after the migration: its change is detected (the hash differs), merged with the import rules (nothing already in IndexedDB is overwritten; differences are reported), and the recorded hash is updated.
6. **A tab without the lock** never migrates: with nothing in IndexedDB yet, it reads the format-1 save read-only.
7. **IndexedDB unavailable** (old browser, blocked storage): with no fallback marker and no trace that IndexedDB was ever used, a valid format-1 or format-2 local copy stays editable (the first write records a v2 pending marker); an unreadable local copy is never overwritten. If IndexedDB was already used, an unresolved older copy is kept read-only and the learner is told to try again later. The Backup page offers `Continue with this copy` only when IndexedDB has never been used, after proposing a download.

## Fallback provenance and uncertain-copy exit (QA13-LIVE-005/006)

`localStorage` also holds technical markers, separate from the Python document and backups:

- `skilltrail.python.fallback`: `{ version: 2, state: "pending" | "reconciled" | "conflict" | "aside", textHash, previousHash?, expectedHash?, foundHash?, reason?, since, updatedAt, writes, reconciledAt?, source? }`.
- `skilltrail.python.primary`: `{ version: 1, at }`, written once IndexedDB has been used in a writable tab.

Every confirmed fallback write records the exact SHA-256 of the new text (`textHash`) and of the text present before the write (`previousHash`) before writing the local document; SHA-256 is synchronous and does not depend on `crypto.subtle`. A cut between the two writes leaves the previous text, which is accepted through `previousHash`; a cut before the first fallback text writes no document and creates no conflict. Any other text, a missing/invalid/incomplete proof, an old pending marker without a fingerprint, or a change after reconciliation is a divergence: it is never merged automatically, it is marked `conflict` persistently, and a new outage or fallback write cannot turn it back into `pending`.

When IndexedDB works and an older local copy is unresolved (diverged fallback, modified format-2 copy without a marker, unreadable copy, old marker without sufficient proof), the Backup page explains in simple English what the copy adds (exercises, attempts, projects) and offers:

- **Add this work**: `mergeBackup` with the existing additive rules (nothing overwritten, saved head kept, revisions kept in history). Resolution is recorded as `reconciled` with the snapshot fingerprint only after the IndexedDB write is confirmed and the copy is verified unchanged. A conflicting record id or a failed write leaves the copy unresolved and preserved.
- **Keep it aside**: writes marker state `aside` with the copy fingerprint, performs no merge, leaves `skilltrail.python.v1` byte-identical and downloadable from Backup, and makes complete backups possible again. If the copy changes later, the question returns. An unreadable copy offers only download and Keep it aside; a read-only tab shows an explanation with no active buttons.
- **Continue without it**: offered only when a copy was recorded and its text is no longer on this device. Removes the fallback marker and nothing else, and makes complete backups possible again. A copy that comes back is asked about again.
- **Download this copy**: downloads the exact local text without changing anything.

After Add or Keep it aside, complete global v2 export works again (including after reload). A format-1 change from an older tab next to a verified migration still follows rule 5 (automatic additive merge). A format-2 change without a marker next to IndexedDB is never merged automatically and uses the same Backup choices.

Format-1 documents (in `localStorage`, in backups) are read and upgraded in memory (version 1 → 2, `projects: {}`); nothing else changes.

Tested: Node unit tests on an in-memory IndexedDB stand-in (migration, idempotence, interruption, unreadable save, older tab, another tab, full disk) and browser tests on real IndexedDB (migration with the old key unchanged and the marker written, reload without re-migration, older-tab merge, unreadable save kept).

## Revisions

- **Autosave.** The code is saved 0.5 s after typing stops. An autosave replaces the previous autosave if that one is less than 2 minutes old.
- **Kept revisions.** Run, Test and Reset create revisions that are kept. Reset keeps the replaced code in the history.
- **Putting a version back** adds a `run` revision on top. A reset starts a new line of evidence (old hints stop counting), so putting back code from before a reset turns that reset into a `run` revision, unless the exercise was fully passed since. Old code never becomes a new proof.
- **Cap.** At most 40 revisions per exercise. The oldest go first; the head is never removed.

## Evidence

- Only test runs and answered questions are attempts. A plain run is not evidence.
- Hints and the solution are recorded once per exercise, with their date.
- Documentation, Stop and crashes of the runtime are never recorded against the learner.
- `context.review` marks an attempt made in a Python Review.

Two readings of the same records, both computed, never stored:

**1. The exercise status** (the label next to each exercise, `status()` in `store.mjs`) describes the exercise's history: it is based on the **first passing test run** and the help seen before it.

| Status | When |
|---|---|
| *Passed on your own* | The first passing test run came before any help |
| *Passed with n hints* | Hints were seen before the first passing test run |
| *Passed after seeing the solution* | The solution was seen before the first passing test run |
| *…then again on new data* | After the solution, another passing test run used a different seed |

It is a history, not a claim of skill: "then again on new data" shows that the code generalises, not that the learner can write it alone.

**2. The skill evidence** (Skill passport, Reviews) follows the evidence policy, currently **`python@2`** (`python/evidence.mjs`; PYTHON-WORKSPACE.md §3): per skill and per test objective; hints stop counting after a reset and 7 days; **a seen solution never stops counting on its exercise**; the same code passing again is a generalisation; retention needs success on your own on two different activities at least 7 days apart. Policy `python@1` (where a seen solution expired like hints) can still be computed on the same records. Records are never rewritten when the policy changes.
## Projects

- A project is a few text files with one entry point (a `.py` file that is not a test). Path rules, sizes and types: PYTHON-WORKSPACE.md §2 "Projects and imports".
- **History per file**, same autosave rule as exercises; "Put back" an older version adds a `restore` revision on top (nothing erased); 30 revisions per file.
- **Deleting a file** asks for confirmation and moves it, with its history, to `deleted` (last 20 kept, restorable). The entry point cannot be deleted.
- **Every change works on a copy**, validated before it replaces the project.

## Failures

- **Unreadable save:** it is never overwritten. The workspace works in memory and asks the learner to export.
- **Changed by another tab, or no tab lock:** saving is paused, with a message. In IndexedDB, every write checks the revision number in the same transaction: a write from another tab in between stops this one ("changed in another tab… reload").
- **Storage full (`QuotaExceededError`) or refused:** the code stays on screen, saving stops with "no room left… export it", and nothing half-written is kept (the transaction is aborted).
- **Runtime crash:** it cannot lose code, because code is saved by Academy before each run.

## Backup (`skilltrail.python.backup`, version 2; version 1 still accepted)

The backup file is `{format, version, notice, exportedAt, data}`, where `data` has the format above.

**Import:**
1. The file is validated completely first. An invalid file changes nothing.
2. Revisions, attempts and help records are merged by id.
3. When both sides moved the same exercise to different code, our head stays the head and theirs goes into the history. This is reported as a conflict.
4. Projects are merged per file: revisions by id; for a file present on one side only, it is added unless a file with the same name in another case exists (conflict). A project absent here is added whole.

**Not tamper-proof:** anyone can edit this JSON. It records practice, not certification.

The global Academy backup (`skilltrail.academy.global-backup`, page **Backup**) embeds this native Python backup as its Python section in both version 1 (compatibility: Finance + Python + preferences) and version 2 (additive: Finance + Python + ATLAS + preferences); its limits, preview, merge rules, adapter availability, rollback matrix and recovery journal are documented in `academy/BACKUP.md`. Failed Python writes during global import restore the in-memory copy and leave the persisted IndexedDB document unchanged; a complete global v2 export waits for pending Python saves and confirms the IndexedDB queue before producing any file.

**Project export and import** use `.zip` (`python/zip.mjs`, `python/unzip.mjs`); an import always creates a new project.
