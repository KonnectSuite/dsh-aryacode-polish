# Handoff — AryaCode Polish

AryaCode Polish is **shipped and installable**, not a plan. This file is the
briefing for whoever picks it up next: what exists, which contracts cost time,
and how to release. `README.md` is the user-facing story and lists every switch;
`docs/` carries the per-feature detail.

> **Current distribution (2026-12-04): GitHub main, no npm publish.** Installs
> use `github:KonnectSuite/dsh-aryacode-polish`; `lib/` is committed; a release is
> `scripts/release-git.mjs <x.y.z>`, which tags and creates a GitHub Release.
> Updates are remove-and-reinstall. The central market card stays frozen at
> 0.120.0, the last npm version. Anything below describing npm `latest` or a
> publish step is history.

## State

- Harness: verified on AryaCode **0.2.2-alpha.2** (build
  `0.2.2-alpha.2.AryaCode.0.1.0`) on 2026-10-28 — installed from npm into a clean
  packaged profile, activation `live`, no import or duplicate-factory error, and
  the tree, icon filter and footer all render. `dsh.engines.dsh` still declares
  `^0.2.1-rc.3`, which excludes a 0.2.2 prerelease; widen it next release.
- Repo: `C:\Users\KNPhu\AryaCode\KonnectSuite\dsh-aryacode-polish` —
  **public**, `main`, clean. HEAD `e6a770b` (the trashed row leaves the tree
  right away), on top of `b3deaca` (the session trash), `303e96e` (the row menu
  closes when a shipped row acts) and `ab60f86` (the panel-capture fix), on top of
  `a889d23` (0.98.0 docs), `bc71c4a` ("feat(workspace): a spinner while working,
  a green dot when done, the folder emoji"), `6bc2faf` (footer status line),
  `3160def` (glyph colour, icon filter, row menu that keeps its slot) and
  `55e5969`.
- Package: `@aryacode/dsh-aryacode-polish`. Current version **0.120.1**.
- Distribution: **GitHub main** since 2026-12-04. The last npm release is 0.120.0
  and the central market card is frozen at it. `lib/` is committed and a release
  is a `v<version>` tag plus a GitHub Release from `scripts/release-git.mjs`.
  The profile records `github:KonnectSuite/dsh-aryacode-polish` and pins the
  resolved commit in `pnpm-lock.yaml`; updating is remove-and-reinstall.
- Dev install proof (2026-12-04): a fresh `ghmain-polish` profile ran
  `dsh plugin --profile ghmain-polish add github:KonnectSuite/dsh-aryacode-polish`;
  the dependency stayed the bare `github:` spec, the lockfile resolved
  `https://codeload.github.com/KonnectSuite/dsh-aryacode-polish/tar.gz/26b40d1a2c8e88ad802a3ba8063e02b0fd9555c0`
  (`26b40d1`, `main` at install time), and `--dump-config` composed the `polish`
  row. The update check was the same remove/add pair after the next commit: it
  resolved
  `https://codeload.github.com/KonnectSuite/dsh-aryacode-polish/tar.gz/8a1a3955068ab4a9b0832e6ef292efaa129e6cf7`
  (`8a1a395`), so the lockfile moved `26b40d1` → `8a1a395` with the dependency
  unchanged.
- Desktop-profile update proof (2026-12-07, v0.120.1): the add-workspace flow fix
  (`f2698f7`, released as `v0.120.1`) reached the running app first as a hand-copied
  `lib/client.js` hot-swap; that copy was then removed with a
  `pnpm remove` / `pnpm add github:KonnectSuite/dsh-aryacode-polish` pair in
  `~/.aryacode/profiles/desktop`, which moved the lockfile pin
  `0724a6f…` → `119c023b10297184aeecadc7e09d8b98a6e6d6ba` (`main` at install time)
  and left the installed `lib/client.js` byte-identical to the `v0.120.1` blob. A
  hot-swap is a stopgap only: it leaves the lockfile pinning an older commit and,
  through the pnpm store hardlink, edits a store object in place — always finish
  with this remove/add pair.
- **Not preseeded into the AryaCode installer**, by the user's decision: the
  installer ships the market, the better sidebar and the engineering bundle;
  polish and local-llm are market-only, so users install and update them from the
  market without an app release.
- One switch per feature; `client/switches.json` is the list, and the table below
  covers the ones with the most moving parts. **224 specs**
  (`node --test`, ~2 s) — retiring the workspace tree and the session trash took
  253 of the 463 that 0.119.0 shipped with.
- **The three Arya presets are retired** (0.119.0): `aryaStandard`, `aryaQwen` and
  `aryaClaude` are gone — `presets/`, their switches, their subpath exports, their
  Settings page, the Compaction and Engineering tabs, the `skills/` review lenses
  they mounted, and the billion-context compaction adapter that existed only to
  keep those presets from fighting bili's compactor. Nothing in this package
  registers an agent preset any more.
- Nothing was ever written to the installed AryaCode
  (`%LOCALAPPDATA%\Programs\AryaCode`) or to the installed data home. All
  verification used Dev AryaCode.

## What it ships

| Switch id | What it does | Detail |
| --- | --- | --- |
| `sessionCost` | `≈$…` pill in the composer dock from the session's recorded usage, at the published DeepSeek rates; opens a breakdown card. Host projection `polishCost`. | `entries/usage.js`, `entries/cost.js` |
| `accountBalance` | Remaining wallet in `sidebar.footer.action`, directly above the account row; renders nothing when the Host exposes no wallet. | `client/account.js` |
| `openWorkspaceFolder` | **Open workspace folder** in a Session's `…` menu. | `docs/workspace-folder.md` |
| `githubWorkspace` | Sign in with the GitHub CLI, list repositories, clone one as a workspace. Token stays on the Host, used only as git's auth header. Two accounts on one machine: pick either to browse and clone, each into its own folder, and the clone carries that account's git identity. | `docs/github-workspaces.md` |
| `workspaceSources` | **On this PC** / **GitHub repository…** behind the Workspaces **+**. | `entries/folders.js` |
| `panelScreenshot` | Camera button in the right panel: copies the open tab to the clipboard and attaches it to the message. | `docs/panel-screenshot.md` |

The sidebar workspace list is the Shell’s own again. Through 0.119.x this
package drew its own tree in that slot (`betterWorkspace`, `client/workspace.js`)
and kept an archived-session trash beside it (`sessionTrash`). Both are retired.
The seat rested on a claim about the harness that turned out not to hold: the
shipped workspace row does declare a context menu — the Shell registers Rename,
Reveal and Delete for it — and a plugin may add rows to that menu. What is left of
the seat’s intent is one contribution in `client/face.js`: `polish.workspace` adds
**Copy path** to the workspace row’s menu at order 250, between Reveal (200) and
the separator before Delete (300). Nothing in this package replaces a shipped
sidebar surface any more.

Parked, by the user's decision: right-click spelling corrections — it needs a
shell change no plugin can reach (`docs/parked-spellcheck.md`).

## MCP servers, specifically

`mcpManager` adds **Settings → MCP servers**. One page lists every MCP server in
the profile with live health and the tools it contributes, adds servers four ways
(a 40-entry bundled catalog, GitHub search, a paste importer, a manual form),
tests a draft in a throwaway fiber before saving it, and enables, disables,
restarts and removes servers without an app restart.

The host half is `mcp/` plus `entries/mcp.js`:

- `mcp/validate.js` mirrors the bridge's own rules (the name pattern, stdio versus
  `streamable-http`, the exact `Config` shape `bridgeConfig()` hands over).
- `mcp/store.js` is `$DSH_HOME/mcp-servers.json`: atomic writes, mode 0600, a
  corrupt file renamed aside, secrets masked as `********` before the browser
  sees them.
- `mcp/manager.js` mounts one `@deepseek-ai/dsh-mcp-client` fiber per enabled
  server with `ctx.plugin`, tracks `ready`/`connecting`/`error`, and reads the
  live tool names back out of `ctx.tools.definitions()`.
- `mcp/routes.js` is the single POST route `api/polish.mcp` (`action` + payload).

Why not profile rows: the bridge's `Config` has **no volatile fields**, so
`configForms` refuses to write a row's config, and a plugin cannot create a loader
row at all. Runtime mounting is the seam that exists; `docs/mcp-servers.md`
records the trade-off (these servers do not appear in the Plugins page).

Verified in the development app on 2026-10-31 (0.106.1): a catalog install of
`@modelcontextprotocol/server-memory` tested at 7.3 s and 9 tools, the card then
`ready` with the same 9 tools; a full app restart remounted it from the store
with no page interaction (two child processes before the page was opened);
Disable dropped the child and persisted `enabled: false`, Enable brought it back;
GitHub search returned live results (`microsoft/playwright-mcp`, 38,902 stars).
Screenshots live in `docs/mcp/`; the how-tos (catalog, GitHub, paste, tokens, remote HTTP, export/import, failure modes) are `docs/mcp-servers.md`.
## Shape of the package

```
cordis.patch.yml      one `- insert:` with one row, id `polish`, bare package name
entries/registry.js   THE feature list — one entry per feature, nothing else
entries/polish.js     the row: Config derived from the registry, apply(), mount/unmount
entries/config.js     accessors: resolve / flag / list / text
entries/usage.js      fold: model-attributed usage out of the session event log
entries/cost.js       polishCost projection + dated rate table + pricing
entries/folders.js    workspace sources: OS folder chooser / folder list
entries/github.js     GitHub CLI auth, repo listing, clone (Host side)
client/face.js        browser face: shell surfaces, menus, cost pill, balance line
client/arya.js        the shared style primitives every page draws on
client/money.js       wallet choice + amount rendering (inlined into the bundle)
client/account.js     granted, timeout-bounded balance read (inlined)
client/switches.json  browser half of the seam: one entry per switch
scripts/build-client.mjs  wraps the client modules into lib/client.js
lib/client.js         generated (≈516 KB) — never hand-edit, `pnpm build:client`
lib/index.js          mount point, re-exports the row
locale/en.json, zh.json  card title + description (keys must match)
```

### Adding a feature

1. One entry in `entries/registry.js`
   (`{ id, label, description, defaultOn, mount? }`) — that entry *is* the
   volatile switch, because the row's `Config` schema is derived from the list.
2. One matching entry in `client/switches.json`, or `test/client-face.spec.mjs`
   fails the parity check in either direction.
3. Put anything testable in a plain ESM module and let `scripts/build-client.mjs`
   inline it (`export ` is stripped); keep `client/face.js` to hooks and markup.
4. A row in the README `Switches` table — `test/docs.spec.mjs` fails when a switch
   is missing there, and the README may not claim an "N features shipped" count.
5. Test: host logic in `test/*.spec.mjs`, then `pnpm test`, `pnpm pack`, install
   into Dev AryaCode, verify in the browser, commit, release.

## Contracts that cost real time

- **A row's config namespace is the ROW ID, not the slot key.**
  `ctx.get('configForms').get('polish')` is the live form. Registering the slot
  still uses the key `` `@aryacode/dsh-aryacode-polish#polish` ``. Mixing them up
  yields `state.status === 'unavailable'` and the page silently shows
  "This row has no configuration to change."
- A config field must be `.volatile()` to reach the settings domain, and its value
  arrives as an accessor `{ get() }` — unwrap with `flag()`/`text()`/`list()`,
  never `=== true`.
- A volatile-only change does **not** re-run `apply()`. `entries/polish.js` mounts
  and disposes features from `loader/volatile-update`.
- Declaring `dsh.client` obliges `exports['./client']`, and the `id` inside
  `window.__ModuleLoader__.load({ id })` must equal the package name. The bundle's
  row in `cordis.patch.yml` must name the bare package specifier: the Shell
  classifies a client row by `exactPackageSpecifier`, so a `/polish` subpath is
  rejected and yields no client entry.
- There is **no bundler** for the face: the build is a text wrapper. Anything you
  `require` must come from the Shell's frozen module table — in practice only
  `require('react')`; everything else has to be inlined from source.
- The client session contract exposes **no events** (`ISession`,
  `SessionSnapshot`). Anything derived from the log must be a host projection via
  `ctx.sessionProjections.register(...)`, which is a ctx effect: disposal follows
  the fiber..
- **Slot geography matters.** `SidebarRoot` renders `footerActions`
  (`sidebar.footer.action`) *above* `settingsArea` (`sidebar.settings` →
  `settings.launcher` → the account row). Nothing documented renders below the
  login; the only way is shadowing `settings.launcher`
  (`replaceRisk: 'shadows-shipped-ui'`), which means reimplementing the account
  row and its menu. The user chose the footer action.
- An account read must be **granted and bounded**:
  `remoteAccess.whenAccess('account/watch', …)`. If the grant never arrives and
  nothing times the read out, the promise never settles — the line stays empty
  for the life of the page. `client/account.js` uses a 10 s ceiling and starts the
  call before the effect's yielded disposer.
- The market badge still reads **"Host requirement unknown"** even with
  `dsh.engines.dsh` declared and the package on npm. That is market-side; the same
  declaration does feed the compatibility filter
  ("Hid 0 plugins incompatible with DSH 0.2.1-rc.3").

## Editing these files

Never round-trip them through PowerShell string operations. `Set-Content
-Encoding utf8` writes a BOM that kills the specs (`SyntaxError: Unexpected token
''`), and a `-replace` round-trip once stored cp1252 bytes (`—`, `…`, `≈`)
that shipped to the UI. Bump versions with `npm pkg set version=…`
(`pnpm pkg` is not implemented in pnpm 11.0.9), and rewrite JSON through node.

## Development loop

```powershell
cd C:\Users\KNPhu\.arya\github\KonnectSuite\dsh-aryacode-polish
pnpm test                 # 224 specs, node --test
pnpm pack                 # runs build:client first

# Web profile (fastest for browser checks)
cd C:\Users\KNPhu\.arya\github\KonnectSuite\AryaCode
$env:DSH_HOME = "C:\Users\KNPhu\AppData\Local\AryaCode-dev\home"
node --import tsx/esm apps/cli/src/bin.ts plugin --profile web add <tgz>
pnpm run start:web -- --no-open      # print the token URL from the output
```

- **The desktop app resolves its home from `ARYACODE_HOME`, not `DSH_HOME`**
  (`apps/desktop/src/paths.ts:31-35`, `main.ts:6`). Launching it with only
  `DSH_HOME` set makes it share the installed app's `userData` and profile, take
  the same single-instance lock, and exit silently with code 0. `AryaCode-dev.bat`
  now sets both; do the same by hand.
- The `file:` pin means a repack at the **same version is never refetched** — bump
  the version for every install, or remove then add.
- Kill the old server before starting a new one: a second `start:web` while port
  3080 is held exits silently with code 1 (`Get-NetTCPConnection -LocalPort 3080
  -State Listen` names the owner).
- `plugin --profile desktop` is refused: *"profile 'desktop' is managed
  exclusively by the Electron application"*. Desktop installs are the user's
  action in the app.
- Browser checks: Playwright core required from
  `C:/Users/KNPhu/.arya/github/KonnectSuite/dsh-engineering/`, Chromium at
  `C:/AI/AryaBenchRuntime/browsers/chromium-1248/chrome-win64/chrome.exe`. Useful
  patterns in `C:\Users\KNPhu\OneDrive\Documents\AryaAI\Fixes\devpolish*.mjs`:
  the package name text is the clickable thing (there is no "View …" link), the
  market search box is `input` index 1, and installing needs the confirm dialog's
  **Confirm install** button, not just `Install`.
- `Invoke-WebRequest` on the token URL proves nothing about a plugin: the SPA
  never names a row. Trust the boot payload and a rendered page.

## Release

From a clean `main`, with the version under `## [<version>]` in `CHANGELOG.md`:

```powershell
node scripts/release-git.mjs <version>
```

It bumps, rebuilds `lib/client.js`, runs every spec, commits source + payload,
tags `v<version>`, pushes the tag and `main`, packs the tarball, and creates the
GitHub Release with the tarball and sha256. There is no npm publish. Verify from
the remote with `gh release view v<version>` and
`git ls-remote --tags origin v<version>`.

## Market (frozen)

The central market card is frozen at 0.120.0. Do not run the market publish
scripts for a git tag, and never hand-edit `data/arya-plugins.json`. The profile
installs from `github:KonnectSuite/dsh-aryacode-polish`; the market card is only
the fallback for the last npm version.

## Open items

1. **The balance line's populated state has never been seen.** This workstation
   refuses the account platform calls (403 on the profile read), so no wallet
   exists to display; only the mounted-empty state and the unit-tested read are
   proven. Verify on a signed-in machine before trusting the number.
2. **Spellcheck stays parked** unless the user asks for it; reviving it means the
   ~10-line change in `apps/desktop/src/main.ts` described in
   `docs/parked-spellcheck.md`, shipped as a patch release of the harness.
3. The **"Host requirement unknown"** badge is a market-side gap, not a manifest
   gap.
4. Polish is deliberately **not** in the installer seed, so a machine without the
   market installed has no polish until it installs it; if that ever changes, it
   is one entry in `apps/desktop/src/starter-plugins.ts`.
5. The next features are whatever the user names — the seam is ready, and one
   feature is one registry entry plus one switch entry plus its surface.

## 0.122.0 — Skills manager; memory and hooks removed

- **Skills page** (`client/skills.js`, `entries/skills.js`, `entries/skills-fs.js`,
  `entries/skills-edit.js`): a sidebar row `skills` beside `mcp-servers`
  (`main` key `skills`, `sidebar.panellist` id `skills`, order 12), one POST route
  `/api/polish.skills`, one switch `skillsManager`. Enable/disable writes the
  harness's two frontmatter keys; delete moves the skill to
  `<dshHome>/polish/skills-trash/`. Only `<dshHome>/skills` (Personal) and the
  workspace's `.agents/skills` are writable; `.dsh/skills`, `~/.agents/skills`,
  plugin and bundled roots are read-only. Plugin/built-in roots are only
  scanned when the host exposes them (`POLISH_SKILLS_PLUGIN_DIRS`,
  `DSH_BUNDLED_SKILL_DIR`); in the packaged app the preset skills sit inside the
  app archive, so those groups normally list nothing.
- **Memory and hooks are gone** (`entries/memory*.js`, `entries/hooks*.js`,
  `client/memory.js`, `client/hooks.js`, their specs and docs). Their data files
  `polish/memory.json` and `polish/hooks.json` are deliberately left on disk
  untouched — no code deletes or rewrites them.
- **AryaSearch**: result mapping drops non-http(s) or hostless URLs
  (`web/provider.js` `isUsableResultUrl`). Fetching still uses the harness's
  HTTP fetch provider.
- Run the suite with the app's Node 24; the test list is in `package.json`.
