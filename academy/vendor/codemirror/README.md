# CodeMirror 6 bundle (optional project editor)

`codemirror.bundle.mjs` is a vendored, minified ES module built from the
pinned packages in `package.json` / `package-lock.json` with `entry.mjs`.
Academy loads it only when a learner ticks "Use CodeMirror in projects"
(Python Workspace → Your projects). It is served from Academy's own origin:
no CDN, no network at run time. The plain textarea remains the default and
the fallback.

- Size: 401 kB minified, about 134 kB gzip-compressed.
- Licence: MIT for every package in the bundle (`LICENSES.txt` keeps each
  notice, as MIT requires for redistribution).
- No `eval` or `new Function` (checked by a test): it runs under Academy's
  CSP (`script-src 'self'`). CodeMirror injects its styles in `<style>`
  elements, allowed by `style-src 'self' 'unsafe-inline'`.

Rebuild (needs npm):

    cd academy/vendor/codemirror
    npm ci
    npx esbuild entry.mjs --bundle --format=esm --minify --legal-comments=none --outfile=codemirror.bundle.mjs
    rm -rf node_modules

The build is reproducible: the same inputs give the same file (sha256
recorded in the test `academy/python/projects.test.mjs`).
