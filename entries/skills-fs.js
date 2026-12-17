/**
 * The skill folders the harness reads, and how a skill file is parsed.
 *
 * The harness's `skill-filesystem` provider scans a fixed list of roots and
 * treats `<root>/<name>/SKILL.md` (a bundle) and `<root>/<name>.md` (a flat
 * file) at depth one as skills. This module is a read-only mirror of that
 * contract: it never trusts a path from the browser, it ranks roots the same
 * way the provider does (lower rank wins a name clash) and it reports a broken
 * file instead of hiding it, so the Skills page can say why the harness has
 * left a skill out.
 *
 * @module dsh-aryacode-polish-skills-fs
 */

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { homedir as osHomedir } from 'node:os'
import { join } from 'node:path'

/** The name grammar the harness accepts (`skill/src/index.ts`). */
export const SKILL_NAME_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/** The longest name the page will write. */
export const SKILL_NAME_MAX = 64

/** Longest body the page will read or write, in bytes. */
export const MAX_SKILL_BYTES = 512 * 1024

/** Longest frontmatter block the page will rewrite, in bytes. */
export const MAX_FRONTMATTER_BYTES = 16 * 1024

/** The description cap the harness's model catalog applies. */
export const CATALOG_DESCRIPTION_MAX = 500

/** Windows device names a directory may not take. */
const RESERVED_NAMES = new Set([
  'con', 'prn', 'aux', 'nul',
  'com1', 'com2', 'com3', 'com4', 'com5', 'com6', 'com7', 'com8', 'com9',
  'lpt1', 'lpt2', 'lpt3', 'lpt4', 'lpt5', 'lpt6', 'lpt7', 'lpt8', 'lpt9',
])

/** The four groups the page draws, in the order it draws them. */
export const SKILL_GROUPS = [
  { id: 'workspace', label: 'Workspace' },
  { id: 'personal', label: 'Personal' },
  { id: 'plugin', label: 'Plugin' },
  { id: 'builtin', label: 'Built-in' },
]

/** The message every name refusal carries. */
export const NAME_MESSAGE = 'Name must be lowercase kebab-case (a\u2013z, 0\u20139, -)'

/**
 * Check a skill name the way the harness will.
 * @param {unknown} name the candidate.
 * @returns {string} the refusal, or an empty string when the name is valid.
 */
export function validateSkillName(name) {
  if (typeof name !== 'string' || name === '') return NAME_MESSAGE
  if (name.length > SKILL_NAME_MAX) return `Name must be ${SKILL_NAME_MAX} characters or fewer`
  if (!SKILL_NAME_PATTERN.test(name)) return NAME_MESSAGE
  if (RESERVED_NAMES.has(name)) return 'That name is reserved by Windows'
  return ''
}

/**
 * Where the harness's two home directories are.
 *
 * The harness reads `$DSH_HOME` (default `~/.dsh`) and `$DSH_AGENTS_HOME`
 * (default `~/.agents`). AryaCode sets `DSH_HOME` to its own home; when it
 * does not, the plugin's own store already uses `~/.aryacode`, so the same
 * default is used here.
 *
 * @param {object} [env] the environment to read.
 * @param {string} [homedir] the user's home directory.
 * @returns {{ dshHome: string, agentsHome: string }} the two homes.
 */
export function harnessHomes(env = process.env, homedir = osHomedir()) {
  const pick = value => (typeof value === 'string' && value !== '' ? value : undefined)
  const dshHome = pick(env?.DSH_HOME) ?? pick(env?.ARYACODE_HOME) ?? join(homedir, '.aryacode')
  const agentsHome = pick(env?.DSH_AGENTS_HOME) ?? join(homedir, '.agents')
  return { dshHome, agentsHome }
}

/**
 * Build the root table for one listing.
 *
 * Rank follows the harness (`project-dsh` 100, `project-agents` 200, custom
 * 300, user 400, user-agents 500, bundled 600). Only two roots are writable by
 * the page: the personal root `<dshHome>/skills`, and the workspace's own
 * `.agents/skills` (the destination the Add sheet calls "Workspace").
 *
 * @param {{ env?: object, homedir?: string, workspaceDirs?: string[], pluginDirs?: string[], bundledDirs?: string[] }} [options]
 * @returns {object[]} the roots, in rank order.
 */
export function skillRoots(options = {}) {
  const env = options.env ?? process.env
  const homes = harnessHomes(env, options.homedir ?? osHomedir())
  const roots = []
  const workspaces = Array.isArray(options.workspaceDirs) ? options.workspaceDirs.filter(dir => typeof dir === 'string' && dir !== '') : []
  workspaces.forEach((dir, index) => {
    const suffix = index === 0 ? '' : '-' + String(index)
    roots.push({
      id: 'workspace-dsh' + suffix,
      group: 'workspace',
      label: 'Workspace',
      detail: '.dsh/skills',
      path: join(dir, '.dsh', 'skills'),
      rank: 100,
      writable: false,
    })
    roots.push({
      id: 'workspace-agents' + suffix,
      group: 'workspace',
      label: 'Workspace',
      detail: '.agents/skills',
      path: join(dir, '.agents', 'skills'),
      rank: 200,
      writable: index === 0,
    })
  })
  const plugins = Array.isArray(options.pluginDirs) ? options.pluginDirs.filter(Boolean) : []
  plugins.forEach((dir, index) => {
    roots.push({
      id: 'plugin-' + String(index),
      group: 'plugin',
      label: 'Plugin',
      detail: '',
      path: dir,
      rank: 300,
      writable: false,
    })
  })
  roots.push({
    id: 'personal',
    group: 'personal',
    label: 'Personal',
    detail: 'your skills folder',
    path: join(homes.dshHome, 'skills'),
    rank: 400,
    writable: true,
  })
  roots.push({
    id: 'shared',
    group: 'personal',
    label: 'Shared',
    detail: 'also read by other agent tools',
    path: join(homes.agentsHome, 'skills'),
    rank: 500,
    writable: false,
  })
  const bundled = Array.isArray(options.bundledDirs) ? options.bundledDirs.filter(Boolean) : []
  bundled.forEach((dir, index) => {
    roots.push({
      id: 'builtin-' + String(index),
      group: 'builtin',
      label: 'Built-in',
      detail: '',
      path: dir,
      rank: 600,
      writable: false,
    })
  })
  return roots.map(root => ({ ...root, exists: existsSync(root.path) }))
}

/**
 * Strip a UTF-8 byte-order mark.
 * @param {string} text the file text.
 * @returns {string} the text without a BOM.
 */
export function stripBom(text) {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text
}

/**
 * Read a YAML boolean the way the harness does.
 *
 * @param {unknown} value the raw value.
 * @returns {{ known: boolean, value?: boolean }} whether the spelling is one the harness accepts.
 */
export function parseYamlBoolean(value) {
  if (typeof value === 'boolean') return { known: true, value }
  const word = String(value ?? '').trim().toLowerCase()
  if (word === 'true' || word === 'yes' || word === 'on' || word === '1') return { known: true, value: true }
  if (word === 'false' || word === 'no' || word === 'off' || word === '0') return { known: true, value: false }
  return { known: false }
}

/** Read one scalar value from its raw text. */
function scalarValue(entry) {
  const raw = entry.raw
  if (raw === '') return entry.lines.some(line => line.trim() !== '') ? undefined : ''
  if (/^[|>][+-]?\d*$/.test(raw)) return blockScalar(entry)
  if (raw[0] === '"') {
    try {
      return JSON.parse(raw)
    } catch {
      return raw.replace(/^"|"$/g, '')
    }
  }
  if (raw[0] === "'") return raw.replace(/^'|'$/g, '').replace(/''/g, "'")
  return raw
}

/** Fold or keep the indented lines of a block scalar. */
function blockScalar(entry) {
  const indented = entry.lines.filter(line => line.trim() !== '')
  if (indented.length === 0) return ''
  const indent = Math.min(...indented.map(line => (/^[ \t]*/.exec(line)?.[0] ?? '').length))
  const stripped = entry.lines.map(line => (line.trim() === '' ? '' : line.slice(indent)))
  if (entry.raw.startsWith('>')) return stripped.join(' ').replace(/[ \t]+/g, ' ').trim()
  return stripped.join('\n').replace(/\n+$/, '')
}

/**
 * Split a skill file into its top-level frontmatter entries and its body.
 *
 * @param {string} input the file text.
 * @returns {{ ok: boolean, error: string, entries: Array<{key: string, raw: string, value: unknown, start: number, end: number}>, body: string, block: { start: number, close: number } | null }} the split.
 */
export function splitFrontmatter(input) {
  const text = stripBom(String(input ?? ''))
  const lines = text.split(/\r?\n/)
  if (lines[0].trim() !== '---') {
    return { ok: false, error: 'The file must start with a --- frontmatter block.', entries: [], body: text, block: null }
  }
  let close = -1
  for (let i = 1; i < lines.length; i++) {
    if (lines[i].trim() === '---') {
      close = i
      break
    }
  }
  if (close < 0) {
    return { ok: false, error: 'The frontmatter block is not closed with ---.', entries: [], body: text, block: null }
  }
  const entries = []
  let current = null
  for (let i = 1; i < close; i++) {
    const line = lines[i]
    if (line.trim() === '') continue
    const top = /^[ \t]*$/.test(line) ? null : /^([A-Za-z0-9_-]+)[ \t]*:(?:[ \t]*(.*))?$/.exec(line)
    if (top !== null && !/^[ \t]/.test(line)) {
      current = { key: top[1], raw: (top[2] ?? '').trim(), lines: [], start: i, end: i }
      entries.push(current)
      continue
    }
    if (current !== null) {
      current.lines.push(line)
      current.end = i
    }
  }
  for (const entry of entries) entry.value = scalarValue(entry)
  const body = lines.slice(close + 1).join('\n')
  return { ok: true, error: '', entries, body, block: { start: 0, close } }
}

/**
 * Parse one skill file's frontmatter into the fields the page shows.
 *
 * @param {string} input the file text.
 * @returns {{ ok: boolean, errors: string[], data: { name: string, description: string, whenToUse: string, disableModelInvocation: boolean | undefined, userInvocable: boolean | undefined }, body: string }} the parsed skill.
 */
export function parseSkill(input) {
  const errors = []
  const data = {
    name: '',
    description: '',
    whenToUse: '',
    disableModelInvocation: undefined,
    userInvocable: undefined,
  }
  const split = splitFrontmatter(input)
  if (!split.ok) return { ok: false, errors: [split.error], data, body: '' }
  const get = key => split.entries.find(entry => entry.key === key)
  const asText = entry => (entry === undefined ? '' : typeof entry.value === 'string' ? entry.value : entry.value === undefined || entry.value === null ? '' : String(entry.value))

  const nameEntry = get('name')
  const rawName = asText(nameEntry).trim()
  if (nameEntry === undefined || rawName === '') errors.push('The frontmatter needs a name.')
  else if (!SKILL_NAME_PATTERN.test(rawName)) errors.push('The frontmatter name must be lowercase kebab-case.')
  data.name = rawName

  const description = asText(get('description')).trim()
  if (description === '') errors.push('The frontmatter needs a description.')
  data.description = description
  data.whenToUse = asText(get('whenToUse')).trim()

  const dmi = get('disable-model-invocation')
  if (dmi !== undefined) {
    const parsed = parseYamlBoolean(dmi.value)
    if (!parsed.known) errors.push('disable-model-invocation must be true or false.')
    else data.disableModelInvocation = parsed.value
  }
  const ui = get('user-invocable')
  if (ui !== undefined) {
    const parsed = parseYamlBoolean(ui.value)
    if (!parsed.known) errors.push('user-invocable must be true or false.')
    else data.userInvocable = parsed.value
  }
  return { ok: errors.length === 0, errors, data, body: split.body }
}

/** Read one skill file into the entry the page lists. */
function readSkillEntry(root, file, kind, fallbackName) {
  const entry = {
    name: fallbackName,
    description: '',
    whenToUse: '',
    model: true,
    user: true,
    enabled: true,
    valid: false,
    errors: [],
    body: '',
    kind,
    path: file,
    dir: kind === 'bundle' ? join(root.path, fallbackName) : null,
    rootId: root.id,
    group: root.group,
    sourceLabel: root.label,
    rootPath: root.path,
    readOnly: !root.writable,
    updatedAt: '',
    size: 0,
  }
  try {
    const info = statSync(file)
    entry.size = info.size
    entry.updatedAt = info.mtime.toISOString()
    if (info.size > MAX_SKILL_BYTES) {
      entry.errors = ['This skill file is larger than 512 KiB, which is more than the Skills page will read or edit.']
      return entry
    }
    const text = readFileSync(file, 'utf8')
    const parsed = parseSkill(text)
    entry.errors = parsed.errors
    entry.valid = parsed.ok
    entry.name = parsed.data.name !== '' ? parsed.data.name : fallbackName
    entry.description = parsed.data.description
    entry.whenToUse = parsed.data.whenToUse
    entry.model = parsed.data.disableModelInvocation !== true
    entry.user = parsed.data.userInvocable !== false
    entry.enabled = entry.model && entry.user
    entry.body = parsed.body
  } catch (error) {
    entry.errors = ['This skill file could not be read (' + (error instanceof Error ? error.code ?? error.message : String(error)) + ').']
  }
  return entry
}

/**
 * Scan one root at depth one for bundles and flat files.
 * @param {object} root a root from `skillRoots`.
 * @returns {object[]} the skills found there.
 */
export function scanRoot(root) {
  const found = []
  let entries
  try {
    entries = readdirSync(root.path, { withFileTypes: true })
  } catch {
    return found
  }
  for (const dirent of entries) {
    const name = dirent.name
    if (name.startsWith('.') || name === 'node_modules') continue
    const full = join(root.path, name)
    if (dirent.isDirectory()) {
      const file = join(full, 'SKILL.md')
      if (existsSync(file)) found.push(readSkillEntry(root, file, 'bundle', name))
    } else if (dirent.isFile() && name.toLowerCase().endsWith('.md')) {
      found.push(readSkillEntry(root, full, 'flat', name.slice(0, -3)))
    }
  }
  found.sort((a, b) => a.name.localeCompare(b.name))
  return found
}

/**
 * List every skill across the roots, ranked and shadow-marked.
 *
 * @param {object[]} roots roots from `skillRoots`.
 * @param {{ excluded?: string[] }} [options] preset-excluded names.
 * @returns {object[]} every skill found, grouped the way the page draws them.
 */
export function collectSkills(roots, options = {}) {
  const excluded = Array.isArray(options.excluded) ? options.excluded : []
  const ordered = [...roots].sort((a, b) => a.rank - b.rank)
  const first = new Map()
  const all = []
  for (const root of ordered) {
    for (const skill of scanRoot(root)) {
      if (excluded.includes(skill.name)) skill.excludedByPreset = true
      if (first.has(skill.name)) {
        skill.shadowedBy = first.get(skill.name).sourceLabel
        skill.shadowedByRoot = first.get(skill.name).rootId
      } else {
        first.set(skill.name, skill)
      }
      all.push(skill)
    }
  }
  const order = new Map(SKILL_GROUPS.map((group, index) => [group.id, index]))
  all.sort((a, b) => (order.get(a.group) ?? 9) - (order.get(b.group) ?? 9) || a.name.localeCompare(b.name))
  return all
}
