# Releasing a plugin (and making it appear)

A release is a **git tag**, not an npm upload. `scripts/release-git.mjs` does the
whole thing; the steps below are what it does, in order, and how to verify each.

| # | Step | Where it lives | What "done" looks like |
|---|------|----------------|------------------------|
| 1 | Tag the release | the repository | `v<version>` exists on `origin`, `package.json` and the newest `CHANGELOG.md` heading agree, and the GitHub Release carries the tarball + sha256 |
| 2 | Install that tag | the profile | the dependency is `github:KonnectSuite/dsh-aryacode-polish` and `pnpm-lock.yaml` records the commit the tag points at |
| 3 | Reload the host | the running app | the plugin's host code is the new one (a page reload does **not** do this) |
| 4 | Reload the page | the browser window | the client bundle is the new one (a host reload does **not** do this) |

Most "it released but nothing changed" reports are step 2: a tag changes nothing
on any machine until that machine installs the new commit.

## 1. Tag it

```bash
node scripts/release-git.mjs 0.121.0
```

It runs, in order: preflight (clean tree, on `main`, new version, unused local and
remote tag, a `## [0.121.0]` changelog section, no existing GitHub Release), bump
`package.json`, rebuild `lib/client.js`, run every `test/*.spec.mjs` file, commit
the source and the rebuilt `lib/`, tag `v0.121.0`, push the tag then `main`, pack
the tarball, and create the GitHub Release with the tarball and its sha256.

The payload is committed on purpose: `lib/index.js`, `lib/client.js` and
`lib/index.d.ts` are what a `github:` install runs. CI fails when the committed
`lib/client.js` differs from a fresh build, so a source change cannot ship stale
bytes.

There is no `npm publish` and no market catalogue step. The central market card
stays frozen at **0.120.0**, the last npm version; it does not see later tags.

## 2. Install it on a machine

**Never copy files into `node_modules` by hand.** It works until the next
`pnpm install` or app start reverts it, and it leaves `package.json` claiming the
old commit — which is why a card can read one version while the files are another.

Use the plugin manager, or the app's own pnpm:

```powershell
cd $env:USERPROFILE\.aryacode\profiles\desktop
node "C:\Users\<you>\AppData\Local\Programs\AryaCode\resources\runtime\primary-runtime\dependencies\pnpm\bin\pnpm.mjs" add github:KonnectSuite/dsh-aryacode-polish
```

The bare spec follows `main` when it is installed and is then pinned to the
resolved commit in `pnpm-lock.yaml`. That pin is why an update is **remove plus
install again**: the generic **Update** action only understands registry
installs, and `pnpm update` will not move a `github:` dependency to a newer main
on its own. To pin a tag deliberately, install
`github:KonnectSuite/dsh-aryacode-polish#v0.121.0`.

Verify the install, not the intention:

```powershell
(Get-Content .\node_modules\@aryacode\dsh-aryacode-polish\package.json -Raw | ConvertFrom-Json).version
Select-String .\package.json -Pattern 'dsh-aryacode-polish'          # the bare github spec
Select-String .\pnpm-lock.yaml -Pattern 'dsh-aryacode-polish' -Context 0,4   # the commit
```

After installing, the app needs a **restart or a plugin reload** for host code
(`mcp/`, `entries/`, `presets/`), and a **page reload** for the client bundle
(`lib/client.js`). They are separate loads: a page reload alone leaves the old
host, and a plugin reload alone leaves the old bundle in the open window.

## 3. What the market card shows

The central card is frozen at 0.120.0. It installs that npm version and will not
offer a newer tag. That is expected, not a stale cache: install from GitHub main
for anything newer.

## Symptom → cause

| Symptom | Cause | Fix |
|---|---|---|
| Card still shows 0.120.0 | the card is frozen at the last npm release | install from GitHub main |
| New sidebar row / settings page missing | the open window still runs the old `lib/client.js` | reload the page |
| Route answers `Unknown action "..."` | the host still runs the old module; the client is new | reload the plugin (Plugins switch off/on) or restart |
| Card reads the old version but the files are new | files were hand-copied; `package.json` still names the old commit | reinstall with the plugin manager |
| A new tag exists but the profile did not move | remove+reinstall was skipped, or the lockfile still pins the old commit | remove the bundle, add the bare `github:` spec again, reload |

## Why hand-copying is the recurring bug

Every incident in this repo's history traces back to the same shape: a file was
placed into the profile directly, so the *runtime* and the *manifest* disagreed.
The card, the lockfile and the loader each read a different one of the three.
Install through the package manager and there is only one truth.