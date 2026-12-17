/**
 * The skill folders and the skill file grammar.
 *
 * The harness's `skill-filesystem` provider is the contract: depth-one bundles
 * (`<name>/SKILL.md`) and flat files (`<name>.md`), the required `name` and
 * `description`, the strict boolean aliases, and lower rank winning a name
 * clash. These checks pin the read side the Skills page draws from.
 */
import { strict as assert } from 'node:assert'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import {
  collectSkills,
  harnessHomes,
  parseSkill,
  parseYamlBoolean,
  scanRoot,
  skillRoots,
  SKILL_GROUPS,
  stripBom,
  validateSkillName,
} from '../entries/skills-fs.js'

const tmp = () => mkdtempSync(join(tmpdir(), 'polish-skills-fs-'))

function makeSkill(root, name, front, body = '# Body\n') {
  mkdirSync(join(root, name), { recursive: true })
  writeFileSync(join(root, name, 'SKILL.md'), `---\nname: ${name}\ndescription: ${front}\n---\n${body}`, 'utf8')
}

test('a plain frontmatter parses into the fields the page shows', () => {
  const parsed = parseSkill('---\nname: my-skill\ndescription: Does a thing\nwhenToUse: When a thing is needed\n---\n# Heading\n\nBody text\n')
  assert.equal(parsed.ok, true)
  assert.deepEqual(parsed.errors, [])
  assert.equal(parsed.data.name, 'my-skill')
  assert.equal(parsed.data.description, 'Does a thing')
  assert.equal(parsed.data.whenToUse, 'When a thing is needed')
  assert.equal(parsed.data.disableModelInvocation, undefined)
  assert.match(parsed.body, /^# Heading/)
})

test('quoted and block-scalar values are unwrapped and folded', () => {
  const quoted = parseSkill('---\nname: "quoted-skill"\ndescription: \'It is fine\'\n---\nbody\n')
  assert.equal(quoted.ok, true)
  assert.equal(quoted.data.name, 'quoted-skill')
  assert.equal(quoted.data.description, "It is fine")
  const folded = parseSkill('---\nname: folded\ndescription: >\n  first line\n  second line\n---\nbody\n')
  assert.equal(folded.ok, true)
  assert.equal(folded.data.description, 'first line second line')
  const literal = parseSkill('---\nname: literal\ndescription: |\n  one\n  two\n---\nbody\n')
  assert.equal(literal.data.description, 'one\ntwo')
})

test('boolean spellings follow the harness and a bad spelling drops the skill with a reason', () => {
  for (const word of ['true', 'yes', 'Yes', 'ON', '1']) assert.deepEqual(parseYamlBoolean(word), { known: true, value: true })
  for (const word of ['false', 'no', 'OFF', '0']) assert.deepEqual(parseYamlBoolean(word), { known: true, value: false })
  assert.equal(parseYamlBoolean('maybe').known, false)
  const good = parseSkill('---\nname: a-skill\ndescription: d\ndisable-model-invocation: yes\nuser-invocable: "false"\n---\n')
  assert.equal(good.ok, true)
  assert.equal(good.data.disableModelInvocation, true)
  assert.equal(good.data.userInvocable, false)
  const bad = parseSkill('---\nname: a-skill\ndescription: d\ndisable-model-invocation: maybe\n---\n')
  assert.equal(bad.ok, false)
  assert.ok(bad.errors.some(message => message.includes('disable-model-invocation')))
})

test('missing required fields and a missing block are refused with a message', () => {
  assert.match(parseSkill('no frontmatter at all').errors[0], /---/)
  assert.match(parseSkill('---\nname: open\ndescription: d\n').errors[0], /not closed/)
  const empty = parseSkill('---\ndescription: d\n---\n')
  assert.equal(empty.ok, false)
  assert.ok(empty.errors.some(message => message.includes('name')))
  const noDescription = parseSkill('---\nname: fine-name\n---\n')
  assert.ok(noDescription.errors.some(message => message.includes('description')))
  const badName = parseSkill('---\nname: Not Kebab\ndescription: d\n---\n')
  assert.equal(badName.ok, false)
})

test('skill names are held to the harness grammar and the Windows rules', () => {
  assert.equal(validateSkillName('good-name-1'), '')
  for (const bad of ['', 'Upper', 'under_score', 'double--dash', '-leading', 'trailing-', 'a/b', '..', 'con', 'NUL', 'x'.repeat(65)]) {
    assert.notEqual(validateSkillName(bad), '', JSON.stringify(bad) + ' must be refused')
  }
})

test('the homes follow DSH_HOME, ARYACODE_HOME and the defaults', () => {
  assert.deepEqual(harnessHomes({ DSH_HOME: 'C:\\h' }, 'C:\\Users\\x'), { dshHome: 'C:\\h', agentsHome: 'C:\\Users\\x\\.agents' })
  assert.deepEqual(harnessHomes({ ARYACODE_HOME: 'C:\\a' }, 'C:\\Users\\x'), { dshHome: 'C:\\a', agentsHome: 'C:\\Users\\x\\.agents' })
  assert.deepEqual(harnessHomes({}, 'C:\\Users\\x'), { dshHome: 'C:\\Users\\x\\.aryacode', agentsHome: 'C:\\Users\\x\\.agents' })
  assert.deepEqual(harnessHomes({ DSH_HOME: 'C:\\h', DSH_AGENTS_HOME: 'C:\\g' }, 'C:\\x'), { dshHome: 'C:\\h', agentsHome: 'C:\\g' })
})

test('roots are ranked like the harness and only two are writable', () => {
  const ws = tmp()
  const roots = skillRoots({ env: {}, homedir: tmp(), workspaceDirs: [ws], pluginDirs: ['C:\\plug'], bundledDirs: ['C:\\bundle'] })
  const byId = Object.fromEntries(roots.map(root => [root.id, root]))
  assert.equal(byId['workspace-dsh'].rank, 100)
  assert.equal(byId['workspace-agents'].rank, 200)
  assert.equal(byId['plugin-0'].rank, 300)
  assert.equal(byId.personal.rank, 400)
  assert.equal(byId.shared.rank, 500)
  assert.equal(byId['builtin-0'].rank, 600)
  assert.equal(byId['workspace-agents'].writable, true)
  assert.equal(byId.personal.writable, true)
  for (const id of ['workspace-dsh', 'plugin-0', 'shared', 'builtin-0']) assert.equal(byId[id].writable, false, id + ' must be read-only')
  assert.deepEqual(SKILL_GROUPS.map(group => group.id), ['workspace', 'personal', 'plugin', 'builtin'])
  assert.ok(byId.personal.path.endsWith('skills'))
})

test('a root scans depth-one bundles and flat files, ignoring nested and dot entries', () => {
  const rootPath = tmp()
  makeSkill(rootPath, 'bundle-one', 'Bundle description')
  writeFileSync(join(rootPath, 'flat-one.md'), '---\nname: flat-one\ndescription: Flat description\n---\nbody\n', 'utf8')
  mkdirSync(join(rootPath, 'nested', 'inner'), { recursive: true })
  writeFileSync(join(rootPath, 'nested', 'inner', 'SKILL.md'), '---\nname: nested\ndescription: no\n---\n', 'utf8')
  mkdirSync(join(rootPath, '.system'), { recursive: true })
  writeFileSync(join(rootPath, '.system', 'SKILL.md'), '---\nname: hidden\ndescription: no\n---\n', 'utf8')
  writeFileSync(join(rootPath, 'readme.txt'), 'not a skill', 'utf8')
  const root = { id: 'personal', group: 'personal', label: 'Personal', path: rootPath, rank: 400, writable: true, exists: true }
  const found = scanRoot(root)
  assert.deepEqual(found.map(skill => skill.name).sort(), ['bundle-one', 'flat-one'])
  const flat = found.find(skill => skill.name === 'flat-one')
  assert.equal(flat.kind, 'flat')
  assert.equal(flat.path, join(rootPath, 'flat-one.md'))
  const bundle = found.find(skill => skill.name === 'bundle-one')
  assert.equal(bundle.kind, 'bundle')
  assert.equal(bundle.valid, true)
  assert.equal(bundle.enabled, true)
  assert.equal(bundle.model, true)
  assert.equal(bundle.user, true)
  assert.equal(bundle.readOnly, false)
})

test('a broken file is listed as invalid with its reason instead of disappearing', () => {
  const rootPath = tmp()
  mkdirSync(join(rootPath, 'broken'), { recursive: true })
  writeFileSync(join(rootPath, 'broken', 'SKILL.md'), '---\nname: broken\n---\nno description\n', 'utf8')
  const root = { id: 'personal', group: 'personal', label: 'Personal', path: rootPath, rank: 400, writable: true, exists: true }
  const [skill] = scanRoot(root)
  assert.equal(skill.valid, false)
  assert.ok(skill.errors.some(message => message.includes('description')))
})

test('a lower-ranked root wins a name clash and the other is marked shadowed', () => {
  const home = tmp()
  const ws = tmp()
  makeSkill(join(ws, '.agents', 'skills'), 'same-name', 'from workspace')
  makeSkill(join(home, 'skills'), 'same-name', 'from personal')
  makeSkill(join(home, 'skills'), 'only-mine', 'personal only')
  const roots = skillRoots({ env: { DSH_HOME: home }, homedir: home, workspaceDirs: [ws] })
  const all = collectSkills(roots)
  const same = all.filter(skill => skill.name === 'same-name')
  assert.equal(same.length, 2)
  const wsEntry = same.find(skill => skill.group === 'workspace')
  const personalEntry = same.find(skill => skill.group === 'personal')
  assert.equal(wsEntry.shadowedBy, undefined)
  assert.equal(personalEntry.shadowedBy, 'Workspace')
  assert.equal(personalEntry.shadowedByRoot, 'workspace-agents')
  const order = all.map(skill => skill.name)
})

test('the preset excluded list is shown, never silently applied', () => {
  const home = tmp()
  makeSkill(join(home, 'skills'), 'kept', 'd')
  makeSkill(join(home, 'skills'), 'hidden-one', 'd')
  const roots = skillRoots({ env: { DSH_HOME: home }, homedir: home, workspaceDirs: [] })
  const all = collectSkills(roots, { excluded: ['hidden-one'] })
  assert.equal(all.find(skill => skill.name === 'hidden-one').excludedByPreset, true)
  assert.equal(all.find(skill => skill.name === 'kept').excludedByPreset, undefined)
})

test('a BOM is stripped before the block is read', () => {
  assert.equal(stripBom('\ufeff---\nname: a\n---\n'), '---\nname: a\n---\n')
  const parsed = parseSkill('\ufeff---\nname: bom-skill\ndescription: d\n---\n')
  assert.equal(parsed.ok, true)
  assert.equal(parsed.data.name, 'bom-skill')
})
