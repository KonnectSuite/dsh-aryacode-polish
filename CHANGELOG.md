## [0.122.1] - 2026-12-30

### Fixed

- **Runs on AryaCode 0.4.0-rc.2.** The top-level `engines.dsh`, the one the Harness reads,
  now declares `^0.2.1-rc.3 || ^0.2.2-alpha.2 || ^0.3.0-rc.2 || ^0.4.0-rc.2`; `dsh.engines.dsh`
  and the seven `@deepseek-ai/dsh-*` peers gained the same range. No other switch changed.
- **Open workspace folder uses the 0.4 desktop bridge.** The Host moved the folder action from
  the Session Remote (`canOpenWorkspacePath` / `openWorkspacePath`) to the desktop-files Remote
  (`canOpen` / `open({ path, action: 'reveal' })`). The Session menu row now registers one row
  through the current bridge, and keeps the old Session call only on hosts that still have it.
  A 0.4 Host no longer offers a row whose click could only fail.

### Documentation

- `docs/workspace-folder.md` names the current Remote and records the old Session fallback.
  `test/client-face.spec.mjs` covers the current bridge, the old bridge, and both refusal paths.

## [0.122.0] - 2026-12-17

### Added

- **Skills manager: a Skills page beside MCP.** A sidebar row **Skills** opens a
  master–detail manager over the folders the harness's `skill-filesystem`
  provider reads: Workspace (`.agents/skills`, `.dsh/skills`), Personal
  (`<dshHome>/skills`, with the shared `~/.agents/skills` beside it), Plugin and
  Built-in (shown when the host exposes a folder for them). The list is grouped
  by source with counts, a search box over name, description, when-to-use and
  path, a state chip per row and a switch at the right. The detail pane shows
  the name, source, path with Copy, description, when-to-use, both invocation
  flags and the instructions. **Add skill** opens a sheet with two tabs — a new
  skill (name, description, when-to-use, Markdown with Preview, the two
  invocation toggles, a live frontmatter preview, Personal or Workspace) or one
  read from a `SKILL.md` file or folder — with inline validation (kebab-case
  name, required description, duplicate name in a source). **Edit**, **Duplicate**
  and **Delete** (a confirmation naming the skill, its file and its folder; the
  skill is moved to `<dshHome>/polish/skills-trash/`, never hard-deleted) sit in
  the detail pane.
- **Enable and disable is the harness's own file contract.** Turning the switch
  off writes `disable-model-invocation: true` and `user-invocable: false` into
  the skill's frontmatter; turning it on removes both keys. Nothing is kept
  beside the file, so the page is what the harness reads on its next model step.
  Edits are line-surgical: only the keys the page owns are touched and every
  other line — comments, ordering, `metadata`, unknown keys — is written back
  verbatim, with the file's BOM and line endings kept and an atomic write. Only
  Personal and the workspace's own `.agents/skills` are writable; other roots
  are listed read-only.
- New host route `/api/polish.skills` (one POST, an `action` field: `list`,
  `create`, `update`, `toggle`, `duplicate`, `delete`) and the `skillsManager`
  switch, on by default. `docs/skills.md` documents the page and the files.

### Removed

- **Cross-session memory and Lifecycle hooks.** Both features are retired: their
  registry entries and switches, host halves (`entries/memory.js`,
  `entries/memory-store.js`, `entries/hooks.js`, `entries/hooks-config.js`),
  client pages, tests and docs are gone, and the `api/polish.memory` and
  `api/polish.hooks` routes no longer exist. **Existing data files are left
  exactly where they are**: `<dshHome>/polish/memory.json` and
  `<dshHome>/polish/hooks.json` are never deleted, moved or rewritten by this
  release; the plugin simply stops reading them. They are safe to delete by
  hand.

### Changed

- **AryaSearch drops malformed result URLs.** An engine sometimes answers with
  `http:///go/v1/…` (an empty host); mapping now keeps only absolute `http:` and
  `https:` URLs with a host, so the source list holds only links the model can
  open. SearXNG has no fetch provider, so `web_fetch` keeps using the harness's
  anonymous HTTP fetch provider; searching goes through AryaSearch. With only
  the Tailscale address configured, put `http://127.0.0.1:8888` in the card's
  Fallback URL field so a Tailscale outage still has a local address to use.

### Documentation

- **Skills page docs with screenshots.** `docs/skills.md` is now a walkthrough —
  what the page is and what it uses, then how to find, read, switch, add, edit,
  duplicate and delete a skill — with thirteen captures in `docs/skills/` (the
  list and detail, a toggle off, the Add, Edit and Delete sheets, validation,
  dark theme, the narrow layout and the empty states). The README
  Screenshots section shows the Skills list and the Add sheet.

## [0.121.2] - 2026-12-16

### Changed

- **Runs on AryaCode 0.3.0-rc.2.** The top-level `engines.dsh`, which is the one the Harness reads,
  now declares `^0.2.1-rc.3 || ^0.2.2-alpha.2 || ^0.3.0-rc.2`; `dsh.engines.dsh` and the seven
  `@deepseek-ai/dsh-*` peers gained `|| ^0.3.0-rc.2`, and the `@deepseek-ai/cordis` peer widened
  from `~4.0.4` to `>=4.0.4 <5.0.0`.
- **README standard shape.** README.md covers what it does, screenshots, requirements, install from
  the plugin index or the Git spec, usage, configuration and development. `lib/client.js` is
  regenerated so the stamped client version matches the release. No switch behaviour changed.

## [0.121.1] - 2026-12-10

### Fixed

- **CI's ubuntu job can pass again.** Two specs in `test/folders.spec.mjs` hard-coded
  `C:\` as "the volume root", so on `ubuntu-latest` `readdir` was asked for a
  directory named `C:\` inside the checkout and the job failed — on every commit,
  including ones that touched nothing near the folder dialog. The two cases now
  use the running platform's own root (`/C:\\` is still exercised on Windows), so
  the Linux job checks the same contract instead of a Windows path.

## [0.121.0] - 2026-12-10

### Added

- **The Test names the stage that failed.** A reachability failure used to
  collapse into one sentence — "could not be reached … fetch failed" — which
  covers four different faults: a name that does not resolve, a port that refuses,
  a packet a firewall drops, and a TLS handshake the host rejects. The Test now
  walks the path in named stages and reports each with its own timing and what the
  network said: **name resolution → TCP connection → HTTP status → JSON body**.
  `diagnose()` in `web/provider.js` runs that walk with `dns.lookup` and a plain
  `net.connect`, so the TCP stage is measured instead of guessed from `fetch`;
  the card draws one small line per stage, and the sentence before it names the
  stage that broke.
- **A second address, with a switch.** The card takes an optional **Fallback
  URL** — a LAN address, or `http://127.0.0.1:8888` on the machine that runs
  SearXNG — beside the main one. `useFallback` decides which is in use, the card
  shows that address and offers one button to use the other, and `autoFallback`
  (default on) tries the other address when the first cannot be *reached*: a
  resolution failure, a refused port, a TLS refusal or a timeout. An HTTP status
  or a body that is not JSON is never retried, because there the instance answered
  and the address is not the problem. A search that fell back reports
  `route: "fallback"` in its diagnostics.
- Every thrown `AryaSearchError` carries `stage`, and the vocabulary is exported
  as `ARYASEARCH_STAGE_LABELS`, so a caller can route on the kind of failure
  instead of parsing a sentence.

### Changed

- 13 specs added for the staged probe, the failure classifier, the fallback policy
  and the two new settings fields: **238 specs**, all passing on the Node 24 the
  package requires. (On Node 22.18 six specs in `account.spec.mjs` are cancelled
  by the runner before they assert anything; that is the engine floor in
  `package.json`, not this change — it reproduces on an untouched checkout.)

## [0.120.1] - 2026-12-07

### Changed

- **Distribution moved from npm to GitHub main.** `lib/` was already tracked;
  installs now use `github:KonnectSuite/dsh-aryacode-polish` and updates are
  remove-and-reinstall, because the generic **Update** action only reads the npm
  registry and a bare `github:` dependency is pinned in the lockfile.
  `scripts/release.mjs` (npm publish) is replaced by `scripts/release-git.mjs`,
  which tags `v<version>`, pushes, and creates a GitHub Release with a tarball and
  sha256. The central market card stays frozen at 0.120.0. Added CI (Ubuntu +
  Windows, Node 24) and an Ubuntu guard that fails when the committed
  `lib/client.js` is stale.

- **No install-time lifecycle.** `prepack` is removed: pnpm would run it while
  fetching a `github:` dependency and refuse the install until the package is
  allowlisted. `scripts/release-git.mjs` still rebuilds the client before tagging.

### Fixed

- **The add-workspace flow works on every pass, not just the first.** The "+"
  flow keeps its React instance mounted between opens — the Shell renders the
  slot occupant every render and the flow hides itself with `open` — and a
  successful "On this PC" pick left the flow's busy flag set forever. The next
  open therefore showed both source rows ("On this PC", "GitHub repository…")
  disabled, with no visual cue, so the flow looked dead after the first
  workspace. The flow now resets its step, listing, error and busy state when
  it closes, and a locked row shows an explicit disabled state instead of
  looking clickable-but-dead.

## [0.120.0] - 2026-11-21

### Added

- **GitHub workspaces can work as either of two accounts.** The GitHub CLI keeps
  every signed-in account in the keyring and names one of them active. The dialog
  now reads that roster — `gh auth status --json hosts`, falling back to the prose
  parse for an older CLI — and offers a chip per account, the CLI's own marked.
  Picking one is remembered across reloads and rides along on every request
  (status, repository list, picture, clone), so the whole window browses and
  clones as that account while nothing outside the dialog changes; **Follow the
  CLI** releases the pick. With one in force the token is read for that account
  alone (`gh auth token --hostname github.com --user <login>`) and never falls
  back to the active one, so a repository that account cannot see simply does not
  appear rather than failing later at clone time.
- **Each account clones into its own folder:**
  `<home>/AryaCode/<account>/<owner>/<repo>`. A checkout made before this existed
  is still found — the account folder is probed first, the old flat folder second
  — so an existing repository is reused rather than cloned a second time under a
  new name.
- **A fresh clone carries that account's git identity**, written `--local` and
  never `--global`: the display name when GitHub supplies one, otherwise the
  login, and the noreply address `<id>+<login>@users.noreply.github.com`, which
  GitHub credits without publishing anyone's private email. A value the repository
  already carries is left alone, and a reused checkout is never touched.
- **Making an account active in the CLI is its own button** (`gh auth switch
  --hostname github.com --user <login>`), because that is a machine-wide change —
  a terminal's `git` and `gh` follow it — so it is never something browsing does
  silently. When the dialog works as one account and the CLI is on another, the
  sidebar foot names both. **Add another account…** reuses the existing device
  flow, which is what `gh auth login` already does to a keyring that holds
  another account; that flow now renders while a machine is already signed in,
  and a failure of it says so beside the chips.
- **The workspace row's menu gains Copy path.** The shipped row already carries
  Rename, Reveal and Delete; this bundle registers one contribution,
  `polish.workspace`, adding **Copy path** at order 250 — between Reveal and the
  separator before Delete — through the Shell's own context-menu service.

### Removed

- **The sidebar workspace list is the Shell's own again.** `betterWorkspace` and
  the 5,769-line tree that replaced that surface (`client/workspace.js`,
  `entries/sessions.js` and its own `POST api/polish.sessions` route) are gone,
  along with `docs/better-workspace.md`. The seat rested on a claim about the
  harness that turned out not to hold: the shipped workspace row does declare a
  context menu, and a plugin may add rows to it. One registration survives a
  harness update where a replacement never did.
- **Session trash is retired**: `sessionTrash`, `entries/trash.js`,
  `entries/trash-store.js` and `docs/session-trash.md`. Sessions the Shell archives
  stay archived through its own row.
- The **Workspaces +** flow is unchanged and still ships both sources — **On this
  PC** through the desktop folder bridge, **GitHub repository…** through the
  dialog — because `sidebar.workspaces.directoryFlow` is a `single` slot that
  whoever takes stands in for. Nothing in this bundle replaces a shipped sidebar
  surface any more.

### Changed

- `docs/workspace-folder.md` no longer argues that a workspace-row menu is
  impossible. It records what was thought impossible, what changed, and that the
  decision to leave the native workspace plugin untouched still stands — the
  workspace-row menu arrived from DeepSeek as a normal harness update, which is
  exactly the future that decision was protecting.
- 10 spec files went with the code they tested and 13 tests were added for the
  account half: **224 specs pass**. `package.json`'s `test` script now names only
  specs that exist — `node --test` exits 0 on a missing named file, so the script
  had been able to lie while the suite stayed green.

## [0.119.0] - 2026-11-20

### Removed

- **The three Arya agent presets are retired.** `aryaStandard`, `aryaQwen` and
  `aryaClaude` no longer ship: their switches, their subpath exports
  (`./arya-standard`, `./arya-standard-policy`, `./arya-qwen`,
  `./arya-qwen-policy`, `./arya-claude`, `./arya-claude-policy`,
  `./arya-claude-pruner`), the Settings page for the compaction knobs, the
  **Compaction** and **Engineering** conversation tabs, and their documents
  (`docs/arya-standard.md`, `docs/arya-standard-verification.md`,
  `docs/arya-qwen.md`, `docs/arya-claude.md`, `docs/preset-comparison.md`,
  `docs/arya-automation-engineer.md`) are gone. `presets/` no longer exists: this
  bundle registers no agent preset at all.
  - The harness's own presets — `standard`, `minimal` and `ptc` — are untouched and
    are still offered in the preset picker.
  - A session created with one of these presets keeps its own history. The ids are
    no longer registered, so no new session can be started with them.
  - `client/arya.js` stays: it is the shared style primitives the memory, hooks,
    MCP and search pages draw on. Only the preset's fields, gauges, checkpoint
    cards and log views were taken out of it.
- **The review lenses go with them.** `skills/review`, `skills/review-security` and
  `skills/review-bugs` were reachable only because the Arya Standard definition
  mounted a second `dsh-skill-filesystem` provider over `skills/`. With no preset
  to mount that provider, the three bundles and `docs/review-lenses.md` are
  removed. Nothing else in this bundle mounts a skill provider.
- **The billion-context compaction adapter is removed.** `presets/billion-context.js`
  existed for one reason: to stand the Arya compaction engine down when
  billion-context owns the context lane. There is no Arya engine to stand down, so
  the adapter, its spec and `docs/billion-context.md` go. billion-context itself is
  untouched and still owns compaction wherever it is installed.
- Nine spec files went with the code they tested (463 specs remain, all passing),
  and `presets/arya-standard/CODEX-LICENSE` went with the prompt shapes it covered.
  `NOTICE.md` named none of them, so it did not change.

## [0.118.6] - 2026-11-06

### Fixed

- **The Arya presets no longer run a second compressor beside `billion-context`.**
  bili owns the context lane and disables DSH's compaction rows by package name,
  which its walk cannot see when the summarizer is one of our engine modules.
  Arya Standard, Arya Qwen and Arya Claude now check bili's gate service
  (`biliBasicCompactionPolicy`) and its process verdict
  (`__BILI_DSH_COMPACTION_VERDICT__ === 'active'`) before building their
  definition, and register with only the summarizer row and the `command-compact`
  row disabled. The policy row, the tool-result pruner (and Arya Claude's
  microcompact pruner) and every tool row stay mounted. An already-armed gate
  and verdict are honored before the profile facts are consulted, so a custom
  preset that mounts bili directly still stands down. When bili is not expected
  the check is immediate and nothing changes; when bili is expected but its gate
  never latches within 2.5 s the preset keeps the engine, logs one warning and
  fails open. See [billion-context and the Arya presets](docs/billion-context.md).

### Changed

- **Every Arya preset now mounts the full DSH tool row set.** Arya Standard, Arya
  Qwen and Arya Claude all carry the shipped `standard` preset's full 22-row tool
  list â€” `tool-schedule`, the `delegation` group (`subagent`, `subagent_fork`,
  `workflow`), and the conditional `tool-plugin-manager` / `tool-plugin-market`
  rows â€” plus this bundle's `arya-review-skills` provider, for 23 top-level rows.
  Parity is about the tool rows only: each preset keeps its own prompt and its own
  compaction engine and policy (Codex, `state_snapshot`, Claude's 0.99 / 13K
  microcompact), so no compaction group was flattened to `compaction-basic`'s
  stock config. The plugin-manager row stays disabled where the Host exposes no
  `profileContext`, matching the shipped row. The definitions, their tests, the
  picker descriptions and the preset docs now state the full set instead of the
  old omissions.

## [0.118.5] - 2026-11-06

### Fixed

- **The custom workspace tree lost every built-in session action.** The Shell moved
  Pin, Rename, Fork, Copy session ID and Archive out of the
  `sidebar.workspaces.session.menu.item` slot and into its `contextMenus` service;
  the tree still drew its own menu from the slot, so a right-click showed only
  **More session actionsâ€¦**, **Open workspace folder**, **Open this session's
  folder**, **Flag this session** and **Session noteâ€¦**.
  - A session right-click or **â€¦** now hands the Shell
    `contextMenus.open({ kind: 'session', value: { sessionId, displayTitle } })`,
    and the Shell's own overlay draws the whole menu: its built-in actions and this
    bundle's rows together. The tree's internal menu is kept only as the fallback
    for a Shell without that service.
  - The dead **More session actionsâ€¦** row and the copy of the built-ins are gone;
    the service is bound with its own `ctx.inject(['contextMenus'])`, so the seat
    still mounts when a composition has no menu service.
  - `docs/better-workspace.md` now records that the Session menu belongs to the
    Shell, and `test/client-face.spec.mjs` pins that the tree opens it.

## [0.118.4] - 2026-11-05

- Restore the built-in session actions in the workspace menu

## [0.118.3] - 2026-11-05

- Restore the built-in session actions in the workspace menu

## [0.118.2] - 2026-11-04

### Changed

- **The chat preview reads as a render, not a thumbnail.** The frame is 280 px tall
  (was 220), a document card carries **Expand** to grow to 60 % of the viewport and
  back, and the header says `live` â€” plus `n files folded` when the Host had to
  inline a document's stylesheet or script into it. It is still the sandboxed
  `srcDoc` frame: scripts run, a canvas animates, a click lands. Verified against
  the reported session's own three-file scene inside a `sandbox="allow-scripts"`
  frame: the sun rose, the walker moved and the loop reached its rain phase
  between two captures of the same frame.

## [0.118.1] - 2026-11-04

### Fixed

- **A chat preview of a multi-file document was blank.** The card fed the written
  page to a `srcdoc` frame, which has no base URL: a page that linked
  `style.css` and `script.js` rendered as an empty white box with scrollbars, and
  the frame's policy refused the two siblings on top of that. The Host now folds a
  document's own siblings into it first â€” a stylesheet becomes a `<style>` block, a
  script becomes inline script (keeping `type="module"`), an image becomes a data
  URL â€” following only relative references inside the document's folder and only
  `.css .js .mjs .svg .png .jpg .jpeg .gif .webp`, at 512 KB each, 2 MB total and
  at most 24 references. A blocked reference is left as written, so a partial page
  still renders.
  - What it still cannot fold: a `url()` inside a linked stylesheet, an `import`
    between scripts, `<source srcset>`, and anything needing a real origin. Those
    remain panel jobs, and `docs/inline-previews.md` says so.
  - Verified against the reported session's own `index.html` + `style.css` +
    `script.js`: the canvas scene now draws inside the card.

## [0.118.0] - 2026-11-04

### Changed

- **The GitHub line is an identity row now.** It matches the account row above it
  â€” a 24 px profile picture, a 14 px label, a 44 px row, the same hover â€” instead
  of a 12 px footnote. The picture is read on the Host and handed to the browser
  as a data URL (256 KB cap, keyed by login, 24 h cache), so the webview never
  contacts a third-party host; a missing picture falls back to the login's initial,
  and a signed-out machine to a drawn person glyph.
- **The DeepSeek balance sits beside the account it belongs to.** `$26.15` is now
  portalled to the right end of the account row rather than taking a line in the
  foot. The row is the Shell's and offers no seat, so it is located by the Shell's
  own `data-slot` attribute â€” never a CSS-module class â€” re-attached if React
  re-renders it away, and hidden in the 36 px rail. When the row cannot be found,
  the amount is not drawn twice.
- **MCP moved into the sidebar and became the manager.** **Settings â†’ MCP servers**
  is gone; the **MCP** row in the sidebar now lists every server â€” the ones this
  page manages and the ones another plugin mounts â€” with health, tool counts, its
  own mark, a detail view, and the whole add flow (catalog, GitHub search, paste,
  manual). Each server wears an icon from a bundled sprite (Simple Icons marks for
  the well-known services, drawn glyphs for the generic ones, a monogram-free
  fallback so an unknown server is never given someone else's logo).

### Added

- **GUI rules.** `AGENTS.md` rule 9 and `docs/gui.md`: design before you draw â€”
  tokens only, the 8 px grid, the 12/13/14 hierarchy, every state, keyboard
  reachability, and a rendered screenshot before shipping. Management surfaces
  follow AryaInfer's density; sidebar chrome copies the Shell's own metrics.

## [0.117.0] - 2026-11-03

### Added

- **Inline previews in the chat.** A turn that writes `cat-on-bike.html` now shows
  the page under its message instead of only a code block: markup renders in a
  sandboxed frame, raster images render as pictures, and every card carries
  **Open in panel**.
  - The card rides `conversation.chat.turnTail`, the list seat `ui-deliverables`,
    `ui-plan` and `ui-schedule` already contribute to, so nothing the Shell draws
    is replaced. A keyed `tool.call.toolview` occupant would have shadowed the
    shipped write/edit row and its diff.
  - Paths come from the Shell's own `deliverables` turn data, so the card never
    disagrees with the delivered-file cards about what the turn produced; the
    first three previewable files are drawn.
  - The framed document is hostile input: `sandbox="allow-scripts"` without
    `allow-same-origin`, and `default-src 'none'` with only inline style/script
    and data/blob images, inserted before the document's own `<head>` content.
  - A new Host route, `api/polish.preview`, reads one file per request: absolute
    path, regular file, extension allowlist (`.html .htm .svg .png .jpg .jpeg
    .gif .webp`), 512 KB for markup and 8 MB for an image, refusals answered in
    words.
  - Switch: **Inline previews in the chat** (`inlinePreviews`). See
    [Inline previews](docs/inline-previews.md).

## [0.116.0] - 2026-11-03

### Added

- **Arya Claude**, a third agent preset shaped after Claude Code. Reverse-engineering
  the shipped Claude Code 2.1.317 build (a Bun bytecode executable with 2,688
  embedded JS modules) showed that its compression is two-level and its loop is
  cache-aware, and that four of those behaviours fit this harness's preset seams:
  - **The checkpoint shape.** An `<analysis>` drafting pass is stripped before
    commit, then a nine-section `<summary>` â€” Primary Request/Intent, Key Technical
    Concepts, Files and Code Sections, Errors and Fixes, Problem Solving, **All User
    Messages**, Pending Tasks, Current Work, Optional Next Step â€” with an explicit
    rule that only real user-role turns count as user messages. Framed by a
    continuation prefix and a resume trailer, and followed by a `## Files recently
    read` section listing up to five files the replaced span touched.
  - **The window arithmetic.** `compaction-basic`'s trigger is
    `min(window Ã— ratio, window âˆ’ reserved âˆ’ headroom)`; the preset pins
    `thresholdRatio: 0.99` and `headroomTokens: 13000`, which reproduces Claude
    Code's `window âˆ’ output âˆ’ 13k` trigger, and drops Arya Standard's extra post-turn
    and pre-warm triggers because Claude compacts at the step boundary.
  - **Microcompact.** A new `toolResultPruner` (`arya-claude-microcompact`) trims
    oversized results and then clears the bodies of tool results older than the most
    recent 12 when the pass frees at least 20,000 tokens. The base engine re-measures
    after a prune, so a pass that frees enough skips the summarization entirely â€”
    Claude Code's cheap compression level, on this harness's own seam. Rich results
    (images, files) are never cleared, and every replacement carries the replay-safe
    `compaction/prune` shadow-price pair.
  - **A summarizer circuit breaker.** Three consecutive automatic-compaction
    failures stop further automatic attempts for the session, as Claude Code does;
    manual `/compact` and provider overflow recovery stay available.
  - The preset also carries the shipped `standard` preset's delegation group back
    (Claude Code fans out to subagents) and `tool-schedule`, which Arya Standard
    deliberately omits.
  - Claude Code's prompt text is proprietary, so nothing is vendored: the persona
    and checkpoint prose are authored for this bundle, and `adapt.js` validates the
    sections and tool names that must survive. See [Arya Claude](docs/arya-claude.md).
- The shared compaction kit (`presets/arya-standard/compaction.js`) grew four
  backward-compatible options the Claude kit needed: `envelope` (unwrap a tagged
  reply), `extraSections` (sections derived from the replaced span), `hookPrefix`
  (namespace the observation waterfalls per preset) and `label` (the preset's name
  in thrown messages). Every option defaults to the old behaviour, so the Codex and
  Qwen kits are unchanged.
- `test/arya-claude.spec.mjs` and `test/arya-claude-compaction.spec.mjs` pin the
  derived row list, the delegation group, the authored prose and its validator, the
  policy defaults and clamping, the pinned engine config inside the closed key set,
  the exported subpaths, the microcompact planner, the breaker state machine, and a
  stub-host summarization run (instruction, frame, analysis strip, envelope unwrap,
  recent files, small-span refusal, waterfall namespace).

### Notes

- The preset shares Arya Standard's `aryaStandardOptions` settings group and its
  Compaction tab, exactly like Arya Qwen: turning the Arya Standard switch off leaves
  the tab without a projection, while the preset rows keep working.
- Verified in a development Host: the picker listed Arya Claude, a session recorded
  `agent-preset/selected: arya-claude`, `/compact` committed a real
  `compaction/start` â†’ `compaction/summary` â†’ `compaction/end` with the authored
  frame and 1,447 shadowed tokens, the Compaction tab rendered the checkpoint, and a
  follow-up turn completed after the fold. Microcompact and the circuit breaker need
  real pressure/failures to fire and stay unit-tested.

## [0.115.1] - 2026-11-03

### Fixed

- **The sidebar foot stacks instead of squeezing.** `sidebar.footer.action` is one
  flex row owned by the shell, so every installed plugin's entry shares it. Adding
  a remote-access plugin squeezed its button down to `Remâ€¦` beside this bundle's
  GitHub status and balance (`$35.09 left`), because a horizontal foot is a width
  contest nobody declared.
  - Polish now claims that row and turns it into a column while its entries are
    mounted â€” refcounted in `claimFooterRow`, restored when the last entry leaves â€”
    so every entry gets a line of its own and a plugin installed later does not
    have to guess how much width it was left.
  - The walk skips the seat's `display: contents` wrapper: the row that actually
    lays an entry out is the flex container above it.
  - The GitHub status and the balance are full-width lines now, so `$35.09 left`
    keeps its word and the label only truncates when the sidebar itself is
    narrower than the text.
  - `test/client-face.spec.mjs` pins the stack, the refcount and the restore;
    `AGENTS.md` rule 8 and `docs/github-workspaces.md` record why.

## [0.115.0] - 2026-11-02

### Added

- **MCP servers in the left sidebar, with a switch that actually switches.** A new **MCP** row (`sidebar.panellist`, order 11) opens a panel that lists every server the profile mounts and turns each one off for the next turn, without a restart:
  - this plugin's own store keeps its existing `toggle` (the bridge fiber is unmounted);
  - the profile's own rows â€” `comfy` through the in-box bridge, `dsh-computer-use-win` through its adapter â€” are switched through `pluginManager.setPluginEnabled`, which saves the choice to the profile patch *and* reconciles the running profile, the same call the Plugins page makes.
  Adapter rows are matched by their row id rather than by module name, so `include:mcp-dsh-computer-use-win` is listed; a row whose server name is internal to its package takes the one `mcp__â€¦__` namespace nothing else claims, so it appears under the name the model actually sees (`wincu`, 25 tools) instead of its package name.
- **Two host route actions** on `api/polish.mcp`: `profileList` and `profileToggle`. Reads are the plugin inventory's own; writes go through the plugin manager, so a build without one says so instead of pretending the row was switched.

### Notes

- The panel is a shortcut, not a second implementation: the Settings section still edits and removes servers, and the Plugins page still owns bundles.
- A switch that could only be saved for the next start reports `restart-required` rather than claiming it applied.

## [0.114.0] - 2026-11-01

- **The Arya Automation Engineer preset moved to `@aryacode/dsh-engineering`.** The persona is an automation-engineering contract about that bundle's tools, and the ledger records what those tools read, checked, wrote and verified, so the preset ships there now. `presets/arya-automation` and its test are gone from this bundle, the `aryaAutomation` feature entry left the registry, and the remaining preset test no longer asserts it.

## [0.113.0]

### Added

- **Review lenses** ï¿½ three skills shipped in this package and mounted by every Arya preset through a second `dsh-skill-filesystem` provider over `skills/` (`providerName: arya-review`, `includeDefaultRoots: false`, `watch: false`):
  - `review` is a router: ask security or bugs, then run exactly one of them;
  - `review-security` and `review-bugs` are self-contained lenses that return findings first, each with `path:line`, the trigger, the effect and the smallest fix, plus an explicit "not examined" list;
  - both surfaces stay open (`disable-model-invocation: false`), because "review this" arrives in prose far more often than as a command.
  See [Review lenses](docs/review-lenses.md).

### Notes

- The pattern is adapted from the installed Cursor skills (router + one lens each, with an in-place fallback when a subagent is unavailable); Cursor is proprietary, so no text was vendored ï¿½ the prose is written here.
- The lenses are prompt-only: no scanners, no commits blocked, and no delegation (the Arya presets carry no subagent group, so they always review in place).

## [0.112.1]

### Fixed

- **The client bundle now parses before it ships.** 0.112.0's Engineering tab closed two React children in the wrong place, so `client.js` failed at load with `Missing initializer in const declaration` and the app reported "AryaCode is unavailable". `scripts/build-client.mjs` now runs `node --check` over the emitted bundle and fails the build instead of writing a file that cannot load.

## [0.112.0]

### Added

- **Arya Automation Engineer preset** (`aryaAutomation`), built for `@aryacode/dsh-engineering` sessions:
  - the persona is written for this preset (`presets/arya-automation/persona.md`) rather than adapted from another agent: the five-step engineering loop as a contract (point at the work, read before writing, act in a copy, verify with the vendor engine, hand off what is human), the gates (never write to a running controller unless the request names it, never treat a download as proof, never invent an instruction), identity discipline (every finding names the file, project, revision, routine or tag) and honesty rules;
  - compaction is tuned for read-heavy work: pre-warm 65 %, post-turn 85 %, a 6,000-token minimum fold, 12,000 tokens of verbatim user text, and a pruner at 16,384/8,192/2,048; the engine and policy rows are Arya Standard's modules, so the checkpoint is unchanged;
  - the Engineering bundle's own rows are not re-mounted; they stay visible to every session.
- **Engineering tab** (`conversation.view`, id `arya-engineering`) over a new `aryaAutomation` projection (stateVersion 1): five stage cards (Read, Checks, Write, Verify, Live/hand-off), artifacts a tool named, every check with its newest outcome, approvals, live reads versus writes, and the last engineering tool. The fold classifies tool names, correlates results by call id, and never claims a step that the proving tool did not run.

### Notes

- Classification is a name table; a future engineering tool that is not in it will not appear in the ledger until it is added, because the tab never guesses from a prefix.
- The PLC Copilot analysis that preceded this release is recorded in [Arya Automation Engineer](docs/arya-automation-engineer.md): its engine is bytenode-compiled and its prompts are server-side, so the portable part was the working contract, not code.

## [0.111.1]

### Fixed

- **A small span no longer truncates a structured checkpoint.** A live Qwen session with a ~1k-token span produced a checkpoint cut off inside <current_work>: end-truncation had dropped <next_step>, the one section a resuming agent needs most. The factory now takes a `minBodyTokens` floor and refuses the fold when the span cannot hold the checkpoint, so the session keeps its history and a manual `/compact` says why. Arya Qwen sets the floor to 800 tokens; Arya Standard keeps end-truncation, which is harmless for prose.

### Verified

- A real Arya Qwen turn in the 0.111.0 dev build: the preset mounted (`agent-preset/selected: arya-qwen`), the shell tool ran, the reply was `arya-qwen-ok` in 3 s.
- A real `/compact` in that session committed a `compaction/summary` whose body starts with `<state_snapshot>`, carries 8 of the 9 sections, and has no `<analysis>` block ï¿½ the scratchpad strip works. The ninth (`next_step`) is what the truncation above ate, and what this release stops shipping.

## [0.111.0]

### Added

- **Arya Qwen preset** (`aryaQwen`). A second agent preset built from Qwen Code's prompt and history-compression prompt, for sessions running Qwen models:
  - the system prompt carries Qwen Code's Core Mandates, Primary Workflows and Operational Guidelines (Apache-2.0, vendored and adapted in `prompt.md`), with its tool names mapped onto this harness's;
  - compaction uses Qwen Code's compression prompt: an `<analysis>` drafting scratchpad that is **stripped** before the checkpoint enters history, a 9-section `<state_snapshot>` envelope, and a one-line resume trailer appended after the body instead of being regenerated every fold;
  - the row list is *derived* from Arya Standard's, so the tools, groups, plan mode and pruner stay identical and only the persona and the compaction rows differ;
  - the preset publishes its own `aryaQwenPolicy` inside its isolated realm, and asks for `keepUserTokens: 0` because Qwen Code's summarizer already reproduces the user's messages in `<all_user_messages>`.
  See [Arya Qwen](docs/arya-qwen.md).

### Changed

- The compaction kit frames a checkpoint before the body (Codex's prefix), after it (Qwen Code's trailer), or both; a kit with neither is refused at mount, where before an empty prefix alone was.
- `readPolicy` takes the service name, and the engine reads it from `policyService`, so two presets can each own a policy realm without sharing one.
- The client switch list is 14 entries.

### Notes

- Thinking parameters are deliberately out of scope: the adapter plugin owns `enable_thinking` and friends, and the preset neither reads nor sets them.
- Not byte-identical to Qwen Code's runtime prompt: Qwen Code assembles it from conditionals, and this preset carries the extracted default configuration with the harness-inapplicable sections removed.

## [0.110.0]

### Added

- **Pre-warm compaction.** A second, earlier level on the idle transition: at 70% of the window (configurable, 0 disables) the fold is paid while the user is still reading, so the next request starts on a shrunk surface instead of inside the request that needs the room. A pre-warm fold is skipped when it would free less than **Minimum fold** tokens. The 90% post-turn gate stays as the hard fallback, and every checkpoint card now carries a derived trigger badge ï¿½ `manual`, `pre-warm` or `post-turn`.
- **Budget scope.** `Thread` (default) or `Turn` for the automatic gates. Turn pressure is the surface now minus the surface at the current turn's first step, kept as one number per agent rather than a walk of the session log. The Compaction tab shows the scope and the two levels on its gauge; the engine's own step-pressure check stays thread-scoped and the docs say so.
- **Cross-session memory** (`memory`). `polish/memory.json` holds up to 200 notes of 500 characters; one system-prompt section (`arya-memory`) renders them from a provider on every assembly, so a new note applies without a restart and an empty store contributes nothing. Notes are quoted and labelled as recalled context, never instructions. **Settings ? Memory** lists, filters, adds and forgets them through `POST api/polish.memory`. See [Memory](docs/memory.md).
- **Lifecycle hooks** (`hooks`). `polish/hooks.json` holds rules for `turn/stopping`, `agent/error`, `compaction/summary` and `compaction/end`; each rule runs one `exec` action without a shell, with the payload in `POLISH_HOOK_PAYLOAD` and a 10 s default timeout. Dispatch is observational: a hook cannot veto a tool call or block a turn. **Settings ? Hooks** names the file, validates it with per-rule errors, and lists the last 50 dispatches. See [Hooks](docs/hooks.md).

### Changed

- The `aryaStandard` projection is state version 4 (policy fields, `postTurnTokens`, `preemptiveTokens`, `preCompactions`, `freedEarly`, per-checkpoint `trigger`).
- `fields.js` gains a `choice` kind, rendered in the policy form as a segmented control rather than a text box.
- `client/arya.js` stays free of network I/O: the Memory and Hooks panels live in their own fragments (`client/memory.js`, `client/hooks.js`).

### Notes

- Memory and hooks are profile-wide features, not preset rows: they mount with the bundle, so they work in every session regardless of the agent preset.
- Model-facing memory tools and hook vetoes are deliberately not shipped; the boundaries are documented in their pages rather than left implicit.

## [0.109.3]

### Fixed

- **The span budget counted the system prompt.** `input.messages` is the replayed prefix ï¿½ the fixed system prompt plus the span being replaced ï¿½ while the base engine prices only the shadowed content. Summing every message inflated the budget by the whole prompt (~30k tokens on this session), so the body was never fitted and live `/compact` kept failing with `summary is not smaller than the shadowed content (1781 estimated framed tokens >= 999)`. `estimateSpanTokens` now skips `system` and `developer` messages, and a spec pins that a 40,000-character system prompt does not enlarge the checkpoint.

## [0.109.2]

### Fixed

- **Manual compaction failed on a small span.** `/compact` on a young session recorded `compaction/end {"error":"summary is not smaller than the shadowed content (1623 estimated framed tokens >= 999)"}` and the composer reported "Compaction could not produce a useful summary". Two causes, both in `presets/arya-standard/compaction.js`: the token estimate assumed four characters per token, which under-prices a Chinese checkpoint by roughly 4x â€” the model on this machine answers in Chinese â€” and the body was never fitted to the room the replaced span actually leaves. `estimateTokens` is now wide-character aware, the body is fitted into `span Ã— 0.9 âˆ’ frame âˆ’ handoff prefix` (truncating the summary rather than committing one the base engine will refuse), and the verbatim user section takes only what is left. A span too small to hold any checkpoint now fails with `the replaced span is too small for a checkpoint` instead of the misleading shrink error. Reproduced and fixed against a live dev host, not only the stubs.

## [0.109.1]

### Fixed

- **Arya Standard sessions could not be created at all.** The Host rejected the registration with `agent-preset/invalid: Preset services require isolate realms: aryaStandardPolicy`, and every `New Session` failed with `SessionCreateError`. A preset row may only provide a service inside a realm its group declares, so the `compaction` group now isolates `aryaStandardPolicy` alongside `compaction` and `toolResultPruner`. Found by booting the dev build and creating a session â€” the unit suite asserted the engine-config key set but never reached the registry's own validation of the definition.

## [0.109.0]

### Added

- **Codex's post-turn compaction triggers.** Arya Standard now compacts on the idle transition after a turn, at a share of the window (**Post-turn threshold**, 90% by default) or at an absolute token count (**Absolute token limit**), whichever is lower â€” Codex's `model_post_turn_compact_threshold_percent` and `model_auto_compact_token_limit`. The base engine only compacts before a step, on provider overflow, and on a model switch. The trigger uses the engine's own idle-reserving `compactNow` path and never throws into the loop: a failed post-turn attempt is logged and the session continues.
- **Drop-oldest-and-retry when summarization overflows.** A summarization request that the provider refuses for context length now drops the oldest whole turn of the replayed prefix and retries, bounded by **Summarizer overflow retries** (2 by default) â€” Codex's `Context window exceeded while compacting; removing oldest history item.` The system prefix and the newest turn are never dropped. This is why the replayed prefix cannot be replaced by a single-message "shadow" request.
- **Checkpoint instruction override.** **Checkpoint instruction** replaces the vendored `CONTEXT CHECKPOINT COMPACTION` prompt at runtime, mirroring Codex's `compact_prompt`.
- **Compaction hooks.** `arya-standard/compaction/pre` and `arya-standard/compaction/post` waterfalls fire around the summarization request, mirroring Codex's pre/post compact hooks. They observe a summary; the durable transaction stays the base engine's.
- The `arya-standard-policy` row publishes the new `aryaStandardPolicy` service, carrying every Arya-only knob.

### Fixed

- **Keep the user's words was inert.** `presets/arya-standard/compaction.js` read `this.config.keepUserTokens`, but `compaction-basic` validates a closed configuration key set â€” a key like that cannot exist on the engine row, and `engineConfig()` never passed it, so the budget was always 0 and the verbatim user section was never produced. The budget now comes from the policy service, which is the only channel the base engine leaves open. A regression test asserts that `engineConfig()` stays inside the eleven keys the base accepts and that no Arya-only knob appears there.
- The shrink guard priced the checkpoint without the base engine's own preamble and `<compacted-summary>` tags, and leaned on an unexplained `0.9`. Both are now explicit: a reserved frame budget and a named safety factor.
- The replaced span was priced from text parts only, ignoring the tool output that dominates a real session.

### Notes

- No engine configuration key changed. The policy row is additive and optional: a composition without it falls back to the declared defaults, so this is safe to mount beside an older definition.
- The `aryaStandard` projection is state version 3; older sessions re-fold from the durable event log, so no checkpoint data is lost.
- The trigger fires only when the base engine's `auto` is on, because that is what gates `_registerAutomaticCompaction`.

## [0.108.4]

### Fixed

- The trash manifest stores the bare uuid while a Session row carries the `session-` prefix, so 0.108.3's filter compared two spellings and hid nothing. Both sides are compared as the bare uuid now, which is what makes the three rows already in the trash leave the tree.

## [0.108.3]

### Fixed

- A trashed Session now leaves the tree. 0.108.1 re-pulled the Session list after a trash action, but the Host has no verb that forgets a Session: a folder the trash moved stays in `session.list` until the app restarts, so the re-pull returned the row again. The tree now hides exactly the ids the trash manifest holds (and shows one again as soon as a restore drops it), which is the record of what actually moved. The re-pull stays, because it is what makes a restored or newly created Session appear.

## [0.108.2]

### Added

- **Native capabilities in the Arya Standard persona.** Codex's prompt talks about its own planner and patch tool, so the model had `ask_user_question`, `todo_write`, `exit_plan_mode`, the goal tools, `present`, `skill` and the web tools in its catalog but no instruction to use them. `presets/arya-standard/native.md` is appended to the adapted Codex prompt with one line per tool: ask through the tool rather than in prose, keep the todo list current, submit plans through `exit_plan_mode`, declare deliverables with `present`, load a matching skill, cite web sources.
- The spec fails if that section disappears, moves before the Codex text, or stops naming one of those tools.
- Verified in the app on a local model: sk_user_question rendered a paged question card and the turn resumed on the answer; /plan enabled plan mode, the model explored read-only, asked three questions through the tool, and submitted exit_plan_mode, which produced the plan review card.
## [0.108.1]

### Fixed

- A trashed session now leaves the tree right away. The Session list is the Host's baseline, and moving a transcript folder is not a Host verb, so the tree was rendering a list the Host never re-pulled â€” the trashed row sat in Archived (and the restored row stayed away) until an app restart. The seat now carries the sessions service's own `refresh()`, and every trash action â€” Move to trash, Undo, Restore, Delete for good, Empty trash â€” re-pulls the baseline before the card state updates. A busy tree hid this (its activity kept refreshing the list), which is why it looked fine in the verification app and stale in an idle one.

## [0.108.0]

### Added

- **Session trash** (`sessionTrash`, default on). An archived session's row gains a red **Move to trashâ€¦** row: the first press arms it, the second moves that session's own transcript folder from `sessions/<cwd>/session-<id>` into `<home>/polish-trash/sessions/<id>` and records the source path in an atomic 0600 manifest. The **Archived** header menu gains **Trash Â· N sessions**, opening a card with **Restore** (the folder goes back to the exact recorded path, and the session reappears in Archived), **Delete for good**, and **Empty trash**, which reconciles manifest with filesystem so an empty trash is empty on disk. Trashing offers the tree's twelve-second **Undo**, restoring through the same route. The workspace folder and every file in it are never touched, the content-addressed attachment store is left alone, and a session that is not archived is refused â€” the host half re-reads the Host's own archive set on every request, so the gate is not the browser's. `docs/session-trash.md` carries the boundary and why the Host left session deletion outside its own.

### Notes

- Failure answers carry stable codes (`trash_not_archived`, `trash_not_found`, `trash_already_trashed`, `trash_restore_target_busy`, `trash_missing_entry`, `trash_registry_unavailable`, `trash_bad_id`) so the tree can name the gate that stopped the action instead of forwarding a filesystem message. A corrupt manifest is moved aside to `trash-manifest.json.corrupt-<timestamp>` and the feature answers empty, because that file is the only map back to the trashed logs.
- Host half in `entries/trash-store.js` (filesystem, manifest, byte accounting) plus `entries/trash.js` (`POST api/polish.trash`, actions `list`/`trash`/`restore`/`purge`/`empty`). New specs in `test/trash.spec.mjs` cover the gates, the round trips, manifest recovery, byte accounting, and the two id spellings the app uses â€” the tree lists a discovered Session by its folder name (`session-<uuid>`) and its archive entry carries that form, so every request is accepted both ways and the move always uses the canonical uuid. The route parses the Request body (`requestBody: 'buffered'` hands over bytes, not a string).

## [0.107.5]

### Fixed

- The better-workspace row menu now closes when a shipped row acts. Pin, Rename, Fork, Archive, Copy Session ID and Open workspace folder all dismiss the menu through the slot's `useMenuOpenState` hook; the tree was handing those rows a private throwaway state, so their `setOpen(false)` closed nothing. The menu stayed floating over a tree that had already reflowed beneath it, relabelling itself in place (Archive became Unarchive, Pin disappeared), which read as a ghost menu. `shippedMenuOpenState` now hands the rows the tree's real pair: they render as open, and a dismissal reaches `setMenu(null)`. The tree's own rows already closed the menu; six new specs pin the contract.

## [0.107.4]

### Fixed

- The boot-time pin reconcile waits for the settings service (`ctx.inject(['settings'])`). The row mounts before that service exists, so the first reconcile after a restart reported "the settings service is not available" and a stale pin stayed stale until the card was saved.

### Notes

- AryaSearch remains a switch on this row and a card in the bundled settings section. An experiment that split it into its own `@aryacode/dsh-aryasearch` bundle (so it would appear under Installed plugins) was reverted before release: one package is simpler, and the card is where it was.
## [0.107.3]

### Documentation

- `docs/aryasearch.md` gains the two captures (the configured card and a successful Test) and a verification table: provider registration, a real search, the automatic pin, the negative control that flips `readiness` back to false, and why that number is the tool's own gate.
- The README's AryaSearch section carries the card image.
## [0.107.2]

### Added

- The card reports whether `web_search` **is offered right now**, read from `ctx.web.searchReady()`. That is the fact the feature exists to fix, so it is stated rather than inferred: selecting a provider with no credential turns the chip red in the same save.
## [0.107.1]

### Fixed

- The feature declares `inject: ['web']`. Without it `ctx.web` is not visible on the plugin context, `apply()` threw before registering the provider or its route, and the Plugins card sat on "Loading...".
- The card renders a failed status read instead of an eternal loading state, and the host logs one line when the provider registers (with the instance URL, or that none is set).
## [0.107.0]

### Added

- **Plugins -> AryaSearch.** Registers your own SearXNG instance on the harness's `ctx.web` search seam, so the built-in `web_search` tool keeps being offered on a model route with no DeepSeek credential. The card holds the instance URL, authentication (Bearer token or credential reference, basic auth, custom headers), language, safe search, categories, time range and timeout; **Test** runs a real query and reports the result count, latency, the engines that answered and the engines that did not.
- **Pin policy.** `Automatic` (default) pins `web.searchProvider` to `aryasearch` while DeepSeek has no API key and restores the deployment's provider when one appears; `Always` keeps AryaSearch selected; `Off` never touches the selection. The pin is the `web` row's own volatile field, written through the settings service, so it applies on the next tool step and survives a restart. Turning the feature off resets it.
- `web/` host modules (provider, settings file) and `client/aryasearch.js` (the Plugins card). 24 new specs cover the mapping, the SearXNG failure modes, the timeout and cancellation paths, the pin-policy decisions and the bundle contract.

### Notes

- Search only. `web_fetch` stays on the anonymous HTTP provider, because SearXNG cannot fetch arbitrary pages.
- Settings live in `$DSH_HOME/web-search.json`; the selection lives in the settings document, where the shipped Web search card can see it too.
## [0.106.2]

### Documentation

- `docs/mcp-servers.md` is a how-to now: quick start, and one section per task - install from the catalog, find a server on GitHub, paste a command or URL, add one by hand, add a token or header, edit, disable/enable/restart, remove, export and import, test without saving, use the tools in a chat, find the list file - plus a field reference, the catalog categories, a code map, the security note and the failure-mode table. Six screenshots from the running 0.106.1 build sit beside the steps they describe.
- The README gains an **MCP servers** section with a one-paragraph quick start and two screenshots, and its layout table lists `entries/mcp.js`, `mcp/` and `client/mcp.js`.
- `HANDOFF.md` names 0.106.1 as the verified build and points at the how-tos.
## [0.106.1]

### Changed

- Export shows the list in the page as a selectable JSON panel instead of writing the clipboard. The clipboard API is not reliable from the settings window, and a visible panel is verifiable: focus selects the text, Hide closes it, and the footer names the file.
## [0.106.0]

### Added

- **Export / Import.** Export copies the entire server list as JSON; Import opens the Paste tab, which now saves an exported store or any JSON array in one step and reports how many servers landed.

### Fixed

- The page header stacks its title above the button row, so the description keeps a readable measure.
- The confirmation line renders in the page flow; a fixed overlay is clipped by the settings dialog.
## [0.105.9]

### Fixed

- The page header stacks: title, description, then the button row. With four buttons on one line the description was squeezed into a column about twenty characters wide.
## [0.105.8]

### Added

- **Export** copies the whole server list as JSON, and **Import** opens the Paste tab ready for an exported store or any JSON array; the tab saves a list in one step and reports how many servers landed.

### Fixed

- Restores the export/import controls after a source restore dropped them, and keeps the confirmation line in the page flow.
## [0.105.7]

### Fixed

- The confirmation line is in the page flow instead of `position: fixed`. Inside the settings dialog a fixed element resolves against the dialog's transformed box and was clipped out, so "Copied 1 server(s) as JSON." and every other confirmation never painted.
## [0.105.6]

### Fixed

- The toast is visible. `position: fixed` inside the settings dialog resolved against the dialog's transformed box, so every confirmation ("Copied 1 server(s)â€¦", "Removed memory.") rendered outside the visible clip; the toast is sticky in the page flow now.
## [0.105.5]

### Added

- **Export** in the page header copies the whole server list as JSON (secrets included, as the file holds them).
- The **Paste** tab imports a list: an exported store, or any JSON array of servers, is saved in one step and the result says how many landed and how many failed. A single object or a command line still opens the manual form.
## [0.105.4]

### Changed

- The server drawer's Overview is a real summary: transport, status, tool count, the `mcp__name__` prefix, the entry's source and its timeout, with Restart / Disable / Remove next to it, so the drawer can act as well as read.
- Catalog cards credit the publisher (`by ...`) and list the variables a server needs on one line.
## [0.105.3]

### Fixed

- Chips render their label. `McpChip` was called from render bodies with the words as a second argument, so every chip (transport badges, counts) drew as an empty pill; it now takes `(tone, label, title)`.
- The add sheet's footer belongs to the Manual tab: the catalog, GitHub and paste tabs no longer show a disabled "Add server" above a hint about a command that does not exist yet.
- Empty-state buttons open the tab they name, and the catalog credits each entry's publisher.
## [0.105.2]

### Fixed

- The page's copy is plain ASCII again. A patch pass read the fragment with the wrong code page and wrote it back, leaving mojibake and question-mark runs in the visible strings; the mask value the host compares against is now `********` on both sides.
## [0.105.1]

### Fixed

- The client half no longer touches `React` at module scope. The bundle inlines fragments above the line that declares `React`, so `const mcpEl = React.createElement` threw "Cannot access 'React' before initialization" and the web boot reported the whole plugin as failed. `mcpEl` is a hoisted function now.
## [0.105.0]

### Added

- **Settings â†’ MCP servers.** A page that lists every Model Context Protocol server in this profile with live health, the tools it contributes and a details drawer; adds servers four ways (bundled catalog, GitHub search, paste a command/URL/JSON, manual form); tests a draft before saving it; and enables, disables, restarts and removes servers without a restart of the app.
- `mcp/` host modules: validation that mirrors the bridge's own rules, an atomic JSON list with corrupt-file recovery and masked secrets, a curated catalog of 40 servers, a runtime that mounts one `@deepseek-ai/dsh-mcp-client` fiber per enabled server, and one POST route (`api/polish.mcp`) for the page.
- Servers a plugin mounts by itself (the Windows computer-use server, for example) are listed read-only, so the page never hides a tool namespace the model can see.
- 30 new specs: validation, store recovery, catalog integrity, the mount/toggle/remove lifecycle, GitHub search degradation and the page's bundle contract.

### Notes

- The list lives at `$DSH_HOME/mcp-servers.json`, not as profile patch rows: `configForms` writes only volatile fields and a plugin cannot create a loader row, so runtime mounting through the shipped bridge is the only seam that makes add/remove take effect immediately. `docs/mcp-servers.md` records the trade-off.
## [0.104.2]

### Fixed

- **The engine row failed to import whenever it was loaded.** The diagnostic build called `report()` at module scope, above the `const DEBUG` it reads, so the import threw `ReferenceError: Cannot access 'DEBUG' before initialization` and the row never mounted: inside the group the preset registered without an engine (no automatic compaction, and no manual one either), and as a sibling the failure took the whole preset out of the picker. The probe is gone; registration and the per-call lines remain.
- Found by running the headless profile, where a failed row prints its import error on stderr. The desktop app swallows it.
## [0.104.1]

### Fixed

- 0.104.0 moved the compaction engine out of its isolated group, and the preset stopped loading (it disappeared from the model picker). Reverted to the shipped shape: the engine, `/compact` and the pruner stay inside the `isolate: { compaction: true, toolResultPruner: true }` group.
- The engine keeps the `ARYA_STANDARD_DEBUG=1` probes (measured pressure, hook registration, `compactNow`, and the error the pre-step hook swallows), which are what a follow-up needs to tell "the hook never ran" from "the hook ran and declined".
## [0.104.0]

### Fixed

- **Automatic compaction now reaches our engine.** The engine, the `/compact` command and the tool-result pruner were inside a `cordis:group` with `isolate: { compaction: true, toolResultPruner: true }`. That gives the group its own service realm, while the agent loop â€” which drives automatic compaction from `agent/pre-step` â€” sits outside it, so the loop kept the composition's compaction service and only `/compact` reached ours. The three rows are now siblings at the preset level, which is the scope one session mounts.
- The projection computes the threshold the engine actually uses: `min(floor(window Ã— ratio), window âˆ’ reservedCompletion âˆ’ headroom)`, where reserved completion is the request's own `maxTokens`, folded from `request/header`. Before this, the tab advertised a number the engine never used.
- The wire view reports `thresholdExact`, false until a request header has been folded.
## [0.103.9]

### Added

- The diagnostic channel also reports the engine module load, the automatic-hook registration and the manual `compactNow` path, so "the hook never fires" and "the hook is not registered here" are distinguishable from one log.
## [0.103.8]

### Added

- `ARYA_STANDARD_DEBUG=1` makes the engine report each `compactIfNeeded` decision on stderr: the measured pressure and window, whether it compacted, and the error the base engine's pre-step hook would otherwise swallow. The base engine's pre-step hook catches a rejected policy and only warns on the Host logger, which is invisible in the desktop build â€” this is how a policy that silently disables automatic compaction becomes visible.
## [0.103.7]

### Fixed

- The policy panel no longer reads as if its numbers were the live policy. The row-config snapshot does not carry the profile patch layer, so the panel now labels the values as declared defaults and points at the session's Compaction tab, which shows what the preset actually mounted with.
## [0.103.6]

### Changed

- The Arya Standard policy panel is honest about what the Host allows: `configForms` writes only volatile fields, so the ten policy values are shown read-only with a note pointing at the row configuration, and the only control the form saves is the `Mounted` switch.
- A spec now pins that the policy group is never patched from the form.
## [0.103.5]

### Changed

- Rebuild of 0.103.4 with the corrected write path (the earlier 0.103.4 archive shipped the deep-path version).
## [0.103.4]

### Fixed

- Saving the Arya Standard policy from Settings is accepted again. The form refuses a deep `[group, field]` path, and it refuses a batch that mixes the non-volatile group with the volatile switch; the editor now writes the whole `aryaStandardOptions` object as one top-level `set`, writes the switch on its own, and sends only what changed.
- The refusal notice now carries the Host's own message instead of one generic sentence.
## [0.103.3]

### Fixed

- A session with one billed request no longer draws a triangle across the whole chart: the single point sits in the middle, the area and fold guides wait for a second point, and the time axis says "billed at" once instead of printing the same time twice.
- The checkpoints tile says how many were manual and how many automatic.
## [0.103.2]

### Fixed

- The trajectory SVG had no children: the grid, the window and threshold lines, the area, the line and the fold marks were being rendered as siblings of an empty `<svg>`, so the chart looked blank. They are children of the SVG again, and the plot is 170 px tall.
- The fold count is plain bold text instead of a chip that collapsed to a red line.
- Cache reuse says "no cached reads recorded yet" when the provider reports none, instead of drawing an empty strip.
## [0.103.1]

### Fixed

- The pressure meter no longer paints itself with the brand token, which is a near-black button colour: the fill is a data-blue gradient, the track is a tint, and the threshold mark carries its own percentage flag.
- The trajectory line, its gradient area and the legend chip now use the same data colour, so the series stays visible on both themes; points get their own dots and a `latest` chip.
- Chip text and the session request count were too faint; both now use a solid weight and a stronger tint.
## [0.103.0]

### Changed

- The Compaction tab is a real dashboard: theme-token surfaces, a pressure meter with the threshold mark, four session tiles, a gradient trajectory with grid and fold markers, a cache-reuse strip, checkpoint cards with metrics, a proper log, and an inline policy editor.
- Empty states explain what will appear and offer the two actions (Compact now, Open policy).
- Save changes is the primary action; unsaved and saved states read inline.

## [0.102.0]

### Changed
- The **Compaction** tab is now a dashboard rather than one gauge and a list: five
  tabs (Overview, Trajectory, Checkpoints, Logs, Settings), a token trajectory
  drawn from the provider's own per-request usage against the window and threshold
  lines with a mark at every fold, a per-request cache-hit strip, stat tiles for
  checkpoints and tokens freed, checkpoint cards with their sequence range, a log
  that keeps failed attempts, and the same policy form as the Settings page.
- `presets/arya-standard/projection.js` is state version 2: it folds the last
  `request/context` route and one point per `assistant/message` usage record on top
  of the checkpoints, so the tab shows billed numbers and the tab's threshold line
  is derived from the real window. The wire view downsamples the series and trims
  summary previews before they reach the browser.
- The verbatim tail knob is a fraction again (`retainRatio`, default 0.16, range
  0.05ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã¢â‚¬Å“0.5) instead of an absolute `retainTokens`. Codex keeps no tail, but DSH's
  loop resumes on the surface: compacting away the newest step made the model lose
  the thread and stop mid-task, so the tail stays and the Codex behaviour sits on
  top of it.
- The user-quote section inside a checkpoint may take half of the replaced span
  instead of a tenth (`RETAINED_SHARE` 0.1 ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â‚¬Å¾Ã‚Â¢ 0.5), so user messages of ordinary
  size still survive; it is still dropped when adding it would trip the shrink
  guard.
- The cache-hit ratio is cached reads over the whole billed prompt (`inputTokens`
  already folds cache reads in), not over prompt plus cache.

## [0.101.0]

### Added
- **Arya Standard**, an agent preset that compacts the way Codex does. The
  definition is data (`presets/arya-standard/definition.js`) registered through
  the Host's preset registry, so it appears in the session picker next to the
  shipped presets. Its system prompt is Codex's own instructions, adapted once at
  registration to this harness's tool names; the substitution table is pinned by
  a test, and a forbidden Codex-only token fails the build.
- Codex checkpoint compaction inside that preset: `compaction-basic` keeps owning
  the trigger, the durable lock, the event transaction and the shrink guard, and
  our subclass replaces only the `summarize()` step ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â it asks for Codex's
  checkpoint text, prefixes the result with Codex's handoff framing, and keeps up
  to 20k tokens of the user's own messages verbatim inside the checkpoint.
- A Settings page and a **Compaction** conversation tab. The tab shows the live
  context gauge against the compaction threshold, one card per checkpoint with
  the tokens it freed and the summary it wrote, and a **Compact now** button that
  runs `/compact` through the session's own command surface.
- One non-volatile policy group on the `polish` row (`aryaStandardOptions`) so
  the knobs are editable from this row's Configure page as well as the new page.
  A knob edit re-runs `apply()` and rebuilds the definition: sessions created
  afterwards mount the new numbers, running sessions keep theirs.
- No subagents and no scheduled jobs in the preset: `delegation`,
  `tool-schedule`, `tool-plugin-manager` and `tool-plugin-market` are dropped on
  purpose.

### Changed
- `scripts/build-client.mjs` inlines `client/arya.js` ahead of `client/face.js`
  and carries the preset's field descriptors as `ARYA_FIELDS`, so the browser form
  cannot drift from the host's labels, bounds and defaults.

## [0.100.1]

### Fixed
- The workspace tree scrolls again instead of squeezing itself. The tree was a
  flex column that was also its own scroll box, so once the content was taller
  than the panel flexbox shrank every row below its line height rather than
  scrolling: titles were cut in half, each row sat under the one above it, and a
  45-row Archived block fitted in a 700 px panel by being unreadable. Rows,
  folder headers, section heads, notices and the filter now refuse to shrink
  (`flexShrink: 0`) and live in their own column (`data-polish-ws-rows`); the
  outer element is a plain scroll box.

### Changed
- An expanded Archived block lists 8 rows and ends with **Show all N archived** /
  **Show fewer archived**, instead of pouring every archived session into the
  panel at once.
- The header keeps only the controls used every session: fold, sort, the running
  chip and add. The copy (`ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â§ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â°`) and shortcut (`?`) glyphs are gone ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â copying the
  tree and showing the keys are items in the header's right-click menu, next to
  the rest of the inventory.

## [0.100.0]

### Added
- Every tabbed pane on the right side carries its own camera, including split
  panes ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â the camera was anchored to the top-right pane's control cluster, so the
  other panes never had one. Each camera photographs its own pane's open tab; the
  top-right camera rides inside the Shell's split/expand/close cluster ahead of
  those controls.
- The GitHub dialog tells a missing GitHub CLI apart from a signed-out one, and
  offers **Install the GitHub CLI** on the machine: the Host runs
  `winget install --id GitHub.cli` with the agreement flags pre-accepted, the
  dialog polls it every two seconds like the sign-in flow, the install can be
  cancelled, and a dead or timed-out install names what to do next. The sidebar
  foot reads `GitHub ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â· no CLI` in that state.

### Changed
- No row in the Better workspace wears a cost pill. A session's cost lives in its
  tooltip, a workspace's running total in its hover recap, and the header total
  opens Spend by workspace ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â the pills repeated facts the row already carries.

## [0.99.0]

### Fixed
- The right-panel camera no longer looks like a freeze. The capture is drawn from
  a copy of the panel in a small document of its own, carrying the app's cascade,
  instead of letting the rasteriser clone the whole shell ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â on this machine that
  clone was 3.0 s of a 3.4 s capture, and the drawing itself 16 ms. The button
  also becomes a spinning ring with *Capturing what the panel showsÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¦* before the
  rasteriser starts, and the canvas is bounded to the visible box with a 2.4M
  pixel budget. Anything over a second logs its duration.

## [0.98.0]

### Changed
- A running session spins: a small ring at the session, the pinned row and the folder rollup while a
  turn is working, instead of the green dot that used to mean two things at once.
- Green now means **done, ready for review** ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â the dot appears only when a turn has finished and the
  session has not been opened since, and it goes away when you open the session.
- The default workspace glyph is the folder emoji (ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â°ÃƒÆ’Ã¢â‚¬Â¦Ãƒâ€šÃ‚Â¸ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã¢â‚¬Å“ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â) at the tree's glyph size instead of a thin
  outline, so a workspace that was never customised reads as a folder at a glance. An emoji ignores
  `color`, so a workspace colour now rotates the emoji's hue (`folderTint`) ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â same shape, your colour.

## [0.97.1]

### Changed
- The sidebar foot is one status line: `GitHub ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â· <login>` on the left edge, the remaining balance
  (`$4.08 left`) on the right, both in the same 12px tertiary grey. The amount used to sit first in
  near-black at 75% opacity, so it floated out of the row it belongs to.

### Fixed
- The amount says what it is ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â `left` ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â instead of a bare number that only the tooltip explained.

## [0.97.0]

### Changed
- The chip row is gone. The filter is an icon that becomes the field when clicked (or on `/`), and
  folds back to the icon when it is cleared and left.
- A workspace's colour now tints its folder glyph instead of drawing a dot between the glyph and the
  name. The dot was the same size, colour and place as the running dot, so a coloured workspace read
  as one that was still working. Folder colours are a narrow bar beside the name.
- The workspace `ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¦` menu keeps its slot while hidden, so hovering no longer pushes `+` out from under
  the pointer (a click aimed at `+` used to land on the menu).

### Fixed
- The tree no longer shows a status-looking dot on a workspace that has nothing running.

## [0.96.0]

### Changed
- Folder colour follows state again: grey when closed, blue when open.
- The workspace and session you are in are tinted like the shipped list's selection, instead of
  wearing a blue edge.
- The Focus menu row is gone.

## [0.95.2]

- The chip row keeps one line: Running/Flagged read Run/Flag (the full word stays in the tooltip).

## [0.95.1]

- Density presets now follow the shipped list: comfortable 34px, compact 28px, folders 30px.

## [0.95.0]

- Fit the tree to the shipped sidebar: workspace rows 34px, session rows 32px, 8px inline padding and the
  appÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¾Ãƒâ€šÃ‚Â¢s radius, titles at 14/20, counts and money at 12/17 in the tertiary colour, section headings in
  sentence case and 12px, chips at the appÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¾Ãƒâ€šÃ‚Â¢s 22px pill height. Nothing was removed; it stopped competing
  with the conversation.

## [0.94.0]

- Hide subagent sessions using the Host link that actually exists: the session list carries parentSessionId\n  for every child, so POST api/polish.sessions answers the parent links and the tree merges them with
  whatever the summary projections already say. 0.93.4 looked only at projections, which are empty on a
  profile whose subagents were never resumed.

## [0.93.4]

- Hide subagent sessions from the tree, with a menu row to list them again. Derived from each session rowÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¾Ãƒâ€šÃ‚Â¢s own summary projections (subagent, subagentCatalog) ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â no host route, so nothing to go wrong between the two halves.

## [0.93.3]

- Temporary: the route also reports which projections a session row carries.

## [0.93.2]

- Temporary: the subagent route reports item keys and origin values so the discriminator can be confirmed.

## [0.93.1]

- The subagent route also reports how many sessions it read, so a profile with no subagent sessions is
  distinguishable from a route that cannot reach the session controller.

## [0.93.0]

- Hide subagent sessions from the tree. A session a subagent ran is a real session in the same
  workspace, so a research turn that spawns ten of them buried the conversations you actually open.
  The tree now asks the Host which sessions carry `origin: 'subagent'` (`POST api/polish.sessions`) and
  leaves them out; a shown subagent is prefixed with a corner arrow.

## [0.92.1]

### Fixed
- The Pinned and Archived sections remember whether you left them open: `folded.v1` now carries
  `pinned` and `archived`, so a restart no longer re-opens Pinned and re-closes Archived.
- Day grouping honours the eight-session cap, with its own `Show N more` per day section.

## [0.91.0]

### Added
- **Open this sessionÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¾Ãƒâ€šÃ‚Â¢s folder** in a sessionÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¾Ãƒâ€šÃ‚Â¢s menu, for the sessions that started somewhere other
  than their workspaceÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¾Ãƒâ€šÃ‚Â¢s folder.
- A **+** on an empty folder row, so a declared folder can be filled without re-opening its menu.

## [0.90.2]

### Fixed
- Creating a folder with an empty name said "That folder already exists."; it now says "Type a folder name first."

## [0.90.1]

### Fixed
- **New folder** was only reachable from a folder's own menu, so the first folder could not be created from
  the tree. The header menu now offers it too.

## [0.90.0]

### Added
- The session you are in is marked in the tree, not just its workspace: an accent edge on the row, matching
  the marker the workspace already carried.

## [0.89.0]

### Changed
- The README now describes what the better-workspace tree actually does (structure, order, find, sort, read
  state, money, bulk, navigation, keyboard) instead of one line, and stopped claiming a feature count it
  could not keep true.

### Added
- Two docs specs: every switch in `client/switches.json` must appear in the README, and the README may not
  claim an "N features shipped" number again.

## [0.88.0]

### Fixed
- The shortcut sheet was missing four keys the tree already honoured (Left/Right, Home/End, Shift+Home/End,
  Alt+Up/Down). It is now a module-level table with a spec that fails when a key has no row.

## [0.87.0]

### Added
- Left and Right arrows now walk the tree like a tree: Right opens the focused workspace (or steps into its
  first session), Left closes it (or lifts the cursor to the workspace that owns the focused session).

## [0.86.0]

### Added
- A workspace with more than eight sessions shows the first eight and a **Show N more** row, so one busy
  workspace no longer buries every other one.

## [0.85.0]

### Added
- **Archive every session here** in a workspace's menu: clears a whole workspace out of the list in one
  step, with the same Undo the bulk bar offers.

## [0.84.0]

### Added
- **Focus on the current workspace** in the tree menu: folds every other workspace and every other folder,
  so a long list shows only where you are. The same row turns into **Show everything again** and restores
  the folds you had before.

## [0.83.0]

### Added
- A **Read** action in the bulk bar: mark every picked session as read in one step, so a
  selection can be cleared from the dayÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¾Ãƒâ€šÃ‚Â¢s work without opening each row.

## [0.82.1]

- When back/forward skips a session that no longer exists it says so, instead of claiming there is
  nothing to go back to.

## [0.82.0]

- The back/forward history forgets sessions that no longer exist instead of stepping into a dead id, and
  says where it landed when it skips one.

## [0.81.0]

- A session row answers a hover with its full title, its note, its money and the date it was last touched,
  so a truncated row can still be read in full.

## [0.80.0]

- The tree's sort now reaches inside a workspace: **Sort A to Z**, **Most spent first** and
  **Recent first** also order the sessions within each group instead of only the groups themselves.

## [0.79.0]

- The header total is a door: it opens **Spend by workspace**, every workspace that spent something,
  dearest first, with each row's session count.

## [0.78.0]

- The workspace that owns the session you last opened from the tree is marked with an accent edge
  (`aria-current`), and opening a session scrolls that workspace into view.

## [0.77.0]

- The session history survives a reload: the stack and the position are written to
  `aryacode-polish:history.v1` on every open and every step, so Alt+Left still works after a restart.

## [0.76.1]

- Fix the placement of the `Make this folder a workspace` row: it was appended to the workspace menu
  instead of the session menu, so it never rendered.

## [0.76.0]

### Added
- A session whose folder is not a workspace yet offers **Make this folder a workspace** in its row menu,
  so "Other sessions" is a starting point rather than a dead end: the workspace is created from the
  session's own `cwd` and the session files into it.

## [0.75.0]

### Changed
- Sessions that belong to no workspace's own session list are filed by working directory: a session
  whose `cwd` matches a workspace's `path` appears in that workspace, and only the rest remain under
  "Other sessions". This mirrors the harness's own rule for matching a blank session to a workspace
  (`navigation.ts`: `summary.cwd === workspace.path`).

## [0.74.0]

### Added
- **Alt+Left / Alt+Right** walk back and forward through the sessions you opened from the tree, naming
  each stop ("Back to Documents.", "Forward to ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¦"), and say "Nothing to go back to." at the ends. They
  stand aside while a text field has focus so Alt+Arrow keeps moving the caret.

### Fixed
- The tree read `sessionList` from the boolean test instead of the mapped rows, so every profile
  rendered as empty ("No sessions in these workspaces yet.") while sessions existed. The rows are
  now bound to the mapped list, and sessions whose workspace is not in the workspace list appear
  under an "Other sessions" group instead of being dropped.

## [0.73.0]

### Fixed
- Sessions whose workspace is not in the workspace list were silently dropped, which made a whole
  profile look empty ("No sessions in these workspaces yet.") while conversations were running.
  They now appear under an "Other sessions" group.

## [0.72.0]

### Added
- **Alt+Left / Alt+Right** walk the sessions you opened from the tree, with a "Back to ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¦" /
  "Forward to ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¦" notice. The stack lives outside component state because the sidebar remounts on
  every session switch.

## [0.71.0]

### Added
- A tree with workspaces but no sessions now says so instead of rendering empty rows:
  "No sessions in these workspaces yet. Press + on a workspace to start one."

## [0.70.0]

### Added
- A tree with workspaces but no sessions now says so ("No sessions in these workspaces yet. Press +
  on a workspace to start one.") instead of rendering five empty rows and nothing else.

## [0.68.1]

### Fixed
- A fuzzy query keeps its spaces out of the match, so `wk alp` finds **Work/Alpha** ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â the first
  version compared the words including their space and matched nothing (`dsh are` now works,
  `dshare` was the only thing that did).

## [0.68.0]

The filter reaches a row by its initials.

### Added
- Typing `dcp` finds **dsh-aryacode-polish** and `dsh are` finds it too: a plain substring still
  wins, and when there is none the query is matched as a subsequence with its spaces ignored, so
  the letters you remember are enough.
- The highlight follows the same rule ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â a contiguous run is marked as one `mark`, a fuzzy match
  marks the characters it actually matched instead of inventing a range.

## [0.67.0]

Every row tells you the same things.

### Added
- **Archived** rows now show when the session was last touched and what it cost, like a live row does.
- **Pinned** rows show that age too ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â except while a session is running, where the running clock is the
  more useful number and showing both would read as a contradiction.
- Pinned and archived rows are `treeitem` at level 2 like every other session row, so the
  announced structure has no holes in the secondary sections.

## [0.66.0]

Space picks, like every file list you have ever used.

### Added
- **Space** picks or unpicks the focused session and says how many are picked, so a bulk action no
  longer needs a modifier key. Typing a space in the filter still types a space ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â the handler stands
  aside whenever the event comes from an input, a textarea or a contenteditable.

## [0.65.0]

The tree says what it is to a screen reader.

### Added
- Real tree semantics: the section is a multiselectable `tree`; folders and workspaces are
  `treeitem` at level 1 with `aria-expanded` and `aria-selected`; sessions are `treeitem` at level 2
  and report selection while picked or focused. Nothing about the drawing changed ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â only what an
  assistive technology is told about it.

## [0.64.1]

Shift+Home / Shift+End can start a selection.

### Fixed
- The keys only extended an existing selection, so a keyboard-only user had no way to begin one.
  Now the focused session seeds the selection when nothing is picked, and an unfocused tree says
  "Focus a session to extend the selection."

## [0.64.0]

The keyboard can rename, and the selection reaches the ends.

### Added
- **F2** renames the focused row: a workspace opens the same inline editor the menu opens, a session
  the same one a double-click opens. Nothing focused says "Focus a row to rename it."
- **Shift+Home / Shift+End** extend the current selection from its anchor to the first or last session
  in the tree, so a bulk action no longer needs a mouse drag or a long shift-click chain.

## [0.63.1]

A down-move actually moves.

### Fixed
- Ctrl+Alt+Down did nothing: the host can only insert a workspace BEFORE another, so asking it to put
  the moving workspace before its neighbour was a no-op. A down step now asks the neighbour to go
  before the moving one, which is the same swap.

## [0.63.0]

A workspace can be moved without a mouse.

### Added
- **Ctrl+Alt+Up / Ctrl+Alt+Down** moves the focused workspace one place up or down, using the same
  host reorder a drag uses, and says `Moved Work/Alpha up.` The order it honours is the order you can
  see ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â starred first, folders as arranged, then the rest ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â so the keyboard and the drag agree.
- The shortcut sheet lists it.

## [0.62.0]

Empty workspaces stop taking up room.

### Added
- **Hide workspaces with no sessions** in the header menu (remembered in
  `aryacode-polish:hideempty.v1`). A workspace you just created and have not used yet reappears the
  moment it has a session ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â nothing is deleted, only not drawn.

## [0.61.0]

Flagging a session no longer needs the menu.

### Added
- A flag button appears on a hovered (or keyboard-focused) session row, next to the menu: one click
  sets or clears the flag through the same `withMark` store the menu uses, so the `#` filter and the
  Flagged chip see it immediately.

## [0.60.0]

Long session lists read as history.

### Added
- **Group sessions by day** in the header menu buckets each workspace's sessions under Today /
  Yesterday / Previous 7 days / Older (`dayBucket`, `groupByDay`), stored in
  `aryacode-polish:daygroups.v1`. The headings only appear when a workspace actually spans more than
  one bucket, so a young workspace looks exactly as it did.

## [0.59.0]

Star the workspaces you live in; they rise above the folders.

### Added
- **Star this workspace** in the row menu floats a workspace to the top under a Starred heading,
  stored in `aryacode-polish:starred.v1` (`orderStarred`, `toggleStarred`, `readStarred`,
  `writeStarred`). Nothing is duplicated: starring reorders, it does not clone.

## [0.58.0]

Hovering a workspace now explains it.

### Added
- `workspaceRecap(group, snapshot, opts)` renders two lines ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â how many sessions and how many are
  new, then what it has cost and how long ago it was last touched ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â shown in the existing hover
  card (a hand-written note still takes precedence).

## [0.57.0]

New work is visible without unfolding anything.

### Added
- A dot on a workspace row and on a folder header while anything inside still wants attention
  (`unreadInside`), so a folded workspace cannot hide a session that changed.
- `Alt+ArrowDown` / `Alt+ArrowUp` jump to the next or previous new session, wrapping once, with
  a notice when there is nothing new that way.

## [0.56.0]

The unread dots got a filter of their own.

### Added
- A **New** chip and a `t:new` token that keep only sessions you have not opened here since they
  changed, wired through a new `unread` option on `filterTree`.
- The header tooltip now reports how many sessions are new (`6 sessions in 2 workspaces ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â· 4 priced
  ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â· 2 new`).

## [0.55.0]

Sessions you have not looked at since they changed say so.

### Added
- An unread dot on any session whose `updatedAt` is newer than the last time you opened it here
  (`isUnread`, `readSeen`, `writeSeen`, `SEEN_KEY` ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â `aryacode-polish:seen.v1`), cleared when you
  open it from the tree and by **Mark everything as read** in the header menu.
- `unreadIds` for anything that wants to count them.

## [0.54.0]

One-click filters, and a date you can filter by.

### Added
- Chips under the filter ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â **All**, **Running**, **Flagged**, **Today** ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â that add or remove the
  matching operator token, so the query and the chips can never disagree.
- `t:today` and `t:week` filter tokens, honoured by `filterTree` against each session's
  `updatedAt` (local midnight for "today").
- `startOfToday`, `queryHasToken`, `withToken`.

## [0.53.0]

The undo reaches the row menus, and folders can stand in the order you keep them.

### Added
- Undo after a single **Unarchive** too (the inverse is archiving it again), so the offer is
  no longer limited to bulk actions.
- `orderFolders`, `applyFolderOrder`, `moveFolder`, `readFolderOrder`, `writeFolderOrder` and
  `FOLDER_ORDER_KEY` (`aryacode-polish:folderorder.v1`): the tree re-groups folders into a
  hand-kept order, appending any new folder alphabetically.
- Folder menu rows **Move this folder up**, **Move this folder down** and **Alphabetical order**.

## [0.52.0]

A bulk action you regret is now a bulk action you can take back.

### Added
- `plural(count, one, many)` so a notice never reads like a template
  ("Archived 1 session." instead of "Archived 1 sessions.").
- The notice after a bulk **Archive** or **Flag** carries an **Undo**, available for
  twelve seconds. Archiving is undone by unarchiving exactly the sessions that were
  archived (not the ones the Host refused), flagging by restoring the marks map that
  was replaced.

## [0.51.0]

Named views, then the tree learned to report itself: the header now says how many
sessions it holds and what they have cost in total.

### Added
- `treeTotals(rows, snapshot)` ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â sessions, workspaces, priced sessions, and the summed
  cost per currency, taken from the same projection the rows read.
- The header line `<n> ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â· ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â°ÃƒÆ’Ã¢â‚¬Â¹ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â $<total>`, with a tooltip naming how many priced sessions
  are behind the number.

## [0.50.0] - 2026-10-28

- Saved views: the header menu can remember the filter, the sort and the density under a name, apply any of them in one click, and forget them again.

## [0.49.0] - 2026-10-28

- Ctrl-click picks sessions, shift-click picks a span, and one bar acts on all of them: pin, flag, archive, copy ids. Escape clears; a plain click on a picked row clears without opening.

## [0.48.0] - 2026-10-28

- The filter speaks operators: `!` keeps running sessions, `#` keeps flagged ones, `@name` scopes the tree to a workspace or folder. The input advertises the syntax and the match counter follows the filtered rows.

## [0.47.0] - 2026-10-28

- Bulk actions in the tree: right-click a folder for "Collapse/Expand workspaces here", and right-click the Archived header to restore the whole shelf at once.

## [0.46.0] - 2026-10-28

### Added

- A running session shows how long it has been running (`12s`, `3m`), ticking every five seconds while
  work is in flight and easing back to thirty when nothing is. The status store publishes no start time,
  so the clock counts from the moment this window saw the run, and the tooltip says exactly that.

## [0.45.0] - 2026-10-28

### Added

- Every session row says how long ago it was touched (`now`, `5m`, `3h`, `2d`, `1w`), refreshed on a
  half-minute tick, with the exact moment in the tooltip. Rows without a usable stamp show nothing.

## [0.44.0] - 2026-10-28

### Added

- `Recent first` sort mode for the workspace tree: ranks each workspace by the newest
  `updatedAt` any of its sessions carries, sinking a workspace nothing has touched below one
  that has been used, and falling back to names when no stamp is usable.

## [0.43.0] - 2026-10-28

- The running dot reads the slot's live status store (`useSessionStatus`) instead of the session
  summaries, whose `running` flag stays false even while the Shell shows Stop ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â the 0.30 folder dot had
  never lit.
- A session's own cost opens the same breakdown card as the workspace total.
- The header carries `ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚ÂÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â n` while n sessions run, including one the tree has not listed yet; clicking it
  unfolds to the session or opens it.

## [0.40.0] - 2026-10-28

- A workspace's cost total is now a door: clicking it opens the breakdown behind the number ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â cache hit
  share, uncached, cached and written tokens, output, requests, how many sessions were priced, and the
  same "your provider's bill is authoritative" line the composer card carries.
- The card reads the same projection the total was summed from, so the two can never disagree.

## [0.39.0] - 2026-10-28

- Sort workspaces by what they have spent: "Most spent first" ranks the tree by the cost totals already
  shown on every workspace row, and a workspace nobody has spent in sinks to the bottom instead of
  jumping to the top on a zero.
- Every sort mode now gets its label from one table (SORT_TITLES), so the menu can never name a mode
  that does not exist.

## [0.38.0] - 2026-10-28

### Added

- Right-click the WORKS PACES header for a menu that names the whole surface: copy the tree, fold or
  expand everything, pick a density, pick a sort order, reset the view, or open the shortcut sheet ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â
  the icons are no longer the only way in.

## [0.37.0] - 2026-10-28

### Added

- Ctrl-K is a palette, not only a jumper: every workspace contributes a "New session in <workspace>"
  action, so the same box that finds work can start it. Actions are marked with a caret and their
  hint reads `action`.

## [0.36.0] - 2026-10-28

### Added

- The filter now says how many rows survived it, and marks the part of the title that matched, so a
  filtered tree explains itself instead of just getting shorter.
- Home and End jump to the first and last row of the keyboard walk.

## [0.35.0] - 2026-10-28

Added: drop a dragged session on the Pinned header to pin it, and drag a pinned row onto a workspace to
release it ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â the pinned section now takes sessions in and gives them back without a menu.

Added: type-ahead. Typing a letter in the tree jumps the keyboard cursor to the first workspace or
session whose title starts with what you typed, with a 700 ms window so a word refines the match.

## [0.34.0] - 2026-10-28

Added: a folder carries its own colour, glyph and weight, set from its own menu (right-click a folder
header). A folder is only a title prefix, so its look lives under a reserved `folder:` key in the same
store the workspace looks use ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â which also means a renamed folder keeps its look instead of losing it.

Added: that menu also renames the folder and removes a declared empty one, so every folder action now
hangs off the folder rather than a pencil button.

## [0.33.0] - 2026-10-28

Changed: a pinned row now shows what that session has cost and carries its own hover unpin star, so
the pinned section is a working surface rather than a shortcut list.

Added: the running indicator is named (`data-polish-session-running`) and mirrored onto pinned rows,
so a busy session reads the same wherever it appears.

## [0.32.0] - 2026-10-28

Added: a shortcut sheet (? or the header's ? button) listing every gesture the tree answers to, and a
one-line hint under the filter that disappears once the sheet has been opened
(`aryacode-polish:help.v1`).

## [0.31.0] - 2026-10-28

Changed: dropping a workspace onto another workspace row now re-files it into that row's folder and
repositions it in one gesture (rename first, then `insertBefore`), instead of only reordering.

Added: an archived session's menu can open it or copy its id, so an archived row is not a dead end.

## [0.30.0] - 2026-10-28

Added: a folder header shows a small success dot when any session filed under it is running
(`folderHasRunning`), and Alt+click on a folder folds or unfolds every other folder at once.

Fixed: the flagged-session glyph had been mojibaked again by a PowerShell patch; it is \u2691.

## [0.29.0] - 2026-10-28

Added: every folder header has its own `+` that opens the add-workspace flow and files the newly
created workspace inside that folder (`fileUnder`), so a folder can grow without a rename afterwards.
Shift+F10 (or the keyboard's menu key) on a focused row now opens the same menu the right-click
opens, for workspaces and sessions alike.

## [0.28.0] - 2026-10-28

Added: a workspace row and a folder header now show the running total their sessions have cost, from
the same `polishCost` projection the composer pill uses (`sumCost`, `sumCostLabel`,
`folderCostNode`). Nothing priced renders nothing, and a group priced only in CNY shows ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¥.

Fixed: the folder rename glyph had been mojibaked (`ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã¢â‚¬Å“ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â½`) by an earlier PowerShell patch; it is
ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã¢â‚¬Â¦ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œÃƒÆ’Ã¢â‚¬Â¦Ãƒâ€šÃ‚Â½ again.

## [0.27.1] - 2026-10-28

Fixed: 0.27.0 double-clicked straight into a rename with the unchanged title. It now opens an inline editor (the workspace navigation service has no rename entry point, so the Host verb `session.rename` does the write).

## [0.27.0] - 2026-10-28

Added: double-clicking a session in the tree raises the Host's own rename dialog, and dragging a filed
workspace onto the top-level drop zone lifts it out of its folder ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â the gesture had a menu entry but no
drag equivalent.

## [0.26.0] - 2026-10-28

Added: a session row shows what that session has cost so far, read from the `polishCost` projection the
cost feature already writes. The number is hidden when nothing is priced, so a Shell without the cost
feature shows no cost rather than a fake zero.

Fixed: the "flagged" glyph on a session row had been written as mojibake by an earlier PowerShell
patch and never rendered as a flag.

## [0.25.0] - 2026-10-28

Added: pinned sessions are lifted into a Pinned section at the top of the tree, with their workspace
name beside them and the usual session menu on right-click ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â a pin used to be a star on a row you had
to find. Unpinning puts the session back where it belongs.

## [0.24.0] - 2026-10-28

Added: a sort control in the tree header (host order or A to Z, folders kept together), and workspace
entries in the Ctrl-K switcher that reveal the workspace in the tree instead of opening a session.

# Changelog

## [0.23.1] - 2026-10-28

Fixed: 0.23.0 shipped the preset menu without its face spec, so nothing in the tests kept it in the bundle.

## [0.23.0] - 2026-10-28

Added: save a workspace look as a named preset and apply it to another workspace from its menu.

## [0.22.4] - 2026-10-28

Fixed: the workspace navigation service is read from the plugin context, because the injected scope refuses property reads it did not name.

## [0.22.3] - 2026-10-28

Fixed: starting a session from a workspace row resolved the navigation service at click time and reports what happened instead of failing silently.

## [0.22.1] - 2026-10-28

Fixed: the hover actions shipped in 0.22.0 without their face spec, so the guard that keeps them in the bundle was missing.

## [0.22.0] - 2026-10-28

Added: a hover + on each workspace row starts a session in that workspace, and a hover star pins or unpins a session in one click.

## [0.21.2] - 2026-10-28

Fixed: the folders-only density showed a zero count because it read the hidden session list instead of the real one.

 - 2026-10-28

Added: a folders-only density that hides session rows, and [ / ] to hop between workspaces.

## [0.20.0] - 2026-10-28

Added: session flags and notes, shown on the row and on hover; the whole tree can be copied as indented text from the header.

## [0.19.0] - 2026-10-28

### Added
- **Move to top level** in a workspace menu drops the folder prefix, so filing is reversible.
- **Rename a folder** from its header: every workspace inside is refiled under the new
  prefix through the Host rename, and the declared/empty list follows the folder.


## [0.18.0] - 2026-10-28

### Added
- **Folders that exist before their content.** The workspace menu can declare a folder, an
  empty folder draws its own header with an empty count, accepts a workspace drop, and
  can be removed again. Declared folders are remembered (ryacode-polish:folders.v1).


## [0.17.0] - 2026-10-28

### Added
- **Drop a workspace on a folder header to file it there.** The title is rewritten to
  Folder/Name (any previous prefix is replaced, not stacked) through the Host rename.
- **A workspace note shows as a card on hover**, not just as a tooltip title.


## [0.16.0] - 2026-10-28

### Added
- **A glyph per workspace.** The workspace menu can put an emoji badge in front of a
  workspace instead of the folder icon, and the choice is remembered with the colour.
- **A note per workspace.** The note shows as the row tooltip and is edited from the same
  menu; Enter saves, Escape cancels.


## [0.15.2] - 2026-10-28

### Added
- **Density modes.** A control in the tree header switches between comfortable and
  compact rows, and the choice is remembered (`aryacode-polish:density.v1`). Density
  changes row height only ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â the text size stays readable.

### Fixed
- **Expand all now expands folders too.** The header button only flipped workspace rows, so a
  folded folder kept its workspaces hidden while the button claimed everything was open.
- **Archived sessions no longer sit in their workspace.** The tree now reads
  `archivedSessionIds` (it never did) and shows those sessions in a collapsed
  **Archived** section at the bottom, each one restorable from its own menu.

## [0.14.0] - 2026-10-28

### Added

- **Quick switcher.** Ctrl/ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã¢â‚¬Â¦ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã¢â‚¬Â¹Ãƒâ€¦Ã¢â‚¬Å“-K (or Cmd-K) opens a palette over everything: every session
  in every workspace, ranked so a prefix beats a mention, arrows to walk, Enter to open,
  Escape to dismiss. Rows show the session title and the workspace it lives in.
- **Folded state persists.** Which workspaces and which folders are collapsed is kept
  under `aryacode-polish:folded.v1`, so reopening the app looks like it did on the way
  out. A storage that refuses costs the memory and nothing else.

## [0.13.1] - 2026-10-28

### Added

- **Rename a workspace in place.** The workspace menu opens an input under the search
  box; Enter (or blurring) sends `workspaces.rename`, Escape abandons it. Renaming to
  `Work/Client A` is also how a workspace joins a folder.

### Fixed

- `planReorder` ignores ids the Host no longer has, so a saved order that names a
  deleted workspace cannot shuffle the survivors into the wrong slots.

## [0.13.0] - 2026-10-28

### Added

- **Folders from titles.** A workspace named `Work/Client A` files itself under a
  collapsible `Work` row, with the folder's session count on the right. The grouping is
  derived from the label and written nowhere, so renaming the workspace moves it.
- **Order presets.** The workspace menu can "Remember this order" and later "Restore
  saved order", which replays the Host's only reorder verb ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â `insertBefore` ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â through a
  pure `planReorder(current, wanted)` plan, stored under
  `aryacode-polish:workspace-order.v1`.

## [0.12.1] - 2026-10-28

### Fixed

- The Hero list now only appears when the workspace chip is open, and it paints a
  card of its own instead of an unstyled list floating over the Hero copy.

## [0.12.0] - 2026-10-28

### Added

- **Colour and weight per workspace.** Right-click a workspace ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â‚¬Å¾Ã‚Â¢ "Colour and
  weightÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¦" paints it one of six tones (slate, blue, green, amber, rose, violet) or
  none, and can make its label bold. The choice is stored under
  `aryacode-polish:workspace-appearance` in the app's own storage, so it survives a
  restart, and a broken or missing store degrades to the plain tree instead of
  throwing.
- **The same workspaces in the Hero picker.** The blank-session Hero now offers this
  bundle's workspace list (tone dots, bold labels, session counts) instead of the
  stock picker, through `conversation.hero.workspace` at priority -1 ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â same data,
  same colours, one switch.

## [0.11.2] - 2026-10-28

### Verified

- Drag reorder now has live proof, not just unit tests: with two workspaces in the
  Dev AryaCode desktop, dropping the second workspace on the first reordered them
  (`workspaces.insertBefore`), and the new order survived a full app restart.

### Fixed

- A session is never promised a move the Host cannot make. The remote workspace
  namespace exposes `create`, `rename`, `delete`, `insertBefore`,
  `insertSessionBefore`, `archiveSession`, `unarchiveSession`, `pinSession` and
  `unpinSession` ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â and no `attachSession` or `detachSession` ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â while a workspace's own
  `insertSessionBefore` only reorders the sessions already inside it (it rejects a
  session it does not hold). So dropping a session on another workspace is refused
  with a plain explanation instead of firing a call that fails, and the session menu
  no longer offers "Move to <workspace>".

## [0.10.0] - 2026-10-28

### Added

- A filter box in the workspaces header: it narrows workspaces and sessions, opens
  every group it keeps so a match is never hidden, and reports "n of m sessions".
  `/` focuses it from anywhere in the app and Escape clears it.
- Pinned sessions are hoisted to the top of their workspace with a marker, and a
  running session shows a dot, so the row reads before you click it.
- Drag and drop: a workspace row dropped on another moves in front of it
  (`workspaces.insertBefore`), a session row dropped on a sibling reorders it
  (`workspaces.insertSessionBefore`); a session refuses to leave its workspace.
- Keyboard walking: arrow keys move a highlighted row, Enter opens a session or
  folds a workspace, Escape closes the menu, clears the filter, then drops the cursor.
- Row actions appear on hover or on the keyboard cursor instead of always, and a
  header control folds or expands every workspace at once.

### Fixed

- The tree no longer renders every "..." button permanently, which was what made a
  three-row sidebar look like a nine-row one.

## [0.9.6] - 2026-10-28

### Fixed

- A workspace whose Host title merely repeats its id is humanised, because that is
  what the default workspace's title is.

## [0.9.5] - 2026-10-28

### Added

- Better workspace carries the add control the stock browser had: a header with a
  "+" that opens this bundle's own source menu (On this PC or a GitHub repository)
  and adds the chosen folder as a workspace.
- The default workspace no longer shows its raw id: an empty Host `title` is
  humanised ("default-workspace" reads "Default workspace").

## [0.9.4] - 2026-10-28

### Fixed

- The seat's `inject()` is called with the standard props the runtime captured, so the
  menu renders again after 0.9.3 referenced a name that only lived in the factory.

## [0.9.3] - 2026-10-28

### Fixed

- Each menu seat's own `inject()` runs before its occupant renders, so this bundle's
  "Open workspace folder" row is back beside the shipped rows instead of silently
  rendering nothing for want of the services it declared.

## [0.9.2] - 2026-10-28

### Fixed

- The shipped session menu rows (Pin, Rename, Fork, Archive) now receive the standard
  hooks they call -- `usePinned`, `useArchived`, `useSessionAccess` and `useShortcuts` --
  derived from the snapshots this seat already subscribes to, instead of throwing
  `TypeError: usePinned is not a function` inside `usePinState`.

## [0.9.1] - 2026-10-28

### Fixed

- Better workspace reads the session list as `{ ids, byId }` and keeps the Host order;
  it no longer re-sorts on a timestamp `SessionSummary` does not carry.

## [0.9.0] - 2026-10-28

### Added

- Better workspace (`betterWorkspace`): our own sidebar browser registered into
  `sidebar.workspaces` at `priority: -1`, with the shipped session menu rendered
  inside it and a right-click menu on every workspace row (open, copy path, remove).
  See `docs/better-workspace.md` for why this is a takeover rather than a menu item.


## [0.8.2] - 2026-10-28

### Fixed

- The camera floated over the panel with metrics of its own, so it read as a
  foreign control. It now mounts into the docking kit's chrome seat beside the
  Shell's own presentation and collapse buttons, wearing that cluster's 28px box,
  15px glyph, hover state and tooltip, and it follows the strip through docked,
  split and fullscreen layouts.

## [0.8.1] - 2026-10-28

### Changed

- The camera moved out of the composer row and next to the right panel's own
  controls. The composer dock entry stays, invisibly, to publish the session
  context the button needs.

## [0.8.0] - 2026-10-28

### Added

- **Right-panel screenshot.** A camera button in the composer row photographs the
  right panel's open tab, copies the PNG to the clipboard, and attaches it to the
  message being written ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â one click in place of a snip tool, for the panel rather
  than the whole screen. The capture is a DOM rasterisation inside the page,
  because the Shell exposes no capture bridge and no display-media source; the
  browser tab and the HTML preview live in iframes and are the two surfaces it
  cannot see. `docs/panel-screenshot.md` records the limits.

### Changed

- `html2canvas` 1.4.1 is vendored at `vendor/html2canvas.min.js` and inlined into
  `lib/client.js` by `pnpm build:client`: the Shell's module table answers `react`
  and `react-dom` only, so a rasteriser has to travel inside the bundle.

## [0.7.3] - 2026-10-28

### Fixed

- **A sign-out that only looked like one.** gh auth logout --user removes the
  account it names, and a machine with a second account in the CLI keyring makes
  that one active, so the dialog quietly carried on as somebody else while the
  sidebar still named the old account. Signing out now reports the account the
  CLI fell back to, offers **Sign out all** when more than one account exists,
  and the footer line follows the dialog immediately instead of waiting for the
  next window focus.

## [0.7.0] - 2026-10-28

### Added

- **Sign in and sign out of GitHub from the dialog.** Sign-in is still the GitHub
  CLI's own session ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â this bundle stores no token ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â but it no longer sends the
  owner to a terminal: the dialog runs `gh auth login --web`, shows the one-time
  code it prints with a copy button and the device page, and refreshes the
  repository list as soon as the CLI reports success. A signed-in machine gets a
  two-step **Sign out** (`gh auth logout --hostname github.com --user <login>`),
  and a pending sign-in can be cancelled. The footer row shows which state the
  machine is in, so the answer to "am I signed in?" is visible without opening
  anything.

## [0.6.2] - 2026-10-28

### Fixed

- **The "+" menu and the GitHub dialog are opaque again in the desktop app.**
  Both are portaled to `document.body`, which puts them outside the themed tree,
  and they painted themselves with the harness menu fill `--dsw-specific-menu`
  (`#f8f9fa94`, 58% alpha) relying on `backdrop-filter` to make that read solid.
  The AryaCode desktop build does not composite that blur, so the page showed
  through the panel. Every portaled surface now lays that fill over an opaque
  `Canvas` base and keeps the blur only where the platform honours it.

## [0.6.1] - 2026-10-28

### Fixed

- **"On this PC" opens the real Windows folder dialog in the desktop app again.**
  The desktop preload exposes the OS chooser as `__DSH_DIRECTORY_PICKER__.pick()`
  ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â the same bridge the shipped native picker uses ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â and the flow now calls it
  directly, so picking a folder behaves exactly like the picker it stands in for.
  The in-app folder list is now only the browser fallback, where no such bridge
  exists and the composed picker's `pick` would wait on a dialog that cannot open.

## [0.6.0] - 2026-10-28

### Changed

- **Adding a workspace moved into the Workspaces "+" menu.** A new switch
  (`workspaceSources`) occupies `sidebar.workspaces.directoryFlow`, which is what
  makes the Shell's **Add workspaceÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¦** row appear at all, and stands in for the
  folder picker with the source menu the owner asked for: **On this PC** (a folder
  browser driven by this bundle's own `api/polish.folders` route) and **GitHub
  repositoryÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¦** (the existing dialog). A finished clone hands its path to the
  flow's `onPicked`, so the Shell creates the workspace exactly as it does for a
  picked folder.

### Added

- The sidebar foot now carries the GitHub sign-in state next to the balance
  (`GitHub ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â· <login>` / `GitHub ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â· signed out`); clicking it opens the repository
  dialog. It replaced the foot's add-workspace row, which the "+" menu supersedes.

### Fixed

- "On this PC" lists folders instead of waiting on a chooser that cannot open. A
  composed directory picker serves one capability, `browse` or `native`, and the
  browser build composes the one with no chooser to show, so the previous
  `directoryPicker.pick()` call simply never settled. The flow now walks folders
  through its own route: roots, a `..` row for going back, directories only, and
  hidden or system entries filtered out.

## [0.5.0] - 2026-10-27

### Added

- **Add a workspace from GitHub.** A new switch (`githubWorkspace`) adds an
  **Add workspace from GitHub** entry to the sidebar foot. It lists the
  repositories the GitHub CLI session can clone, clones the chosen one into
  `<home>\AryaCode\<owner>\<repo>`, and registers that folder as a workspace
  through the same controller call the "+" menu uses. The token never reaches the
  browser: the Host reads it with `gh auth token` and hands it to git as an
  `http.extraHeader` in git's environment, so it stays out of the URL, the
  command line, and any stored remote. See
  [`docs/github-workspaces.md`](docs/github-workspaces.md).

### Fixed

- **A clone would have failed on a real machine.** `cloneRepo` spawned the
  argument list without the `git` command name and passed the token as an option
  the runner never read, so the clone carried no authentication at all. It now
  spawns `git` with the token in `GIT_CONFIG_*`, which is what GitHub's git
  server accepts, and `test/github.spec.mjs` pins the spawn shape.
- **The signed-out reason told you nothing you could act on.** It now names the
  command that fixes it (`gh auth login`).

### Changed

- `pnpm test` also runs `test/github.spec.mjs`; the suite is 87 tests.

## [0.4.4] - 2026-10-27

### Fixed

- **The row reported "this Host cannot open a folder" on a Host that can.** A Remote
  method answers an envelope ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â `{ ok, value }` ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â not the bare return value, so
  `canOpenWorkspacePath()` never looked like `true`. The row now reads
  `ok === true && value === true`, tolerates a plain boolean, and checks the
  `ok` flag of the open call itself instead of trusting that no throw means opened.

## [0.4.3] - 2026-10-27

### Fixed

- **The row still could not open anything.** 0.4.2 declared `remote.session` but the
  guard checks each namespace on its own: reading `ctx.remote.session` needs both
  `remote` and `remote.session` on the inject list, so the call failed one level
  earlier. The registration now declares `['workspaces', 'remote', 'remote.session']`.

## [0.4.2] - 2026-10-27

### Fixed

- **The row did nothing when clicked.** The Shell refuses `ctx.get('remote.session')`
  ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â a Remote namespace may only be read through a declared injection ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â so the open
  call failed before it reached the Host. The registration now declares
  `ctx.inject(['workspaces', 'remote.session'], ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¦)` and calls the namespace the
  injected context hands it. Found by the row reporting its own failure (0.4.1).

## [0.4.1] - 2026-10-27

### Changed

- The **Open workspace folder** row reports a failed open instead of doing nothing.
  A menu row that silently ignores the click is impossible to diagnose in the
  field; the bundle now writes one console.warn naming the failing step (no
  Session Remote, a Host that cannot open a path, or the Remote error itself).

## [0.4.0] - 2026-10-27

### Added

- **Open workspace folder.** A Session's "ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¦" menu gains an **Open workspace folder**
  row that opens the Session's workspace directory in Explorer/Finder through the
  Session Remote (`openWorkspacePath`), gated by `canOpenWorkspacePath` and resolved
  from the Workspace snapshot. New switch `openWorkspaceFolder`, on by default, and
  the row hides itself when the Session has no workspace or the Host cannot open a
  path.
- `docs/workspace-folder.md` records why the requested surface ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â right-clicking the
  workspace row itself ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â is not reachable from a plugin: that row has no context
  menu, the workspace-scoped menu list slot does not exist, and native menus and
  desktop IPC are closed to plugins. The bundle ships on the documented Session-row
  slot rather than hijacking private markup, and the note says where the feature
  should move if a workspace-scoped slot ever lands.

## [0.3.9] - 2026-10-27

### Changed

- **The cost pill now looks like it belongs in the composer.** It was a foreign
  widget next to the harness pills: two lines of text ("ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â°ÃƒÆ’Ã¢â‚¬Â¹ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â $0.538 partially
  priced") in the row's flow. It now wears the same skin as the statistics pills
  ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â the same 13 px-minus-one scale, 20 px line height, `1px 8px` padding, tertiary
  label colour, tabular digits, a 14 px glyph, and `white-space: nowrap`, so it
  reads as one line at the same size as its neighbours.
- The "partially priced" caveat moved out of the pill and into the card, where it
  can be read. The pill keeps a single `*` marker for the same fact.
- The breakdown card is now the harness's own stat-dialog: same panel width
  clamp, 16 px padding, `--dsw-radius-lg` corners, menu backdrop, prominent
  elevation, 12/18 type, a two-column definition list with tabular figures, and
  a portaled `position: fixed` panel measured from the pill so it cannot be
  clipped by the composer scroller. It closes on outside click and on Escape.

## [0.3.8] - 2026-10-27

### Fixed

- **The balance line never showed a number.** It waited for the host account
  bundle's own access grant before reading, on the theory that the grant proves
  the call is allowed. That grant belongs to the bundle that owns the account
  stream, so for a plugin it can simply never arrive ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â the read hit its timeout,
  resolved to nothing, and the sidebar looked empty with no error anywhere. The
  line now reads the account Remote directly inside
  `ctx.inject(['remote', 'remote.account'], ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¦)`, and the Host still decides: an
  unauthorised call comes back refused and the line stays hidden.
- The read retries on its own (1.5 s, 5 s, 15 s, 30 s, and again whenever the
  window regains focus), so a Shell that is still signing in at first paint no
  longer leaves a permanently blank line.

## [0.3.7] - 2026-10-27

### Fixed

- **A weekday holiday was priced at peak.** DeepSeek's rule is "Beijing time,
  Monday to Friday **excluding Chinese statutory public holidays**, 09:00ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã¢â‚¬Å“12:00
  and 14:00ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã¢â‚¬Å“18:00", and the fold only knew about weekdays: every weekday inside
  those windows was billed at 2ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â, so a public holiday overstated the estimate by
  double. `entries/usage.js` now carries the 2026 holiday dates as dated data,
  sourced from the State Council notice (Guo Ban Fa Ming Dian [2025] No. 7), and
  `test/cost.spec.mjs` proves a holiday Thursday is off-peak while an ordinary one
  is not.

### Changed

- **The rate table is verified against both price pages and pinned by a test.**
  Re-checked 2026-10-27 against the English and Chinese pricing pages: all twelve
  off-peak numbers match (Flash `0.003/0.15/0.6` USD and `0.02/1/4` CNY, Pro
  `0.022/0.66/1.98` USD and `0.15/4.5/13.5` CNY), and the legacy Flash model names
  still bill at the Flash price. A new spec fails if any of those numbers drift.

## [0.3.6] - 2026-10-27

### Fixed

- **The README's status line no longer carries a version.** The packaged README is
  the card's page body, so any version written into its prose is stale as soon as
  the next release ships ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â 0.3.5 was published with a page still describing
  "0.3.4". The status now says what shipped; the version comes from the manifest
  and the page header. `test/docs.spec.mjs` fails if a version returns.

## [0.3.5] - 2026-10-27

### Fixed

- **The card's own page described an older plugin.** The README that ships in the
  tarball *is* the page body in the Plugins market, and it still said "0.2.0, one
  feature shipped" and listed a layout directory that does not exist. Status,
  layout, and requirements now match the package.

### Changed

- `HANDOFF.md` was rewritten for the shipped bundle: the contracts that cost time
  (a row's config namespace is the row id, not the slot key; no bundler for the
  face; the client session contract exposes no events), the slot geography around
  the account row, the development loop, and the release order that keeps the
  catalogue record. `test/docs.spec.mjs` now fails if the briefing drifts back to
  the stale claims it once made.

## [0.3.4] - 2026-10-27

### Added

- **The bundle says which Harness it runs on.** `dsh.engines.dsh` is now declared
  (`^0.2.1-rc.3`, the revision the two surfaces were verified against), so the
  market can read the requirement instead of labelling the card "Host requirement
  unknown", and an install onto an older Host can be refused rather than failing
  at mount time. `test/manifests.spec.mjs` keeps the field present and semver.

## [0.3.3] - 2026-10-27

### Fixed

- **The balance read could wait forever.** When the Host withheld the
  `account/watch` grant, the read's promise never settled: the callback never
  ran, so nothing resolved and the line silently stayed empty for the life of the
  page. The read now carries a timeout and also starts its call before the
  effect's yielded disposer, so an effect runner that stops at the first yield
  still performs it. `test/account.spec.mjs` pins all seven refusal paths.

### Changed

- The read itself moved into `client/account.js`, beside `client/money.js`, for
  the same reason: the build inlines it into the browser bundle and the spec
  imports the same source.

## [0.3.2] - 2026-10-27

### Changed

- **The balance decisions are testable.** Which wallet a line shows, and how the
  amount is rendered (currency symbol, two decimals, unparseable values shown
  verbatim), moved into `client/money.js`. The build inlines that file into
  `lib/client.js`, so `test/money.spec.mjs` covers the exact source the browser
  runs instead of a copy.

## [0.3.1] - 2026-10-27

### Fixed

- **The balance line had no observable mount point.** When the account exposed no
  wallet it rendered `null`, which is correct for the user but indistinguishable
  from "the surface was never registered" for anyone verifying the build. The
  component now always renders its wrapper (`data-polish-balance="empty"`, hidden)
  and fills it with the amount only when the Host returns one.

## [0.3.0] - 2026-10-27

### Added

- **Remaining account balance in the sidebar foot.** A line above the account row
  shows the account's own wallet (`$17.33`), read once through a
  `remoteAccess.whenAccess('account/watch', ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¦)` grant so the call is allowed and
  the grant is released as soon as the read settles. It renders nothing at all
  when the switch is off, when the Host exposes no wallet, or when the read is
  refused ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â an empty line beats a number the Host did not give us.
- **A second switch, `accountBalance`.** It is declared once in
  `entries/registry.js` and once in `client/switches.json`, exactly like the cost
  switch, so the Configure page grows it automatically.

### Notes

- The line sits in `sidebar.footer.action`, the one documented seat in the
  sidebar foot. It renders *above* the account row, because
  `SidebarRoot.tsx:405-411` puts `footerActions` before `settingsArea`; the only
  seat below the login would be `settings.launcher`, which means shadowing the
  account row and its whole menu.

## [0.2.4] - 2026-10-27

### Changed

- **The card leads with the number it is about.** It now opens with the
  "Estimated session cost" heading and the live `ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â°ÃƒÆ’Ã¢â‚¬Â¹ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â $ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¦` amount, then a stacked bar
  showing how the session's tokens split between cached input, uncached input,
  cache writes and output, then the rows: cache hit, tokens, model, provider,
  requests, and the estimate again above the footnote. Model and provider are
  always named (they were only listed when a session had more than one), so a
  first look says which route the money was spent on.

## [0.2.3] - 2026-10-27

### Fixed

- **A sub-cent turn no longer reads `ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â°ÃƒÆ’Ã¢â‚¬Â¹ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â $0`.** `formatMoney` rounded to three
  decimals, so a real 22.1K-token turn whose actual cost was about $0.000095
  showed as zero. Amounts under a cent now keep two significant digits
  (`ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â°ÃƒÆ’Ã¢â‚¬Â¹ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â $0.000095`), cents keep three decimals, and dollars keep two.

## [0.2.2] - 2026-10-27

### Fixed

- The pill's `ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â°ÃƒÆ’Ã¢â‚¬Â¹ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ` was stored as cp1252 mojibake (`ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â°ÃƒÆ’Ã¢â‚¬Â¹ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â `), so a real turn rendered
  `ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â°ÃƒÆ’Ã¢â‚¬Â¹ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â $0.003` instead of `ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â°ÃƒÆ’Ã¢â‚¬Â¹ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â $0.003`. Same cause as the two strings repaired in
  0.2.1 ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â a PowerShell round-trip over the face source ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â and the last of that
  damage. Verified against a real turn in Dev AryaCode.

## [0.2.1] - 2026-10-27

### Fixed

- **The Configure page found no form.** The page body asked
  `configForms.get('<package>#<row>')`, but the Plugins page builds a row's form
  from the **row id** alone (`PluginManagerPage.tsx:1735` passes
  `form={formFor(openRow.rowId)}`, and `formFor` matches `view.ns === id`). The
  lookup now asks for `polish`, so the row's page reads the live form instead of
  saying the row has no configuration to change. The `plugins.row.config`
  registration key is unchanged: that one is still `<package>#<row>`.
- Two strings that a PowerShell round-trip had written as cp1252 mojibake
  (`Loading configurationÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¦`, `SavingÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¦`, and an em dash) are back to UTF-8.

## [0.2.0] - 2026-10-27

### Added

- **Estimated session cost.** A composer-dock pill (`ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â°ÃƒÆ’Ã¢â‚¬Â¹ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â $0.39`) that opens a
  breakdown card: cache hit, uncached input, cached input, output, requests, and
  the estimate itself, with the same "your provider's bill is authoritative"
  footnote. The money is computed **host-side**: `entries/usage.js` folds
  model-attributed usage out of the durable session log, and `entries/cost.js`
  registers a `polishCost` projection whose wire view is already priced at the
  published DeepSeek rates (off-peak table, peak at 2ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â, cache writes billed as
  misses). The browser half only formats numbers, so no rate table ships to the
  client and an unknown model or provider leaves the estimate marked incomplete
  instead of quietly reporting a wrong number.
- **`test/cost.spec.mjs`.** Fold and pricing coverage: peak/off-peak, cache
  rates, cache writes as misses, unknown route handling, retry accounting, and
  the empty-session wire view.

## [0.1.1] - 2026-10-27

### Added

- **The row's Configure page.** `lib/client.js` is the bundle's browser face: it
  registers the `polish` row's configuration page, so the row now has a page of
  its own that reads the row's live config form and writes it back with the
  Host's revision. With no feature landed yet the page states that plainly
  instead of showing a switch that toggles nothing.
- **`client/switches.json`.** The browser half of the feature seam: one entry per
  switch, and `test/client-face.spec.mjs` fails when it and `entries/registry.js`
  disagree in either direction.

## [0.1.0] - 2026-10-27

### Added

- **AryaCode Polish bundle.** One package, one row (`polish`), one switch per
  quality-of-life feature, so each refinement can be turned off from its
  Configure page without uninstalling the bundle.
- **Feature seam.** `entries/registry.js` is the single list of features, and the
  row's config schema is derived from it: a new entry gains its volatile switch
  with no second registration, and switching a feature off disposes its host
  half instead of merely hiding it.
- **`docs/parked-spellcheck.md`.** Records why right-click spelling corrections
  cannot be a plugin, and the exact shell change that would restore them.

### Not shipped

- Right-click spelling corrections. The candidates came from Chromium's
  spellchecker through the Electron main process; the shell no longer reads
  them, and no plugin contract can reach that menu. Parked with evidence.
