/**
 * The `skillsManager` feature: the Skills page's host half.
 *
 * One POST route, `api/polish.skills`, with an `action` field — the same shape
 * the MCP page uses. The browser never names a path: every request names a
 * skill, the host resolves it inside the roots it scanned, and any write is
 * refused unless the skill sits in a root this page may change (Personal, or
 * the workspace's own `.agents/skills`).
 *
 * The skill file is the state. Enabling and disabling writes the harness's own
 * two frontmatter keys (`disable-model-invocation`, `user-invocable`); nothing
 * is kept beside it, so what the page shows is what the harness reads on its
 * next model step.
 *
 * @module dsh-aryacode-polish-skills
 */

import { homedir as osHomedir } from 'node:os'
import { join } from 'node:path'
import { collectSkills, harnessHomes, skillRoots, SKILL_GROUPS } from './skills-fs.js'
import { createSkill, deleteSkill, duplicateSkill, toggleSkill, updateSkill } from './skills-edit.js'

/** The route the host registers; the browser calls `api/polish.skills`. */
export const SKILLS_ROUTE = '/api/polish.skills'

/** What the page says about when a change takes effect. */
export const SKILLS_APPLIES = 'Changes apply from the next model step.'

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

function fail(code, message) {
  return { ok: false, code, message }
}

/**
 * The roots and directories the host scans for one request.
 *
 * The harness derives a project's roots from the session's working directory;
 * a plugin host has no session, so the workspace directory is the host's own
 * working directory (or `POLISH_SKILLS_WORKSPACE`, a `;`-separated list, for a
 * machine that wants to point the page at one). Plugin and built-in roots are
 * only scanned when the host exposes them: `POLISH_SKILLS_PLUGIN_DIRS` (`;`) and
 * `DSH_BUNDLED_SKILL_DIR`, the same variable the harness reads for bundled
 * skills. Inside the packaged app those skills live in the app archive, not in
 * a plain folder, so those two groups normally list nothing.
 *
 * @param {object} [options] overrides for tests.
 * @returns {{ env: object, homedir: string, workspaceDirs: string[], pluginDirs: string[], bundledDirs: string[] }} the options.
 */
export function defaultSkillsOptions(options = {}) {
  const env = options.env ?? process.env
  const split = value => (typeof value === 'string' && value !== '' ? value.split(';').filter(entry => entry !== '') : [])
  const workspaceDirs = Array.isArray(options.workspaceDirs)
    ? options.workspaceDirs
    : split(env?.POLISH_SKILLS_WORKSPACE).length > 0
      ? split(env.POLISH_SKILLS_WORKSPACE)
      : [process.cwd()]
  const pluginDirs = Array.isArray(options.pluginDirs) ? options.pluginDirs : split(env?.POLISH_SKILLS_PLUGIN_DIRS)
  const bundledDirs = Array.isArray(options.bundledDirs)
    ? options.bundledDirs
    : typeof env?.DSH_BUNDLED_SKILL_DIR === 'string' && env.DSH_BUNDLED_SKILL_DIR !== ''
      ? [env.DSH_BUNDLED_SKILL_DIR]
      : []
  return { env, homedir: options.homedir ?? osHomedir(), workspaceDirs, pluginDirs, bundledDirs }
}

/** The public view of a root. */
function publicRoot(root) {
  return {
    id: root.id,
    group: root.group,
    label: root.label,
    detail: root.detail,
    path: root.path,
    exists: root.exists,
    writable: root.writable,
  }
}

/** The public view of a skill: everything the page draws, body included. */
function publicSkill(skill) {
  return {
    name: skill.name,
    description: skill.description,
    whenToUse: skill.whenToUse,
    model: skill.model,
    user: skill.user,
    enabled: skill.enabled,
    valid: skill.valid,
    errors: skill.errors,
    body: skill.body,
    kind: skill.kind,
    path: skill.path,
    rootId: skill.rootId,
    group: skill.group,
    sourceLabel: skill.sourceLabel,
    readOnly: skill.readOnly,
    updatedAt: skill.updatedAt,
    shadowedBy: skill.shadowedBy,
    excludedByPreset: skill.excludedByPreset === true,
  }
}

/** The first root + skill matching a name, preferring the writable roots. */
function locate(roots, name, rootId) {
  const all = collectSkills(roots)
  const matches = all.filter(skill => skill.name === name && (typeof rootId !== 'string' || rootId === '' || skill.rootId === rootId))
  if (matches.length === 0) return undefined
  const writable = matches.find(skill => skill.readOnly !== true)
  return writable ?? matches[0]
}

/**
 * Answer one Skills page request.
 *
 * @param {object} body the JSON body (`action` plus the fields that action takes).
 * @param {object} [options] overrides for tests (see `defaultSkillsOptions`), plus `now`.
 * @returns {Promise<object>} the JSON answer; refusals carry a fixed `code` and `message`.
 */
export async function answerSkillsRequest(body, options = {}) {
  const opts = defaultSkillsOptions(options)
  const roots = skillRoots(opts)
  const homes = harnessHomes(opts.env, opts.homedir)
  const trashDir = join(homes.dshHome, 'polish', 'skills-trash')
  const now = typeof options.now === 'number' ? options.now : Date.now()
  const action = typeof body?.action === 'string' ? body.action : ''
  const rootOf = skill => roots.find(root => root.id === skill.rootId)

  switch (action) {
    case 'list':
      return {
        ok: true,
        groups: SKILL_GROUPS,
        roots: roots.map(publicRoot),
        skills: collectSkills(roots).map(publicSkill),
        trashDir,
        applies: SKILLS_APPLIES,
        home: homes.dshHome,
      }
    case 'create': {
      const destination = body.destination === 'workspace' ? 'workspace-agents' : 'personal'
      const root = roots.find(entry => entry.id === destination)
      if (root === undefined) return fail('no_destination', 'There is no workspace folder to save this skill into. Save it to Personal instead.')
      const result = createSkill(root, {
        name: body.name,
        description: body.description,
        whenToUse: body.whenToUse,
        body: body.body,
        model: body.model !== false,
        user: body.user !== false,
      })
      return result.ok ? { ...result, skill: publicSkill({ ...scanOne(root, result.name) }) } : result
    }
    case 'update': {
      const skill = locate(roots, String(body.name ?? ''), body.rootId)
      if (skill === undefined) return fail('not_found', 'That skill was not found in any source.')
      const root = rootOf(skill)
      const patch = { ...(body.patch && typeof body.patch === 'object' ? body.patch : {}) }
      if (typeof body.body === 'string') patch.body = body.body
      const result = updateSkill(root, skill, patch, {})
      return result.ok ? result : result
    }
    case 'toggle': {
      const skill = locate(roots, String(body.name ?? ''), body.rootId)
      if (skill === undefined) return fail('not_found', 'That skill was not found in any source.')
      const root = rootOf(skill)
      const result = toggleSkill(root, skill, body.enabled === true)
      if (!result.ok) return result
      return { ok: true, enabled: result.enabled, name: skill.name, applies: SKILLS_APPLIES }
    }
    case 'duplicate': {
      const skill = locate(roots, String(body.name ?? ''), body.rootId)
      if (skill === undefined) return fail('not_found', 'That skill was not found in any source.')
      const own = rootOf(skill)
      const target = own !== undefined && own.writable === true ? own : roots.find(root => root.id === 'personal')
      if (target === undefined) return fail('read_only', 'There is no Personal skills folder to copy into.')
      const wanted = typeof body.newName === 'string' && body.newName.trim() !== '' ? body.newName.trim() : skill.name + '-copy'
      const taken = collectSkills(roots).some(entry => entry.name === wanted && entry.rootId === target.id)
      if (taken) return fail('duplicate_name', `A skill named ${wanted} already exists in ${target.label}`)
      return duplicateSkill(target, skill, wanted)
    }
    case 'delete': {
      if (body.confirm !== true) return fail('confirm_required', 'Deleting a skill needs confirmation.')
      const skill = locate(roots, String(body.name ?? ''), body.rootId)
      if (skill === undefined) return fail('not_found', 'That skill was not found in any source.')
      const root = rootOf(skill)
      const stamp = new Date(now).toISOString().replace(/[:.]/g, '-')
      return deleteSkill(root, skill, trashDir, stamp)
    }
    default:
      return fail('unknown_action', `Unknown action "${action}".`)
  }
}

/** Re-read one skill after a create, so the answer carries its final shape. */
function scanOne(root, name) {
  return { ...collectSkills([{ ...root, rank: 0 }]).find(entry => entry.name === name) ?? { name } }
}

/** The host half mounted by the skillsManager switch. */
export const skillsFeature = {
  name: 'polish-skills',
  inject: ['connection'],
  apply(ctx) {
    ctx.effect(() => ctx.connection.fetch.register({
      path: SKILLS_ROUTE,
      methods: ['POST'],
      requestBody: 'buffered',
      fetch: async (request) => {
        if (request.method !== 'POST') return json(fail('post_required', 'POST only'), 405)
        let payload = {}
        try {
          payload = (await request.json()) || {}
        } catch {
          return json(fail('bad_request', 'The request body must be JSON.'), 400)
        }
        const answer = await answerSkillsRequest(payload)
        return json(answer, answer.ok ? 200 : 400)
      },
    }))
  },
}

/**
 * Mount the feature on a context that provides `connection`.
 * @param {object} ctx the host context.
 * @param {object} config the row config (unused; kept for the feature contract).
 * @returns {object} the plugin fiber.
 */
export function mountSkillsManager(ctx, config = {}) {
  return ctx.plugin({ ...skillsFeature, config })
}
