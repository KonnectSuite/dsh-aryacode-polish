# Skills

**Skills** is the page that manages the skills the harness reads. It is a row
in the sidebar, beside **MCP** — a management surface, not a Settings dialog —
and it is the `skillsManager` feature of this bundle, on by default.

AryaCode reads skills as plain Markdown files (`SKILL.md`) in a handful of
folders and gives the model a catalog of them on every step. The Skills page
shows you that same set: where each skill comes from, what it says, and one
switch to include it or leave it out. Everything the page changes is a file you
can also open in any text editor. **The file is the state.**

![Skills page: the list grouped by source on the left and the selected skill's details on the right](skills/skills-01-list.png)

*The Skills page at 1280 × 900, light theme: the header (title, the `8 enabled`
and `3 disabled` count chips, the search box and **+ Add skill**), the list
grouped by source with a count per group, and the first skill open in the
detail pane. A row wears a state chip only when it is not simply enabled —
here `Disabled` and `Invalid`.*

## What it uses

Nothing of its own: no database, no account, no network. The page reads and
writes the skill files in the folders the harness's `skill-filesystem` provider
already scans, so what the page lists is what the model's catalog can see.

### Where skills live

The provider scans these folders at depth one, and a skill is either a folder
with a `SKILL.md` inside it or a flat `<name>.md`:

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

### What the harness does with the files

- It builds a catalog from the roots on every model step: each skill's `name`,
  `description` and optional `whenToUse` are what the model reads to decide
  whether to load it. A skill is loaded when the model picks it or when you
  type `/<name>`.
- It watches the roots. A file the page changes is picked up as a replacement
  catalog on the **next model step**; a turn already in flight is not changed.
- The two frontmatter keys `disable-model-invocation` and `user-invocable` are
  the harness's own per-skill controls. The page writes those and nothing else
  of its own.

The page is served by the plugin's host half over one route,
`POST /api/polish.skills` (an `action` field: `list`, `create`, `update`,
`toggle`, `duplicate`, `delete`). The browser never sends a file path — it names
a skill, and the host resolves it inside the roots it scanned.

## Open the page

Click **Skills** in the sidebar (next to **MCP**). The page opens straight onto
the list; the first skill is already selected, so the detail pane on the right
is never empty while there is a skill to show.

### The header

From left to right: the title **Skills**; two count chips — `N enabled` and
`N disabled` (an invalid skill counts as not enabled); a **Search skills** box;
and the primary **+ Add skill** button. Under them one muted line says where
the files live and that changes apply from the next model step.

### The list

Rows are grouped by source in the order **Workspace · Personal · Plugin ·
Built-in**, each group header carrying the source's count in brackets. A source
with nothing in it says *No skills in this source.* in one muted line.

Each row is a single line: a letter tile (the skill's first letter), the skill
**name** in a monospace face, a one-line **description**, and the **switch** at
the right. A row is dimmed and shows a small chip only when its state is not the
normal enabled one — `Disabled`, `Invalid`, or one of the rarer exceptions
described below. Hovering a row shows its full description. Names are shown in
full at the normal width; a truly long name is cut with an ellipsis and shows
in full on hover.

The row's chip can read:

| Chip | Meaning |
| --- | --- |
| *(none)* | Enabled: listed in the model catalog and available as `/<name>` |
| `Disabled` | Switched off: both frontmatter keys are set |
| `Invalid` | The file's frontmatter does not parse (the row's description line carries the first error) |
| `Hidden by preset` | The active preset's excluded list hides this skill |
| `Manual only` | `disable-model-invocation` is set: reachable as `/<name>`, not in the model catalog |
| `Model only` | `user-invocable` is false: in the model catalog, not a `/command` |

## The detail pane

Selecting a row (by click, or with ↑/↓ and Enter) shows that skill on the
right.

![The detail pane for repo-conventions](skills/skills-02-detail.png)

*The detail pane for `repo-conventions`: its state chip (`Enabled`) and source
chip (`Workspace`), the file path with **Copy path**, the switch with its
label, the description, the two invocation flags, and the rendered
instructions with their own **Copy** button.*

From top to bottom the pane holds:

- The skill **name** (21 px, monospace), a state chip from the table above, and
  a source chip (`Workspace`, `Personal`, `Plugin`, `Built-in`; a read-only
  source adds `· read-only`).
- The **path** of the `SKILL.md` (or flat `.md` file) and a **Copy path**
  button, plus `Updated <date>` when the file has a modification date.
- A band with the **switch** and a two-line label: `Enabled` with *In the
  model's catalog from its next step.*, or `Disabled` with *Left out of the
  model catalog and /commands until enabled.*
- Any warning about the file: *Shadowed by the skill of the same name in
  <source>.*, *Hidden by the preset's excluded list.*, or — for an invalid file
  — the parse error(s) in a red panel.
- The action row: **Edit** (primary), **Duplicate**, and **Delete** (red,
  quiet).
- **Description** and, when present, **When to use**.
- Two small cards: **Model can invoke it** (*Yes — listed in the model catalog*
  or *No — disable-model-invocation is set*) and **Available as /<name>** (*Yes
  — user-invocable* or *No — user-invocable is false*).
- **Instructions**: the Markdown body the model reads when the skill loads,
  with a **Copy** button.

## How to use

### Find a skill

Type in **Search skills**. The list filters as you type over the name, the
description, the when-to-use line, the file path and the source label. The count
beside each group is the source's total, so a group header stays put while its
rows filter.

When nothing matches, the list says *No skill matches “<what you typed>”.* and
offers **Clear**:

![A search with no match](skills/skills-12-nomatch.png)

*The no-match state: the query is quoted back and **Clear** empties the search.*

Use ↑ and ↓ to walk the list and Enter to open the highlighted row. Clearing
the search brings every skill back.

### Read a skill

Select a row and read the detail pane: the description and when-to-use say what
the skill is for, the two flag cards say whether the model can invoke it and
whether it is a `/command`, and **Instructions** is the text the model actually
receives. **Copy path** and **Copy** (on Instructions) put the path or the body
on the clipboard and briefly change the button to *Copied*.

If a skill file cannot be parsed it is still listed — as an `Invalid` row, with
the first error as its description line — and its detail pane shows the full
message. It cannot be switched or edited until the file is fixed in a text
editor; it can be deleted.

### Turn a skill on or off

Every row has a switch, and the detail pane repeats it. Turning a skill off
writes the harness's own two keys into its frontmatter; turning it on removes
them again.

![Turning quote-followup off](skills/skills-03-toggle-off.png)

*After clicking the switch on `quote-followup`: the row dims and gains a
`Disabled` chip, the count chips move to `7 enabled` and `4 disabled`, and a
toast says “Disabled quote-followup — it leaves the model catalog from the next
step.” with **Undo**.*

- A toast confirms every change: *Disabled <name> — it leaves the model catalog
  from the next step.* (with **Undo**, which turns it straight back on), or
  *Enabled <name> — it returns to the model catalog from the next step.*
- If the write fails the toast says *Could not save <name>: <reason>* and the
  row keeps its state.
- A skill from a **read-only source** cannot be switched: its switch is greyed
  and its tooltip says *This skill is in a read-only source*. The detail chip
  reads e.g. `Plugin · read-only`. **Edit** and **Delete** are greyed there too
  (tooltip *Read-only source*); **Duplicate** still works, so you can copy such
  a skill into Personal and change the copy.
- The change is picked up by the harness's next model step; a turn already in
  flight keeps the catalog it started with.

#### What a switch writes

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

The other two rows of the table are not produced by the switch: they are the
states a file can be in when it was written by hand, or saved from the sheet's
two invocation boxes. The list names them `Manual only` and `Model only`.

### Add a skill

Press **+ Add skill**. A sheet opens with two tabs: **New skill** (default) and
**From file or folder**.

![The Add skill sheet](skills/skills-04-add-sheet.png)

*The Add skill sheet on its **New skill** tab at 1280 × 900. The fields are on
the left — Name, Description, When to use, the two invocation boxes and
**Save to** — and the instructions editor with its **Preview** and live
**Frontmatter preview** on the right. **Cancel** and **Save skill** sit in a
footer that stays visible; the body scrolls only if the window is too short.*

Fields of the **New skill** tab:

| Field | What to type |
| --- | --- |
| **Name** | lowercase words joined by hyphens, e.g. `release-checklist`. The folder and the harness name match. |
| **Description** | one or two lines; the sheet shows the 500-character limit and how many you have typed. This is what the model reads in the catalog. |
| **When to use** (optional) | a sentence the model reads to decide whether to load the skill. |
| **Model can invoke it** | ticked by default. Untick to set `disable-model-invocation`. |
| **Available as /command** | ticked by default. Untick to set `user-invocable: false`. |
| **Save to** | **Personal — your skills folder** (default) or **Workspace — this project's .agents/skills**. |
| **Instructions (Markdown)** | the body the model receives when the skill loads. **Preview** shows it rendered; **Back to editing** returns. |

**Frontmatter preview** updates as you type and shows exactly the header the
file will be written with. **Save skill** stays disabled until the form is
valid; its tooltip names the reason.

Validation is shown in line, under the field it belongs to:

![A name that breaks the rule](skills/skills-06-add-validation.png)

*A bad name: `Bad Name` shows “Name must be lowercase kebab-case (a–z, 0–9,
-)” under the field, and **Save skill** stays disabled.*

![A valid form ready to save](skills/skills-05-add-filled.png)

*The filled form for `harness-made-skill`: a description, a when-to-use line
and a short Markdown body, with **Save skill** now enabled.*

Saving shows the toast *Added <name> — it joins the catalog from the next model
step.*, selects the new skill and adds it to the list. The three messages the
form can give are listed under [Validation messages](#validation-messages).

#### From file or folder

The second tab takes an existing skill from disk: **Choose a SKILL.md file, or
a folder that contains one**. Pick the `SKILL.md` (to take a whole folder, pick
its files with Ctrl+click, including `SKILL.md`).

The sheet reads the file's frontmatter and body into the same fields and says
*Read from <file> — check the fields below, then Save.* Review or change them,
choose **Save to** (Personal or Workspace) and press **Save skill**; the name
rules and the duplicate check below apply exactly as for a new skill. A file
without a readable Markdown name gets *Choose a SKILL.md file or a skill folder
that contains one.*; a file that cannot be read gets *That file could not be
read.*

### Edit a skill

Select the skill and press **Edit** (enabled only for a writable source and a
valid file). The same sheet opens, titled `Edit <name>`:

![Editing harness-made-skill](skills/skills-07-edit-sheet.png)

*The Edit sheet for `harness-made-skill`: name, description, when-to-use, the
two invocation boxes, the instructions editor with Preview and the live
frontmatter preview, and **Cancel** / **Save changes** in the footer.*

Change what you need and press **Save changes**. Renaming changes the folder
(or flat file) name too. Leaving the sheet with unsaved changes asks *You have
unsaved changes. Discard them?* with **Discard changes** and **Keep editing**.
A save confirms with *Saved <name> — applies from the next model step.*

### Duplicate a skill

Select the skill and press **Duplicate**. The sheet opens titled `Duplicate
<name>` with one field, **New name**, prefilled `<name>-copy`. The copy is saved
as a new skill in the same writable folder as the original — Personal, or the
workspace's `.agents/skills`; a skill from a read-only source is copied into
your Personal folder. It never overwrites the original or an existing skill.
**Duplicate skill** saves and confirms with *Duplicated as <name>.* The same
name rules and collision check apply.

### Delete a skill

Select the skill and press **Delete**. A confirmation dialog opens that names
the skill, its file and its folder, and where it is going:

![The delete confirmation](skills/skills-08-delete-confirm.png)

*The confirmation for `harness-made-skill`: the skill name, its `SKILL.md`
path, its folder, and the trash folder it will be moved to. **Cancel** has
focus; the confirm button is the red **Delete skill**.*

Press **Delete skill** to go ahead, or **Cancel** (or Esc, or a click outside)
to keep the skill. On confirm the skill is moved — not erased — to

```text
<dshHome>\polish\skills-trash\<timestamp>-<name>
```

(the dialog prints the exact path) and the toast says *Deleted <name> — moved
to the trash folder.* The skill disappears from the list because the trash
folder is outside every scanned root.

**To restore one by hand**, move the folder (or the flat `.md` file) from the
trash folder back into the skills folder it came from — your Personal skills
folder, or the workspace's `.agents/skills` — under the same name. Reopen the
page and it is listed again. Nothing in the trash folder is listed or read by
the harness.

**Delete** is refused for a read-only source (the button is greyed).

### A narrow window

Below about 720 px of available width the page becomes one column. The list
takes the full width first:

![The narrow list](skills/skills-10-narrow-list.png)

*At 700 px wide: the list on its own, full width, with the full skill names
visible.*

Choosing a row replaces the list with that skill's detail and a **← Back to
list** button at the top:

![The narrow detail](skills/skills-13-narrow-detail.png)

*`weekly-report` in the narrow layout: the list is hidden while the detail is
open; **← Back to list** returns to it.*

Everything else — the switch, Edit, Duplicate, Delete, the sheet — works the
same at either width. Long names and paths shorten with an ellipsis and show in
full on hover; the page never scrolls sideways.

### Loading, empty, error and dark

- While the list is being read the page shows three placeholder rows.
- When no skill exists in any source the list says *No skills yet — add one from
  a file or create a new SKILL.md.* and offers **Add your first skill**:

  ![The empty state](skills/skills-11-empty.png)

  *The empty state: one line of explanation and a primary **Add your first
  skill** button.*

- When the host cannot be read the page shows a red banner *Could not read
  skills: <reason>* with a **Retry** button. A refusal after a change is
  reported in the toast instead of the banner, so the list stays on screen.
- The page follows the app's theme; everything is drawn with the app's own
  design tokens (surfaces, borders, text, state colours):

  ![The Skills list in dark theme](skills/skills-09-list-dark.png)

  *The same list and switch states in dark theme.*

### Keyboard and screen readers

- Tab moves from the header (search box, **+ Add skill**) to the list, then to
  the detail pane and its buttons.
- ↑ / ↓ move the highlight through the list; Enter opens the highlighted skill.
  In the narrow layout the list and the detail are still reachable in that
  order, with **← Back to list** first.
- Esc closes the open sheet or dialog first; pressed again it dismisses the
  toast. Esc never traps you inside a layer.
- Every switch is a real `role="switch"` with `aria-checked` and an accessible
  name such as *Enable release-checklist*. Every control shows a visible focus
  ring when reached by keyboard.
- The count chips announce their new numbers to screen readers when they change,
  and the toast is announced as a status message.
- Animations are removed for people who ask the system for reduced motion.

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
- A skill may only be written, renamed, duplicated into, or deleted from the
  writable roots: your **Personal** skills folder (`<dshHome>/skills`) and the
  workspace's own `.agents/skills`. Every other root is read-only here.

## Validation messages

These are the messages the Add / Edit / Duplicate sheet shows in line, under
the field they belong to:

- Name must be lowercase kebab-case (a–z, 0–9, -)
- Description is required
- A skill named `<name>` already exists in `<source>`

The third appears under **Name** when the name is already taken in the folder
the skill will be saved to — Personal, the workspace's `.agents/skills`, or the
copy's target for a Duplicate.
