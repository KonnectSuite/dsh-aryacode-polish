/**
 * The Skills page.
 *
 * A sidebar management surface beside MCP: a 360 px list grouped by where the
 * skill comes from (Workspace, Personal, Plugin, Built-in) beside a detail
 * pane, one primary action at the top of the list, an icon tile per row, chips
 * for state and a toast for outcomes.
 *
 * Everything the page knows comes from one POST route, `api/polish.skills`.
 * The page never names a path and never writes a file itself; it posts an
 * action and draws the answer. Enable and disable are the harness's own
 * frontmatter keys written by the host, so what the row shows is what the
 * harness reads on its next model step.
 *
 * This file is a fragment inlined by `scripts/build-client.mjs` above the line
 * that declares `React`, so it touches React only inside functions and declares
 * nothing but `sk`/`Skills`-prefixed names.
 */

/** The route the host registers; relative so the shell's base URI applies. */
const SKILLS_ROUTE = 'api/polish.skills'

const SKILLS_FONT_MONO = 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace'

/** The four groups, in the order the page draws them. */
const SKILLS_GROUPS = [
  { id: 'workspace', label: 'Workspace' },
  { id: 'personal', label: 'Personal' },
  { id: 'plugin', label: 'Plugin' },
  { id: 'builtin', label: 'Built-in' },
]

/** The validation messages the host and the page share. */
const SKILLS_NAME_MESSAGE = 'Name must be lowercase kebab-case (a\u2013z, 0\u20139, -)'
const SKILLS_DESCRIPTION_MESSAGE = 'Description is required'
const SKILLS_NAME_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/** Scoped styles: tokens only, plus the dialog scrim and shadow. */
const SKILLS_CSS = `
[data-polish-skills], [data-polish-skills] * { box-sizing: border-box; }
[data-polish-skills] { color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 1.45; height: 100%; min-height: 0; display: flex; flex-direction: column; background: var(--dsw-alias-bg-layer-1); }
[data-polish-skills] .sk-btn { font: inherit; font-size: 12.5px; font-weight: 600; color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; padding: 6px 12px; cursor: pointer; white-space: nowrap; transition: background 120ms ease, border-color 120ms ease; }
[data-polish-skills] .sk-btn:hover:not([disabled]) { border-color: var(--dsw-alias-border-l2); background: color-mix(in srgb, var(--dsw-alias-label-primary) 5%, var(--dsw-alias-bg-layer-2)); }
[data-polish-skills] .sk-btn[disabled] { opacity: .5; cursor: not-allowed; }
[data-polish-skills] .sk-btn-primary { color: #fff; background: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); }
[data-polish-skills] .sk-btn-primary:hover:not([disabled]) { background: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); filter: brightness(1.08); }
[data-polish-skills] .sk-btn-ghost { background: transparent; }
[data-polish-skills] .sk-btn-danger { color: var(--dsw-alias-state-error-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 42%, transparent); background: transparent; }
[data-polish-skills] .sk-btn-danger:hover:not([disabled]) { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent); border-color: var(--dsw-alias-state-error-primary); }
[data-polish-skills] .sk-btn-danger-solid { color: #fff; background: var(--dsw-alias-state-error-primary); border-color: var(--dsw-alias-state-error-primary); }
[data-polish-skills] .sk-btn:focus-visible, [data-polish-skills] .sk-row:focus-visible, [data-polish-skills] .sk-switch:focus-visible, [data-polish-skills] .sk-input:focus-visible, [data-polish-skills] .sk-link:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
[data-polish-skills] .sk-input { font: inherit; font-size: 13px; color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; padding: 7px 10px; width: 100%; }
[data-polish-skills] .sk-input::placeholder { color: var(--dsw-alias-label-secondary); opacity: .85; }
[data-polish-skills] .sk-mono { font-family: ${SKILLS_FONT_MONO}; }
[data-polish-skills] .sk-chip { display: inline-flex; align-items: center; gap: 5px; padding: 1px 8px; border-radius: 999px; font-size: 11px; font-weight: 650; line-height: 1.7; white-space: nowrap; border: 1px solid transparent; }
[data-polish-skills] .sk-tile { flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center; border-radius: 8px; font-weight: 700; background: color-mix(in srgb, var(--dsw-alias-brand-primary) 8%, transparent); color: var(--dsw-alias-label-primary); border: 1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 16%, transparent); }
[data-polish-skills] .sk-row { display: flex; align-items: center; gap: 10px; min-height: 44px; padding: 6px 10px; border-radius: 10px; cursor: pointer; border: 1px solid transparent; }
[data-polish-skills] .sk-row:hover { background: color-mix(in srgb, var(--dsw-alias-label-primary) 5%, transparent); }
[data-polish-skills] .sk-row[aria-selected="true"] { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, transparent); border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 26%, transparent); }
[data-polish-skills] .sk-row[data-sk-disabled="true"] .sk-row-name, [data-polish-skills] .sk-row[data-sk-disabled="true"] .sk-row-desc { color: var(--dsw-alias-label-secondary); }
[data-polish-skills] .sk-row-name { font-family: ${SKILLS_FONT_MONO}; font-size: 12.5px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
[data-polish-skills] .sk-row-desc { font-size: 12px; color: var(--dsw-alias-label-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
[data-polish-skills] .sk-switch { flex: 0 0 auto; width: 38px; height: 22px; padding: 2px; border-radius: 999px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); cursor: pointer; display: flex; align-items: center; transition: background 120ms ease; }
[data-polish-skills] .sk-switch[aria-checked="true"] { background: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); justify-content: flex-end; }
[data-polish-skills] .sk-switch[disabled] { opacity: .45; cursor: not-allowed; }
[data-polish-skills] .sk-switch > span { width: 16px; height: 16px; border-radius: 999px; background: #fff; box-shadow: 0 1px 2px rgba(0,0,0,0.25); display: block; }
[data-polish-skills] .sk-switch[aria-checked="false"] > span { background: var(--dsw-alias-label-secondary); }
[data-polish-skills] .sk-scrim { position: fixed; inset: 0; background: rgba(0,0,0,0.56); display: flex; align-items: center; justify-content: center; padding: 24px; z-index: 60; }
[data-polish-skills] .sk-sheet { width: min(760px, 100%); max-height: min(88vh, 820px); display: flex; flex-direction: column; background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l2); border-radius: 14px; box-shadow: 0 24px 60px rgba(0,0,0,0.32); overflow: hidden; animation: sk-pop 140ms ease-out; }
[data-polish-skills] .sk-sheet-body { flex: 1 1 auto; min-height: 0; overflow: auto; padding: 0 20px 16px; overscroll-behavior: contain; }
[data-polish-skills] .sk-sheet-foot { flex: 0 0 auto; display: flex; justify-content: flex-end; gap: 8px; padding: 12px 20px; border-top: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-2); }
[data-polish-skills] .sk-field { display: flex; flex-direction: column; gap: 4px; margin-bottom: 10px; min-width: 0; }
[data-polish-skills] .sk-label { font-size: 12px; font-weight: 600; color: var(--dsw-alias-label-primary); }
[data-polish-skills] .sk-hint { font-size: 11.5px; color: var(--dsw-alias-label-secondary); }
[data-polish-skills] .sk-err { font-size: 11.5px; color: var(--dsw-alias-state-error-primary); }
[data-polish-skills] .sk-toast { position: fixed; left: 50%; bottom: 22px; transform: translateX(-50%); z-index: 70; display: flex; align-items: center; gap: 10px; padding: 9px 14px; border-radius: 10px; font-size: 12.5px; font-weight: 600; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); border: 1px solid var(--dsw-alias-border-l2); box-shadow: 0 10px 30px rgba(0,0,0,0.24); animation: sk-rise 160ms ease-out; max-width: min(560px, 90vw); }
[data-polish-skills] .sk-skeleton { height: 44px; border-radius: 10px; margin: 6px 0; background: linear-gradient(90deg, color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent), color-mix(in srgb, var(--dsw-alias-label-primary) 12%, transparent), color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent)); background-size: 200% 100%; animation: sk-shimmer 1.2s linear infinite; }
[data-polish-skills] .sk-link { font: inherit; color: var(--dsw-alias-brand-primary); background: none; border: none; padding: 0; cursor: pointer; text-decoration: underline; }
@keyframes sk-shimmer { from { background-position: 200% 0; } to { background-position: -200% 0; } }
@keyframes sk-pop { from { opacity: 0; transform: translateY(4px) scale(.99); } to { opacity: 1; transform: none; } }
@keyframes sk-rise { from { opacity: 0; transform: translate(-50%, 6px); } to { opacity: 1; transform: translate(-50%, 0); } }
@media (prefers-reduced-motion: reduce) { [data-polish-skills] * { animation: none !important; transition: none !important; } }
`

/** Create an element; a function so React is only touched when it exists. */
function skEl(...args) {
  return React.createElement(...args)
}

const SK_T = {
  surface: 'var(--dsw-alias-bg-layer-1)',
  surface2: 'var(--dsw-alias-bg-layer-2)',
  border: 'var(--dsw-alias-border-l1)',
  borderStrong: 'var(--dsw-alias-border-l2)',
  text: 'var(--dsw-alias-label-primary)',
  muted: 'var(--dsw-alias-label-secondary)',
  brand: 'var(--dsw-alias-brand-primary)',
  ok: 'var(--dsw-alias-state-success-primary)',
  warn: 'var(--dsw-alias-state-warn-primary)',
  bad: 'var(--dsw-alias-state-error-primary)',
}

/** A tinted background mixed from a token. */
const skTint = (colour, strength) => 'color-mix(in srgb, ' + colour + ' ' + String(strength) + '%, transparent)'

/** POST one action to the host route. */
async function skillsPost(body) {
  try {
    const response = await fetch(SKILLS_ROUTE, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
    const answer = await response.json()
    if (answer === null || typeof answer !== 'object') return { ok: false, message: 'The host answered something that is not JSON.' }
    return answer
  } catch {
    return { ok: false, message: 'The host did not answer.' }
  }
}

/** The one state a row's chip names. */
function skillsState(skill) {
  if (skill.valid !== true) return { label: 'Invalid', tone: SK_T.bad }
  if (skill.excludedByPreset === true) return { label: 'Hidden by preset', tone: SK_T.warn }
  if (skill.enabled !== true) return { label: 'Disabled', tone: SK_T.muted }
  if (skill.model !== true) return { label: 'Manual only', tone: SK_T.warn }
  if (skill.user !== true) return { label: 'Model only', tone: SK_T.warn }
  return { label: 'Enabled', tone: SK_T.ok }
}

/** Counts for the header chips. */
function skillsCounts(skills) {
  let enabled = 0
  let disabled = 0
  for (const skill of skills) {
    if (skill.valid === true && skill.enabled === true) enabled++
    else disabled++
  }
  return { enabled, disabled, total: skills.length }
}

/** Does a skill match the search text as typed? */
function skillsMatches(skill, query) {
  const needle = String(query ?? '').trim().toLowerCase()
  if (needle === '') return true
  return [skill.name, skill.description, skill.whenToUse, skill.path, skill.sourceLabel]
    .filter(Boolean).join(' ').toLowerCase().includes(needle)
}

/** A tiny frontmatter reader for the "from file" tab. */
function skillsParseDocument(text) {
  const source = String(text ?? '').replace(/^\ufeff/, '')
  const lines = source.split(/\r?\n/)
  const out = { name: '', description: '', whenToUse: '', body: '', model: true, user: true }
  if (lines[0] !== undefined && lines[0].trim() === '---') {
    let close = -1
    for (let i = 1; i < lines.length; i++) if (lines[i].trim() === '---') { close = i; break }
    if (close > 0) {
      for (let i = 1; i < close; i++) {
        const match = /^([A-Za-z0-9_-]+)[ \t]*:[ \t]*(.*)$/.exec(lines[i])
        if (match === null) continue
        const value = match[2].trim().replace(/^"(.*)"$/, '$1').replace(/^'(.*)'$/, '$1')
        if (match[1] === 'name') out.name = value
        else if (match[1] === 'description') out.description = value
        else if (match[1] === 'whenToUse') out.whenToUse = value
        else if (match[1] === 'disable-model-invocation') out.model = !/^(true|yes|on|1)$/i.test(value)
        else if (match[1] === 'user-invocable') out.user = !/^(false|no|off|0)$/i.test(value)
      }
      out.body = lines.slice(close + 1).join('\n').replace(/^\n+/, '')
      return out
    }
  }
  out.body = source
  return out
}

/** Render the frontmatter the host will write, for the live preview. */
function skillsFrontmatterPreview(draft) {
  const lines = ['---', 'name: ' + (draft.name || '<name>'), 'description: ' + JSON.stringify(draft.description || '')]
  if ((draft.whenToUse || '').trim() !== '') lines.push('whenToUse: ' + JSON.stringify(draft.whenToUse.trim()))
  if (draft.model === false) lines.push('disable-model-invocation: true')
  if (draft.user === false) lines.push('user-invocable: false')
  lines.push('---')
  return lines.join('\n')
}

/** The sidebar's Skills mark: a small spark on a document corner. */
function SkillsSidebarIcon(props) {
  const size = typeof props?.size === 'number' ? props.size : 16
  const line = { stroke: 'currentColor', strokeWidth: 1.35, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' }
  return skEl('svg', { width: size, height: size, viewBox: '0 0 16 16', 'aria-hidden': 'true', style: { display: 'block' } },
    skEl('path', { d: 'M3.2 2.4h6.2l3.4 3.4v7.8H3.2z', ...line }),
    skEl('path', { d: 'M9.4 2.4v3.4h3.4', ...line }),
    skEl('path', { d: 'M8 7.4l.75 1.85L10.6 10l-1.85.75L8 12.6l-.75-1.85L5.4 10l1.85-.75z', ...line }))
}

/** One switch. */
function SkillsSwitch(props) {
  const on = props.enabled === true
  const blocked = props.disabled === true || props.busy === true
  return skEl('button', {
    type: 'button',
    className: 'sk-switch',
    role: 'switch',
    'aria-checked': on,
    'aria-label': 'Enable ' + props.name,
    title: props.title,
    disabled: blocked,
    onClick: blocked ? undefined : (event) => { event.stopPropagation(); props.onToggle() },
  }, skEl('span', null))
}

/** A tinted state chip. */
function SkillsChip(props) {
  const tone = props.tone ?? SK_T.muted
  return skEl('span', { className: 'sk-chip', style: { color: tone, background: skTint(tone, 13), borderColor: skTint(tone, 36) } }, props.children)
}

/** The icon tile: the skill's first letter. */
function SkillsTile(props) {
  const size = typeof props.size === 'number' ? props.size : 26
  const letter = String(props.name || '?').replace(/[^a-z0-9]/gi, '').slice(0, 1).toUpperCase() || '?'
  return skEl('span', { className: 'sk-tile', 'aria-hidden': 'true', style: { width: size, height: size, fontSize: Math.round(size * 0.46) } }, letter)
}

/** One row in the list. */
function SkillsRow(props) {
  const skill = props.skill
  const state = skillsState(skill)
  // The chip names an exception only: a normal enabled row stays clean so the name has room.
  const chip = state.label === 'Enabled' ? null : state
  const disabled = skill.enabled !== true
  const busy = props.busy === true
  const readOnly = skill.readOnly === true
  return skEl('div', {
    className: 'sk-row',
    role: 'option',
    tabIndex: -1,
    'data-sk-row': skill.name,
    'data-sk-source': skill.group,
    'data-sk-disabled': disabled ? 'true' : 'false',
    'aria-selected': props.selected === true,
    title: (skill.description || skill.name) + (readOnly ? ' \u00b7 read-only source' : ''),
    onClick: props.onSelect,
  },
  skEl(SkillsTile, { name: skill.name, size: 26 }),
  skEl('div', { style: { minWidth: 0, flex: '1 1 auto' } },
    skEl('div', { className: 'sk-row-name', title: skill.name }, skill.name),
    skEl('div', { className: 'sk-row-desc', title: skill.description || '' }, skill.description || (skill.valid === true ? 'No description' : (skill.errors && skill.errors[0]) || 'Needs attention'))),
  chip !== null ? skEl(SkillsChip, { tone: chip.tone }, chip.label) : null,
  skEl(SkillsSwitch, {
    name: skill.name,
    enabled: skill.enabled === true,
    busy,
    disabled: readOnly || skill.valid !== true,
    title: readOnly ? 'This skill is in a read-only source' : (skill.enabled === true ? 'Disable ' + skill.name : 'Enable ' + skill.name),
    onToggle: props.onToggle,
  }))
}

/** The detail pane for the selected skill. */
function SkillsDetail(props) {
  const skill = props.skill
  if (skill === null) {
    return skEl('div', { 'data-sk-detail': 'empty', style: { padding: '32px 24px', color: SK_T.muted } }, 'Select a skill to see its details.')
  }
  const chip = skillsState(skill)
  const readOnly = skill.readOnly === true
  const [copied, setCopied] = React.useState('')
  const copy = (text, what) => {
    try {
      if (typeof navigator === 'object' && navigator.clipboard !== undefined) {
        void navigator.clipboard.writeText(text)
        setCopied(what)
        window.setTimeout(() => setCopied(''), 1500)
      }
    } catch { /* clipboard is best-effort */ }
  }
  const updated = typeof skill.updatedAt === 'string' && skill.updatedAt !== '' ? new Date(skill.updatedAt).toLocaleDateString() : ''
  return skEl('div', { 'data-sk-detail': skill.name, style: { padding: '18px 24px 28px', minWidth: 0 } },
    skEl('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' } },
      skEl('h2', { className: 'sk-mono', style: { margin: 0, fontSize: '21px', fontWeight: 650, letterSpacing: '-0.01em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0, maxWidth: '100%' } }, skill.name),
      skEl(SkillsChip, { tone: chip.tone }, chip.label),
      skEl(SkillsChip, { tone: SK_T.muted }, skill.sourceLabel + (readOnly ? ' \u00b7 read-only' : ''))),
    skEl('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', marginTop: '10px', flexWrap: 'wrap' } },
      skEl('code', { className: 'sk-mono', title: skill.path, style: { fontSize: '11.5px', color: SK_T.muted, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100%', flex: '1 1 200px' } }, skill.path),
      skEl('button', { type: 'button', className: 'sk-btn sk-btn-ghost', onClick: () => copy(skill.path, 'path') }, copied === 'path' ? 'Copied' : 'Copy path'),
      updated === '' ? null : skEl('span', { style: { fontSize: '11.5px', color: SK_T.muted } }, 'Updated ' + updated)),
    skEl('div', { style: { display: 'flex', alignItems: 'center', gap: '10px', marginTop: '14px', padding: '10px 12px', borderRadius: '10px', border: '1px solid ' + SK_T.border, background: SK_T.surface } },
      skEl(SkillsSwitch, {
        name: skill.name,
        enabled: skill.enabled === true,
        busy: props.busy === true,
        disabled: readOnly || skill.valid !== true,
        title: skill.enabled === true ? 'Disable ' + skill.name : 'Enable ' + skill.name,
        onToggle: props.onToggle,
      }),
      skEl('div', { style: { minWidth: 0 } },
        skEl('div', { style: { fontWeight: 600 } }, skill.enabled === true ? 'Enabled' : 'Disabled'),
        skEl('div', { style: { fontSize: '11.5px', color: SK_T.muted } },
          skill.enabled === true ? 'In the model\u2019s catalog from its next step.' : 'Left out of the model catalog and /commands until enabled.'))),
    skill.shadowedBy === undefined ? null : skEl('p', { style: { fontSize: '11.5px', color: SK_T.warn, margin: '8px 0 0' } }, 'Shadowed by the skill of the same name in ' + skill.shadowedBy + '.'),
    skill.excludedByPreset === true ? skEl('p', { style: { fontSize: '11.5px', color: SK_T.warn, margin: '8px 0 0' } }, 'Hidden by the preset\u2019s excluded list.') : null,
    skill.valid !== true ? skEl('div', { style: { marginTop: '12px', padding: '10px 12px', borderRadius: '10px', border: '1px solid ' + skTint(SK_T.bad, 40), background: skTint(SK_T.bad, 8), fontSize: '12px', color: SK_T.bad } },
      (skill.errors || []).length === 0 ? 'This skill file could not be parsed.' : skill.errors.map((message, index) => skEl('div', { key: index }, message))) : null,
    skEl('div', { style: { display: 'flex', gap: '8px', marginTop: '14px', flexWrap: 'wrap' } },
      skEl('button', { type: 'button', className: 'sk-btn sk-btn-primary', 'data-sk-edit': skill.name, disabled: readOnly || skill.valid !== true, title: readOnly ? 'Read-only source' : undefined, onClick: props.onEdit }, 'Edit'),
      skEl('button', { type: 'button', className: 'sk-btn', 'data-sk-duplicate': skill.name, disabled: skill.valid !== true, onClick: props.onDuplicate }, 'Duplicate'),
      skEl('button', { type: 'button', className: 'sk-btn sk-btn-danger', 'data-sk-delete': skill.name, disabled: readOnly, title: readOnly ? 'Read-only source' : undefined, onClick: props.onDelete }, 'Delete')),
    skEl('div', { style: { marginTop: '18px' } },
      skEl('div', { className: 'sk-label', style: { marginBottom: '4px' } }, 'Description'),
      skEl('p', { style: { margin: 0, fontSize: '13px' } }, skill.description || '\u2014'),
      skill.whenToUse ? skEl('div', { style: { marginTop: '12px' } },
        skEl('div', { className: 'sk-label', style: { marginBottom: '4px' } }, 'When to use'),
        skEl('p', { style: { margin: 0, fontSize: '13px', color: SK_T.muted } }, skill.whenToUse)) : null),
    skEl('div', { style: { marginTop: '16px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '8px' } },
      skEl('div', { style: { padding: '10px 12px', borderRadius: '10px', border: '1px solid ' + SK_T.border } },
        skEl('div', { className: 'sk-label' }, 'Model can invoke it'),
        skEl('div', { style: { fontSize: '12px', color: SK_T.muted } }, skill.model === true ? 'Yes \u2014 listed in the model catalog' : 'No \u2014 disable-model-invocation is set')),
      skEl('div', { style: { padding: '10px 12px', borderRadius: '10px', border: '1px solid ' + SK_T.border } },
        skEl('div', { className: 'sk-label' }, 'Available as /' + skill.name),
        skEl('div', { style: { fontSize: '12px', color: SK_T.muted } }, skill.user === true ? 'Yes \u2014 user-invocable' : 'No \u2014 user-invocable is false'))),
    skEl('div', { style: { marginTop: '18px' } },
      skEl('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' } },
        skEl('div', { className: 'sk-label' }, 'Instructions'),
        skEl('button', { type: 'button', className: 'sk-btn sk-btn-ghost', onClick: () => copy(skill.body || '', 'body') }, copied === 'body' ? 'Copied' : 'Copy')),
      skEl('pre', { className: 'sk-mono', style: { margin: '6px 0 0', padding: '12px', borderRadius: '10px', border: '1px solid ' + SK_T.border, background: SK_T.surface, fontSize: '12px', lineHeight: 1.6, whiteSpace: 'pre-wrap', wordBreak: 'break-word', maxHeight: '320px', overflow: 'auto' } },
        (skill.body || '').trim() === '' ? '(no instructions yet)' : skill.body)))
}

/** The small dialog confirmation for deleting a skill. */
function SkillsDeleteDialog(props) {
  const skill = props.skill
  return skEl('div', { className: 'sk-scrim', 'data-sk-delete-confirm': skill.name, onClick: (event) => { if (event.target === event.currentTarget) props.onCancel() } },
    skEl('div', { className: 'sk-sheet', role: 'alertdialog', 'aria-modal': 'true', 'aria-label': 'Delete ' + skill.name, style: { width: 'min(520px, 100%)', padding: 0 } },
      skEl('div', { style: { padding: '18px 20px 6px' } },
        skEl('h3', { style: { margin: 0, fontSize: '16px', fontWeight: 650 } }, 'Delete ' + skill.name + '?'),
        skEl('p', { style: { margin: '8px 0 0', fontSize: '13px', color: SK_T.muted } }, 'The skill folder is removed from every scanned source and cannot be undone from this page.'),
        skEl('div', { style: { marginTop: '10px', padding: '10px 12px', borderRadius: '10px', border: '1px solid ' + SK_T.border, background: SK_T.surface } },
          skEl('div', { className: 'sk-label' }, 'Skill'),
          skEl('div', { className: 'sk-mono', style: { fontSize: '12px' } }, skill.name),
          skEl('div', { className: 'sk-label', style: { marginTop: '8px' } }, 'File'),
          skEl('code', { className: 'sk-mono', style: { fontSize: '11.5px', color: SK_T.muted, wordBreak: 'break-all' } }, skill.path),
          skEl('div', { className: 'sk-label', style: { marginTop: '8px' } }, 'Folder'),
          skEl('code', { className: 'sk-mono', style: { fontSize: '11.5px', color: SK_T.muted, wordBreak: 'break-all' } }, skill.kind === 'flat' ? skill.path : skill.path.replace(/[\\/]SKILL\.md$/i, '')),
          skEl('div', { style: { marginTop: '8px', fontSize: '11.5px', color: SK_T.muted } }, 'It is moved to the trash folder ' + String(props.trashDir || '') + ', where you can recover it by hand.'))),
      skEl('div', { className: 'sk-sheet-foot' },
        skEl('button', { type: 'button', className: 'sk-btn sk-btn-ghost', onClick: props.onCancel, autoFocus: true }, 'Cancel'),
        skEl('button', { type: 'button', className: 'sk-btn sk-btn-danger-solid', 'data-sk-delete-confirm-btn': skill.name, disabled: props.busy === true, onClick: props.onConfirm }, props.busy === true ? 'Deleting…' : 'Delete skill'))))
}

/** The Add / Edit / Duplicate sheet. */
function SkillsSheet(props) {
  const mode = props.mode
  const skill = props.skill ?? null
  const initial = React.useMemo(() => ({
    name: mode === 'edit' ? skill.name : mode === 'duplicate' ? (skill.name + '-copy') : '',
    description: skill !== null ? (skill.description || '') : '',
    whenToUse: skill !== null ? (skill.whenToUse || '') : '',
    body: skill !== null ? (skill.body || '') : '',
    model: skill !== null ? skill.model !== false : true,
    user: skill !== null ? skill.user !== false : true,
    destination: 'personal',
  }), [mode, skill])
  const [draft, setDraft] = React.useState(initial)
  const [tab, setTab] = React.useState('new')
  const [preview, setPreview] = React.useState(false)
  const [sourceName, setSourceName] = React.useState('')
  const [fileError, setFileError] = React.useState('')
  const [saving, setSaving] = React.useState(false)
  const [serverError, setServerError] = React.useState('')
  const [discarding, setDiscarding] = React.useState(false)
  const nameRef = React.useRef(null)
  const firstRef = React.useRef(null)

  React.useEffect(() => {
    if (mode === 'duplicate' && nameRef.current !== null) nameRef.current.focus()
    else if (firstRef.current !== null) firstRef.current.focus()
  }, [mode])

  const set = (key, value) => { setDraft(current => ({ ...current, [key]: value })); setServerError('') }
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial)

  const nameError = draft.name === '' ? '' : (SKILLS_NAME_PATTERN.test(draft.name) && draft.name.length <= 64) ? '' : SKILLS_NAME_MESSAGE
  const descriptionError = draft.description.trim() === '' ? SKILLS_DESCRIPTION_MESSAGE : ''
  const collision = props.existingNames !== undefined && props.existingNames.includes(draft.name) && draft.name !== initial.name
  const collisionMessage = collision ? ('A skill named ' + draft.name + ' already exists in ' + (draft.destination === 'workspace' ? 'Workspace' : 'Personal')) : ''
  const valid = draft.name !== '' && nameError === '' && descriptionError === '' && collisionMessage === '' && !collision

  const onFile = async (event) => {
    const files = event.target.files
    if (files === undefined || files === null || files.length === 0) return
    setFileError('')
    try {
      let picked = null
      for (let i = 0; i < files.length; i++) {
        const file = files[i]
        if (/^skill\.md$/i.test(file.name) || /\\.md$/i.test(file.name)) { picked = file; break }
      }
      if (picked === null) { setFileError('Choose a SKILL.md file or a skill folder that contains one.'); return }
      const parsed = skillsParseDocument(await picked.text())
      setDraft(current => ({
        ...current,
        name: parsed.name,
        description: parsed.description,
        whenToUse: parsed.whenToUse,
        body: parsed.body,
        model: parsed.model,
        user: parsed.user,
      }))
      setSourceName(picked.name)
    } catch {
      setFileError('That file could not be read.')
    }
  }

  const submit = async () => {
    if (!valid || saving) return
    setSaving(true)
    setServerError('')
    let answer
    if (mode === 'edit') {
      const patch = {}
      if (draft.name !== skill.name) patch.name = draft.name
      if (draft.description.trim() !== (skill.description || '')) patch.description = draft.description.trim()
      if ((draft.whenToUse || '').trim() !== (skill.whenToUse || '')) patch.whenToUse = draft.whenToUse
      if (draft.model !== (skill.model !== false)) patch.model = draft.model
      if (draft.user !== (skill.user !== false)) patch.user = draft.user
      const payload = { action: 'update', name: skill.name, rootId: skill.rootId, patch }
      if ((draft.body || '') !== (skill.body || '')) payload.body = draft.body
      answer = await skillsPost(payload)
    } else if (mode === 'duplicate') {
      answer = await skillsPost({ action: 'duplicate', name: skill.name, rootId: skill.rootId, newName: draft.name })
    } else {
      answer = await skillsPost({
        action: 'create',
        destination: draft.destination,
        name: draft.name,
        description: draft.description.trim(),
        whenToUse: draft.whenToUse,
        body: draft.body,
        model: draft.model,
        user: draft.user,
      })
    }
    setSaving(false)
    if (answer.ok === false) { setServerError(String(answer.message || 'That did not work.')); return }
    props.onSaved(answer, draft.name)
  }

  const requestClose = () => {
    if (dirty && !saving) { setDiscarding(true); return }
    props.onClose()
  }

  const field = (label, control, hint, error) => skEl('div', { className: 'sk-field' },
    skEl('label', { className: 'sk-label' }, label),
    control,
    error ? skEl('div', { className: 'sk-err', role: 'alert' }, error) : hint ? skEl('div', { className: 'sk-hint' }, hint) : null)

  const tabButton = (id, label) => skEl('button', {
    type: 'button',
    className: 'sk-btn' + (tab === id ? ' sk-btn-primary' : ' sk-btn-ghost'),
    'aria-pressed': tab === id,
    'data-sk-tab': id,
    onClick: () => setTab(id),
    style: { marginBottom: '12px' },
  }, label)

  const toggleRow = (label, checked, onChange, hint) => skEl('label', { style: { display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', fontSize: '12.5px' } },
    skEl('input', { type: 'checkbox', checked, onChange: event => onChange(event.target.checked) }),
    skEl('span', null, label, hint ? skEl('span', { style: { color: SK_T.muted } }, ' \u2014 ' + hint) : null))

  const title = mode === 'edit' ? 'Edit ' + skill.name : mode === 'duplicate' ? 'Duplicate ' + skill.name : 'Add skill'

  return skEl('div', { className: 'sk-scrim', 'data-sk-sheet': mode, onClick: (event) => { if (event.target === event.currentTarget) requestClose() } },
    skEl('div', { className: 'sk-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
      skEl('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px 10px', gap: '8px', flex: '0 0 auto' } },
        skEl('h3', { style: { margin: 0, fontSize: '16px', fontWeight: 650 } }, title),
        skEl('button', { type: 'button', className: 'sk-btn sk-btn-ghost', 'aria-label': 'Close', onClick: requestClose }, 'Cancel')),
      skEl('div', { className: 'sk-sheet-body' },
        mode === 'add' ? skEl('div', { role: 'tablist', style: { display: 'flex', gap: '6px' } },
          tabButton('new', 'New skill'),
          tabButton('import', 'From file or folder')) : null,
        mode === 'add' && tab === 'import' ? skEl('div', { style: { padding: '12px', borderRadius: '12px', border: '1px solid ' + SK_T.border, background: SK_T.surface, marginBottom: '14px' } },
          skEl('div', { className: 'sk-label' }, 'Choose a SKILL.md file, or a folder that contains one'),
          skEl('input', { type: 'file', className: 'sk-input', accept: '.md,text/markdown', 'data-sk-file': 'file', onChange: onFile, style: { marginTop: '8px', padding: '5px' } }),
          skEl('div', { style: { marginTop: '8px', fontSize: '11.5px', color: SK_T.muted } }, 'A folder: pick its files with Ctrl+click, including SKILL.md.'),
          fileError ? skEl('div', { className: 'sk-err', role: 'alert', style: { marginTop: '6px' } }, fileError) : null,
          sourceName !== '' ? skEl('div', { className: 'sk-hint', style: { marginTop: '6px' } }, 'Read from ' + sourceName + ' \u2014 check the fields below, then Save.') : null) : null,
        skEl('div', { 'data-sk-sheet-cols': '', style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', columnGap: '20px', alignItems: 'start' } },
          skEl('div', { 'data-sk-col': 'fields' },
        mode !== 'duplicate' ? field('Name',
          skEl('input', { ref: nameRef, className: 'sk-input sk-mono', 'data-sk-field': 'name', value: draft.name, placeholder: 'my-skill', spellCheck: false, autoComplete: 'off', 'aria-invalid': nameError !== '', onChange: event => set('name', event.target.value) }),
          'Lowercase words joined by hyphens. The folder and the harness name match.',
          nameError || collisionMessage) : field('New name',
          skEl('input', { ref: nameRef, className: 'sk-input sk-mono', 'data-sk-field': 'name', value: draft.name, spellCheck: false, autoComplete: 'off', 'aria-invalid': nameError !== '', onChange: event => set('name', event.target.value) }),
          'The copy is saved as a new skill under this name.',
          nameError || collisionMessage),
        field('Description',
          skEl('textarea', { className: 'sk-input', 'data-sk-field': 'description', rows: 2, value: draft.description, 'aria-invalid': descriptionError !== '', onChange: event => set('description', event.target.value) }),
          'Shown in the model catalog, cut at ' + String(500) + ' characters (' + String(draft.description.length) + ' typed).',
          descriptionError),
        field('When to use (optional)',
          skEl('textarea', { className: 'sk-input', 'data-sk-field': 'whenToUse', rows: 2, value: draft.whenToUse, onChange: event => set('whenToUse', event.target.value) }),
          'A sentence the model reads in the catalog to decide whether to load this skill.'),
        mode !== 'duplicate' ? skEl('div', { style: { marginBottom: '12px' } },
          toggleRow('Model can invoke it', draft.model, value => set('model', value)),
          toggleRow('Available as /command', draft.user, value => set('user', value))) : null,
        mode === 'add' ? skEl('div', { className: 'sk-field' },
          skEl('label', { className: 'sk-label' }, 'Save to'),
          skEl('select', { className: 'sk-input', 'data-sk-field': 'destination', value: draft.destination, onChange: event => set('destination', event.target.value) },
            skEl('option', { value: 'personal' }, 'Personal \u2014 your skills folder'),
            skEl('option', { value: 'workspace' }, 'Workspace \u2014 this project\u2019s .agents/skills'))) : null,
          ),
          mode !== 'duplicate' ? skEl('div', { 'data-sk-col': 'body' },
        mode !== 'duplicate' ? field('Instructions (Markdown)',
          preview
            ? skEl('pre', { className: 'sk-mono', style: { margin: 0, padding: '12px', borderRadius: '8px', border: '1px solid ' + SK_T.border, background: SK_T.surface, fontSize: '12px', lineHeight: 1.6, whiteSpace: 'pre-wrap', maxHeight: '220px', overflow: 'auto' } }, draft.body || '(empty)')
            : skEl('textarea', { className: 'sk-input sk-mono', 'data-sk-field': 'body', rows: 8, style: { fontSize: '12px', lineHeight: 1.55 }, value: draft.body, onChange: event => set('body', event.target.value) }),
          undefined) : null,
        mode !== 'duplicate' ? skEl('div', { style: { display: 'flex', gap: '8px', marginBottom: '10px' } },
          skEl('button', { type: 'button', className: 'sk-btn sk-btn-ghost', 'data-sk-preview-toggle': '', 'aria-pressed': preview, onClick: () => setPreview(current => !current) }, preview ? 'Back to editing' : 'Preview')) : null,
        mode !== 'duplicate' ? skEl('div', { className: 'sk-field' },
          skEl('div', { className: 'sk-label' }, 'Frontmatter preview'),
          skEl('pre', { className: 'sk-mono', 'data-sk-frontmatter': '', style: { margin: 0, padding: '10px 12px', borderRadius: '8px', border: '1px solid ' + SK_T.border, background: SK_T.surface, fontSize: '11.5px', lineHeight: 1.55, whiteSpace: 'pre-wrap', maxHeight: '132px', overflow: 'auto' } }, skillsFrontmatterPreview(draft))) : null,
          ) : null),
        serverError !== '' ? skEl('div', { className: 'sk-err', role: 'alert', 'data-sk-server-error': '', style: { marginTop: '6px' } }, serverError) : null,
        discarding ? skEl('div', { role: 'alertdialog', style: { marginTop: '12px', padding: '12px', borderRadius: '10px', border: '1px solid ' + skTint(SK_T.warn, 40), background: skTint(SK_T.warn, 8) } },
          skEl('div', { style: { fontSize: '12.5px', fontWeight: 600 } }, 'You have unsaved changes. Discard them?'),
          skEl('div', { style: { display: 'flex', gap: '8px', marginTop: '8px' } },
            skEl('button', { type: 'button', className: 'sk-btn sk-btn-danger', 'data-sk-discard': '', onClick: props.onClose }, 'Discard changes'),
            skEl('button', { type: 'button', className: 'sk-btn', onClick: () => setDiscarding(false) }, 'Keep editing'))) : null),
      skEl('div', { className: 'sk-sheet-foot' },
        skEl('button', { type: 'button', className: 'sk-btn sk-btn-ghost', onClick: requestClose }, 'Cancel'),
        skEl('button', { type: 'button', className: 'sk-btn sk-btn-primary', 'data-sk-save': mode, disabled: !valid || saving, title: !valid ? (nameError || descriptionError || collisionMessage || 'Fill the form first') : undefined, onClick: submit }, saving ? 'Saving…' : mode === 'edit' ? 'Save changes' : mode === 'duplicate' ? 'Duplicate skill' : 'Save skill'))))
}

/** The page. */
function SkillsPage(props) {
  const [state, setState] = React.useState({ phase: 'loading', data: null, error: '' })
  const [query, setQuery] = React.useState('')
  const [selected, setSelected] = React.useState(null)
  const [busy, setBusy] = React.useState('')
  const [toast, setToast] = React.useState(null)
  const [sheet, setSheet] = React.useState(null)
  const [confirm, setConfirm] = React.useState(null)
  const [deleting, setDeleting] = React.useState(false)
  const [narrow, setNarrow] = React.useState(false)
  const rootRef = React.useRef(null)
  const toastTimer = React.useRef(0)

  const notify = (message, options) => {
    setToast({ text: message, onUndo: options && options.onUndo })
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), options && options.onUndo ? 7000 : 3600)
  }

  const load = React.useCallback(async () => {
    const answer = await skillsPost({ action: 'list' })
    if (answer.ok === false) {
      setState(current => ({ phase: current.data === null ? 'error' : 'ready', data: current.data, error: String(answer.message || 'The host did not answer.') }))
      return
    }
    setState({ phase: 'ready', data: answer, error: '' })
  }, [])

  React.useEffect(() => { void load() }, [load])

  React.useEffect(() => {
    const onKey = (event) => {
      if (event.key !== 'Escape') return
      if (confirm !== null) { setConfirm(null); return }
      if (sheet !== null) { setSheet(null); return }
      if (toast !== null) setToast(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [sheet, confirm, toast])

  React.useEffect(() => {
    if (rootRef.current === null) return undefined
    const element = rootRef.current
    const measure = () => setNarrow(element.clientWidth > 0 && element.clientWidth < 720)
    measure()
    if (typeof ResizeObserver === 'function') {
      const observer = new ResizeObserver(measure)
      observer.observe(element)
      return () => observer.disconnect()
    }
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [state.phase])

  const data = state.data
  const skills = Array.isArray(data?.skills) ? data.skills : []
  const counts = skillsCounts(skills)
  const visible = skills.filter(skill => skillsMatches(skill, query))
  const selectedSkill = visible.find(skill => skill.name === selected) ?? visible[0] ?? null
  const groups = Array.isArray(data?.groups) && data.groups.length > 0 ? data.groups : SKILLS_GROUPS
  const personalNames = skills.filter(skill => skill.rootId === 'personal').map(skill => skill.name)
  const workspaceNames = skills.filter(skill => skill.group === 'workspace').map(skill => skill.name)

  const toggle = async (skill) => {
    if (skill.readOnly === true || busy !== '') return
    const turningOff = skill.enabled === true
    setBusy(skill.name)
    const answer = await skillsPost({ action: 'toggle', name: skill.name, rootId: skill.rootId, enabled: !turningOff })
    setBusy('')
    if (answer.ok === false) {
      notify('Could not save ' + skill.name + ': ' + String(answer.message || 'the host refused.'))
      return
    }
    await load()
    if (turningOff) notify('Disabled ' + skill.name + ' \u2014 it leaves the model catalog from the next step.', { onUndo: () => void toggle({ ...skill, enabled: false, readOnly: false }) })
    else notify('Enabled ' + skill.name + ' \u2014 it returns to the model catalog from the next step.')
  }

  const doDelete = async () => {
    if (confirm === null || deleting) return
    setDeleting(true)
    const answer = await skillsPost({ action: 'delete', name: confirm.name, rootId: confirm.rootId, confirm: true })
    setDeleting(false)
    setConfirm(null)
    if (answer.ok === false) { notify('Could not delete ' + confirm.name + ': ' + String(answer.message || 'the host refused.')); return }
    notify('Deleted ' + confirm.name + ' \u2014 moved to the trash folder.')
    setSelected(null)
    await load()
  }

  const openAdd = () => setSheet({ mode: 'add', skill: null })
  const openEdit = (skill) => setSheet({ mode: 'edit', skill })
  const openDuplicate = (skill) => setSheet({ mode: 'duplicate', skill })

  const onSaved = async (answer, name) => {
    const mode = sheet?.mode
    setSheet(null)
    setSelected(name)
    notify(mode === 'edit' ? 'Saved ' + name + ' \u2014 applies from the next model step.' : mode === 'duplicate' ? 'Duplicated as ' + name + '.' : 'Added ' + name + ' \u2014 it joins the catalog from the next model step.')
    await load()
  }

  const onListKeyDown = (event) => {
    if (visible.length === 0) return
    const index = visible.findIndex(skill => selectedSkill !== null && skill.name === selectedSkill.name)
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const next = event.key === 'ArrowDown' ? Math.min(visible.length - 1, index + 1) : Math.max(0, index - 1)
      setSelected(visible[next].name)
    } else if (event.key === 'Enter' && index >= 0) {
      event.preventDefault()
      setSelected(visible[index].name)
    }
  }

  const header = skEl('div', { style: { padding: '16px 20px 10px', display: 'flex', flexDirection: 'column', gap: '10px' } },
    skEl('div', { style: { display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' } },
      skEl('h1', { style: { margin: 0, fontSize: '20px', fontWeight: 650, letterSpacing: '-0.01em' } }, 'Skills'),
      skEl('div', { 'data-sk-counts': '', 'aria-live': 'polite', style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } },
        skEl(SkillsChip, { tone: SK_T.ok, 'data-sk-count': 'enabled' }, String(counts.enabled) + ' enabled'),
        skEl(SkillsChip, { tone: SK_T.muted }, String(counts.disabled) + ' disabled')),
      skEl('div', { style: { flex: '1 1 auto' } }),
      skEl('input', {
        className: 'sk-input',
        'data-sk-search': '',
        type: 'search',
        placeholder: 'Search skills',
        'aria-label': 'Search skills',
        value: query,
        onChange: event => setQuery(event.target.value),
        style: { maxWidth: '240px', flex: '0 1 240px' },
      }),
      skEl('button', { type: 'button', className: 'sk-btn sk-btn-primary', 'data-sk-add': '', onClick: openAdd }, '+ Add skill')),
    skEl('div', { style: { fontSize: '11.5px', color: SK_T.muted } }, 'Skills live as SKILL.md files in the folders the harness reads. The switch writes the harness\u2019s own frontmatter keys. ' + String(data?.applies || 'Changes apply from the next model step.')))

  let body = null
  if (state.phase === 'loading' && data === null) {
    body = skEl('div', { style: { padding: '10px 20px', maxWidth: '520px' }, 'data-sk-phase': 'loading' },
      skEl('div', { className: 'sk-skeleton' }), skEl('div', { className: 'sk-skeleton' }), skEl('div', { className: 'sk-skeleton' }))
  } else if (state.phase === 'error' && data === null) {
    body = skEl('div', { 'data-sk-phase': 'error', role: 'alert', style: { margin: '0 20px', padding: '14px 16px', borderRadius: '12px', border: '1px solid ' + skTint(SK_T.bad, 40), background: skTint(SK_T.bad, 8), display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' } },
      skEl('div', { style: { color: SK_T.bad, fontWeight: 600 } }, 'Could not read skills: ' + state.error),
      skEl('button', { type: 'button', className: 'sk-btn', 'data-sk-retry': '', onClick: () => { setState({ phase: 'loading', data: null, error: '' }); void load() } }, 'Retry'))
  } else {
    const listChildren = []
    if (state.error !== '' && data !== null) {
      listChildren.push(skEl('div', { role: 'alert', style: { margin: '6px 4px', fontSize: '12px', color: SK_T.bad } }, 'Could not read skills: ' + state.error))
    }
    if (visible.length === 0) {
      listChildren.push(skEl('div', { style: { padding: '18px 10px', textAlign: 'center', color: SK_T.muted }, 'data-sk-nomatch': '' },
        skEl('p', { style: { margin: '0 0 8px' } }, skills.length === 0 ? 'No skills yet \u2014 add one from a file or create a new SKILL.md.' : 'No skill matches \u201c' + query.trim() + '\u201d.'),
        skills.length === 0
          ? skEl('button', { type: 'button', className: 'sk-btn sk-btn-primary', 'data-sk-add-empty': '', onClick: openAdd }, 'Add your first skill')
          : skEl('button', { type: 'button', className: 'sk-btn sk-btn-ghost', 'data-sk-clear': '', onClick: () => setQuery('') }, 'Clear')))
    } else {
      for (const group of groups) {
        const inGroup = visible.filter(skill => skill.group === group.id)
        const count = skills.filter(skill => skill.group === group.id).length
        listChildren.push(skEl('div', { key: group.id, 'data-sk-group': group.id },
          skEl('div', { style: { display: 'flex', alignItems: 'center', gap: '6px', padding: '10px 6px 4px', fontSize: '10px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: SK_T.muted } },
            skEl('span', null, group.label),
            skEl('span', { style: { opacity: 0.8 } }, '(' + String(count) + ')')),
          inGroup.length === 0
            ? skEl('div', { style: { padding: '2px 8px 8px', fontSize: '11.5px', color: SK_T.muted } }, 'No skills in this source.')
            : inGroup.map(skill => skEl(SkillsRow, {
              key: skill.rootId + ':' + skill.name,
              skill,
              selected: selectedSkill !== null && selectedSkill.name === skill.name && selectedSkill.rootId === skill.rootId,
              busy: busy === skill.name,
              onSelect: () => setSelected(skill.name),
              onToggle: () => void toggle(skill),
            }))))
      }
    }
    const list = skEl('div', {
      role: 'listbox',
      'aria-label': 'Skills',
      onKeyDown: onListKeyDown,
      style: { flex: narrow ? '1 1 auto' : '0 0 360px', width: narrow ? '100%' : '360px', maxWidth: narrow ? '100%' : '360px', overflow: 'auto', padding: '4px 10px 20px 14px', borderRight: narrow ? 'none' : '1px solid ' + SK_T.border, minHeight: 0 },
    }, listChildren)

    const detail = skEl('div', { style: { flex: '1 1 auto', overflow: 'auto', minWidth: 0, minHeight: 0 } },
      narrow ? skEl('div', { style: { padding: '12px 16px 0' } },
        skEl('button', { type: 'button', className: 'sk-btn sk-btn-ghost', 'data-sk-back': '', onClick: () => setSelected(null) }, '\u2190 Back to list')) : null,
      skEl(SkillsDetail, {
        skill: selectedSkill,
        busy: selectedSkill !== null && busy === selectedSkill.name,
        onToggle: () => { if (selectedSkill !== null) void toggle(selectedSkill) },
        onEdit: () => { if (selectedSkill !== null) openEdit(selectedSkill) },
        onDuplicate: () => { if (selectedSkill !== null) openDuplicate(selectedSkill) },
        onDelete: () => { if (selectedSkill !== null) setConfirm(selectedSkill) },
      }))

    // Narrow: the list shows first; selecting a row swaps it for the detail with a Back button.
    const narrowDetail = narrow && selected !== null && selectedSkill !== null
    body = skEl('div', { style: { display: 'flex', flexDirection: narrow ? 'column' : 'row', flex: '1 1 auto', minHeight: 0, minWidth: 0 } },
      narrow && narrowDetail ? null : list,
      narrow && !narrowDetail ? null : detail)
  }

  return skEl('div', { ref: rootRef, 'data-polish-skills': '', style: { height: '100%', minHeight: 0, display: 'flex', flexDirection: 'column', background: SK_T.surface, color: SK_T.text } },
    skEl('style', null, SKILLS_CSS),
    header,
    body,
    sheet !== null ? skEl(SkillsSheet, {
      mode: sheet.mode,
      skill: sheet.skill,
      existingNames: sheet.mode === 'add' && (sheet.destination === 'workspace') ? workspaceNames : personalNames,
      onClose: () => setSheet(null),
      onSaved,
    }) : null,
    confirm !== null ? skEl(SkillsDeleteDialog, {
      skill: confirm,
      trashDir: data?.trashDir,
      busy: deleting,
      onCancel: () => setConfirm(null),
      onConfirm: () => void doDelete(),
    }) : null,
    toast !== null ? skEl('div', { className: 'sk-toast', role: 'status', 'aria-live': 'polite', 'data-sk-toast': '' },
      skEl('span', null, toast.text),
      toast.onUndo ? skEl('button', { type: 'button', className: 'sk-link', 'data-sk-undo': '', onClick: () => { const undo = toast.onUndo; setToast(null); if (typeof undo === 'function') undo() } }, 'Undo') : null,
      skEl('button', { type: 'button', className: 'sk-link', 'aria-label': 'Dismiss notice', onClick: () => setToast(null), style: { color: SK_T.muted } }, '\u2715')) : null)
}
