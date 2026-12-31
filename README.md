# AryaCode Polish

[![Version](https://img.shields.io/badge/version-0.122.1-informational.svg)](CHANGELOG.md)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![DSH 0.4.0-rc.2](https://img.shields.io/badge/DSH-0.4.0--rc.2-6b4fbb.svg)

One install for the small things that make AryaCode feel finished.

AryaCode Polish is a plugin **bundle**: it adds surfaces to the app it is installed into and
patches nothing. It is one package, one Plugins row, and one switch per feature, so a refinement
that turns out to be wrong for a machine can be turned off without uninstalling anything.

## What it does

Each feature has its own switch on the **AryaCode Polish** row. Shipped features and their
documentation:

| Area | What it adds | Docs |
| --- | --- | --- |
| MCP servers | Browse a catalogue of MCP servers, inspect details and tools, export a configuration | [docs/mcp-servers.md](docs/mcp-servers.md) |
| AryaSearch | Web search card, source list and a test surface | [docs/aryasearch.md](docs/aryasearch.md) |
| Skills | The Skills page beside MCP: see every skill the harness reads, add one from a form or a file, edit, enable or disable, duplicate and delete to the trash folder | [docs/skills.md](docs/skills.md) |
| Plan review | Review and answer an agent's plan or question before it continues | [docs/gui.md](docs/gui.md) |
| Inline previews | Preview files and links inside the conversation | [docs/inline-previews.md](docs/inline-previews.md) |
| GitHub workspaces | Workspace helpers for GitHub-backed projects | [docs/github-workspaces.md](docs/github-workspaces.md) |
| Workspace folder | Open the workspace folder and related row actions | [docs/workspace-folder.md](docs/workspace-folder.md) |
| Usage and cost | Show a usage/cost readout computed from the usage records | see [README section](docs/gui.md) |

Nothing is switched on blindly: every feature can be turned off individually, and a feature that
does not apply to the current host stays off without breaking the bundle.

## Switches

The bundle's Plugins row id is `polish`. Every feature is declared once in `entries/registry.js`,
and each has its own switch on the plugin's settings page:

| Switch | What it does |
| --- | --- |
| Estimated session cost (`sessionCost`) | Show what the open session has cost so far, priced from recorded usage at the published DeepSeek rates. |
| Account balance (`accountBalance`) | Show the remaining account balance in the sidebar foot, above the account row. |
| Open workspace folder (`openWorkspaceFolder`) | Add an "Open workspace folder" row to a Session's menu that opens its workspace in the file browser. |
| Add a workspace from GitHub (`githubWorkspace`) | Sign in with the GitHub CLI, browse your repositories, and clone one as a workspace. |
| Add a workspace from this PC or GitHub (`workspaceSources`) | Put an On this PC / GitHub repository source menu behind the Workspaces + button. |
| Right-panel screenshot (`panelScreenshot`) | Copy the open right panel into the chat as an image, and onto the clipboard. |
| Inline previews in the chat (`inlinePreviews`) | Render the HTML, SVG and image files a turn wrote, under its message, in a sandboxed frame. |
| MCP servers (`mcpManager`) | Add and manage Model Context Protocol servers from Settings -> MCP servers. |
| AryaSearch provider (`aryaSearch`) | Search through your own SearXNG instance, so web_search keeps working without a DeepSeek key. |
| Skills manager (`skillsManager`) | Manage the skills the model can use from the Skills page: add, edit, enable or disable, duplicate and delete them. |

## Screenshots

![Polish: the MCP servers page showing the server overview](docs/mcp/mcp-01-overview.png)

![Polish: the MCP servers catalog](docs/mcp/mcp-02-catalog.png)

![Polish: the plan review surface](docs/arya/plan-review.png)

![Polish: the AryaSearch card](docs/arya/aryasearch-card.png)

![Polish: Skills page: every skill the harness reads, with the detail pane](docs/skills/skills-01-list.png)

![Polish: Add a skill: the sheet with its fields and inline validation](docs/skills/skills-04-add-sheet.png)

## Requirements

| Component | Requirement |
| --- | --- |
| Host | DSH / AryaCode `^0.2.1-rc.3 \|\| ^0.2.2-alpha.2 \|\| ^0.3.0-rc.2 \|\| ^0.4.0-rc.2` (verified on AryaCode 0.4.0-rc.2) |
| Node.js | `^22.19.0 \|\| >=24.0.0` |
| Host-provided peers | `@deepseek-ai/cordis` `>=4.0.4 <5.0.0`; `@deepseek-ai/dsh-compaction`, `-compaction-basic`, `dsh-llm`, `dsh-mcp-client`, `dsh-session`, `dsh-util-values`, `dsh-web` at `^0.2.1-rc.3 \|\| ^0.2.2-alpha.2 \|\| ^0.3.0-rc.2 \|\| ^0.4.0-rc.2` |

The peers are supplied by the running Host; they are not installed by this plugin.

## Install into DSH / AryaCode

### From the Arya plugin index (Discover)

1. Open **Plugins -> Discover**.
2. Choose **Add index source** (or the index menu -> **Manage index sources...**) and add:

   ```text
   https://cdn.jsdelivr.net/gh/KonnectSuite/arya-plugin-index@main/index.json
   ```

3. Find **AryaCode Polish**, open its page and press **Install**.

### From Plugin Manager (Git)

1. Open **Plugins -> Installed** and install a plugin from a Git spec.
2. Enter `github:KonnectSuite/dsh-aryacode-polish` (default branch) or pin a release tag:
   `github:KonnectSuite/dsh-aryacode-polish#v0.122.1`.
3. Confirm the install and restart AryaCode if the Plugins page asks.

### Not from npm

AryaCode plugins are distributed from GitHub and the plugin index above. This plugin is **no
longer installed from npm**; the registry copy may be missing or older.

## Usage

1. Open **Plugins -> Installed** and select **AryaCode Polish**.
2. Turn on the switches you want. Each switch applies immediately; a volatile update does not
   need a remount.
3. The surfaces appear where the feature says: the MCP servers page in the sidebar, the search
   card in chat, inline previews in messages, and so on. Feature pages are linked in the table
   above.
4. Turn a switch off to remove that feature's surface without uninstalling the bundle.

## Configuration

All settings are switches on the plugin's own settings page; there are no environment variables.
The only runtime dependency is `zod`. The client build is produced by `npm run build:client` and
inlined into the bundle.

## Development

```powershell
npm install        # or: pnpm install --frozen-lockfile
npm run build:client
npm test           # node --test: 261 tests
npm run release
```

## Changelog

See [CHANGELOG.md](CHANGELOG.md). This branch declares AryaCode 0.4.0-rc.2 in `engines.dsh`,
`dsh.engines.dsh` and the peer ranges.

## License

[MIT](LICENSE).

## Credits

KonnectSuite.
