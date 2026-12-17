/**
 * The Skills page's wiring: the sidebar row beside MCP, the route it posts to,
 * the controls every state needs, and the promise that nothing on the page
 * looks like a secret field or writes to a path of its own.
 */
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { features } from '../entries/registry.js'

const root = new URL('../', import.meta.url)
const read = path => readFileSync(new URL(path, root), 'utf8')
const source = read('client/skills.js')
const bundle = read('lib/client.js')
const face = read('client/face.js')
const declaration = JSON.parse(read('client/switches.json'))
const manifest = JSON.parse(read('package.json'))

test('the page is a sidebar row beside MCP, registered under one id', () => {
  assert.ok(face.includes("ctx.slots.inject('main'"), 'the face registers a main page')
  assert.match(face, /key: 'skills'/)
  assert.match(face, /id: 'skills'/)
  assert.match(face, /label: \(\) => 'Skills'/)
  assert.match(face, /order: 12/)
  assert.ok(face.includes('}, SkillsPage))'))
  assert.ok(face.includes('}, SkillsSidebarIcon))'))
  assert.ok(bundle.includes("'data-polish-skills'"), 'the emitted bundle carries the page root hook')
  assert.ok(bundle.includes('function SkillsPage'))
  assert.ok(bundle.includes('function SkillsSidebarIcon'))
})

test('the page talks to the host only through the one POST route', () => {
  assert.match(source, /const SKILLS_ROUTE = 'api\/polish\.skills'/)
  assert.equal((source.match(/fetch\(/g) ?? []).length, 1, 'one fetch helper only')
  assert.match(source, /method: 'POST'/)
  for (const action of ["action: 'list'", "action: 'toggle'", "action: 'delete'", "action: 'update'", "action: 'duplicate'", "action: 'create'"]) {
    assert.ok(source.includes(action), 'the page posts ' + action)
  }
})

test('the controls carry the accessibility contract', () => {
  assert.ok(source.includes("role: 'switch'"))
  assert.ok(source.includes("'aria-checked': on"))
  assert.ok(source.includes("'aria-label': 'Enable ' + props.name"))
  assert.ok(source.includes("role: 'listbox'"))
  assert.ok(source.includes("'aria-selected': props.selected === true"))
  assert.ok(source.includes("'aria-live': 'polite'"))
  assert.ok(source.includes("role: 'dialog'"))
  assert.ok(source.includes("role: 'alertdialog'"))
  assert.ok(source.includes("event.key !== 'Escape'"), 'Escape closes the sheet or dialog first')
  assert.ok(source.includes(':focus-visible'), 'every control has a focus-visible ring')
  assert.ok(source.includes('prefers-reduced-motion'), 'reduced motion is respected')
  assert.ok(source.includes('onKeyDown: onListKeyDown'), 'arrow keys move rows')
  assert.ok(source.includes("event.key === 'ArrowDown'") && source.includes("event.key === 'ArrowUp'"))
})

test('the four validation messages land inline', () => {
  assert.ok(source.includes('Name must be lowercase kebab-case'))
  assert.ok(source.includes('Description is required'))
  assert.ok(source.includes("' already exists in '"), 'the duplicate message names the skill and its source')
  assert.ok(source.includes('aria-invalid'), 'invalid fields are marked for assistive tech')
  assert.ok(source.includes("role: 'alert'"))
})

test('all four sources are drawn in order, with their counts', () => {
  for (const id of ['workspace', 'personal', 'plugin', 'builtin']) assert.ok(source.includes(`id: '${id}'`), 'group ' + id)
  assert.ok(source.includes("'data-sk-group': group.id"))
  assert.ok(source.includes('enabled') && source.includes('disabled'), 'the header counts enabled and disabled')
})

test('the states are designed: loading, empty, no match, error with retry', () => {
  assert.ok(source.includes('sk-skeleton'), 'loading skeleton rows')
  assert.ok(source.includes('No skills yet'), 'empty state copy')
  assert.ok(source.includes('Add your first skill'))
  assert.ok(source.includes('No skill matches'))
  assert.ok(source.includes("'data-sk-clear': ''"), 'the no-match state offers Clear')
  assert.ok(source.includes('Could not read skills: '), 'error banner')
  assert.ok(source.includes("'data-sk-retry': ''"), 'error banner offers Retry')
  assert.ok(source.includes('sk-err'), 'inline errors')
  assert.ok(source.includes('sk-toast'), 'a toast reports outcomes')
  assert.ok(source.includes("'data-sk-undo': ''"), 'a disable can be undone from the toast')
})

test('the delete confirmation names the skill, the file and the path', () => {
  const dialog = source.slice(source.indexOf('function SkillsDeleteDialog'))
  assert.ok(dialog.includes("'Delete ' + skill.name + '?'"))
  assert.ok(dialog.includes('skill.path'), 'the file path is shown')
  assert.ok(dialog.includes('trashDir'), 'the trash folder is named')
  assert.ok(dialog.includes('cannot be undone'))
  assert.ok(dialog.includes('sk-btn-danger-solid'), 'the confirm is the red solid button')
})

test('the add sheet has both tabs, the frontmatter preview and both destinations', () => {
  assert.ok(source.includes("tabButton('new', 'New skill')"))
  assert.ok(source.includes("tabButton('import', 'From file or folder')"))
  assert.ok(source.includes("'data-sk-frontmatter': ''"))
  assert.ok(source.includes("value: 'personal'") && source.includes("value: 'workspace'"))
  assert.ok(source.includes("type: 'file'"))
  assert.ok(source.includes('Saved \u2014 applies from the next model step') || source.includes('applies from the next model step'))
})

test('the page never renders a secret field and never builds a path from the browser', () => {
  assert.equal(source.includes("type: 'password'"), false, 'no password-like input belongs on this page')
  const writes = source.match(/fs\.|writeFile|node:fs/g) ?? []
  assert.deepEqual(writes, [], 'the face never touches the filesystem')
  assert.equal(/node:path|path\.join\(/.test(source), false, 'the face never joins paths')
})

test('colours come from tokens: only the scrim and shadows are literal', () => {
  const css = source.slice(source.indexOf('const SKILLS_CSS'), source.indexOf('/** Create an element'))
  const literals = css.match(/#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)/g) ?? []
  for (const literal of literals) {
    assert.ok(/^rgba?\(0,\s?0,\s?0/.test(literal) || literal === '#fff', 'only the scrim, shadows and white-on-brand are literal: ' + literal)
  }
  assert.ok(css.includes('var(--dsw-alias-'), 'the page reads theme tokens')
})

test('the feature is declared once with its switch, and the removed features are gone', () => {
  const ids = features.map(feature => feature.id)
  assert.ok(ids.includes('skillsManager'))
  assert.equal(ids.includes('memory'), false, 'memory is removed from the registry')
  assert.equal(ids.includes('hooks'), false, 'hooks is removed from the registry')
  const keys = declaration.switches.map(entry => entry.key)
  assert.ok(keys.includes('skillsManager'))
  assert.equal(keys.includes('memory'), false)
  assert.equal(keys.includes('hooks'), false)
  assert.equal(bundle.includes('api/polish.memory'), false, 'the memory route is gone from the bundle')
  assert.equal(bundle.includes('api/polish.hooks'), false, 'the hooks route is gone from the bundle')
  assert.equal(bundle.includes('arya-memory'), false)
  assert.equal(bundle.includes('arya-hooks'), false)
  assert.equal(manifest.files.includes('client/**/*'), true)
})

test('the list row leaves room for the name: a chip only for an exception, no per-row read-only chip, a 360 px pane', () => {
  const row = source.slice(source.indexOf('function SkillsRow(props)'), source.indexOf('function SkillsDetail(props)'))
  assert.ok(row.includes("state.label === 'Enabled' ? null : state"), 'a normal enabled row carries no chip')
  assert.ok(row.includes('chip !== null ? skEl(SkillsChip'), 'an exception state still names its chip')
  assert.equal(row.includes("'read-only'"), false, 'the row carries no read-only chip')
  assert.ok(source.includes("'0 0 360px'"), 'the list pane is 360 px wide')
  assert.ok(source.includes("width: narrow ? '100%' : '360px'"), 'the pane width follows the flex basis')
})

test('the sheets fit the viewport: two columns on a wide sheet, the destination in the visible column, a pinned footer', () => {
  assert.ok(source.includes("'data-sk-sheet-cols': ''"), 'the form is laid out in columns')
  assert.ok(source.includes("gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))'"), 'one column when the sheet is narrow, two when it is wide')
  assert.ok(source.includes("'data-sk-col': 'fields'") && source.includes("'data-sk-col': 'body'"), 'fields and body columns')
  const a = source.indexOf("'data-sk-col': 'fields'")
  const b = source.indexOf("'data-sk-col': 'body'")
  assert.ok(a > 0 && b > a, 'the fields column comes first')
  assert.ok(source.slice(a, b).includes("'Save to'"), 'the destination selector sits in the fields column, in view')
  assert.ok(source.slice(a, b).includes("'Model can invoke it'"), 'the invocation toggles sit in the fields column')
  assert.ok(source.slice(b).includes('Frontmatter preview'), 'the frontmatter preview sits in the body column')
  assert.ok(source.includes('.sk-sheet-body { flex: 1 1 auto; min-height: 0; overflow: auto;'), 'the body is the only scrolling part')
  assert.ok(source.includes('.sk-sheet-foot { flex: 0 0 auto;'), 'the footer never scrolls away')
})
