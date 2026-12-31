/**
 * Open a workspace folder through the Host's desktop bridge.
 *
 * DSH 0.2.3-alpha.3 moved this action from the Session Remote to the
 * desktop-files Remote (`remote:desktopFiles`): `canOpen()` and
 * `open({ path, action })`. Hosts before that move only answer the old Session
 * methods. Keep both shapes behind this one helper so earlier profiles keep
 * their row and a 0.4 Host never sees a row whose click would fail.
 */

/**
 * Read the boolean a Remote's capability check answers, with or without the
 * `{ ok, value }` envelope a Remote method may wrap it in.
 * @param {unknown} answer the Host's answer.
 * @returns {boolean} whether the Host can open a folder.
 */
export function canOpenFolderAnswer(answer) {
  return answer !== null && typeof answer === 'object'
    ? answer.ok === true && answer.value === true
    : answer === true
}

/**
 * Whether a Remote's method refused the open.
 * @param {unknown} result the Host's result.
 * @returns {boolean} true only for a refused envelope.
 */
function refusedFolderOpen(result) {
  return result !== null && typeof result === 'object' && 'ok' in result && result.ok !== true
}

/**
 * Whether a Remote carries either generation of the folder bridge.
 * @param {unknown} remote the Session Remote or desktop-files Remote.
 * @returns {boolean} whether it can be used for a folder row.
 */
export function supportsOpenWorkspaceFolder(remote) {
  if (remote === null || typeof remote !== 'object') return false
  if (typeof remote.canOpen === 'function' && typeof remote.open === 'function') return true
  return typeof remote.canOpenWorkspacePath === 'function' && typeof remote.openWorkspacePath === 'function'
}

/**
 * Open a workspace folder through the Host's current desktop bridge, falling
 * back to the Session Remote on hosts that still carry only the old methods.
 * @param {object} remote the desktop-files Remote, or the Session Remote.
 * @param {{ path: string }} workspace the workspace whose folder to open.
 * @returns {Promise<void>} resolves after the Host accepted the open.
 */
export async function openWorkspaceFolder(remote, workspace) {
  if (
    remote !== null &&
    typeof remote === 'object' &&
    typeof remote.canOpen === 'function' &&
    typeof remote.open === 'function'
  ) {
    const available = await remote.canOpen()
    if (!canOpenFolderAnswer(available)) throw new Error('this Host cannot open a folder')
    const result = await remote.open({ path: workspace.path, action: 'reveal' })
    if (refusedFolderOpen(result)) throw new Error('the Host refused to open the folder')
    return
  }
  if (
    remote !== null &&
    typeof remote === 'object' &&
    typeof remote.canOpenWorkspacePath === 'function' &&
    typeof remote.openWorkspacePath === 'function'
  ) {
    const available = await remote.canOpenWorkspacePath()
    if (!canOpenFolderAnswer(available)) throw new Error('this Host cannot open a folder')
    const result = await remote.openWorkspacePath({ path: workspace.path })
    if (refusedFolderOpen(result)) throw new Error('the Host refused to open the folder')
    return
  }
  throw new Error('this Host cannot open a folder')
}
