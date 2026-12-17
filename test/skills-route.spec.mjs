/**
 * The Skills actions: listing, creating, editing, toggling, duplicating and
 * deleting — against a throwaway harness home.
 *
 * The file is the state. Enabling and disabling writes the harness's own two
 * frontmatter keys; every other line of a skill file (comments, ordering,
 * `metadata`, unknown keys) survives an edit byte for byte, and the file's own
 * BOM and CRLF convention are kept.
 */
import { strict as assert } from 'node:assert'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { answerSkillsRequest, SKILLS_ROUTE } from '../entries/skills.js'
import { skillsFeature } from '../entries/skills.js'

function env() {
  const base = mkdtempSync(join(tmpdir(), 'polish-skills-route-'))
  const home = join(base, 'home')
  const ws = join(base, 'ws')
  mkdirSync(home, { recursive: true })
  mkdirSync(join(ws, '.agents', 'skills'), { recursive: true })
  const options = { env: { DSH_HOME: home }, homedir: base, workspaceDirs: [ws], pluginDirs: [], bundledDirs: [], now: 1767225600000 }
  return { base, home, ws, skillsRoot: join(home, 'skills'), wsRoot: join(ws, '.agents', 'skills'), options }
}

const ask = (options, body) => answerSkillsRequest(body, options)

test('the route path is the one the client posts to', () => {
  assert.equal(SKILLS_ROUTE, '/api/polish.skills')
})

test('list reports the roots, the groups and an empty home', async () => {
  const e = env()
  const answer = await ask(e.options, { action: 'list' })
  assert.equal(answer.ok, true)
  assert.deepEqual(answer.groups.map(group => group.id), ['workspace', 'personal', 'plugin', 'builtin'])
  assert.equal(answer.roots.find(root => root.id === 'personal').writable, true)
  assert.equal(answer.roots.find(root => root.id === 'workspace-agents').writable, true)
  assert.equal(answer.roots.find(root => root.id === 'workspace-dsh').writable, false)
  assert.deepEqual(answer.skills, [])
  assert.equal(answer.trashDir, join(e.home, 'polish', 'skills-trash'))
  assert.match(answer.applies, /next model step/)
})

test('create writes a bundle into Personal and it lists as enabled', async () => {
  const e = env()
  const created = await ask(e.options, { action: 'create', name: 'my-skill', description: 'Says hello', whenToUse: 'When greeting', body: '# Hello\n\nSay hello.' })
  assert.equal(created.ok, true)
  const file = join(e.skillsRoot, 'my-skill', 'SKILL.md')
  assert.equal(existsSync(file), true)
  const text = readFileSync(file, 'utf8')
  assert.match(text, /^---\nname: my-skill\ndescription: Says hello\nwhenToUse: When greeting\n---\n/)
  assert.match(text, /# Hello/)
  const list = await ask(e.options, { action: 'list' })
  const skill = list.skills.find(entry => entry.name === 'my-skill')
  assert.equal(skill.valid, true)
  assert.equal(skill.enabled, true)
  assert.equal(skill.model, true)
  assert.equal(skill.user, true)
  assert.equal(skill.group, 'personal')
  assert.equal(skill.readOnly, false)
})

test('create refuses a bad name, a missing description and a duplicate, in the page\u2019s words', async () => {
  const e = env()
  const badName = await ask(e.options, { action: 'create', name: 'Not Kebab', description: 'x' })
  assert.equal(badName.ok, false)
  assert.equal(badName.code, 'invalid_name')
  assert.equal(badName.message, 'Name must be lowercase kebab-case (a\u2013z, 0\u20139, -)')
  const noDescription = await ask(e.options, { action: 'create', name: 'fine-name', description: '   ' })
  assert.equal(noDescription.ok, false)
  assert.equal(noDescription.code, 'invalid_description')
  assert.equal(noDescription.message, 'Description is required')
  await ask(e.options, { action: 'create', name: 'fine-name', description: 'first' })
  const duplicate = await ask(e.options, { action: 'create', name: 'fine-name', description: 'second' })
  assert.equal(duplicate.ok, false)
  assert.equal(duplicate.code, 'duplicate_name')
  assert.equal(duplicate.message, 'A skill named fine-name already exists in Personal')
})

test('create with destination workspace lands in the project\u2019s .agents/skills and shows as Workspace', async () => {
  const e = env()
  const created = await ask(e.options, { action: 'create', destination: 'workspace', name: 'team-skill', description: 'Shared with the repo' })
  assert.equal(created.ok, true)
  assert.equal(existsSync(join(e.wsRoot, 'team-skill', 'SKILL.md')), true)
  const list = await ask(e.options, { action: 'list' })
  const skill = list.skills.find(entry => entry.name === 'team-skill')
  assert.equal(skill.group, 'workspace')
  assert.equal(skill.readOnly, false)
})

test('toggle off writes both harness keys and toggle on removes them again', async () => {
  const e = env()
  await ask(e.options, { action: 'create', name: 'toggle-me', description: 'd', body: 'Body stays.' })
  const file = join(e.skillsRoot, 'toggle-me', 'SKILL.md')
  const off = await ask(e.options, { action: 'toggle', name: 'toggle-me', enabled: false })
  assert.equal(off.ok, true)
  let text = readFileSync(file, 'utf8')
  assert.match(text, /disable-model-invocation: true/)
  assert.match(text, /user-invocable: false/)
  assert.match(text, /Body stays\./)
  let list = await ask(e.options, { action: 'list' })
  let skill = list.skills.find(entry => entry.name === 'toggle-me')
  assert.equal(skill.enabled, false)
  assert.equal(skill.model, false)
  assert.equal(skill.user, false)
  const on = await ask(e.options, { action: 'toggle', name: 'toggle-me', enabled: true })
  assert.equal(on.ok, true)
  text = readFileSync(file, 'utf8')
  assert.equal(text.includes('disable-model-invocation'), false)
  assert.equal(text.includes('user-invocable'), false)
  list = await ask(e.options, { action: 'list' })
  skill = list.skills.find(entry => entry.name === 'toggle-me')
  assert.equal(skill.enabled, true)
})

test('a read-only source (workspace .dsh/skills and the shared agents root) refuses every write', async () => {
  const e = env()
  const readOnlyRoot = join(e.ws, '.dsh', 'skills', 'proj-skill')
  mkdirSync(readOnlyRoot, { recursive: true })
  writeFileSync(join(readOnlyRoot, 'SKILL.md'), '---\nname: proj-skill\ndescription: d\n---\nbody\n', 'utf8')
  const shared = join(e.base, '.agents', 'skills', 'shared-skill')
  mkdirSync(shared, { recursive: true })
  writeFileSync(join(shared, 'SKILL.md'), '---\nname: shared-skill\ndescription: d\n---\nbody\n', 'utf8')
  for (const name of ['proj-skill', 'shared-skill']) {
    const toggle = await ask(e.options, { action: 'toggle', name, enabled: false })
    assert.equal(toggle.ok, false, name + ' toggle must be refused')
    assert.equal(toggle.code, 'read_only')
    const update = await ask(e.options, { action: 'update', name, patch: { description: 'changed' } })
    assert.equal(update.ok, false)
    const del = await ask(e.options, { action: 'delete', name, confirm: true })
    assert.equal(del.ok, false)
  }
  const list = await ask(e.options, { action: 'list' })
  assert.equal(list.skills.find(skill => skill.name === 'proj-skill').readOnly, true)
  assert.equal(list.skills.find(skill => skill.name === 'shared-skill').readOnly, true)
})

test('update edits only the keys it owns: comments, ordering, metadata, CRLF and BOM survive', async () => {
  const e = env()
  const dir = join(e.skillsRoot, 'surgical')
  mkdirSync(dir, { recursive: true })
  const original = '\ufeff---\r\n# my comment\r\nname: surgical\r\ndescription: old text\r\nmetadata:\r\n  author: me\r\n  tags: [a, b]\r\ncustom-key: keep me\r\n---\r\n\r\nBody line\r\n'
  writeFileSync(join(dir, 'SKILL.md'), original, 'utf8')
  const answer = await ask(e.options, { action: 'update', name: 'surgical', patch: { description: 'new text', whenToUse: 'When testing' } })
  assert.equal(answer.ok, true)
  const text = readFileSync(join(dir, 'SKILL.md'), 'utf8')
  assert.equal(text.charCodeAt(0), 0xfeff, 'the BOM stays')
  assert.ok(text.includes('\r\n'), 'CRLF stays')
  assert.equal(text.includes('\n') && !text.includes('\r\n'), false)
  assert.ok(text.includes('# my comment'))
  assert.ok(text.includes('metadata:\r\n  author: me\r\n  tags: [a, b]'))
  assert.ok(text.includes('custom-key: keep me'))
  assert.ok(text.includes('description: new text'))
  assert.ok(text.includes('whenToUse: When testing'))
  assert.ok(text.includes('Body line'))
  const list = await ask(e.options, { action: 'list' })
  const skill = list.skills.find(entry => entry.name === 'surgical')
  assert.equal(skill.description, 'new text')
  assert.equal(skill.whenToUse, 'When testing')
})

test('update can rename a bundle, rewrite the body, and refuses a taken name', async () => {
  const e = env()
  await ask(e.options, { action: 'create', name: 'first-name', description: 'd', body: 'old body' })
  await ask(e.options, { action: 'create', name: 'taken', description: 'd' })
  const taken = await ask(e.options, { action: 'update', name: 'first-name', patch: { name: 'taken' } })
  assert.equal(taken.ok, false)
  assert.equal(taken.code, 'duplicate_name')
  const renamed = await ask(e.options, { action: 'update', name: 'first-name', patch: { name: 'second-name', model: false, user: false }, body: 'new body' })
  assert.equal(renamed.ok, true)
  assert.equal(existsSync(join(e.skillsRoot, 'first-name')), false)
  const text = readFileSync(join(e.skillsRoot, 'second-name', 'SKILL.md'), 'utf8')
  assert.match(text, /name: second-name/)
  assert.match(text, /disable-model-invocation: true/)
  assert.match(text, /user-invocable: false/)
  assert.match(text, /new body/)
  const list = await ask(e.options, { action: 'list' })
  const skill = list.skills.find(entry => entry.name === 'second-name')
  assert.equal(skill.model, false)
  assert.equal(skill.body.trim(), 'new body')
})

test('a flat skill can be toggled and edited in place', async () => {
  const e = env()
  mkdirSync(e.skillsRoot, { recursive: true })
  writeFileSync(join(e.skillsRoot, 'flat-one.md'), '---\nname: flat-one\ndescription: flat\n---\nflat body\n', 'utf8')
  const off = await ask(e.options, { action: 'toggle', name: 'flat-one', enabled: false })
  assert.equal(off.ok, true)
  assert.match(readFileSync(join(e.skillsRoot, 'flat-one.md'), 'utf8'), /disable-model-invocation: true/)
  const updated = await ask(e.options, { action: 'update', name: 'flat-one', patch: { description: 'flat two' } })
  assert.equal(updated.ok, true)
  assert.match(readFileSync(join(e.skillsRoot, 'flat-one.md'), 'utf8'), /description: flat two/)
})

test('duplicate copies into the writable root under a fresh name and refuses a collision', async () => {
  const e = env()
  await ask(e.options, { action: 'create', name: 'origin', description: 'copy me', body: 'content' })
  const copy = await ask(e.options, { action: 'duplicate', name: 'origin', newName: 'origin-copy' })
  assert.equal(copy.ok, true)
  const text = readFileSync(join(e.skillsRoot, 'origin-copy', 'SKILL.md'), 'utf8')
  assert.match(text, /name: origin-copy/)
  assert.match(text, /content/)
  const clash = await ask(e.options, { action: 'duplicate', name: 'origin', newName: 'origin-copy' })
  assert.equal(clash.ok, false)
  assert.equal(clash.code, 'duplicate_name')
})

test('delete needs confirm and moves the skill to the trash folder', async () => {
  const e = env()
  await ask(e.options, { action: 'create', name: 'to-delete', description: 'bye' })
  const noConfirm = await ask(e.options, { action: 'delete', name: 'to-delete' })
  assert.equal(noConfirm.ok, false)
  assert.equal(noConfirm.code, 'confirm_required')
  assert.equal(existsSync(join(e.skillsRoot, 'to-delete')), true)
  const done = await ask(e.options, { action: 'delete', name: 'to-delete', confirm: true })
  assert.equal(done.ok, true)
  assert.equal(existsSync(join(e.skillsRoot, 'to-delete')), false)
  assert.ok(done.movedTo.startsWith(join(e.home, 'polish', 'skills-trash')))
  assert.equal(existsSync(join(done.movedTo, 'SKILL.md')), true)
  const list = await ask(e.options, { action: 'list' })
  assert.equal(list.skills.some(skill => skill.name === 'to-delete'), false)
})

test('an unknown action is refused, and the feature registers one POST route', async () => {
  const e = env()
  const answer = await ask(e.options, { action: 'explode' })
  assert.equal(answer.ok, false)
  assert.equal(answer.code, 'unknown_action')
  const routes = []
  let registered
  const ctx = {
    effect(fn) { const dispose = fn(); return dispose },
    connection: { fetch: { register(route) { registered = route; routes.push(route) } } },
  }
  skillsFeature.apply(ctx)
  assert.equal(routes.length, 1)
  assert.equal(registered.path, '/api/polish.skills')
  assert.deepEqual(registered.methods, ['POST'])
  const response = await registered.fetch(new Request('http://localhost/api/polish.skills', { method: 'POST', body: JSON.stringify({ action: 'list' }) }))
  assert.equal(response.status, 200)
  const body = await response.json()
  assert.equal(body.ok, true)
  assert.ok(Array.isArray(body.skills))
})
