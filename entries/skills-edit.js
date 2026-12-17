/**
 * Writing skills: create, edit, rename, toggle, duplicate and delete-to-trash.
 *
 * Everything here works on a skill file the page has already resolved from a
 * scanned root; the browser never names a path. Edits are line-surgical on the
 * frontmatter block: only the keys this page owns are touched, and every other
 * line — comments, ordering, `metadata`, unknown keys — is written back
 * verbatim. The file's own BOM, line endings and trailing newline are kept, and
 * every write goes through a temp file in the same directory followed by a
 * rename, so a half-written skill never reaches a scanned root.
 *
 * @module dsh-aryacode-polish-skills-edit
 */

import { existsSync, mkdirSync, readFileSync, realpathSync, renameSync, rmSync, unlinkSync, writeFileSync } from 'node:fs'
import { dirname, join, sep } from 'node:path'
import { MAX_FRONTMATTER_BYTES, SKILL_NAME_MAX, splitFrontmatter, stripBom, validateSkillName } from './skills-fs.js'

/** The refusal envelope. */
function fail(code, message) {
  return { ok: false, code, message }
}

/**
 * Render a string as a YAML scalar that round-trips through the harness's parser.
 * @param {string} value the text.
 * @returns {string} plain text when it is safe, a double-quoted JSON string otherwise.
 */
export function yamlScalar(value) {
  const text = String(value)
  if (text === '') return '""'
  const plain = /^[A-Za-z0-9][A-Za-z0-9 _.,()/'"-]*$/
  if (plain.test(text) && !/:\s/.test(text) && !/\s#/.test(text) && !/\s$/.test(text)) return text
  return JSON.stringify(text)
}

/** One frontmatter line for a key and a value. */
function fieldLine(key, value) {
  if (typeof value === 'boolean') return key + ': ' + (value ? 'true' : 'false')
  return key + ': ' + yamlScalar(value)
}

/**
 * Apply changes to a skill file's frontmatter, leaving every other line alone.
 *
 * @param {string} input the whole file text.
 * @param {Record<string, string | boolean | null | undefined>} changes key to new value; `null` removes the key.
 * @returns {{ ok: true, text: string } | { ok: false, code: string, message: string }} the edited text.
 */
export function applyFrontmatterChanges(input, changes) {
  const raw = String(input ?? '')
  const bom = raw.charCodeAt(0) === 0xfeff ? '\ufeff' : ''
  const body0 = bom === '' ? raw : raw.slice(1)
  const eol = body0.includes('\r\n') ? '\r\n' : '\n'
  const endsWithEol = /\r?\n$/.test(body0)
  const lines = body0.split(/\r?\n/)
  if (endsWithEol) lines.pop()
  if (lines.length === 0 || lines[0].trim() !== '---') {
    return fail('no_frontmatter', 'This skill file has no --- frontmatter block to edit.')
  }
  const frontmatterBytes = lines.slice(0, 40).join('\n').length
  if (frontmatterBytes > MAX_FRONTMATTER_BYTES) {
    return fail('too_large', 'The frontmatter block is larger than the Skills page will rewrite.')
  }
  const findClose = () => {
    for (let i = 1; i < lines.length; i++) if (lines[i].trim() === '---') return i
    return -1
  }
  if (findClose() < 0) return fail('bad_frontmatter', 'The frontmatter block is not closed with ---.')

  for (const [key, value] of Object.entries(changes ?? {})) {
    if (value === undefined) continue
    let close = findClose()
    let found = -1
    for (let i = 1; i < close; i++) {
      const match = /^([A-Za-z0-9_-]+)[ \t]*:/.exec(lines[i])
      if (match !== null && match[1] === key) {
        found = i
        break
      }
    }
    if (found < 0) {
      if (value === null) continue
      lines.splice(close, 0, fieldLine(key, value))
      continue
    }
    let end = found + 1
    while (end < close && /^[ \t]+\S/.test(lines[end])) end++
    if (value === null) lines.splice(found, end - found)
    else lines.splice(found, end - found, fieldLine(key, value))
  }
  const out = bom + lines.join(eol) + (endsWithEol ? eol : '')
  return { ok: true, text: out }
}

/**
 * Replace the body of a skill file, keeping its frontmatter and line endings.
 * @param {string} input the whole file text.
 * @param {string} body the new markdown body.
 * @returns {{ ok: true, text: string } | { ok: false, code: string, message: string }} the edited text.
 */
export function setSkillBody(input, body) {
  const raw = String(input ?? '')
  const bom = raw.charCodeAt(0) === 0xfeff ? '\ufeff' : ''
  const body0 = bom === '' ? raw : raw.slice(1)
  const eol = body0.includes('\r\n') ? '\r\n' : '\n'
  const lines = body0.split(/\r?\n/)
  if (lines.length === 0 || lines[0].trim() !== '---') return fail('no_frontmatter', 'This skill file has no --- frontmatter block to edit.')
  let close = -1
  for (let i = 1; i < lines.length; i++) if (lines[i].trim() === '---') { close = i; break }
  if (close < 0) return fail('bad_frontmatter', 'The frontmatter block is not closed with ---.')
  const head = lines.slice(0, close + 1).join(eol)
  const text = body.replace(/\r\n/g, '\n').replace(/\n+$/, '')
  return { ok: true, text: bom + head + eol + (text === '' ? eol : eol + text.split('\n').join(eol) + eol) }
}

/**
 * Build a brand-new SKILL.md.
 * @param {{ name: string, description: string, whenToUse?: string, body?: string, model?: boolean, user?: boolean, eol?: string }} input the fields.
 * @returns {string} the file text.
 */
export function buildSkillDocument(input) {
  const eol = input.eol ?? '\n'
  const lines = ['---', fieldLine('name', input.name), fieldLine('description', input.description)]
  if (typeof input.whenToUse === 'string' && input.whenToUse.trim() !== '') lines.push(fieldLine('whenToUse', input.whenToUse.trim()))
  if (input.model === false) lines.push('disable-model-invocation: true')
  if (input.user === false) lines.push('user-invocable: false')
  lines.push('---', '')
  const body = String(input.body ?? '').replace(/\r\n/g, '\n').replace(/^\n+/, '').replace(/\n+$/, '')
  return lines.join(eol) + (body === '' ? '' : body.split('\n').join(eol) + eol)
}

/** True when `target` is the root itself or sits under it. */
function within(rootReal, target) {
  const normalized = target.replace(/[\\/]+$/, '')
  return normalized.toLowerCase() === rootReal.toLowerCase() || normalized.toLowerCase().startsWith((rootReal + sep).toLowerCase())
}

/**
 * Confirm a path the page derived stays inside its root, following symlinks.
 * @param {string} rootPath the root directory.
 * @param {string} target the derived path.
 * @returns {{ ok: true, path: string } | { ok: false, code: string, message: string }} the checked path.
 */
export function containPath(rootPath, target) {
  let rootReal
  try {
    rootReal = realpathSync(rootPath)
  } catch {
    return fail('read_only', 'That skills folder does not exist yet.')
  }
  let probe = target
  // The target may not exist yet: check its nearest existing ancestor instead.
  while (!existsSync(probe)) {
    const parent = dirname(probe)
    if (parent === probe) break
    probe = parent
  }
  let probeReal
  try {
    probeReal = realpathSync(probe)
  } catch {
    return fail('containment', 'That path could not be resolved inside the skills folder.')
  }
  if (!within(rootReal, probeReal) || !within(rootReal, target)) {
    return fail('containment', 'That path leaves the skills folder and was refused.')
  }
  return { ok: true, path: target }
}

/** Write a file atomically: a temp sibling, then a rename over the target. */
export function writeAtomic(file, text) {
  const temp = file + '.tmp-' + String(process.pid) + '-' + String(Date.now())
  writeFileSync(temp, text, 'utf8')
  try {
    renameSync(temp, file)
  } catch (error) {
    rmSync(temp, { force: true })
    throw error
  }
}

/** A refusal for a root the page may not write to. */
function guardWritable(root) {
  if (root?.writable !== true) return fail('read_only', 'That skill is in a read-only source (' + String(root?.label ?? 'unknown') + '). Duplicate it into Personal to change it.')
  return undefined
}

/** Check a description the way the page will. */
function checkDescription(description) {
  if (typeof description !== 'string' || description.trim() === '') return 'Description is required'
  return ''
}

/**
 * Create `<root>/<name>/SKILL.md`.
 * @param {object} root a writable root.
 * @param {{ name: string, description: string, whenToUse?: string, body?: string, model?: boolean, user?: boolean }} input the fields.
 * @returns {{ ok: true, name: string, path: string } | { ok: false, code: string, message: string }} the result.
 */
export function createSkill(root, input) {
  const guard = guardWritable(root)
  if (guard !== undefined) return guard
  const name = typeof input?.name === 'string' ? input.name.trim() : ''
  const nameError = validateSkillName(name)
  if (nameError !== '') return fail('invalid_name', nameError)
  const descriptionError = checkDescription(input?.description)
  if (descriptionError !== '') return fail('invalid_description', descriptionError)
  try {
    mkdirSync(root.path, { recursive: true })
  } catch {
    return fail('write_failed', 'The skills folder could not be created.')
  }
  const dir = join(root.path, name)
  const flat = join(root.path, name + '.md')
  if (existsSync(dir) || existsSync(flat)) {
    return fail('duplicate_name', `A skill named ${name} already exists in ${root.label}`)
  }
  const checked = containPath(root.path, join(dir, 'SKILL.md'))
  if (!checked.ok) return checked
  try {
    mkdirSync(dir, { recursive: false })
    writeAtomic(join(dir, 'SKILL.md'), buildSkillDocument({
      name,
      description: input.description.trim(),
      whenToUse: input.whenToUse,
      body: input.body,
      model: input.model !== false,
      user: input.user !== false,
    }))
  } catch {
    return fail('write_failed', 'The skill file could not be written.')
  }
  return { ok: true, name, path: join(dir, 'SKILL.md') }
}

/**
 * Save an edited skill: fields, invocation flags, body, and an optional rename.
 *
 * @param {object} root the skill's own (writable) root.
 * @param {object} skill the entry the list produced.
 * @param {{ name?: string, description?: string, whenToUse?: string, model?: boolean, user?: boolean, body?: string }} patch what changed.
 * @param {{ forbid?: (name: string) => boolean }} [options] collision check supplied by the caller.
 * @returns {{ ok: true, name: string, path: string } | { ok: false, code: string, message: string }} the result.
 */
export function updateSkill(root, skill, patch, options = {}) {
  const guard = guardWritable(root)
  if (guard !== undefined) return guard
  if (skill.valid !== true) return fail('invalid_skill', 'This skill file cannot be edited until its frontmatter is fixed by hand.')
  let text
  try {
    text = readFileSync(skill.path, 'utf8')
  } catch {
    return fail('not_found', 'That skill file could not be read.')
  }
  const current = splitFrontmatter(text)
  if (!current.ok) return fail('bad_frontmatter', current.error)

  let newName = skill.name
  let renameTo
  if (typeof patch?.name === 'string' && patch.name.trim() !== skill.name) {
    newName = patch.name.trim()
    const nameError = validateSkillName(newName)
    if (nameError !== '') return fail('invalid_name', nameError)
    const busy = existsSync(join(root.path, newName)) || existsSync(join(root.path, newName + '.md'))
    if (busy || (typeof options.forbid === 'function' && options.forbid(newName))) {
      return fail('duplicate_name', `A skill named ${newName} already exists in ${root.label}`)
    }
    renameTo = newName
  }
  if (patch?.description !== undefined) {
    const descriptionError = checkDescription(patch.description)
    if (descriptionError !== '') return fail('invalid_description', descriptionError)
  }
  const changes = {}
  if (renameTo !== undefined) changes.name = renameTo
  if (patch?.description !== undefined) changes.description = patch.description.trim()
  if (patch?.whenToUse !== undefined) changes.whenToUse = String(patch.whenToUse).trim() === '' ? null : String(patch.whenToUse).trim()
  if (patch?.model !== undefined) changes['disable-model-invocation'] = patch.model === true ? null : true
  if (patch?.user !== undefined) changes['user-invocable'] = patch.user === true ? null : false

  let edited = applyFrontmatterChanges(text, changes)
  if (!edited.ok) return edited
  if (patch?.body !== undefined) {
    const withBody = setSkillBody(edited.text, String(patch.body))
    if (!withBody.ok) return withBody
    edited = withBody
  }
  // Keep the harness name identical to the folder name on a bundle.
  let target = skill.path
  try {
    if (renameTo !== undefined) {
      target = skill.kind === 'flat' ? join(root.path, newName + '.md') : join(root.path, newName, 'SKILL.md')
      const checked = containPath(root.path, target)
      if (!checked.ok) return checked
      if (skill.kind === 'flat') {
        writeAtomic(target, edited.text)
        unlinkSync(skill.path)
      } else {
        renameSync(dirname(skill.path), dirname(target))
        writeAtomic(target, edited.text)
      }
    } else {
      const checked = containPath(root.path, target)
      if (!checked.ok) return checked
      writeAtomic(target, edited.text)
    }
  } catch (error) {
    return fail('write_failed', 'The skill file could not be saved (' + (error instanceof Error ? error.code ?? error.message : String(error)) + ').')
  }
  return { ok: true, name: newName, path: target }
}

/**
 * Flip the master switch by writing or removing the harness's two keys.
 * @param {object} root the skill's own (writable) root.
 * @param {object} skill the entry the list produced.
 * @param {boolean} enabled true to enable, false to disable.
 * @returns {{ ok: true, enabled: boolean } | { ok: false, code: string, message: string }} the result.
 */
export function toggleSkill(root, skill, enabled) {
  const guard = guardWritable(root)
  if (guard !== undefined) return guard
  if (skill.valid !== true) return fail('invalid_skill', 'This skill file has invalid frontmatter that has to be fixed by hand before it can be switched.')
  let text
  try {
    text = readFileSync(skill.path, 'utf8')
  } catch {
    return fail('not_found', 'That skill file could not be read.')
  }
  const changes = enabled
    ? { 'disable-model-invocation': null, 'user-invocable': null }
    : { 'disable-model-invocation': true, 'user-invocable': false }
  const edited = applyFrontmatterChanges(text, changes)
  if (!edited.ok) return edited
  try {
    writeAtomic(skill.path, edited.text)
  } catch (error) {
    return fail('write_failed', 'The skill file could not be saved (' + (error instanceof Error ? error.code ?? error.message : String(error)) + ').')
  }
  return { ok: true, enabled }
}

/**
 * Copy a skill inside a writable root under a fresh name.
 * @param {object} root the destination root (writable).
 * @param {object} skill the entry to copy.
 * @param {string} newName the name to copy to.
 * @returns {{ ok: true, name: string, path: string } | { ok: false, code: string, message: string }} the result.
 */
export function duplicateSkill(root, skill, newName) {
  const guard = guardWritable(root)
  if (guard !== undefined) return guard
  const name = String(newName ?? '').trim()
  const nameError = validateSkillName(name)
  if (nameError !== '') return fail('invalid_name', nameError)
  if (existsSync(join(root.path, name)) || existsSync(join(root.path, name + '.md'))) {
    return fail('duplicate_name', `A skill named ${name} already exists in ${root.label}`)
  }
  let text
  try {
    text = readFileSync(skill.path, 'utf8')
  } catch {
    return fail('not_found', 'That skill file could not be read.')
  }
  const edited = applyFrontmatterChanges(text, { name })
  if (!edited.ok) return edited
  try {
    mkdirSync(root.path, { recursive: true })
    const dir = join(root.path, name)
    mkdirSync(dir, { recursive: false })
    writeAtomic(join(dir, 'SKILL.md'), edited.text)
  } catch {
    return fail('write_failed', 'The copy could not be written.')
  }
  return { ok: true, name, path: join(root.path, name, 'SKILL.md') }
}

/**
 * Move a skill out of every scanned root into the trash folder.
 * @param {object} root the skill's own (writable) root.
 * @param {object} skill the entry to remove.
 * @param {string} trashDir the folder under `<dshHome>/polish/skills-trash`.
 * @param {string} stamp a filesystem-safe timestamp.
 * @returns {{ ok: true, movedTo: string } | { ok: false, code: string, message: string }} the result.
 */
export function deleteSkill(root, skill, trashDir, stamp) {
  const guard = guardWritable(root)
  if (guard !== undefined) return guard
  if (typeof trashDir !== 'string' || trashDir === '') return fail('trash_unset', 'The trash folder is not configured.')
  const source = skill.kind === 'flat' ? skill.path : dirname(skill.path)
  try {
    mkdirSync(trashDir, { recursive: true })
    const movedTo = join(trashDir, String(stamp) + '-' + skill.name)
    if (existsSync(movedTo)) return fail('trash_busy', 'A previous copy of this skill is already in the trash folder. Try again.')
    renameSync(source, movedTo)
    return { ok: true, movedTo }
  } catch (error) {
    return fail('write_failed', 'The skill could not be moved to the trash folder (' + (error instanceof Error ? error.code ?? error.message : String(error)) + ').')
  }
}

export { stripBom, SKILL_NAME_MAX }
