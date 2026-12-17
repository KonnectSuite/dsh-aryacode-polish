# Skills

AryaCode Polish can manage the skills the harness reads: the Skills page in the
sidebar, beside **MCP**.

## Where skills live

The harness's `skill-filesystem` provider scans these folders at depth one and a
skill is either a folder with a `SKILL.md` inside it or a flat `<name>.md`:

| Group | Folder | Editable here |
| --- | --- | --- |
| Workspace | `<workspace>/.dsh/skills` | read-only |
| Workspace | `<workspace>/.agents/skills` | yes (“Workspace” destination) |
| Plugin | the preset's own skill folders, when the host exposes them | read-only |
| Personal | `<dshHome>/skills` (`DSH_HOME`, else `~/.aryacode`) | yes |
| Personal | `~/.agents/skills` (`DSH_AGENTS_HOME`), shared with other agent tools | read-only |
| Built-in | `DSH_BUNDLED_SKILL_DIR`, when set | read-only |

A name found in two places is resolved by the harness's own rank order (Workspace
before Personal before Plugin before Built-in); the loser is listed with a
**Shadowed by** note. Inside the packaged app the preset skills live in the app
archive rather than a plain folder, so the Plugin and Built-in groups normally
list nothing.

## What a switch writes

The file is the state. A skill is enabled when neither key below is set.

| State | `disable-model-invocation` | `user-invocable` |
| --- | --- | --- |
| Enabled | absent | absent |
| Disabled | `true` | `false` |
| Model cannot see it | `true` | absent |
| Not a /command | absent | `false` |

Turning the switch off writes both keys; turning it on removes them again. The
harness watches the roots and publishes a replacement catalog on the next model
step; a turn already in flight is not changed. A body edit is read by the next
load of the skill.

## Editing rules

- Only `name`, `description`, `whenToUse`, `disable-model-invocation` and
  `user-invocable` are ever written. Everything else in the frontmatter block
  (comments, ordering, `metadata`, unknown keys) is kept verbatim; the file's
  BOM, CRLF/LF style and trailing newline are preserved; writes are atomic.
- Delete moves the skill (folder or flat file) to
  `<dshHome>/polish/skills-trash/<timestamp>-<name>` — outside every scanned
  root, recoverable by hand. It is never hard-deleted from this page.
- A skill whose frontmatter does not parse is listed as **Invalid** with its
  reason instead of being hidden; it cannot be switched until fixed.
- The host never accepts a path from the browser: a request names a skill and
  the host resolves it inside the roots it scanned.

## Validation messages

- Name must be lowercase kebab-case (a–z, 0–9, -)
- Description is required
- A skill named `<name>` already exists in `<source>`
