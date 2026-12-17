/**
 * AryaCode Polish — the browser face.
 *
 * This file is deliberately not a module. `scripts/build-client.mjs` wraps it in
 * the Shell's `__ModuleLoader__.load({ id, factory })` factory and prepends the
 * switch list from `client/switches.json`, so `require` is the Shell's frozen
 * module table and never Node's `require`. Keep `require(...)` limited to names
 * the Shell answers; anything else must be inlined here.
 *
 * The Configure page is the point of this package: one boolean per feature, on
 * by default, and the host half of a feature is disposed when its switch turns
 * off. The page reads the row's live config form, so adding a feature needs no
 * second registration here — one line in `client/switches.json` and a matching
 * entry in `entries/registry.js`, and the tests fail if the two disagree.
 */

const React = require('react')
const ReactDOM = require('react-dom')

/**
 * The Shell's own UI primitives. Guarded because the menu row degrades to a plain
 * button when a Shell answers no primitives, and a bundle that throws on load
 * would take every other surface down with it.
 */
const primitives = (() => {
  try {
    return require('@deepseek-ai/dsh-client-ui-primitives')
  } catch {
    return undefined
  }
})()

/** Shared spacing for the page's prose. */
const SPACING = { margin: '0 0 10px', opacity: 0.85, lineHeight: '1.5' }

/**
 * Read one switch out of a configuration object.
 * @param value - the row's configuration object, when it has loaded.
 * @param entry - the declared switch.
 * @returns the boolean the switch holds, falling back to its declared default.
 */
function switchValue(value, entry) {
  const current = value === undefined || value === null ? undefined : value[entry.key]
  if (typeof current === 'boolean') return current
  return entry.defaultOn !== false
}

/**
 * Subscribe to one switch of this row's live configuration.
 * @param configForms - the Shell's config-form service, or a getter for it.
 * @param key - the switch to read.
 * @param fallback - the value to use while the row's configuration has not loaded.
 * @returns the switch's boolean value.
 */
function useSwitch(configForms, key, fallback) {
  const resolved = typeof configForms === 'function' ? configForms() : configForms
  const live = resolved === undefined ? undefined : resolved.get(ROW_ID)
  const subscribe = React.useCallback(
    listener => (live === undefined ? () => {} : live.subscribe(listener)),
    [live],
  )
  const snapshot = React.useCallback(
    () => (live === undefined ? undefined : live.getSnapshot()),
    [live],
  )
  const state = React.useSyncExternalStore(subscribe, snapshot)
  const value = state?.value
  const current = value === undefined || value === null ? undefined : value[key]
  return typeof current === 'boolean' ? current : fallback
}

/**
 * The row's Configure page and its one-line summary.
 * @param props - the page's `view`, the Host's `form`, and our lazy `configForms`.
 * @returns the page node, the summary node, or a status line.
 */
function PolishConfig(props) {
  const { form, view } = props

  // Resolved lazily: the Settings page's own client half may load after this face.
  const configForms = typeof props.configForms === 'function' ? props.configForms() : props.configForms
  const live = configForms === undefined ? undefined : configForms.get(ROW_ID)
  const subscribe = React.useCallback(
    listener => (live === undefined ? () => {} : live.subscribe(listener)),
    [live],
  )
  const snapshot = React.useCallback(
    () => (live === undefined ? form?.state : live.getSnapshot()),
    [live, form],
  )
  const state = React.useSyncExternalStore(subscribe, snapshot)
  const [draft, setDraft] = React.useState(null)
  const [saving, setSaving] = React.useState(false)
  const [notice, setNotice] = React.useState('')

  const count = SWITCHES.length
  const summary = count === 0 ? 'No switch registered yet.' : count === 1 ? '1 switch.' : count + ' switches.'

  if (view === 'summary') return React.createElement('span', null, summary)

  if (count === 0) {
    return React.createElement('div', null,
      React.createElement('p', { style: SPACING },
        'No switch is registered yet. This page grows one checkbox per feature as features land; '
        + 'there is nothing here that can be toggled into a half-installed state.'),
      React.createElement('p', { style: SPACING },
        'A feature needs two lines: an entry in ',
        React.createElement('code', null, 'entries/registry.js'),
        ' that declares its switch and host half, and a matching entry in ',
        React.createElement('code', null, 'client/switches.json'),
        ' that names it here. The tests fail if the two disagree.'),
    )
  }

  if (state === undefined) {
    return React.createElement('p', { style: SPACING }, 'This row does not expose its configuration to the Plugins page.')
  }
  const value = state.value
  if (value === undefined) {
    return React.createElement('p', { style: SPACING },
      state.status === 'unavailable' ? 'This row has no configuration to change.' : 'Loading configuration…')
  }

  const current = draft === null ? value : draft
  const dirty = SWITCHES.some(entry => switchValue(current, entry) !== switchValue(value, entry))
  const writable = state.writable === true
  const setSwitch = (key, next) => {
    setDraft({ ...current, [key]: next })
    setNotice('')
  }
  const save = async () => {
    if (saving || !dirty) return
    setSaving(true)
    setNotice('')
    try {
      const ops = SWITCHES.map(entry => ({ op: 'set', path: [entry.key], value: switchValue(current, entry) }))
      const owner = live === undefined ? form : live
      const accepted = await owner.mutate(ops, state.revision)
      if (accepted) {
        setDraft(null)
        setNotice('Saved. A feature switched off stops running now, not after a restart.')
      } else {
        setNotice('The Host refused the change.')
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : String(error))
    }
    setSaving(false)
  }

  return React.createElement('div', { style: { display: 'grid', gap: '16px' } },
    React.createElement('p', { style: SPACING },
      'Every switch is additive and on by default. Switching one off disposes that feature only — '
      + 'it stops costing the app instead of merely hiding.'),
    React.createElement('div', { style: { display: 'grid', gap: '14px' } },
      SWITCHES.map(entry => React.createElement('label', {
        key: entry.key,
        style: { display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '10px', alignItems: 'start', cursor: writable ? 'pointer' : 'default' },
      },
      React.createElement('input', {
        type: 'checkbox',
        checked: switchValue(current, entry),
        disabled: !writable || saving,
        onChange: event => setSwitch(entry.key, event.target.checked),
      }),
      React.createElement('span', null,
        React.createElement('span', { style: { display: 'block', fontWeight: 600 } }, entry.label),
        React.createElement('span', { style: { display: 'block', opacity: 0.8, lineHeight: '1.45' } }, entry.description),
      ))),
    ),
    React.createElement('div', { style: { display: 'flex', gap: '10px', alignItems: 'center' } },
      React.createElement('button', {
        type: 'button',
        disabled: !writable || saving || !dirty,
        onClick: save,
      }, saving ? 'Saving…' : 'Save'),
      React.createElement('span', { style: { opacity: 0.8 } },
        notice !== '' ? notice : writable ? '' : 'This row is read-only in the current composition.')),
  )
}

/** Money from the wire view, which already did the arithmetic host-side. */
function formatMoney(value) {
  const amount = Number(value)
  if (!Number.isFinite(amount) || amount <= 0) return ''
  // Pennies matter at the top and single tokens matter at the bottom: a small
  // turn really does cost a fraction of a cent, and "$0" would hide it.
  const fixed = amount >= 1 ? amount.toFixed(2)
    : amount >= 0.01 ? amount.toFixed(3)
      : amount.toPrecision(2)
  const text = fixed.includes('e') ? amount.toFixed(8) : fixed
  return '$' + text.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '')
}

/** Token counts, grouped, the way the harness pill next to ours reads. */
function formatTokens(value) {
  const count = Number(value)
  return Number.isFinite(count) ? new Intl.NumberFormat('en-US').format(count) + ' tok' : ''
}

/**
 * One label/value line of the breakdown card.
 *
 * Native stat dialogs are a two-column `<dl>`; a flex div per row looks the same
 * until the labels differ in width, so this emits the grid's own children.
 *
 * @param label - the row name.
 * @param value - the reading.
 * @param key - React key.
 * @returns the `dt`/`dd` pair.
 */
function detailRow(label, value, key) {
  return React.createElement(React.Fragment, { key },
    React.createElement('dt', null, label),
    React.createElement('dd', null, value))
}

/** The small text under the card that keeps the number honest. */
const COST_FOOTNOTE = 'Based on recorded usage and published rates. Your provider\'s bill is authoritative.'

/**
 * The dock pill's skin, copied from the harness statistics pills
 * (`StatsPills.module.css`) so this one sits in the row instead of looking
 * foreign: same size, same tertiary color, same 14px glyph, never wrapped.
 */
const PILL_ANCHOR_STYLE = {
  display: 'inline-flex',
  minWidth: 0,
  fontSize: 'calc(var(--dsh-content-font-size-secondary, 13px) - 1px)',
  lineHeight: 'calc(20px + var(--dsh-content-font-delta-secondary, 0px))',
}

/** The resting pill; hover and open states swap only background and color. */
const PILL_STYLE = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
  boxSizing: 'border-box',
  maxWidth: '100%',
  padding: '1px 8px',
  border: 'none',
  borderRadius: 'var(--dsw-radius-sm, 4px)',
  background: 'transparent',
  color: 'var(--dsw-alias-label-tertiary, inherit)',
  font: 'inherit',
  fontVariantNumeric: 'tabular-nums',
  lineHeight: 'inherit',
  whiteSpace: 'nowrap',
  cursor: 'pointer',
}

/** The label half of the pill, cut with an ellipsis rather than wrapped. */
const PILL_LABEL_STYLE = { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }

/**
 * The menu skin of the harness, made opaque on purpose.
 *
 * `--dsw-specific-menu` is a translucent fill (`#f8f9fa94`) that only reads as a
 * solid surface because the harness pairs it with `backdrop-filter`. A plugin
 * face has to portal its panels to `document.body`, and in the AryaCode desktop
 * build that blur does not composite: the panel then showed the page behind it
 * through a 58% fill. So the token stays as a tint over an opaque backdrop
 * colour, and the blur is kept only where the platform actually honours it.
 */
const PANEL_SURFACE = {
  backgroundColor: 'Canvas',
  backgroundImage:
    'linear-gradient(var(--dsw-specific-menu, rgba(248, 249, 250, 0.94)), var(--dsw-specific-menu, rgba(248, 249, 250, 0.94)))',
  backdropFilter: 'var(--dsw-menu-backdrop-filter, none)',
  border: '0.5px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, 0.12))',
}

/** The dialog surface, copied from the harness `stat-dialog.module.css` skin. */
const PANEL_STYLE = {
  position: 'fixed',
  zIndex: 1100,
  boxSizing: 'border-box',
  width: 'max-content',
  minWidth: 'min(300px, calc(100vw - 24px))',
  maxWidth: 'min(440px, calc(100vw - 24px))',
  padding: '16px',
  borderRadius: 'var(--dsw-radius-lg, 12px)',
  ...PANEL_SURFACE,
  boxShadow: 'var(--dsw-elevation-prominent, 0 10px 30px rgba(0, 0, 0, 0.18))',
  fontSize: '12px',
  lineHeight: '18px',
  color: 'var(--dsw-alias-label-secondary, inherit)',
  cursor: 'default',
}

/** Dialog heading row: section name left, headline value right. */
const PANEL_TITLE_STYLE = {
  display: 'flex',
  justifyContent: 'space-between',
  gap: '16px',
  marginBottom: '8px',
  color: 'var(--dsw-alias-label-primary, inherit)',
  fontWeight: 500,
}

/** The rule under a section heading. */
const PANEL_RULE_STYLE = { marginBottom: '10px', borderTop: '0.5px solid var(--dsw-alias-border-l2, currentColor)' }

/** The two-column readings grid. */
const PANEL_DETAILS_STYLE = {
  display: 'grid',
  gridTemplateColumns: 'minmax(76px, auto) minmax(0, 1fr)',
  gap: '6px 16px',
  margin: 0,
  color: 'var(--dsw-alias-label-tertiary, inherit)',
}

/**
 * A 14px coin glyph, the same weight as the harness pill icons. Drawn inline
 * because a plugin face cannot require the icon package without adding it to the
 * frozen module list.
 * @returns the svg element.
 */
function CoinGlyph() {
  return React.createElement('svg', {
    width: 14,
    height: 14,
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.3,
    'aria-hidden': true,
    style: { flex: 'none' },
  },
  React.createElement('circle', { cx: 8, cy: 8, r: 6.2 }),
  React.createElement('path', { d: 'M9.6 6.1c-.35-.5-1.85-.86-2.6-.3-.9.66-.35 1.5.75 1.72 1.1.22 2.1.5 1.85 1.5-.3 1.2-2.6 1.3-3.4.5' }),
  React.createElement('path', { d: 'M8 4.4v7.2' }))
}

/**
 * The composer-dock pill, and the breakdown card it opens.
 *
 * Reads the priced projection the Host registers, so no rate table or money
 * arithmetic runs in the browser. The pill is skinned from the harness's own
 * statistics pill so it joins that row instead of standing out of it.
 *
 * @param props - standard session props plus our lazy `configForms`.
 * @returns the pill, or nothing while the feature is off or the session has no usage.
 */
function CostPill(props) {
  const switched = useSwitch(props.configForms, 'sessionCost', true)
  const usage = typeof props.useProjection === 'function' ? props.useProjection('polishCost') : undefined
  const [open, setOpen] = React.useState(false)
  const [hovered, setHovered] = React.useState(false)
  const [pos, setPos] = React.useState(null)
  const root = React.useRef(null)
  const panel = React.useRef(null)

  // Anchored like the native dialogs: fixed in the viewport, clamped to a 12px
  // margin so a pill near the window edge cannot push the card off screen.
  React.useEffect(() => {
    if (!open) {
      setPos(null)
      return undefined
    }
    if (root.current === null || typeof window === 'undefined') return undefined
    const rect = root.current.getBoundingClientRect()
    const width = Math.min(440, window.innerWidth - 24)
    setPos({
      left: Math.max(12, Math.min(rect.left, window.innerWidth - 12 - width)),
      bottom: Math.max(12, window.innerHeight - rect.top + 8),
    })
    return undefined
  }, [open])

  React.useEffect(() => {
    if (!open) return undefined
    const onPointer = event => {
      const insidePill = root.current !== null && root.current.contains(event.target)
      const insidePanel = panel.current !== null && panel.current.contains(event.target)
      if (!insidePill && !insidePanel) setOpen(false)
    }
    const onKey = event => { if (event.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (!switched) return null
  const tokens = typeof usage?.tokens === 'number' ? usage.tokens : 0
  if (tokens === 0) return null
  const money = formatMoney(usage.costUsd)
  const unpriced = usage.incomplete === true || money === ''
  const cacheHit = tokens === 0 ? 0 : Math.round((usage.cacheRead ?? 0) / tokens * 100)
  const models = Array.isArray(usage.models) ? usage.models : []

  const modelName = models.length === 0 ? 'unknown'
    : models.length === 1 ? models[0].model
      : models.length + ' models'
  const providerName = models.length === 0 ? 'unknown'
    : models.length === 1 ? models[0].provider
      : models.length + ' providers'
  const segment = (value, shade, key) => {
    const countValue = Number(value ?? 0)
    if (!Number.isFinite(countValue) || countValue <= 0) return null
    return React.createElement('div', {
      key,
      style: { flexGrow: countValue, background: 'color-mix(in srgb, CanvasText ' + shade + '%, transparent)' },
    })
  }
  const bar = React.createElement('div', {
    style: {
      display: 'flex',
      height: '6px',
      margin: '0 0 12px',
      borderRadius: '999px',
      overflow: 'hidden',
      background: 'color-mix(in srgb, CanvasText 10%, transparent)',
    },
  },
  segment(usage.cacheRead, 22, 'bar-cached'),
  segment(usage.uncached, 48, 'bar-uncached'),
  segment(usage.cacheWrite, 62, 'bar-cache-write'),
  segment(usage.output, 82, 'bar-output'))

  const reading = money === '' ? 'Not priced' : '≈' + money
  const full = reading + (unpriced ? ' — partially priced: some usage has no published rate' : '')
  const pillStyle = { ...PILL_STYLE, ...(hovered || open
    ? { background: 'var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,0.12))', color: 'var(--dsw-alias-label-secondary, inherit)' }
    : {}) }

  const card = React.createElement('div', {
    ref: panel,
    role: 'dialog',
    'aria-label': 'Estimated session cost',
    'data-polish-cost-card': '',
    style: { ...PANEL_STYLE, ...(pos === null ? { left: 12, bottom: 12, visibility: 'hidden' } : pos) },
  },
  React.createElement('div', { style: PANEL_TITLE_STYLE },
    React.createElement('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '6px', minWidth: 0 } },
      React.createElement(CoinGlyph),
      'Estimated session cost'),
    React.createElement('span', { style: { fontVariantNumeric: 'tabular-nums' } }, money === '' ? 'Not priced' : money)),
  React.createElement('div', { style: PANEL_RULE_STYLE, 'aria-hidden': true }),
  bar,
  React.createElement('dl', { style: PANEL_DETAILS_STYLE },
    detailRow('Cache hit', cacheHit + '%', 'cache-hit'),
    detailRow('Uncached input', formatTokens(usage.uncached), 'uncached'),
    detailRow('Cached input', formatTokens(usage.cacheRead), 'cached'),
    (usage.cacheWrite ?? 0) > 0 ? detailRow('Cache write', formatTokens(usage.cacheWrite), 'cache-write') : null,
    detailRow('Output', formatTokens(usage.output), 'output'),
    detailRow('Model', modelName, 'model'),
    detailRow('Provider', providerName, 'provider'),
    detailRow('Requests', String(usage.requests ?? 0), 'requests')),
  unpriced
    ? React.createElement('p', { style: { margin: '10px 0 0', color: 'var(--dsw-alias-label-tertiary, inherit)' } },
      'Partially priced: some usage in this session has no published rate, so this is a lower bound.')
    : null,
  React.createElement('p', { style: { margin: '10px 0 0', color: 'var(--dsw-alias-label-tertiary, inherit)' } }, COST_FOOTNOTE))

  return React.createElement('span', { ref: root, style: PILL_ANCHOR_STYLE, 'data-composer-stat': 'polish-cost' },
    React.createElement('button', {
      type: 'button',
      className: undefined,
      'aria-haspopup': 'dialog',
      'aria-expanded': open,
      'aria-label': full,
      title: full,
      onClick: () => setOpen(!open),
      onMouseEnter: () => setHovered(true),
      onMouseLeave: () => setHovered(false),
      style: pillStyle,
    },
    React.createElement(CoinGlyph),
    React.createElement('span', { style: PILL_LABEL_STYLE }, reading),
    unpriced ? React.createElement('span', { style: { color: 'var(--dsw-alias-separator-primary, inherit)' } }, '*') : null),
    open && typeof document !== 'undefined' ? ReactDOM.createPortal(card, document.body) : null)
}

/**
 * How long to wait before trying the balance again, in milliseconds. A Shell that
 * has not finished signing in answers the first read with nothing, and a line that
 * gives up after one attempt would stay empty for the life of the page.
 */
const BALANCE_RETRY_DELAYS = [1500, 5000, 15000, 30000]

/**
 * The shell renders `sidebar.footer.action` as one flex ROW shared with every
 * other installed plugin, which turns a crowded foot into a width contest: our
 * status text once squeezed a remote-access plugin's button down to `Rem…`. A foot
 * is not a toolbar, so polish stacks it — one entry per line, each line readable,
 * and a plugin added later gets a line of its own instead of fighting for pixels.
 *
 * The row belongs to the shell, so the stack is claimed by whichever of our
 * entries is mounted and released when the last one goes; an install with both
 * ours still restores the row exactly once.
 */
const footerStack = { claims: 0, restore: undefined }

/**
 * Stack the footer row our `node` sits in, and return the release.
 *
 * The seat itself is rendered as a `display: contents` wrapper, which draws
 * nothing and lays nothing out: the row that actually holds our entry is the flex
 * container above it, so the walk skips every wrapper that paints nothing.
 *
 * @param node - our own rendered element, or null before mount.
 * @returns a release function, safe to call twice, that restores the row when the
 *   last polish entry unmounts.
 */
function claimFooterRow(node) {
  let row = node === null || node === undefined ? undefined : node.parentElement
  while (row !== undefined && row !== null && paintsNothing(row)) row = row.parentElement
  if (row === undefined || row === null || row.style === undefined) return () => {}
  if (footerStack.claims === 0) {
    const rowStyle = row.style
    const before = { direction: rowStyle.flexDirection, align: rowStyle.alignItems }
    rowStyle.flexDirection = 'column'
    rowStyle.alignItems = 'stretch'
    footerStack.restore = () => {
      rowStyle.flexDirection = before.direction
      rowStyle.alignItems = before.align
    }
  }
  footerStack.claims += 1
  let released = false
  return () => {
    if (released) return
    released = true
    footerStack.claims -= 1
    if (footerStack.claims === 0 && footerStack.restore !== undefined) {
      footerStack.restore()
      footerStack.restore = undefined
    }
  }
}

/** True for the `display: contents` seat wrappers that have no box of their own. */
function paintsNothing(node) {
  const view = node.ownerDocument === null || node.ownerDocument === undefined ? undefined : node.ownerDocument.defaultView
  if (view === undefined || view === null || typeof view.getComputedStyle !== 'function') return false
  return view.getComputedStyle(node).display === 'contents'
}

/** A footer line: full width of the stacked row, one line of text, never taller. */
const FOOT_ENTRY = {
  flex: '0 0 auto',
  minWidth: 0,
  width: '100%',
  maxWidth: '100%',
  overflow: 'hidden',
}

/** The run of text that still gives way if the sidebar itself is narrower than the label. */
const FOOT_LABEL = {
  flex: '0 1 auto',
  minWidth: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
}

/**
 * The account row's metrics, copied from `ui-settings-account`'s trigger: a
 * 44 px row, a 24 px picture and a 14 px label. Our identity row is read directly
 * above the DeepSeek row, so it has to be the same size, weight and font as that
 * row or the foot reads as two unrelated things.
 */
const IDENTITY_ROW = {
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  boxSizing: 'border-box',
  width: '100%',
  height: '44px',
  padding: '6px',
  border: 'none',
  borderRadius: 'var(--dsw-radius-md, 8px)',
  background: 'transparent',
  color: 'var(--dsw-alias-label-primary, #1f2328)',
  font: 'inherit',
  fontSize: '14px',
  lineHeight: '20px',
  textAlign: 'left',
  cursor: 'pointer',
}

/** The 24 px round picture the account row wears. */
const IDENTITY_AVATAR = {
  flex: 'none',
  width: '24px',
  height: '24px',
  borderRadius: '50%',
  objectFit: 'cover',
  display: 'block',
}

/** What stands in for the picture: the login's initial, on the shell's skeleton surface. */
const IDENTITY_AVATAR_FALLBACK = {
  ...IDENTITY_AVATAR,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  background: 'var(--dsw-alias-bg-skeleton, rgba(0,0,0,0.06))',
  color: 'var(--dsw-alias-label-tertiary, #7a7f85)',
  fontSize: '11px',
  fontWeight: '600',
  lineHeight: '1',
}

/** The name that follows the picture, truncated like the account row's own label. */
const IDENTITY_LABEL = {
  flex: '1 1 auto',
  minWidth: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
}


/**
 * The DeepSeek account row, as the Shell renders it.
 *
 * `settings.launcher` is a single seat already occupied by the account menu, so
 * there is no slot to put the amount in. The row itself is reachable without a
 * CSS-module class: the settings seat wrapper is the Shell's own `data-slot`
 * attribute, and its first element child is that row.
 *
 * @returns the row element, or null when the Shell has not rendered it.
 */
function accountRow() {
  if (typeof document === 'undefined') return null
  const seat = document.querySelector('[data-slot="sidebar.settings"]')
  const row = seat === null ? null : seat.firstElementChild
  return row instanceof HTMLElement ? row : null
}

/**
 * The remaining balance, beside the account it belongs to.
 *
 * It renders nothing when the switch is off, the Host exposes no wallet, the read
 * was refused, or the account row cannot be found — an empty pill is better than a
 * number the Host did not give us, and a missing row must not fall back to a second
 * copy in the foot. The pill is portalled into the row and re-attached if React
 * re-renders it away; when the sidebar is collapsed the row is too narrow to hold
 * it, so it stays out of the way.
 *
 * @param props - our lazy `configForms` and the balance reader.
 * @returns the portalled pill, or null.
 */
function BalancePill(props) {
  const enabled = useSwitch(props.configForms, 'accountBalance', true)
  const [wallet, setWallet] = React.useState(undefined)
  const [host, setHost] = React.useState(null)
  const read = props.loadBalance
  React.useEffect(() => {
    if (!enabled || typeof read !== 'function') return undefined
    let live = true
    let attempt = 0
    let timer
    const look = () => {
      Promise.resolve()
        .then(() => read())
        .then(view => {
          if (!live) return
          const next = walletOf(view)
          if (next !== undefined) {
            setWallet(next)
            return
          }
          if (attempt < BALANCE_RETRY_DELAYS.length) {
            timer = setTimeout(look, BALANCE_RETRY_DELAYS[attempt])
            attempt += 1
          }
        }, () => {
          if (!live) return
          if (attempt < BALANCE_RETRY_DELAYS.length) {
            timer = setTimeout(look, BALANCE_RETRY_DELAYS[attempt])
            attempt += 1
          }
        })
    }
    look()
    // A window that was hidden through sign-in comes back with an answer the
    // first attempt could not have had; retry from the start when it regains focus.
    const onFocus = () => {
      attempt = 0
      clearTimeout(timer)
      look()
    }
    if (typeof window !== 'undefined') window.addEventListener('focus', onFocus)
    return () => {
      live = false
      clearTimeout(timer)
      if (typeof window !== 'undefined') window.removeEventListener('focus', onFocus)
    }
  }, [enabled, read])
  React.useEffect(() => {
    if (!enabled || typeof document === 'undefined') {
      setHost(null)
      return undefined
    }
    const slot = document.createElement('span')
    slot.setAttribute('data-polish-balance-slot', '')
    slot.style.cssText = 'display:flex;align-items:center;flex:none;margin-left:4px'
    let frame = 0
    const settle = () => {
      frame = 0
      const row = accountRow()
      // 160px is the narrowest wide row that can hold the account name and an
      // amount; the 36px rail is deliberately excluded.
      if (row === null || row.getBoundingClientRect().width < 160) {
        if (slot.parentElement !== null) slot.remove()
        setHost(current => (current === null ? current : null))
        return
      }
      if (slot.parentElement !== row) {
        row.appendChild(slot)
        setHost(slot)
      }
    }
    const schedule = () => {
      if (frame !== 0) return
      frame = typeof window === 'undefined' ? 0 : window.requestAnimationFrame(settle)
      if (frame === 0) settle()
    }
    settle()
    // The settings area is the only subtree that can replace the row; body-level
    // child changes catch a whole sidebar remount without watching every chat token.
    const area = document.querySelector('[data-slot="sidebar.settings"]')?.parentElement ?? document.body
    const observer = new MutationObserver(schedule)
    observer.observe(area, { childList: true, subtree: true })
    observer.observe(document.body, { childList: true })
    window.addEventListener('resize', schedule)
    return () => {
      if (frame !== 0) window.cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('resize', schedule)
      slot.remove()
      setHost(null)
    }
  }, [enabled])
  if (!enabled || host === null || wallet === undefined) return null
  const money = formatBalance(wallet)
  return ReactDOM.createPortal(
    React.createElement('span', {
      title: 'DeepSeek API balance',
      'aria-label': money + ' of DeepSeek API credit remaining',
      'data-polish-balance': 'ready',
      style: {
        display: 'inline-flex',
        alignItems: 'center',
        flex: 'none',
        padding: '2px 6px',
        borderRadius: 'var(--dsw-radius-sm, 6px)',
        color: 'var(--dsw-alias-label-tertiary, #7a7f85)',
        fontSize: '12px',
        lineHeight: '18px',
        whiteSpace: 'nowrap',
        fontVariantNumeric: 'tabular-nums',
      },
    }, money),
    host)
}

/**
 * The workspace a Session belongs to.
 *
 * Occupants of `sidebar.workspaces.session.menu.item` address their data by
 * Session id and must not bind or retain the Session, so the workspace is read
 * from the Workspace snapshot at render time and never memoized.
 *
 * @param workspaces - the Shell's Workspace service, when it is loaded.
 * @param sessionId - the row's Session.
 * @returns the owning workspace, or undefined when it cannot be resolved.
 */
function workspaceOf(workspaces, sessionId) {
  if (workspaces === undefined || workspaces === null || sessionId === undefined) return undefined
  let items
  try {
    items = workspaces.list.getSnapshot().items
  } catch {
    return undefined
  }
  if (!Array.isArray(items)) return undefined
  return items.find(item => Array.isArray(item.sessionIds)
    && item.sessionIds.indexOf(sessionId) !== -1
    && typeof item.path === 'string'
    && item.path !== '')
}

/**
 * "Open workspace folder": one row in a Session's "…" menu.
 *
 * It renders nothing when the switch is off or the Session has no workspace the
 * Host could open, because a menu row that cannot act is worse than no row.
 *
 * @param props - the row's Session id, our lazy `configForms`/`workspaces`, the
 *   opener, and the slot's injected `useMenuOpenState` hook.
 * @returns the menu row, or null.
 */
function OpenFolderMenuItem(props) {
  const enabled = useSwitch(props.configForms, 'openWorkspaceFolder', true)
  // Hooks run unconditionally; the row simply renders nothing when it cannot act.
  const menu = typeof props.useMenuOpenState === 'function' ? props.useMenuOpenState() : undefined
  const closeMenu = Array.isArray(menu) && typeof menu[1] === 'function' ? menu[1] : undefined
  const workspace = enabled ? workspaceOf(props.workspaces, props.sessionId) : undefined
  if (!enabled || workspace === undefined) return null
  const label = 'Open workspace folder'
  const onSelect = () => {
    if (closeMenu !== undefined) closeMenu(false)
    const open = props.openFolder
    if (typeof open !== 'function') return
    void Promise.resolve()
      .then(() => open(workspace))
      .catch(error => {
        // A menu row that silently does nothing is unfixable in the field, so the
        // failure is reported instead of dropped. This is the only diagnostic the
        // bundle writes.
        if (typeof console !== 'undefined' && typeof console.warn === 'function') {
          console.warn('[aryacode-polish] open workspace folder failed:', error && error.message ? error.message : error)
        }
      })
  }
  if (primitives !== undefined && typeof primitives.MenuItemButton === 'function') {
    const icon = typeof primitives.IconFolderOpenRegular === 'function'
      ? React.createElement(primitives.IconFolderOpenRegular)
      : undefined
    return React.createElement(primitives.MenuItemButton, { icon, onSelect }, label)
  }
  return React.createElement('button', { type: 'button', role: 'menuitem', onClick: onSelect }, label)
}

/** The Host route the GitHub halves talk over. Document-relative, like every app route. */
const GITHUB_ROUTE = 'api/polish.github'

/**
 * Whether the GitHub panel is open. One store for the whole bundle: the footer
 * row opens it, and the overlay panel is the only reader.
 */
const githubStore = (() => {
  let open = false
  // Set when the dialog was opened from the add-workspace flow: the flow owns
  // workspace creation through `onPicked`, so a clone hands it the path rather
  // than calling the Workspace service itself.
  let picker
  const listeners = new Set()
  const publish = () => { for (const listener of listeners) listener() }
  return {
    isOpen: () => open,
    subscribe(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    set(next) {
      if (open === next) return
      open = next
      if (!next) picker = undefined
      publish()
    },
    /** Open the dialog, optionally on behalf of the add-workspace flow. */
    open(onPicked) {
      picker = onPicked
      if (open) return
      open = true
      publish()
    },
    /** Take the flow's `onPicked` once, so a second clone cannot reuse it. */
    takePicker() {
      const current = picker
      picker = undefined
      return current
    },
  }
})()

/**
 * The last GitHub status anyone read, shared by the dialog and the footer line.
 *
 * The footer used to re-read only on window focus, so signing out in the dialog
 * left `GitHub · KonnectSuite` on screen while the CLI was already signed out (or
 * signed in as another account). One store, written by every read, keeps them equal.
 */
const githubStatusStore = (() => {
  let value
  const listeners = new Set()
  return {
    get: () => value,
    subscribe(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    set(next) {
      value = next
      for (const listener of listeners) listener()
    },
  }
})()

/**
 * Which GitHub account this window browses and clones as.
 *
 * Empty means "the CLI's active one", so a machine with a single account behaves
 * exactly as it did before accounts existed. The choice is remembered in this
 * window's own storage — it is a preference of the picker, not of the Host, and
 * the CLI stays the only thing that holds an account or a token. A login that has
 * since been signed out simply stops matching the roster, and the panel falls
 * back to the active account rather than failing.
 */
const githubAccountStore = (() => {
  const KEY = 'aryacode-polish:github-account.v1'
  let value = ''
  try {
    const stored = window.localStorage.getItem(KEY)
    if (typeof stored === 'string') value = stored
  } catch {
    // A storage-less webview still gets a working session; it just forgets the pick.
  }
  const listeners = new Set()
  return {
    get: () => value,
    subscribe(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    set(next) {
      const clean = typeof next === 'string' ? next : ''
      if (clean === value) return
      value = clean
      try {
        if (value === '') window.localStorage.removeItem(KEY)
        else window.localStorage.setItem(KEY, value)
      } catch {
        // The session keeps it even when storage refuses.
      }
      for (const listener of listeners) listener()
    },
  }
})()

/**
 * Post one action to the GitHub route.
 * @param action - `status`, `repos`, `clone`, `accounts`, `setActive` or a flow verb.
 * @param extra - fields the action needs.
 * @returns the route's `value`, or throws with its own message.
 */
async function githubCall(action, extra) {
  const body = { action, ...(extra ?? {}) }
  // The picked account rides along on every action, so the session read, the
  // repository list, the picture and the clone all speak for the same account.
  // An action that names one itself keeps that name, and the Host refuses a
  // login that is not a single path segment, so nothing here can escape a folder.
  const picked = githubAccountStore.get()
  if (picked !== '' && body.account === undefined) body.account = picked
  const response = await fetch(GITHUB_ROUTE, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
  const payload = await response.json().catch(() => undefined)
  if (payload === undefined || typeof payload !== 'object') {
    throw new Error(`the Host answered ${String(response.status)}`)
  }
  if (payload.ok !== true) throw new Error(payload.error || 'GitHub request failed')
  return payload.value
}

/** The Host route the folder browser talks over. Document-relative, like every app route. */
const FOLDERS_ROUTE = 'api/polish.folders'

/**
 * Post one action to the folder route.
 * @param body - `{ action: 'roots' }` or `{ action: 'ls', path }`.
 * @returns the route's listing, or throws with its own message.
 */
async function foldersCall(body) {
  const response = await fetch(FOLDERS_ROUTE, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
  const payload = await response.json().catch(() => undefined)
  if (payload === undefined || typeof payload !== 'object') {
    throw new Error(`the Host answered ${String(response.status)}`)
  }
  if (payload.error !== undefined) throw new Error(String(payload.error))
  return payload
}

/** Modal backdrop and panel skin, matching the Shell's own dialogs. */
const GITHUB_BACKDROP_STYLE = {
  position: 'fixed',
  inset: 0,
  zIndex: 1200,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  background: 'rgba(16, 18, 22, 0.32)',
}

const GITHUB_CARD_STYLE = {
  ...PANEL_STYLE,
  position: 'static',
  width: 'min(560px, calc(100vw - 32px))',
  maxHeight: 'min(560px, calc(100vh - 64px))',
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden',
}

const GITHUB_LIST_STYLE = {
  marginTop: '10px',
  overflowY: 'auto',
  borderTop: '0.5px solid var(--dsw-alias-border-l2, rgba(0,0,0,0.12))',
}

/**
 * The account strip: one chip per account the CLI holds, then what the picker can
 * do about them. It is deliberately compact — the card already carries a session
 * line, a notice, a search field and a list, and the strip must read as a choice,
 * not as a second dialog.
 */
const GITHUB_ACCOUNTS_STYLE = {
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: '6px',
  marginTop: '10px',
}

/** One account chip. A plain button, so it takes the Shell's font and colours. */
const GITHUB_ACCOUNT_STYLE = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
  padding: '3px 9px',
  border: '0.5px solid var(--dsw-alias-border-l2, rgba(0,0,0,0.12))',
  borderRadius: '999px',
  background: 'transparent',
  color: 'inherit',
  font: 'inherit',
  fontSize: '12px',
  lineHeight: '18px',
  cursor: 'pointer',
}

/** The chip this window is working as, drawn with a fill rather than a new colour. */
const GITHUB_ACCOUNT_ON_STYLE = {
  background: 'var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,0.06))',
  borderColor: 'var(--dsw-alias-border-l2, rgba(0,0,0,0.24))',
}

/** The quiet mark naming which account the terminal would use right now. */
const GITHUB_ACCOUNT_TAG_STYLE = {
  opacity: 0.6,
  fontSize: '11px',
}

/** A secondary button in the sign-in block, sized like the harness's own. */
const GITHUB_BUTTON_STYLE = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '4px 10px',
  border: '0.5px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, 0.16))',
  borderRadius: 'var(--dsw-radius-sm, 6px)',
  background: 'transparent',
  color: 'inherit',
  font: 'inherit',
  cursor: 'pointer',
}

const GITHUB_ROW_STYLE = {
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  width: '100%',
  padding: '8px 4px',
  border: 'none',
  background: 'transparent',
  color: 'inherit',
  font: 'inherit',
  textAlign: 'left',
  cursor: 'pointer',
  borderBottom: '0.5px solid var(--dsw-alias-border-l2, rgba(0,0,0,0.08))',
}

const GITHUB_INPUT_STYLE = {  width: '100%',
  boxSizing: 'border-box',
  padding: '6px 8px',
  font: 'inherit',
  color: 'inherit',
  background: 'transparent',
  border: '0.5px solid var(--dsw-alias-border-l2, rgba(0,0,0,0.2))',
  borderRadius: 'var(--dsw-radius-sm, 6px)',
}

/**
 * The add-a-workspace-from-GitHub dialog.
 *
 * Sign-in is the GitHub CLI's own session: the Host asks `gh` for the token it
 * already holds, so this dialog never collects a credential. A clone becomes a
 * workspace through the Workspace Remote, which is the same call the "+" menu
 * makes after its folder picker returns a path.
 *
 * @param props - our lazy `configForms` and the `createWorkspace` opener.
 * @returns the dialog, or null while it is closed or switched off.
 */
function GitHubPanel(props) {
  const open = React.useSyncExternalStore(githubStore.subscribe, githubStore.isOpen)
  const enabled = useSwitch(props.configForms, 'githubWorkspace', true)
  const [phase, setPhase] = React.useState('idle')
  const [account, setAccount] = React.useState(undefined)
  const [repos, setRepos] = React.useState([])
  const [query, setQuery] = React.useState('')
  const [error, setError] = React.useState('')
  const [busy, setBusy] = React.useState('')
  const [signIn, setSignIn] = React.useState({ state: 'idle', code: '', url: '', reason: '' })
  const [install, setInstall] = React.useState({ state: 'idle', reason: '' })
  const [confirmOut, setConfirmOut] = React.useState(false)
  const [confirmAll, setConfirmAll] = React.useState(false)
  const [notice, setNotice] = React.useState('')
  const [copied, setCopied] = React.useState(false)
  // Which account this window works as, shared with the footer line exactly the way
  // the session is shared. Empty means whichever one the GitHub CLI has active.
  const stored = React.useSyncExternalStore(githubAccountStore.subscribe, githubAccountStore.get)

  /** Put the one-time code on the clipboard, so it can be pasted in the browser. */
  const copyCode = () => {
    const clipboard = typeof navigator === 'undefined' ? undefined : navigator.clipboard
    if (clipboard === undefined || typeof clipboard.writeText !== 'function') return
    Promise.resolve(clipboard.writeText(signIn.code))
      .then(() => {
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      })
      .catch(() => setCopied(false))
  }

  /** Re-read the session, and the repository list when it is signed in. */
  const refresh = () => Promise.resolve()
    .then(() => githubCall('status'))
    .then(status => {
      setAccount(status)
      githubStatusStore.set(status)
      if (status.signedIn !== true) return undefined
      return githubCall('repos').then(list => setRepos(Array.isArray(list.repos) ? list.repos : []))
    })

  React.useEffect(() => {
    if (!open || !enabled) return undefined
    let live = true
    setPhase('loading')
    setError('')
    setBusy('')
    setQuery('')
    setConfirmOut(false)
    setSignIn({ state: 'idle', code: '', url: '', reason: '' })
    setInstall({ state: 'idle', reason: '' })
    refresh()
      .then(() => { if (live) setPhase('ready') })
      .catch(reason => {
        if (!live) return
        setError(reason instanceof Error ? reason.message : String(reason))
        setPhase('ready')
      })
    return () => { live = false }
  }, [open, enabled])

  // The device flow is a long poll: ask the Host what the CLI child reports.
  // `starting` has to be polled too — the Host answers `starting` the moment the
  // child is spawned and only reports the code a tick later, so polling on
  // `pending` alone left the dialog asking for a code that had already arrived.
  React.useEffect(() => {
    if (!open || (signIn.state !== 'pending' && signIn.state !== 'starting')) return undefined
    const timer = setInterval(() => {
      Promise.resolve()
        .then(() => githubCall('loginStatus'))
        .then(answer => {
          setSignIn({ state: answer.state, code: answer.code ?? '', url: answer.url ?? '', reason: answer.reason ?? '' })
          if (answer.state === 'succeeded') {
            setPhase('loading')
            return refresh().then(() => setPhase('ready'))
          }
          if (answer.state === 'failed' || answer.state === 'cancelled') setError(answer.reason ?? 'Sign-in did not finish.')
          return undefined
        })
        .catch(reason => setError(reason instanceof Error ? reason.message : String(reason)))
    }, 2000)
    return () => clearInterval(timer)
  }, [open, signIn.state])

  // The winget install is the same long poll: ask the Host what the child reports.
  React.useEffect(() => {
    if (!open || (install.state !== 'pending' && install.state !== 'starting')) return undefined
    const timer = setInterval(() => {
      Promise.resolve()
        .then(() => githubCall('installStatus'))
        .then(answer => {
          setInstall({ state: answer.state ?? 'idle', reason: answer.reason ?? '' })
          if (answer.state === 'succeeded') {
            setPhase('loading')
            return refresh().then(() => setPhase('ready'))
          }
          if (answer.state === 'failed' || answer.state === 'cancelled') setError(answer.reason ?? 'Install did not finish.')
          return undefined
        })
        .catch(reason => setError(reason instanceof Error ? reason.message : String(reason)))
    }, 2000)
    return () => clearInterval(timer)
  }, [open, install.state])

  React.useEffect(() => {
    if (!open) return undefined
    const onKey = event => { if (event.key === 'Escape') githubStore.set(false) }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  if (!open || !enabled) return null

  const signedIn = account !== undefined && account.signedIn === true
  // A missing CLI is its own state: the dialog offers Install instead of Sign in.
  const installed = account === undefined || account.installed !== false
  const needle = query.trim().toLowerCase()
  const visible = needle === ''
    ? repos
    : repos.filter(repo => `${repo.fullName} ${repo.description}`.toLowerCase().includes(needle))
  const root = account !== undefined && typeof account.root === 'string' ? account.root : ''

  // The accounts the CLI holds, and the pick that survives them. An account signed
  // out of the CLI after it was picked is not an error: the picker follows the
  // active account rather than failing on a login no one can get a token for.
  const roster = Array.isArray(account?.accountList) ? account.accountList : []
  const cliActive = typeof account?.active === 'string' ? account.active : ''
  const picked = roster.some(entry => entry.login === stored) ? stored : ''

  const clone = repo => {
    if (busy !== '') return
    setBusy(repo.fullName)
    setError('')
    Promise.resolve()
      .then(() => githubCall('clone', { owner: repo.owner, name: repo.name }))
      // The add-workspace flow owns creation when it opened this dialog; a
      // dialog opened from the footer creates the workspace itself.
      .then(result => {
        const onPicked = githubStore.takePicker()
        const land = onPicked === undefined
          ? Promise.resolve(props.createWorkspace(result.path))
          : Promise.resolve(onPicked(result.path))
        return land.then(() => result)
      })
      .then(result => {
        setBusy('')
        githubStore.set(false)
        if (typeof console !== 'undefined' && typeof console.info === 'function') {
          // The identity is named because it is the one thing about a new checkout a
          // folder cannot show: which account a commit inside it signs as.
          const written = result.identity === undefined
            ? ''
            : ` as ${Object.values(result.identity).join(' + ')}`
          console.info('[aryacode-polish] workspace ready:', `${result.path}${written}`)
        }
      })
      .catch(reason => {
        setBusy('')
        setError(reason instanceof Error ? reason.message : String(reason))
      })
  }

  /**
   * Start the CLI's device flow. The Host runs it, so this dialog only renders
   * the code the CLI printed and the page it wants opened.
   */
  const beginSignIn = () => {
    setError('')
    setSignIn({ state: 'starting', code: '', url: '', reason: '' })
    Promise.resolve()
      .then(() => githubCall('login'))
      .then(answer => setSignIn({
        state: answer.state ?? 'failed',
        code: answer.code ?? '',
        url: answer.url ?? '',
        reason: answer.reason ?? '',
      }))
      .catch(reason => {
        setSignIn({ state: 'failed', code: '', url: '', reason: '' })
        setError(reason instanceof Error ? reason.message : String(reason))
      })
  }

  const cancelSignIn = () => {
    Promise.resolve()
      .then(() => githubCall('loginCancel'))
      .then(() => setSignIn({ state: 'idle', code: '', url: '', reason: '' }))
      .catch(() => setSignIn({ state: 'idle', code: '', url: '', reason: '' }))
  }

  /**
   * Ask the Host to install the GitHub CLI through winget. The child belongs to
   * the Host; this dialog only renders its state, exactly like the device flow.
   */
  const beginInstall = () => {
    setError('')
    setInstall({ state: 'starting', reason: '' })
    Promise.resolve()
      .then(() => githubCall('install'))
      .then(answer => setInstall({ state: answer.state ?? 'failed', reason: answer.reason ?? '' }))
      .catch(reason => {
        setInstall({ state: 'failed', reason: '' })
        setError(reason instanceof Error ? reason.message : String(reason))
      })
  }

  const cancelInstallRun = () => {
    Promise.resolve()
      .then(() => githubCall('installCancel'))
      .then(() => setInstall({ state: 'idle', reason: '' }))
      .catch(() => setInstall({ state: 'idle', reason: '' }))
  }

  /** Sign the CLI out, which is what every read in this feature depends on. */
  const signOutNow = () => {
    setConfirmOut(false)
    setBusy('sign-out')
    setError('')
    setNotice('')
    Promise.resolve()
      .then(() => githubCall('logout'))
      .then(answer => {
        const remaining = typeof answer.remaining === 'string' ? answer.remaining : ''
        setAccount(undefined)
        setRepos([])
        setSignIn({ state: 'idle', code: '', url: '', reason: '' })
        setNotice(remaining === ''
          ? `Signed out of ${String(answer.login)}.`
          : `Signed out of ${String(answer.login)}. The GitHub CLI is now signed in as ${remaining}.`)
        return refresh()
      })
      .catch(reason => setError(reason instanceof Error ? reason.message : String(reason)))
      .then(() => setBusy(''))
  }

  /** Sign every account in the CLI's keyring out, so no silent fallback is left. */
  const signOutAllNow = () => {
    setConfirmAll(false)
    setBusy('sign-out-all')
    setError('')
    setNotice('')
    Promise.resolve()
      .then(() => githubCall('logoutAll'))
      .then(answer => {
        const logins = Array.isArray(answer.logins) ? answer.logins.map(String) : []
        setAccount(undefined)
        setRepos([])
        setSignIn({ state: 'idle', code: '', url: '', reason: '' })
        setNotice(logins.length === 0
          ? 'No GitHub account was signed in.'
          : `Signed out of ${logins.join(', ')}.`)
        return refresh()
      })
      .catch(reason => setError(reason instanceof Error ? reason.message : String(reason)))
      .then(() => setBusy(''))
  }

  /**
   * Work as another account: browse as it, clone with its token, and preview the
   * folder that belongs to it. Clicking the chip this window already works as hands
   * the choice back to the CLI, which is the state a one-account machine has always
   * been in.
   *
   * Picking changes nothing outside this dialog. Making an account active
   * machine-wide is the separate button below, because that is a change to a
   * terminal this plugin does not own.
   */
  const chooseAccount = login => {
    const next = stored === login ? '' : login
    githubAccountStore.set(next)
    setRepos([])
    setError('')
    setNotice(next === ''
      ? 'Following whichever account the GitHub CLI has active.'
      : `Browsing and cloning as ${next}, into its own folder. A terminal keeps using ${cliActive === '' ? 'the account the CLI has active' : cliActive} until you make this one active.`)
    setPhase('loading')
    refresh()
      .then(() => setPhase('ready'))
      .catch(reason => {
        setError(reason instanceof Error ? reason.message : String(reason))
        setPhase('ready')
      })
  }

  /**
   * Hand the pick to the CLI, so a terminal opened in that folder commits as the
   * same account. Machine-wide on purpose, which is why it is a button asked for
   * by name and never something picking a chip does by itself.
   */
  const makeActiveNow = login => {
    if (busy !== '') return
    setBusy('set-active')
    setError('')
    Promise.resolve()
      .then(() => githubCall('setActive', { account: login }))
      .then(() => {
        setNotice(`${login} is now the account the GitHub CLI uses, so a terminal clone uses it too.`)
        return refresh()
      })
      .catch(reason => setError(reason instanceof Error ? reason.message : String(reason)))
      .then(() => setBusy(''))
  }

  const rows = visible.slice(0, 200).map(repo => React.createElement('button', {
    key: repo.fullName,
    type: 'button',
    style: GITHUB_ROW_STYLE,
    disabled: busy !== '',
    onClick: () => clone(repo),
    title: repo.description === '' ? repo.fullName : `${repo.fullName} — ${repo.description}`,
    'data-polish-github-row': repo.fullName,
  },
  React.createElement('span', { style: { flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
    repo.fullName,
    repo.isPrivate ? React.createElement('span', { style: { marginLeft: '6px', opacity: 0.6 } }, 'private') : null,
    repo.isFork ? React.createElement('span', { style: { marginLeft: '6px', opacity: 0.6 } }, 'fork') : null),
  repo.cloned === true
    ? React.createElement('span', { style: { opacity: 0.6 } }, 'cloned')
    : null,
  busy === repo.fullName ? React.createElement('span', { style: { opacity: 0.7 } }, 'cloning…') : null))

  return ReactDOM.createPortal(
    React.createElement('div', {
      style: GITHUB_BACKDROP_STYLE,
      'data-polish-github': 'dialog',
      onPointerDown: event => { if (event.target === event.currentTarget) githubStore.set(false) },
    },
    React.createElement('div', { style: GITHUB_CARD_STYLE, role: 'dialog', 'aria-label': 'Add a workspace from GitHub' },
      React.createElement('div', { style: { ...PANEL_TITLE_STYLE, marginBottom: '4px' } },
        React.createElement('span', null, 'Add a workspace from GitHub'),
        React.createElement('span', { style: { display: 'flex', alignItems: 'center', gap: '10px' } },
          signedIn && (Array.isArray(account?.accounts) ? account.accounts.length : 0) > 1
            ? React.createElement('button', {
              type: 'button',
              'data-polish-github': 'signoutall',
              disabled: busy === 'sign-out-all',
              onClick: () => { if (confirmAll) signOutAllNow(); else setConfirmAll(true) },
              title: 'Sign every GitHub account in the CLI out of this machine',
              style: { border: 'none', background: 'transparent', color: 'inherit', font: 'inherit', cursor: 'pointer', opacity: 0.7, padding: 0 },
            }, busy === 'sign-out-all' ? 'Signing out…' : confirmAll ? 'Sign out all now?' : 'Sign out all')
            : null,
          signedIn
            ? React.createElement('button', {
              type: 'button',
              'data-polish-github': 'signout',
              disabled: busy === 'sign-out',
              onClick: () => { if (confirmOut) signOutNow(); else setConfirmOut(true) },
              title: 'Sign the GitHub CLI out of this machine',
              style: { border: 'none', background: 'transparent', color: 'inherit', font: 'inherit', cursor: 'pointer', opacity: 0.7, padding: 0 },
            }, busy === 'sign-out' ? 'Signing out…' : confirmOut ? 'Sign out now?' : 'Sign out')
            : null,
          React.createElement('button', {
            type: 'button',
            onClick: () => githubStore.set(false),
            style: { border: 'none', background: 'transparent', color: 'inherit', font: 'inherit', cursor: 'pointer', opacity: 0.7 },
            'aria-label': 'Close',
          }, '×'))),
      React.createElement('div', { style: { opacity: 0.75, minHeight: '18px' } },
        phase === 'loading' && !signedIn ? 'Checking the GitHub CLI session…' : null,
        signedIn ? `Signed in as ${String(account.login)} · cloning into ${root}` : null,
        !signedIn && phase !== 'loading'
          ? installed === false
            ? 'The GitHub CLI is not installed on this machine. Install it below, sign in, then clone from here. No token is ever typed here or stored by this plugin.'
            : 'GitHub is not signed in on this machine. The sign-in below is the GitHub CLI device flow, so no token is ever typed here or stored by this plugin.'
          : null),
      notice === ''
        ? null
        : React.createElement('div', {
          'data-polish-github': 'notice',
          style: { marginTop: '6px', opacity: 0.85 },
        }, notice),
      // The account strip. It answers from the CLI roster rather than from a token,
      // so it is there even while the machine is signed out — which is how a second
      // account gets found before anyone has a token for it.
      roster.length === 0
        ? null
        : React.createElement('div', {
          style: GITHUB_ACCOUNTS_STYLE,
          'data-polish-github-accounts': String(roster.length),
        },
        ...roster.map(entry => {
          // With no pick in force the chip that lights is the one the CLI would use,
          // because that is the account this window is actually working as.
          const working = picked === '' ? entry.active === true : picked === entry.login
          return React.createElement('button', {
            key: entry.login,
            type: 'button',
            'data-polish-github-account': entry.login,
            'aria-pressed': String(working),
            disabled: busy !== '',
            onClick: () => chooseAccount(entry.login),
            title: picked === entry.login
              ? `Working as ${entry.login}. Click it again to follow whichever account the GitHub CLI has active.`
              : `Browse and clone as ${entry.login}, into that account's own folder under the AryaCode root.`,
            style: { ...GITHUB_ACCOUNT_STYLE, ...(working ? GITHUB_ACCOUNT_ON_STYLE : null) },
          },
          entry.login,
          entry.active === true
            ? React.createElement('span', { style: GITHUB_ACCOUNT_TAG_STYLE, 'data-polish-github-active': entry.login }, 'CLI active')
            : null)
        }),
        picked === ''
          ? null
          : React.createElement('button', {
            type: 'button',
            'data-polish-github': 'follow-cli',
            disabled: busy !== '',
            onClick: () => chooseAccount(stored),
            title: 'Stop choosing here and follow whichever account the GitHub CLI has active.',
            style: { ...GITHUB_ACCOUNT_STYLE, opacity: 0.75 },
          }, 'Follow the CLI'),
        React.createElement('button', {
          type: 'button',
          'data-polish-github': 'add-account',
          disabled: busy !== '' || signIn.state === 'pending' || signIn.state === 'starting',
          onClick: beginSignIn,
          title: 'The GitHub CLI device flow adds another account to this machine without signing the first one out.',
          style: { ...GITHUB_ACCOUNT_STYLE, opacity: 0.75 },
        }, 'Add another account…'),
        picked !== '' && picked !== cliActive
          ? React.createElement('button', {
            type: 'button',
            'data-polish-github': 'make-active',
            disabled: busy !== '',
            onClick: () => makeActiveNow(picked),
            title: `Make ${picked} the account the GitHub CLI uses everywhere, including a terminal.`,
            style: { ...GITHUB_ACCOUNT_STYLE, opacity: 0.75 },
          }, busy === 'set-active' ? 'Switching…' : 'Make active in the CLI')
          : null),
      // A second sign-in that fails while the first account still works has nowhere
      // else to say so: the signed-out block that carries that reason is not rendered.
      signedIn && signIn.state === 'failed' && signIn.reason !== ''
        ? React.createElement('div', {
          'data-polish-github': 'add-account-failed',
          style: { marginTop: '8px', color: 'var(--dsw-alias-label-error, #b42318)' },
        }, signIn.reason)
        : null,
      signedIn
        ? React.createElement('input', {
          style: { ...GITHUB_INPUT_STYLE, marginTop: '10px' },
          value: query,
          placeholder: 'Search your repositories',
          'aria-label': 'Search your repositories',
          autoFocus: true,
          onChange: event => setQuery(event.target.value),
        })
        : null,
      error !== ''
        ? React.createElement('div', { style: { marginTop: '10px', color: 'var(--dsw-alias-label-error, #b42318)' } }, error)
        : null,
      // A second account is added through the same device flow while the first one
      // is still signed in, so the code block has to render for a signed-in machine
      // as well: "Add another account…" starts a flow, and a flow with no code shown
      // is a dead end. Everything else in here belongs to a signed-out machine.
      signIn.state === 'pending' || signIn.state === 'starting'
        || (!signedIn && phase !== 'loading')
        ? React.createElement('div', { style: { marginTop: '12px' } },
          signIn.state === 'pending' || signIn.state === 'starting'
            ? React.createElement('div', null,
              React.createElement('div', { style: { marginBottom: '8px' } },
                signIn.state === 'starting' ? 'Asking the GitHub CLI for a code…' : 'Approve this one-time code in your browser:'),
              signIn.code === ''
                ? null
                : React.createElement('div', {
                  'data-polish-github': 'code',
                  style: {
                    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
                    fontSize: '18px',
                    letterSpacing: '2px',
                    padding: '8px 10px',
                    borderRadius: 'var(--dsw-radius-sm, 6px)',
                    border: '0.5px solid var(--dsw-alias-border-l2, rgba(0,0,0,0.12))',
                  },
                }, signIn.code),
              React.createElement('div', { style: { display: 'flex', gap: '8px', marginTop: '10px', flexWrap: 'wrap' } },
                React.createElement('button', { type: 'button', onClick: copyCode, style: GITHUB_BUTTON_STYLE, 'data-polish-github': 'copy' },
                  copied ? 'Copied' : 'Copy code'),
                React.createElement('a', {
                  href: signIn.url === '' ? 'https://github.com/login/device' : signIn.url,
                  target: '_blank',
                  rel: 'noreferrer',
                  style: { ...GITHUB_BUTTON_STYLE, textDecoration: 'none', display: 'inline-flex', alignItems: 'center' },
                }, 'Open the device page'),
                React.createElement('button', { type: 'button', onClick: cancelSignIn, style: GITHUB_BUTTON_STYLE, 'data-polish-github': 'cancel' }, 'Cancel')))
            : installed === false
              ? React.createElement('div', null,
                install.state === 'pending' || install.state === 'starting'
                  ? React.createElement('div', null,
                    React.createElement('div', { style: { marginBottom: '8px' } }, 'Installing the GitHub CLI with the Windows Package Manager…'),
                    React.createElement('div', { style: { display: 'flex', gap: '8px', marginTop: '2px' } },
                      React.createElement('button', { type: 'button', onClick: cancelInstallRun, style: GITHUB_BUTTON_STYLE, 'data-polish-github': 'installcancel' }, 'Cancel')))
                  : React.createElement('div', null,
                    React.createElement('button', {
                      type: 'button',
                      onClick: beginInstall,
                      'data-polish-github': 'install',
                      style: GITHUB_BUTTON_STYLE,
                    }, 'Install the GitHub CLI'),
                    install.state === 'failed' && install.reason !== ''
                      ? React.createElement('div', { style: { marginTop: '8px', color: 'var(--dsw-alias-label-error, #b42318)' } }, install.reason)
                      : null))
              : React.createElement('div', null,
              React.createElement('button', {
                type: 'button',
                onClick: beginSignIn,
                // The attribute belongs on the element: inside `style` it is ignored,
                // which is exactly why the first verification could not find this button.
                'data-polish-github': 'signin',
                style: GITHUB_BUTTON_STYLE,
              }, 'Sign in with GitHub'),
              signIn.state === 'failed' && signIn.reason !== ''
                ? React.createElement('div', { style: { marginTop: '8px', color: 'var(--dsw-alias-label-error, #b42318)' } }, signIn.reason)
                : null))
        : null,
      signedIn
        ? React.createElement('div', { style: GITHUB_LIST_STYLE, 'data-polish-github-list': String(visible.length) },
          phase === 'loading' && visible.length === 0 ? React.createElement('div', { style: { padding: '10px 4px', opacity: 0.7 } }, 'Loading repositories…') : null,
          phase === 'ready' && visible.length === 0 ? React.createElement('div', { style: { padding: '10px 4px', opacity: 0.7 } }, 'No repository matches that search.') : null,
          ...rows)
        : null,
      React.createElement('p', { style: { margin: '10px 0 0', color: 'var(--dsw-alias-label-tertiary, inherit)' } },
        'The clone is added as a workspace. Sign-in comes from the GitHub CLI, so this plugin stores no token.')))
    , document.body)
}

/** The compact footer-row skin shared by the status line. */
const FOOT_ROW_STYLE = {
  display: 'flex',
  alignItems: 'center',
  gap: '6px',
  maxWidth: '100%',
  minWidth: 0,
  padding: '2px 6px',
  border: 'none',
  borderRadius: 'var(--dsw-radius-sm, 6px)',
  background: 'transparent',
  color: 'var(--dsw-alias-label-tertiary, inherit)',
  font: 'inherit',
  fontSize: '12px',
  lineHeight: '18px',
  fontVariantNumeric: 'tabular-nums',
  whiteSpace: 'nowrap',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  cursor: 'pointer',
}

/**
 * The identity row: which GitHub account the "+" menu will clone with.
 *
 * It is a peer of the account row above it, not a footnote — 24 px picture, 14 px
 * label, 44 px row, the account row's own metrics (`ui-settings-account`), so two
 * identities in the foot read as one column. It reads the same `status` action the
 * dialog does, and asks the Host for the picture as a data URL so the webview never
 * talks to a third-party host.
 *
 * @param props - our lazy `configForms`.
 * @returns the row, or null when the feature is switched off.
 */
function GithubStatus(props) {
  const enabled = useSwitch(props.configForms, 'githubWorkspace', true)
  // The dialog publishes every status it reads, so a sign-out in the dialog lands
  // in this line immediately instead of waiting for the next window focus.
  const shared = React.useSyncExternalStore(githubStatusStore.subscribe, githubStatusStore.get)
  const [status, setStatus] = React.useState(undefined)
  const [avatar, setAvatar] = React.useState('')
  const root = React.useRef(null)
  React.useEffect(() => claimFooterRow(root.current), [])
  React.useEffect(() => {
    if (!enabled) return undefined
    let live = true
    const read = () => {
      Promise.resolve()
        .then(() => githubCall('status'))
        .then(next => {
          if (!live) return
          setStatus(next)
          githubStatusStore.set(next)
        })
        .catch(() => { if (live) setStatus({ signedIn: false }) })
    }
    read()
    const onFocus = () => { read() }
    window.addEventListener('focus', onFocus)
    return () => {
      live = false
      window.removeEventListener('focus', onFocus)
    }
  }, [enabled])
  const current = shared === undefined ? status : shared
  const signedIn = current !== undefined && current.signedIn === true
  const login = signedIn ? String(current.login ?? '') : ''
  // One picture request per account; a refusal costs the picture, not the row.
  React.useEffect(() => {
    if (!enabled || !signedIn) {
      setAvatar('')
      return undefined
    }
    let live = true
    Promise.resolve()
      .then(() => githubCall('avatar'))
      .then(answer => { if (live && typeof answer?.dataUrl === 'string') setAvatar(answer.dataUrl) })
      .catch(() => { if (live) setAvatar('') })
    return () => { live = false }
  }, [enabled, signedIn, login])
  if (!enabled) return null
  const cliMissing = current !== undefined && current.installed === false
  const label = current === undefined
    ? 'GitHub · checking…'
    : signedIn ? login : cliMissing ? 'GitHub · no CLI' : 'GitHub · signed out'
  // The line names the account the picker works as, because that is the account the
  // "+" menu will clone with. When it is not the one the CLI would use, the tooltip
  // carries the difference: a footer row cannot show two logins and stay readable.
  const cliActive = signedIn && typeof current.active === 'string' ? current.active : ''
  const aside = signedIn && cliActive !== '' && login !== cliActive
  const tip = signedIn
    ? aside
      ? `Add a workspace from GitHub as ${login}. The GitHub CLI itself is active as ${cliActive}, so a terminal clone uses that one until you make this account active.`
      : 'Add a workspace from GitHub'
    : cliMissing
      ? 'Install the GitHub CLI (winget install GitHub.cli), sign in, then add a repository as a workspace'
      : 'Sign in with the GitHub CLI (gh auth login), then add a repository as a workspace'
  return React.createElement('div', {
    ref: root,
    style: { ...FOOT_ENTRY, display: 'flex', alignItems: 'center' },
  },
  React.createElement('button', {
    type: 'button',
    'data-polish-github': 'status',
    'data-polish-github-state': signedIn ? 'in' : current === undefined ? 'checking' : cliMissing ? 'missing' : 'out',
    title: tip,
    'aria-label': label,
    onClick: () => githubStore.open(),
    style: IDENTITY_ROW,
    onMouseEnter: event => { event.currentTarget.style.background = 'var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,0.06))' },
    onMouseLeave: event => { event.currentTarget.style.background = 'transparent' },
  },
  signedIn && avatar !== ''
    ? React.createElement('img', {
      src: avatar,
      alt: '',
      'data-polish-github-avatar': 'photo',
      referrerPolicy: 'no-referrer',
      style: IDENTITY_AVATAR,
    })
    : React.createElement('span', {
      'data-polish-github-avatar': signedIn ? 'initial' : 'glyph',
      'aria-hidden': true,
      style: IDENTITY_AVATAR_FALLBACK,
    }, signedIn && login !== '' ? login.slice(0, 1).toUpperCase() : PersonGlyph()),
  React.createElement('span', { style: IDENTITY_LABEL }, label)))
}

/** The signed-out stand-in: a small person mark, drawn, so it needs no asset. */
function PersonGlyph() {
  return React.createElement('svg', {
    viewBox: '0 0 16 16', width: 14, height: 14, fill: 'none', stroke: 'currentColor',
    strokeWidth: 1.3, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
  },
  React.createElement('circle', { cx: 8, cy: 5.4, r: 2.6 }),
  React.createElement('path', { d: 'M3.4 13.2a4.8 4.8 0 0 1 9.2 0' }))
}

/** One row of the add-workspace source menu. */
const SOURCE_ROW_STYLE = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: '2px',
  width: '100%',
  padding: '8px 10px',
  border: 'none',
  borderRadius: 'var(--dsw-radius-sm, 6px)',
  background: 'transparent',
  color: 'inherit',
  font: 'inherit',
  textAlign: 'left',
  cursor: 'pointer',
}

/**
 * The "+" add-workspace flow: choose where the workspace comes from.
 *
 * The Harness shows its own `Add workspace…` row only while this slot is
 * occupied, and a single-owner slot means this dialog stands in for the folder
 * picker. It therefore offers both sources: the machine (the Host's own OS
 * chooser when the composition serves the `native` capability, otherwise a
 * folder list driven by the browse primitives) and GitHub.
 *
 * @param props - the slot owner's `open`/`busy`/`onPicked`/`onCancel`/`onError`,
 *   our lazy `configForms`, and the directory-picker calls.
 * @returns the flow, or null while it is closed or switched off.
 */
function WorkspaceSourceFlow(props) {
  const enabled = useSwitch(props.configForms, 'workspaceSources', true)
  const [step, setStep] = React.useState('menu')
  const [listing, setListing] = React.useState(undefined)
  const [error, setError] = React.useState('')
  const [busy, setBusy] = React.useState(false)

  const cancel = () => {
    if (typeof props.onCancel === 'function') props.onCancel()
  }

  // Escape closes the flow. Declared with the other hooks, before the early
  // return, so the hook order stays fixed while the flow opens and closes.
  React.useEffect(() => {
    if (!enabled || props.open !== true) return undefined
    const onKey = event => { if (event.key === 'Escape') cancel() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [enabled, props.open])

  // The Shell keeps this occupant mounted between opens (the slot renders it
  // every render and the flow hides itself with `open`), so anything a closed
  // flow leaves behind is what the next open inherits. A successful pick used
  // to leave `busy` true forever: the source rows came back disabled and the
  // whole flow looked dead. Reset every transient when the flow closes.
  React.useEffect(() => {
    if (props.open !== true) return undefined
    return () => {
      setStep('menu')
      setListing(undefined)
      setError('')
      setBusy(false)
    }
  }, [props.open])

  if (!enabled || props.open !== true) return null

  const fail = message => {
    setBusy(false)
    setError(message)
  }
  const messageOf = reason => (reason instanceof Error ? reason.message : String(reason))

  const land = path => {
    setBusy(true)
    setError('')
    Promise.resolve()
      .then(() => props.onPicked(path))
      .catch(reason => fail(messageOf(reason)))
  }

  const browse = path => {
    setBusy(true)
    setError('')
    Promise.resolve()
      .then(() => foldersCall({ action: 'ls', path }))
      .then(level => {
        setListing(level)
        setBusy(false)
        setStep('browse')
      })
      .catch(reason => fail(messageOf(reason)))
  }

  /**
   * Hand folder choice to the Host.
   *
   * In the desktop app the preload exposes the real OS chooser as
   * `__DSH_DIRECTORY_PICKER__.pick()` — the same bridge the shipped native
   * picker uses — so the flow opens the Windows folder dialog and behaves like
   * the stock picker it stands in for. In a browser there is no such bridge, and
   * the composed picker's `pick` waits on a dialog that cannot open, so the flow
   * lists folders itself instead of hanging.
   */
  const chooseOnPc = () => {
    if (busy) return
    const bridge = typeof globalThis === 'undefined' ? undefined : globalThis.__DSH_DIRECTORY_PICKER__
    if (bridge !== undefined && typeof bridge.pick === 'function') {
      setBusy(true)
      setError('')
      Promise.resolve()
        .then(() => bridge.pick())
        .then(path => {
          if (typeof path === 'string' && path !== '') {
            land(path)
            return
          }
          setBusy(false)
        })
        .catch(reason => fail(messageOf(reason)))
      return
    }
    setBusy(true)
    setError('')
    Promise.resolve()
      .then(() => foldersCall({ action: 'roots' }))
      .then(payload => {
        const roots = Array.isArray(payload.roots) ? payload.roots : []
        setListing({
          path: '',
          parent: null,
          entries: roots.map(root => ({ name: root.label, path: root.path })),
        })
        setBusy(false)
        setStep('browse')
      })
      .catch(reason => fail(messageOf(reason)))
  }

  const openGithub = () => {
    githubStore.open(path => props.onPicked(path))
    cancel()
  }

  const rows = step === 'menu'
    ? [
      React.createElement('button', {
        key: 'pc',
        type: 'button',
        'data-polish-source': 'machine',
        disabled: busy,
        onClick: chooseOnPc,
        style: busy ? { ...SOURCE_ROW_STYLE, opacity: 0.55, cursor: 'not-allowed' } : SOURCE_ROW_STYLE,
        onMouseEnter: event => { event.currentTarget.style.background = 'var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,0.06))' },
        onMouseLeave: event => { event.currentTarget.style.background = 'transparent' },
      },
      React.createElement('span', { style: { fontWeight: 500 } }, 'On this PC'),
      React.createElement('span', { style: { opacity: 0.7 } }, 'Choose a folder on this machine')),
      React.createElement('button', {
        key: 'github',
        type: 'button',
        'data-polish-source': 'github',
        disabled: busy,
        onClick: openGithub,
        style: busy ? { ...SOURCE_ROW_STYLE, opacity: 0.55, cursor: 'not-allowed' } : SOURCE_ROW_STYLE,
        onMouseEnter: event => { event.currentTarget.style.background = 'var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,0.06))' },
        onMouseLeave: event => { event.currentTarget.style.background = 'transparent' },
      },
      React.createElement('span', { style: { fontWeight: 500 } }, 'GitHub repository…'),
      React.createElement('span', { style: { opacity: 0.7 } }, 'Clone one of your repositories as a workspace')),
    ]
    : [
      React.createElement('div', {
        key: 'head',
        style: { display: 'flex', alignItems: 'center', gap: '8px', padding: '2px 4px 6px', minWidth: 0 },
      },
      React.createElement('span', {
        style: { flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
        title: listing !== undefined ? listing.path : '',
      }, listing === undefined || listing.path === '' ? 'This PC' : listing.path),
      listing === undefined || listing.path === ''
        ? null
        : React.createElement('button', {
          type: 'button',
          'data-polish-pick': 'here',
          disabled: busy,
          onClick: () => { if (listing !== undefined) land(listing.path) },
          style: { ...FOOT_ROW_STYLE, color: 'var(--dsw-alias-label-primary, inherit)', background: 'var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,0.06))' },
        }, 'Use this folder')),
      ...(listing === undefined || listing.parent === null || listing.parent === undefined
        ? []
        : [React.createElement('button', {
          key: 'up',
          type: 'button',
          'data-polish-folder': '..',
          disabled: busy,
          onClick: () => browse(listing.parent),
          style: SOURCE_ROW_STYLE,
          onMouseEnter: event => { event.currentTarget.style.background = 'var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,0.06))' },
          onMouseLeave: event => { event.currentTarget.style.background = 'transparent' },
        }, React.createElement('span', { title: listing.parent }, '..'))]),
      ...(listing === undefined
        ? []
        : listing.entries.map(entry => React.createElement('button', {
          key: entry.path,
          type: 'button',
          'data-polish-folder': entry.name,
          disabled: busy,
          onClick: () => browse(entry.path),
          style: SOURCE_ROW_STYLE,
          onMouseEnter: event => { event.currentTarget.style.background = 'var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,0.06))' },
          onMouseLeave: event => { event.currentTarget.style.background = 'transparent' },
        }, React.createElement('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, title: entry.path }, entry.name)))),
    ]

  // The flow is rendered inside the Shell's add-workspace popover, which is
  // narrow and sits under the sidebar's own stacking order. A portal to the body
  // puts it above everything and keeps the rows readable at their own width.
  return ReactDOM.createPortal(
    React.createElement('div', {
      style: GITHUB_BACKDROP_STYLE,
      'data-polish-flow-backdrop': step,
      onPointerDown: event => { if (event.target === event.currentTarget) cancel() },
    },
    React.createElement('div', {
      'data-polish-flow': step,
      role: 'dialog',
      'aria-label': 'Add a workspace',
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: '2px',
        width: 'min(360px, calc(100vw - 32px))',
        maxHeight: 'min(420px, calc(100vh - 96px))',
        padding: '6px',
        overflowY: 'auto',
        borderRadius: 'var(--dsw-radius-lg, 12px)',
        ...PANEL_SURFACE,
        boxShadow: 'var(--dsw-elevation-prominent, 0 8px 24px rgba(0,0,0,0.18))',
        fontSize: '12px',
        lineHeight: '18px',
        color: 'var(--dsw-alias-label-secondary, inherit)',
      },
    },
    error !== ''
      ? React.createElement('div', { style: { padding: '4px 6px', color: 'var(--dsw-alias-label-error, #b42318)' } }, error)
      : null,
    ...rows,
    step === 'menu'
      ? null
      : React.createElement('button', {
        type: 'button',
        'data-polish-pick': 'back',
        onClick: () => { setStep('menu'); setListing(undefined); setError('') },
        style: { ...FOOT_ROW_STYLE, justifyContent: 'flex-start' },
      }, 'Back'),
    React.createElement('button', {
      type: 'button',
      'data-polish-pick': 'cancel',
      onClick: cancel,
      style: { ...FOOT_ROW_STYLE, justifyContent: 'flex-start' },
    }, 'Cancel'))),
  document.body)
}

/**
 * Right-panel screenshot.
 *
 * The Shell offers no way to lift pixels out of itself: there is no capture
 * bridge on the desktop preload, `getDisplayMedia` has no source to offer, and
 * the Host has no route to the renderer's pixels. What a client face does have
 * is the panel's own DOM in the same document, so the picture is rasterised in
 * the page by the vendored rasteriser. docs/panel-screenshot.md records what
 * that means for the two iframes and for the window around the app.
 */
const PANEL_TARGETS = [
  '[data-sidebar-right-session][data-sidebar-right-open] [data-dockkit-pane-active]',
  '[data-sidebar-right-session][data-sidebar-right-open]',
  '[data-dsh-panel][data-dsh-bottom-panel]',
]

/**
 * The element to photograph: the right panel's open tab, else the panel itself.
 * @returns the element, or undefined when no panel is open.
 */
function panelTarget() {
  for (const selector of PANEL_TARGETS) {
    const node = document.querySelector(selector)
    if (node === null) continue
    const rect = node.getBoundingClientRect()
    if (rect.width < 48 || rect.height < 48) continue
    return node
  }
  return undefined
}

/**
 * The first opaque background behind an element, so a transparent panel still
 * reads as a surface instead of turning into a black or checkered square.
 * @param node - element whose backdrop is wanted.
 * @returns a CSS colour.
 */
function backgroundOf(node) {
  for (let current = node; current !== null && current !== undefined; current = current.parentElement) {
    const colour = window.getComputedStyle(current).backgroundColor
    if (colour !== '' && colour !== 'transparent' && colour !== 'rgba(0, 0, 0, 0)') return colour
  }
  return '#ffffff'
}

/**
 * Pixel budget for one capture.
 *
 * The rasteriser paints the panel synchronously on the main thread, so the cost
 * is the canvas area, not the file the user ends up with: a tall panel at 2x
 * was several million pixels and froze the window for seconds. 2.4M keeps a
 * full-screen panel sharp at 1x and still gives a small panel its device scale.
 */
const SHOT_PIXEL_BUDGET = 2_400_000

/**
 * The scale to rasterise at: the ideal for this screen, shrunk to fit the
 * budget, never below 1 so CSS-sized text stays legible.
 * @param width - visible panel width in CSS pixels.
 * @param height - visible panel height in CSS pixels.
 * @returns a scale factor.
 */
function shotScale(width, height) {
  const ideal = Math.min(2, Math.max(1.5, window.devicePixelRatio || 1))
  if (width <= 0 || height <= 0) return ideal
  return Math.max(1, Math.min(ideal, Math.sqrt(SHOT_PIXEL_BUDGET / (width * height))))
}

/**
 * Resolve after the browser has painted, so a state change made just before a
 * long synchronous job is actually on screen while it runs.
 * @returns a promise for the second animation frame.
 */
function nextPaint() {
  return new Promise((resolve) => {
    window.requestAnimationFrame(() => { window.requestAnimationFrame(() => { resolve() }) })
  })
}

/**
 * The app's stylesheet text, serialised once.
 *
 * The screenshot library clones the document it is handed before it draws
 * anything. Handed the app's own document that clone is the whole shell — every
 * style rule, every panel, every row — and it costs seconds before a single
 * pixel is drawn. Handed a small document that already carries the same rules,
 * the clone is quick. So the cascade is copied once and reused.
 * @returns the concatenated CSS text.
 */
let shotCascadeText = null
function shotCascade() {
  if (shotCascadeText !== null) return shotCascadeText
  const parts = []
  for (const sheet of Array.from(document.styleSheets)) {
    let rules = null
    try {
      rules = Array.from(sheet.cssRules)
    } catch {
      rules = null
    }
    if (rules === null) {
      if (typeof sheet.href === 'string' && sheet.href !== '') parts.push('@import url("' + sheet.href + '");')
      continue
    }
    for (const rule of rules) parts.push(rule.cssText)
  }
  shotCascadeText = parts.join('\n')
  return shotCascadeText
}

/**
 * Rasterise one element off to the side, in a document of its own.
 *
 * The element is cloned into a hidden same-origin frame that carries the app's
 * cascade, and the screenshot library photographs that copy. The visible box is
 * what gets drawn, at `shotScale` for the given size.
 * @param node - element to draw.
 * @param width - visible width in CSS pixels.
 * @param height - visible height in CSS pixels.
 * @returns the canvas.
 */
async function captureInFrame(node, width, height) {
  const rasterise = globalThis.html2canvas
  const frame = document.createElement('iframe')
  frame.setAttribute('aria-hidden', 'true')
  frame.setAttribute('tabindex', '-1')
  frame.style.cssText = 'position:fixed;left:-' + (width + 200) + 'px;top:0;width:' + width + 'px;height:' + height
    + 'px;border:0;visibility:hidden;pointer-events:none'
  frame.srcdoc = '<!doctype html><html><head></head><body style="margin:0"></body></html>'
  document.body.append(frame)
  try {
    await new Promise((resolve) => { frame.addEventListener('load', resolve, { once: true }) })
    const frameDocument = frame.contentDocument
    if (frameDocument === null) throw new Error('the capture frame did not open')
    const style = frameDocument.createElement('style')
    style.textContent = shotCascade()
    frameDocument.head.append(style)
    const rootStyle = document.documentElement.getAttribute('style')
    if (rootStyle !== null && rootStyle !== '') frameDocument.documentElement.setAttribute('style', rootStyle)
    frameDocument.body.className = document.body.className
    frameDocument.body.setAttribute('style', 'margin:0;background:' + backgroundOf(node))
    const copy = node.cloneNode(true)
    copy.setAttribute('style', 'width:' + width + 'px;height:' + height + 'px;overflow:hidden;margin:0;'
      + 'border:0;box-shadow:none;position:static')
    frameDocument.body.append(copy)
    await new Promise((resolve) => {
      frame.contentWindow.requestAnimationFrame(() => {
        frame.contentWindow.requestAnimationFrame(() => { resolve() })
      })
    })
    if (frameDocument.fonts !== undefined && typeof frameDocument.fonts.ready === 'object') {
      await Promise.race([frameDocument.fonts.ready, new Promise((resolve) => { setTimeout(resolve, 400) })])
    }
    return await rasterise(copy, {
      backgroundColor: backgroundOf(node),
      width,
      height,
      scale: shotScale(width, height),
      logging: false,
      useCORS: true,
      imageTimeout: 2000,
    })
  } finally {
    frame.remove()
  }
}

/**
 * Rasterise one element to a PNG blob.
 *
 * Only the visible box is photographed: the panel's own scroll content is not
 * something a screenshot can honestly flatten anyway, and a clone of the app's
 * whole document is what made a capture freeze the window. The off-document copy
 * keeps the drawing to a small document; if that path fails for any reason the
 * element is drawn in place, which still works, just slowly.
 * @param node - element to draw.
 * @returns the PNG.
 */
async function capturePanel(node) {
  const rasterise = globalThis.html2canvas
  if (typeof rasterise !== 'function') throw new Error('the screenshot library did not load')
  const width = Math.max(1, Math.round(node.clientWidth))
  const height = Math.max(1, Math.round(node.clientHeight))
  let canvas
  try {
    canvas = await captureInFrame(node, width, height)
  } catch {
    canvas = await rasterise(node, {
      backgroundColor: backgroundOf(node),
      width,
      height,
      scale: shotScale(width, height),
      logging: false,
      useCORS: true,
      imageTimeout: 2000,
    })
  }
  return await new Promise((resolve, reject) => {
    canvas.toBlob((value) => {
      if (value === null) reject(new Error('the panel could not be rasterised'))
      else resolve(value)
    }, 'image/png')
  })
}

/**
 * Put a PNG on the clipboard.
 * @param blob - the PNG.
 * @returns whether the Shell allowed the write.
 */
async function copyImage(blob) {
  if (typeof ClipboardItem !== 'function' || navigator.clipboard === undefined) return false
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
    return true
  } catch {
    return false
  }
}

/**
 * A file name for the attachment, matching the chat's own timestamped names.
 * @returns the name.
 */
function shotName() {
  const now = new Date()
  const pad = (value) => String(value).padStart(2, '0')
  return 'right-panel-' + now.getFullYear() + pad(now.getMonth() + 1) + pad(now.getDate())
    + '-' + pad(now.getHours()) + pad(now.getMinutes()) + pad(now.getSeconds()) + '.png'
}


/**
 * Camera glyph, drawn here so the face depends on no icon package.
 * @returns the svg element.
 */
function CameraGlyph() {
  return React.createElement('svg', {
    viewBox: '0 0 16 16',
    width: 15,
    height: 15,
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
  },
  React.createElement('path', { d: 'M2.6 5.4h1.9l1-1.5h5l1 1.5h1.9a1 1 0 0 1 1 1v5.7a1 1 0 0 1-1 1H2.6a1 1 0 0 1-1-1V6.4a1 1 0 0 1 1-1Z' }),
  React.createElement('circle', { cx: 8, cy: 9.3, r: 2.5 }))
}

/** Confirmation tick, drawn at the strip's own glyph size. */
function CheckGlyph() {
  return React.createElement('svg', {
    viewBox: '0 0 16 16',
    width: 15,
    height: 15,
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.4,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
  },
  React.createElement('path', { d: 'M3.4 8.6l3 3 6.2-6.6' }))
}

/** Refusal mark, drawn at the strip's own glyph size. */
function BangGlyph() {  return React.createElement('svg', {
    viewBox: '0 0 16 16',
    width: 15,
    height: 15,
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.4,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
  },
  React.createElement('path', { d: 'M8 3.6v5.2' }),
  React.createElement('path', { d: 'M8 12v.4' }))
}

/**
 * Busy mark: a ring that turns while the rasteriser works, so a multi-second
 * capture reads as "working" instead of "the app froze".
 * @returns the svg element.
 */
function ShotSpinnerGlyph() {
  return React.createElement('svg', {
    viewBox: '0 0 16 16',
    width: 15,
    height: 15,
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.6,
    strokeLinecap: 'round',
    'aria-hidden': 'true',
  },
  React.createElement('circle', { cx: 8, cy: 8, r: 5.4, strokeOpacity: 0.22 }),
  React.createElement('path', { d: 'M8 2.6a5.4 5.4 0 0 1 5.4 5.4' },
    React.createElement('animateTransform', {
      attributeName: 'transform',
      type: 'rotate',
      from: '0 8 8',
      to: '360 8 8',
      dur: '0.9s',
      repeatCount: 'indefinite',
    })))
}

/**
 * The Shell has no header slot for the panel, so the camera rides the docking
 * kit's chrome seat: the element at the end of the top-right pane's tab strip
 * that already holds the presentation and collapse controls. Portalling into
 * that element, instead of floating over the panel at fixed coordinates, is what
 * makes the button share the cluster's gap, its vertical centring and whatever
 * geometry the strip has docked, fullscreened or split.
 */
const SHOT_CHROME_SELECTOR = '[data-dockkit-strip-chrome]'

/**
 * Every tabbed pane on the right: the docking kit draws one strip per pane,
 * and only the top-right pane carries the chrome seat. A pane split off from
 * it has no chrome, so its camera rides the strip's own end — every pane on
 * the right gets its own camera, and each photographs its own tabs.
 */
const SHOT_STRIP_SELECTOR = '[data-sidebar-right-session] [data-dockkit-strip]'

/**
 * The camera seats visible right now: the chrome cluster where a pane has
 * one, else the strip itself. Keys keep React stable across strip rebuilds.
 * @returns one entry per seat.
 */
function shotHosts() {
  const seats = []
  const seen = new Set()
  for (const strip of Array.from(document.querySelectorAll(SHOT_STRIP_SELECTOR))) {
    const chrome = strip.querySelector(SHOT_CHROME_SELECTOR)
    const host = chrome ?? strip
    if (seen.has(host)) continue
    seen.add(host)
    const paneId = strip.getAttribute('data-dockkit-strip') ?? 'pane-' + String(seats.length)
    seats.push({ host, key: paneId + (chrome === null ? '' : '-chrome'), first: chrome !== null })
  }
  return seats
}

/**
 * The element a camera on this seat photographs: its own pane, so a camera
 * on a split pane captures that pane instead of the first one on the page.
 * @param host - the seat the button was portalld into.
 * @returns the element, falling back to the global panel target.
 */
function shotTargetFor(host) {
  const pane = host.closest('[data-dockkit-pane]')
  if (pane !== null && pane !== undefined) {
    const rect = pane.getBoundingClientRect()
    if (rect.width >= 48 && rect.height >= 48) return pane
  }
  return panelTarget()
}

/**
 * Mirrors the Shell's own strip control: a 28px box with 6px padding around a
 * 15px glyph, secondary label colour, transparent until hovered.
 */
const SHOT_BUTTON_STYLE = {
  display: 'inline-flex',
  flex: 'none',
  alignItems: 'center',
  justifyContent: 'center',
  width: '28px',
  height: '28px',
  padding: '6px',
  color: 'var(--dsw-alias-label-secondary, #61666b)',
  lineHeight: 1,
  background: 'transparent',
  border: 'none',
  borderRadius: 'var(--dsw-radius-sm, 6px)',
  cursor: 'pointer',
  // Ahead of the Shell's own two controls: the last thing you would reach for,
  // and never between them and the panel edge.
  order: -1,
}

/**
 * The composer context the chrome button attaches through.
 *
 * The camera renders inside the panel strip, which is root chrome, but attaching
 * an image needs the *session-scoped* composer props (`sessionId` and
 * `inputActions`), which only a session slot receives. The composer dock is
 * therefore kept as an invisible publisher and this store carries its context up
 * to the chrome button; with no open Session the store is empty and the button
 * does not render.
 */
const shotStore = (() => {
  const listeners = new Set()
  let value
  return {
    get: () => value,
    set: (next) => {
      value = next
      listeners.forEach((listener) => listener())
    },
    subscribe: (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
})()

/**
 * Invisible composer-dock entry that publishes the session context the chrome
 * button needs, and nothing else.
 * @param props - session slot props (`sessionId`, `inputActions`) plus the
 * late `conversation` lookup.
 * @returns null.
 */
function PanelShotContext(props) {
  React.useEffect(() => {
    shotStore.set({
      sessionId: props.sessionId,
      actions: props.inputActions,
      conversation: props.conversation,
    })
    return () => shotStore.set(undefined)
  }, [props.sessionId])
  return null
}

/**
 * One camera, portalled into one seat: photographs that seat's own pane,
 * copies it, and attaches it to the message being written.
 * @param props - `host` the seat to portal into, `first` when the seat is the
 * chrome cluster (order the button before the Shell's own controls), and the
 * composer `context` the picture lands in.
 * @returns the portalled button.
 */
function PanelShotCamera(props) {
  const host = props.host
  const context = props.context
  const [phase, setPhase] = React.useState('idle')
  const [note, setNote] = React.useState('')
  React.useEffect(() => {
    if (note === '') return undefined
    const timer = setTimeout(() => {
      setNote('')
      setPhase('idle')
    }, 4000)
    return () => clearTimeout(timer)
  }, [note])
  const take = async () => {
    if (phase === 'busy') return
    const node = shotTargetFor(host)
    if (node === undefined) {
      setPhase('failed')
      setNote('open a panel on the right first')
      return
    }
    setPhase('busy')
    setNote('')
    try {
      // Paint the busy button first: the rasteriser below blocks this thread.
      await nextPaint()
      const started = Date.now()
      const blob = await capturePanel(node)
      const elapsed = Date.now() - started
      if (elapsed >= 1000) console.info('[aryacode-polish] panel screenshot took ' + elapsed + ' ms')
      const copied = await copyImage(blob)
      const conversation = context.conversation()
      if (conversation === undefined) throw new Error('the chat is not available')
      // Two calls, because the Shell splits the job: `createDrafts` mints a
      // draft attachment and starts its upload (it is not on the public
      // `IConversation` type, but it is the only File -> id entry point and the
      // product reaches it the same way), and the composer's own `inputActions`
      // puts those ids in the message. Skipping the second call leaves the
      // image uploaded but attached to nothing.
      const drafts = conversation.createDrafts(
        context.sessionId,
        [new File([blob], shotName(), { type: 'image/png' })],
        true,
      )
      if (drafts === undefined || drafts.length === 0) throw new Error('the chat refused the image')
      const actions = context.actions
      if (actions === undefined || typeof actions.addAttachments !== 'function') {
        throw new Error('this Shell offers no composer to attach to')
      }
      if (!actions.addAttachments(drafts.map((draft) => draft.id))) {
        throw new Error('the composer refused the image')
      }
      setPhase('done')
      setNote(copied ? 'Right panel copied and attached' : 'Right panel attached, clipboard refused')
    } catch (error) {
      setPhase('failed')
      setNote(error instanceof Error ? error.message : String(error))
      console.warn('[aryacode-polish] panel screenshot failed:', error)
    }
  }
  const tip = note !== ''
    ? note
    : phase === 'busy' ? 'Capturing what the panel shows…' : 'Screenshot this panel into the chat (also copies it)'
  const glyph = phase === 'done'
    ? React.createElement(CheckGlyph, null)
    : phase === 'failed'
      ? React.createElement(BangGlyph, null)
      : phase === 'busy'
        ? React.createElement(ShotSpinnerGlyph, null)
        : React.createElement(CameraGlyph, null)
  const button = React.createElement('button', {
    type: 'button',
    'data-polish-shot': phase,
    'aria-label': 'Screenshot this panel',
    disabled: phase === 'busy',
    onClick: () => { void take() },
    onMouseEnter: (event) => { event.currentTarget.style.background = 'var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,0.06))' },
    onMouseLeave: (event) => { event.currentTarget.style.background = 'transparent' },
    style: {
      ...SHOT_BUTTON_STYLE,
      // The chrome seat wants the camera ahead of the Shell's own controls;
      // on a bare strip the button simply rides the strip's end.
      order: props.first === true ? -1 : 0,
      color: phase === 'failed'
        ? 'var(--dsw-alias-label-error, #b42318)'
        : phase === 'done'
          ? 'var(--dsw-alias-label-primary, #111418)'
          : SHOT_BUTTON_STYLE.color,
      cursor: phase === 'busy' ? 'progress' : 'pointer',
    },
  }, glyph)
  const Tooltip = primitives === undefined ? undefined : primitives.Tooltip
  return ReactDOM.createPortal(
    Tooltip === undefined
      ? button
      : React.createElement(Tooltip, { label: tip, side: 'bottom', delayMs: 500 }, button),
    host,
  )
}

/**
 * Cameras for the right side: one per tabbed pane, so a split pane keeps its
 * own camera and each photographs its own tabs.
 * @param props - overlay slot props (`configForms`).
 * @returns the portalled cameras, or null while the switch is off or no
 * Session is composing a message.
 */
function PanelShotButton(props) {
  const on = useSwitch(props.configForms, 'panelScreenshot', true)
  const context = React.useSyncExternalStore(shotStore.subscribe, shotStore.get)
  const [seats, setSeats] = React.useState([])
  React.useEffect(() => {
    // Strips are created, destroyed and re-created as panes open, split and
    // close, so follow the document rather than measuring it once. Frames are
    // coalesced because React commits fire many mutations in a row, and the
    // state only moves when the seat set actually changed — our own portals
    // mutate the document too, and re-finding them must not re-render.
    let frame = 0
    let signature = ''
    const find = () => {
      frame = 0
      const next = shotHosts()
      const keys = next.map((seat) => seat.key).join('\u0000')
      if (keys !== signature) {
        signature = keys
        setSeats(next)
      }
    }
    const schedule = () => {
      if (frame === 0) frame = window.requestAnimationFrame(find)
    }
    find()
    const observer = new MutationObserver(schedule)
    observer.observe(document.body, { childList: true, subtree: true })
    return () => {
      if (frame !== 0) window.cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [])
  if (!on || context === undefined) return null
  return React.createElement(React.Fragment, null,
    ...seats.map((seat) => React.createElement(PanelShotCamera, {
      key: seat.key,
      host: seat.host,
      first: seat.first,
      context,
    })))
}

/**
 * Everything this bundle draws at the root: the GitHub dialog and the right
 * panel's camera button. `shell.overlay` is a single slot, so both live in one
 * registration instead of competing for it.
 * @param props - overlay slot props (`configForms`, `createWorkspace`).
 * @returns the fragment.
 */
function ShellOverlay(props) {
  return React.createElement(React.Fragment, null,
    React.createElement(GitHubPanel, props),
    React.createElement(PanelShotButton, props))
}

return {
  inject: ['slots'],
  /**
   * Register this bundle's surfaces.
   * @param ctx - the browser plugin context.
   */
  apply(ctx) {
    const configForms = () => {
      try {
        return ctx.get('configForms')
      } catch {
        return undefined
      }
    }
    // The workspace row's menu. The shipped list already registers Rename,
    // Reveal and Delete for a workspace, so this adds the row it does not: the
    // workspace's path on the clipboard. It is one registration against the
    // Shell's own menu service rather than a replacement of the list that draws
    // the row, which is what lets it survive a harness update. The icon key is
    // one the shipped workspace menu already draws (`workspace.copy`), so there
    // is no icon to register here either.
    try {
      ctx.inject(['contextMenus'], ({ contextMenus }) => {
        ctx.effect(() => contextMenus.register({
          id: 'polish.workspace',
          target: 'workspace',
          // Rename sits at 100 and Reveal at 200, Delete at 300 with its own
          // separator: 250 puts this row with the two read-only rows.
          order: 250,
          resolve: ({ path }) => typeof path === 'string' && path !== '' ? [{
            id: 'copyPath',
            label: 'Copy path',
            icon: { key: 'workspace.copy' },
            failureLabel: 'Could not copy the path',
            run: async () => {
              await navigator.clipboard.writeText(path)
              contextMenus.notify('Copied', true)
            },
          }] : [],
        }), 'polish: workspace copy path')
      })
    } catch {
      // A composition without the shared menu service still gets the shipped
      // workspace menu; there is simply no row of ours to add to it.
    }
    ctx.slots.inject('plugins.row.config', () => ctx.slots.register({
      name: 'plugins.row.config',
      key: ROW_KEY,
      inject: () => ({ configForms }),
    }, PolishConfig))
    ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
      name: 'conversation.composer.dock',
      id: 'polish-cost',
      order: 2,
      inject: () => ({ configForms }),
    }, CostPill))
    // The camera button belongs to the panel header, which is a root surface, so
    // the composer dock only publishes the session context it needs. The chat
    // service is looked up late through ctx.get: it is a plain service, and a
    // Shell without it simply reports "the chat is not available".
    ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
      name: 'conversation.composer.dock',
      id: 'polish-shot',
      order: 3,
      inject: () => ({
        configForms,
        conversation: () => {
          try {
            return ctx.get('conversation')
          } catch {
            return undefined
          }
        },
      }),
    }, PanelShotContext))
    // The Turn tail is a list seat the Shell renders under a completed assistant
    // message, before the action row; `ui-deliverables`, `ui-plan` and
    // `ui-schedule` already contribute cards there. The card draws the files the
    // Turn wrote in `inlinePreviews` (client/preview.js) and returns null for a
    // Turn with nothing it can draw, so an ordinary conversation is unchanged.
    ctx.slots.inject('conversation.chat.turnTail', () => ctx.slots.register({
      name: 'conversation.chat.turnTail',
      id: 'polish-inline-preview',
      inject: () => ({ configForms }),
    }, InlinePreviewTail))
    // The account Remote namespace is optional: a Shell with no account still gets
    // the Configure page and the cost pill, and only loses the balance.
    ctx.inject(['remote', 'remote.account'], (accountCtx) => {
      const loadBalance = () => readBalance(accountCtx, CLIENT_VERSION)
      // The amount belongs beside the DeepSeek identity it describes, so the pill
      // lives in the frame overlay and portals itself into the account row; a Shell
      // whose row cannot be found simply shows no amount.
      accountCtx.slots.inject('shell.overlay', () => accountCtx.slots.register({
        name: 'shell.overlay',
        id: 'polish-balance',
        order: 30,
        inject: () => ({ configForms, loadBalance }),
      }, BalancePill))
    })
    // The Workspace service and the Session Remote are both required for the menu
    // row: it reads the folder from the first and opens it through the second.
    // They are declared on the inject list because a Remote namespace may not be
    // read through `ctx.get` — the Shell's guard refuses it.
    ctx.inject(['workspaces', 'remote', 'remote.session'], (workspaceCtx) => {
      const openFolder = async (workspace) => {
        const remote = workspaceCtx.remote.session
        // A Remote method answers an envelope (`{ ok, value }`), not the bare
        // return value; a Shell that answered a plain boolean is tolerated too.
        const answer = await remote.canOpenWorkspacePath()
        const available = answer !== null && typeof answer === 'object'
          ? answer.ok === true && answer.value === true
          : answer === true
        if (!available) throw new Error('this Host cannot open a folder')
        const result = await remote.openWorkspacePath({ path: workspace.path })
        if (result !== null && typeof result === 'object' && 'ok' in result && result.ok !== true) {
          throw new Error('the Host refused to open the folder')
        }
      }
      workspaceCtx.slots.inject('sidebar.workspaces.session.menu.item', () => workspaceCtx.slots.register({
        name: 'sidebar.workspaces.session.menu.item',
        id: 'polish-open-folder',
        order: 460,
        inject: () => ({ configForms, openFolder, workspaces: workspaceCtx.get('workspaces') }),
      }, OpenFolderMenuItem))
    })
    // Adding a workspace from GitHub goes through the Workspace service's own
    // create call — the same one the "+" menu makes once its folder picker
    // returns a path — so a clone lands in the sidebar exactly like a picked
    // folder does, with no Harness change anywhere. The service takes the plain
    // path and throws on refusal; the Remote namespace underneath it is
    // `ctx.remote.workspace` (singular), which is why this injects the service.
    ctx.inject(['workspaces'], (githubCtx) => {
      const createWorkspace = async (path) => {
        const workspace = await githubCtx.workspaces.create({ path })
        return workspace
      }
      githubCtx.slots.inject('shell.overlay', () => githubCtx.slots.register({
        name: 'shell.overlay',
        id: 'polish-github',
        inject: () => ({ configForms, createWorkspace }),
      }, ShellOverlay))
      // The footer keeps the sign-in state, not an add button: adding a
      // workspace belongs in the "+" menu, where the Shell says it does. It is
      // also the foot's left edge, which is why it owns the lower order now.
      githubCtx.slots.inject('sidebar.footer.action', () => githubCtx.slots.register({
        name: 'sidebar.footer.action',
        id: 'polish-github-status',
        order: 3,
        inject: () => ({ configForms }),
      }, GithubStatus))
    })
    // Skills sits beside MCP for the same reason: what the model can invoke is
    // navigation-time work rather than an errand into a dialog. The entry and its
    // page share one id, so the row selects it, and the page is the whole manager:
    // sources, list, detail, add, edit, duplicate and delete.
    ctx.slots.inject('main', () => ctx.slots.register({
      name: 'main',
      key: 'skills',
      inject: () => ({}),
    }, SkillsPage))
    ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
      name: 'sidebar.panellist',
      id: 'skills',
      order: 12,
      label: () => 'Skills',
    }, SkillsSidebarIcon))
    // AryaSearch sits next to the shipped Web search card, because that is where
    // the harness keeps search-provider configuration.
    ctx.slots.inject('plugins.item', () => ctx.slots.register({
      name: 'plugins.item',
      id: 'arya-search',
      order: 21,
      label: () => 'AryaSearch',
      inject: () => ({}),
    }, AryaSearchCard))
    // MCP lives in the sidebar, not in Settings: a model's tool list is decided
    // per turn, so adding, editing and switching a server is navigation-time work
    // rather than an errand into a dialog. The entry and its page share one id, so
    // the row selects it, and the page is the whole manager — list, detail, catalog.
    ctx.slots.inject('main', () => ctx.slots.register({
      name: 'main',
      key: 'mcp-servers',
      inject: () => ({}),
    }, McpServersPage))
    ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
      name: 'sidebar.panellist',
      id: 'mcp-servers',
      order: 11,
      label: () => 'MCP',
    }, McpSidebarIcon))
    // The "+" menu's `Add workspace…` row exists only while a plugin occupies
    // this single-owner hole, so occupying it means standing in for the folder
    // picker: the flow offers the machine and GitHub as sources. It needs no
    // Remote injection: the folder list and the clone both come from this
    // bundle's own Host routes, which is what makes the flow behave the same in
    // the browser and in the app.
    ctx.slots.inject('sidebar.workspaces.directoryFlow', () => ctx.slots.register({
      name: 'sidebar.workspaces.directoryFlow',
      // A single slot clashes only at the exact priority; another priority
      // shadows it and the LOWEST priority renders. The shipped pickers
      // register at 0, so -1 is what puts this flow in front of them without
      // making their own activation throw.
      priority: -1,
      inject: () => ({ configForms }),
    }, WorkspaceSourceFlow))
  },
  // The page components, for a render harness: the Shell never reads this.
  __ui: { SkillsPage, SkillsSidebarIcon },
}
