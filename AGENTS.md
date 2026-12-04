# Agent notes — dsh-aryacode-polish

Hard-won rules. Each one has already cost a release or a debugging session in
this repo. `docs/releasing.md` is the full runbook.

1. **Never place files into a profile's `node_modules`.** Hand-copied files work
   until the next `pnpm install` or app start, and they leave `package.json`
   naming a different version than the files. The card, the lockfile and the
   loader then disagree about what is installed. Install from GitHub main (or the
   frozen market card).
2. **Updating is remove plus install again.** Publishing/tagging changes nothing
   on any machine. The generic **Update** action only reads the npm registry, and
   a bare `github:` dependency is pinned to a commit in `pnpm-lock.yaml`, so
   neither Update nor `pnpm update` moves it to newer `main`. Remove, add again,
   reload host, reload page.
3. **Two loads, not one.** Host code (`mcp/`, `entries/`, `presets/`) needs a
   plugin reload or restart; `lib/client.js` needs a page reload. Doing one and
   not the other produces either `Unknown action "…"` or a missing sidebar row.
4. **A tag is the release.** `scripts/release-git.mjs` bumps, builds, tests,
   commits `lib/`, tags `v<version>`, pushes and creates the GitHub Release. It
   never calls `npm publish`. The central market card is frozen at 0.120.0 and is
   not a version feed.
5. **The lockfile commit is the evidence.** A fresh install records main's commit
   in the profile's `pnpm-lock.yaml`; after a new commit and a remove+reinstall it
   must show the new one. Record that pair in `HANDOFF.md`; a version number on a
   card proves nothing.
6. **Run specs one file per process** (`node test/<file>.spec.mjs`).
   `node --test test/` spawns a runner this environment blocks.
7. **Release with the script**, `node scripts/release-git.mjs <x.y.z>`, so the
   order bump → changelog → build → test → commit → tag → push → GitHub Release is
   never partly remembered.
8. **The sidebar foot is shared, so polish stacks it.** `sidebar.footer.action` is
   one flex row owned by the shell; every installed plugin's entry is a sibling in
   it, and a new plugin must not have to guess how much room we left it. Polish
   turns that row into a column while its entries are mounted (`claimFooterRow` in
   `client/face.js`, refcounted, restored when the last one goes), so each entry
   gets a line. A horizontal foot meant a width contest, and our status text
   crushed a remote-access plugin's button to `Rem…`. `test/client-face.spec.mjs`
   pins the stack.
9. **Design before you draw.** Every new or edited surface follows `docs/gui.md`:
   DSH tokens only (never a literal colour), the 8 px spacing grid, the 12/13/14
   type hierarchy, explicit hover/press/disabled/focus-visible states, empty,
   loading and error states for every list, and keyboard reachability. Management
   surfaces (the MCP page, the settings pages) follow AryaInfer's density;
   sidebar chrome copies the Shell's own row metrics — the GitHub row is
   44 px / 24 px picture / 14 px label because `ui-settings-account` is, not
   because it looked nice. Verify with a rendered screenshot before shipping.


## Releasing: the tag is the release

From a clean `main`, with the version already under `## [<version>]` in
`CHANGELOG.md`:

    node scripts/release-git.mjs 0.121.0

It sets `package.json`, rebuilds `lib/client.js`, runs every spec, commits the
source and the rebuilt `lib/`, tags `v0.121.0`, pushes `main` and the tag, packs
the tarball and creates the GitHub Release with the tarball and its sha256. There
is no npm publish and no catalogue step. The central market card stays frozen at
0.120.0; never hand-edit `data/arya-plugins.json`.

A version bump, the `CHANGELOG.md` section and the `(vX.Y.Z)` commit subject land
together, and the tree must be clean. `npm pack --dry-run` is the packaging check.
There is no `prepack` or `prepare` lifecycle: pnpm would run it while fetching a
`github:` dependency and refuse the install until the package is allowlisted. The
release script rebuilds the client explicitly.
