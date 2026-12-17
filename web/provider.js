/**
 * The AryaSearch search provider: a SearXNG instance speaking `format=json`,
 * registered on the harness's own `ctx.web` seam.
 *
 * The seam calls `search({ query, maxResults }, signal)` on whichever provider the
 * `web` row selects. This provider answers the same shape the shipped DeepSeek one
 * does - `{ sources, content?, truncated }` - so the built-in `web_search` tool
 * renders it without knowing who produced the results.
 *
 * SearXNG specifics worth remembering:
 * - `format=json` must be listed in the instance's `search.formats`, otherwise it
 *   answers 403 with an HTML page;
 * - a `!bang` query answers with a 302 to the destination instead of results, so
 *   a redirect becomes one source pointing at that destination;
 * - `answers[]` carries the instant-answer text, which becomes the result's
 *   `content`;
 * - `unresponsive_engines` names engines that failed for that query (a CAPTCHA on
 *   one engine is normal and not fatal).
 *
 * @module dsh-aryacode-polish-aryasearch-provider
 */

import { lookup as dnsLookup } from 'node:dns/promises'
import { connect as netConnect } from 'node:net'

import { activeBaseURL, alternateBaseURL, isConfigured } from './settings.js'

/** The provider id the `web` row pins to select this engine. */
export const ARYASEARCH_PROVIDER_ID = 'aryasearch'

/** Stable codes, matching the seam's `WebError` vocabulary where one exists. */
export const ARYASEARCH_ERRORS = Object.freeze({
  notConfigured: 'WEB_PROVIDER_UNAVAILABLE',
  aborted: 'WEB_ABORTED',
  http: 'WEB_PROVIDER_ERROR',
  format: 'WEB_PROVIDER_ERROR',
  network: 'WEB_PROVIDER_ERROR',
  tls: 'WEB_PROVIDER_ERROR',
})

/** An error the seam and the card can route on. */
export class AryaSearchError extends Error {
  /**
   * @param {string} message what happened, in a sentence the user can act on.
   * @param {string} code a stable code.
   * @param {{ cause?: unknown }} [options] the underlying failure.
   */
  constructor(message, code, options) {
    super(message, options)
    this.name = 'AryaSearchError'
    this.code = code
    /** Which stage of the path failed: resolve, connect, tls, timeout, http, json. */
    this.stage = options?.stage ?? 'unknown'
  }
}

/** Human labels for the stage a failure happened at. */
export const ARYASEARCH_STAGE_LABELS = Object.freeze({
  resolve: 'name resolution',
  connect: 'TCP connection',
  tls: 'TLS',
  timeout: 'no answer in time',
  http: 'HTTP status',
  json: 'JSON body',
  config: 'configuration',
  request: 'request',
  abort: 'cancelled',
  transport: 'connection',
})

/** The error code, or the message text when the failure carries no code. */
export function describeError(error) {
  const code = error?.code ?? error?.cause?.code ?? error?.cause?.cause?.code
  if (typeof code === 'string' && code !== '') return code
  const message = error?.message ?? error?.cause?.message ?? String(error)
  return String(message).trim()
}

/** Which stage a thrown fetch failure belongs to, from its code or its text. */
export function transportStage(error) {
  const text = [describeError(error), error?.message ?? '', error?.cause?.message ?? ''].join(' ')
  if (/ENOTFOUND|EAI_AGAIN|EAI_NONAME|ERR_NAME_NOT_RESOLVED/iu.test(text)) return 'resolve'
  if (/ERR_TLS|CERT_|SELF_SIGNED|UNABLE_TO_VERIFY|ALTNAME/u.test(text)) return 'tls'
  if (/ETIMEDOUT|ESOCKETTIMEDOUT/u.test(text)) return 'timeout'
  if (/ECONNREFUSED|ECONNRESET|EHOSTUNREACH|ENETUNREACH|EPIPE|EADDRNOTAVAIL/u.test(text)) return 'connect'
  return 'transport'
}

/** One sentence that names the stage and quotes what the network said. */
export function transportMessage(stage, base, error) {
  const code = describeError(error)
  let host = base
  let port = ''
  try {
    const parsed = new URL(base)
    host = parsed.hostname
    port = parsed.port === '' ? (parsed.protocol === 'https:' ? '443' : '80') : parsed.port
  } catch {
    // The URL was validated on save; keep the raw string if it is not.
  }
  if (stage === 'resolve') {
    return `AryaSearch could not be reached at ${base} - stage: name resolution. The name "${host}" did not resolve (${code}). A MagicDNS name resolves only while Tailscale is running and signed in on this machine; an IP address, or the fallback URL, works without it.`
  }
  if (stage === 'tls') {
    return `AryaSearch could not be reached at ${base} - stage: TLS. The secure connection to "${host}" was refused (${code}). A Tailscale HTTPS name needs tailscale serve running on the host with a valid certificate; an http:// address to the instance's own port avoids certificates altogether.`
  }
  if (stage === 'timeout') {
    return `AryaSearch could not be reached at ${base} - stage: no answer in time (${code}). The address resolved, but nothing replied: the instance may be stopped, or a firewall is dropping the packets.`
  }
  if (stage === 'connect') {
    return `AryaSearch could not be reached at ${base} - stage: TCP connection. Nothing accepted a connection on ${host}:${port} (${code}). The instance is stopped, bound to another interface, or a firewall is dropping the packets.`
  }
  return `AryaSearch could not be reached at ${base} - stage: connection (${code}). Check the network path between this machine and the host.`
}

/**
 * Build the search URL for one query.
 * @param {object} settings the normalized settings.
 * @param {string} query the user's query, forwarded verbatim (bangs included).
 * @returns {string} the absolute URL.
 */
export function buildSearchUrl(settings, query, base) {
  const target = typeof base === 'string' && base !== '' ? base : activeBaseURL(settings)
  const url = new URL(`${target}/search`)
  url.searchParams.set('q', query)
  url.searchParams.set('format', 'json')
  if (settings.language !== '') url.searchParams.set('language', settings.language)
  if (settings.safesearch !== '') url.searchParams.set('safesearch', settings.safesearch)
  if (settings.categories !== '') url.searchParams.set('categories', settings.categories)
  if (settings.timeRange !== '') url.searchParams.set('time_range', settings.timeRange)
  return url.toString()
}

/**
 * The request headers, including whichever authentication the settings name.
 * @param {object} settings the normalized settings.
 * @param {() => Promise<string | undefined>} resolveToken resolves the credential reference.
 * @returns {Promise<Record<string, string>>} the headers.
 */
export async function authHeaders(settings, resolveToken) {
  const headers = { accept: 'application/json', 'user-agent': 'aryacode-polish/aryasearch' }
  if (settings.auth === 'header') {
    for (const [key, value] of Object.entries(settings.headers ?? {})) headers[key] = value
    return headers
  }
  if (settings.auth === 'basic') {
    headers.authorization = `Basic ${Buffer.from(`${settings.basicUser}:${settings.basicPass}`).toString('base64')}`
    return headers
  }
  if (settings.auth === 'bearer') {
    const referenced = settings.tokenRef === '' ? undefined : await resolveToken()
    const token = referenced !== undefined && referenced !== '' ? referenced : settings.token
    if (token === undefined || token === '') {
      throw new AryaSearchError('AryaSearch bearer authentication has no token: set a credential reference or a token in the AryaSearch card.', ARYASEARCH_ERRORS.notConfigured)
    }
    headers.authorization = `Bearer ${token}`
  }
  return headers
}

/** Decode the handful of entities SearXNG result text carries. */
function decodeEntities(text) {
  return String(text)
    .replace(/&amp;/gu, '&')
    .replace(/&lt;/gu, '<')
    .replace(/&gt;/gu, '>')
    .replace(/&quot;/gu, '"')
    .replace(/&#39;/gu, "'")
    .replace(/\s+/gu, ' ')
    .trim()
}

/**
 * Map one SearXNG JSON body to the seam's search result.
 * @param {object} body the parsed JSON.
 * @returns {{ result: { sources: object[], content?: string, truncated: boolean }, diagnostics: object }} the
 *   normalized result and what the Test button reports.
 */
export function isUsableResultUrl(url) {
  if (typeof url !== 'string' || url === '') return false
  // The WHATWG parser forgives `http:///path` and treats `path`'s first word as
  // the host, so the raw text is checked first: a scheme, then a host at once.
  if (!/^https?:\/\/[^\s/?#]/i.test(url)) return false
  try {
    const parsed = new URL(url)
    return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.hostname !== ''
  } catch {
    return false
  }
}

export function mapSearchResponse(body) {
  const seen = new Set()
  const sources = []
  for (const item of Array.isArray(body?.results) ? body.results : []) {
    const url = typeof item?.url === 'string' ? item.url : ''
    if (!isUsableResultUrl(url) || seen.has(url)) continue
    seen.add(url)
    const title = typeof item.title === 'string' ? decodeEntities(item.title) : ''
    const snippet = typeof item.content === 'string' ? decodeEntities(item.content) : ''
    const publishedAt = typeof item.publishedDate === 'string' ? item.publishedDate : ''
    sources.push({
      url,
      ...(title === '' ? {} : { title }),
      ...(snippet === '' ? {} : { snippet }),
      ...(publishedAt === '' ? {} : { publishedAt }),
    })
  }
  const answer = Array.isArray(body?.answers) && typeof body.answers[0]?.answer === 'string' ? decodeEntities(body.answers[0].answer) : ''
  const engines = [...new Set(sources.map(source => {
    const item = (body.results ?? []).find(candidate => candidate.url === source.url)
    return typeof item?.engine === 'string' ? item.engine : ''
  }).filter(engine => engine !== ''))]
  const unresponsive = Array.isArray(body?.unresponsive_engines)
    ? body.unresponsive_engines.filter(entry => Array.isArray(entry) && entry.length > 0).map(entry => ({ engine: String(entry[0]), reason: String(entry[1] ?? '') }))
    : []
  return {
    result: {
      sources,
      ...(answer === '' ? {} : { content: answer }),
      truncated: false,
    },
    diagnostics: { engines, unresponsive, resultCount: sources.length },
  }
}

/**
 * Race a fetch against the caller's signal and the configured timeout.
 * @param {object} settings the settings (for `timeoutMs`).
 * @param {AbortSignal | undefined} signal the caller's cancellation.
 * @returns {{ signal: AbortSignal, dispose: () => void, timedOut: () => boolean }} the
 *   combined signal and how to tell a timeout from a cancellation.
 */
function operationSignal(settings, signal) {
  const controller = new AbortController()
  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, settings.timeoutMs)
  const onAbort = () => controller.abort()
  if (signal !== undefined) {
    if (signal.aborted) controller.abort()
    else signal.addEventListener('abort', onAbort, { once: true })
  }
  return {
    signal: controller.signal,
    dispose: () => {
      clearTimeout(timer)
      signal?.removeEventListener('abort', onAbort)
    },
    timedOut: () => timedOut,
  }
}

/**
 * Run one search and return both the seam result and the diagnostics the card shows.
 * @param {object} options the search inputs.
 * @param {object} options.settings the normalized settings.
 * @param {{ query: string }} options.request the seam request.
 * @param {AbortSignal | undefined} options.signal the caller's cancellation.
 * @param {typeof fetch} [options.fetchImpl] a fetch override for tests.
 * @param {() => Promise<string | undefined>} [options.resolveToken] credential resolution.
 * @returns {Promise<{ result: object, diagnostics: object }>} the search outcome.
 */
export async function runSearch(options) {
  const { settings, request, signal } = options
  const fetchImpl = options.fetchImpl ?? fetch
  const resolveToken = options.resolveToken ?? (async () => undefined)
  if (!isConfigured(settings)) {
    throw new AryaSearchError('AryaSearch has no base URL yet: open Plugins > AryaSearch and save one.', ARYASEARCH_ERRORS.notConfigured, { stage: 'config' })
  }
  const query = typeof request?.query === 'string' ? request.query : ''
  if (query.trim() === '') throw new AryaSearchError('AryaSearch needs a non-empty query.', ARYASEARCH_ERRORS.http, { stage: 'request' })
  const base = typeof options.baseURL === 'string' && options.baseURL !== '' ? options.baseURL : activeBaseURL(settings)
  const url = buildSearchUrl(settings, query, base)
  const headers = await authHeaders(settings, resolveToken)
  const op = operationSignal(settings, signal)
  const started = Date.now()
  // A cancellation that arrived before dispatch never reaches fetch: report it as
  // the seam's cancellation instead of calling the network.
  if (op.signal.aborted) {
    op.dispose()
    if (op.timedOut()) throw new AryaSearchError(`AryaSearch did not answer within ${Math.round(settings.timeoutMs / 1000)}s (${base}) - stage: no answer in time.`, ARYASEARCH_ERRORS.network, { stage: 'timeout' })
    throw new AryaSearchError('The search was cancelled.', ARYASEARCH_ERRORS.aborted, { stage: 'abort' })
  }
  try {
    let response
    try {
      response = await fetchImpl(url, { method: 'GET', headers, redirect: 'manual', signal: op.signal })
    } catch (error) {
      if (op.timedOut()) throw new AryaSearchError(`AryaSearch did not answer within ${Math.round(settings.timeoutMs / 1000)}s (${base}) - stage: no answer in time.`, ARYASEARCH_ERRORS.network, { cause: error, stage: 'timeout' })
      if (signal?.aborted === true) throw new AryaSearchError('The search was cancelled.', ARYASEARCH_ERRORS.aborted, { cause: error, stage: 'abort' })
      const stage = transportStage(error)
      throw new AryaSearchError(transportMessage(stage, base, error), ARYASEARCH_ERRORS.network, { cause: error, stage })
    }
    if (response.status >= 300 && response.status < 400) {
      // A bang or an instance-level redirect: report the destination as the one source.
      const location = response.headers.get('location') ?? ''
      const destination = location === '' ? '' : new URL(location, settings.baseURL).toString()
      if (destination === '') {
        throw new AryaSearchError(`AryaSearch redirected (HTTP ${response.status}) without a destination - stage: HTTP status.`, ARYASEARCH_ERRORS.http, { stage: 'http' })
      }
      return {
        result: { sources: [{ url: destination, title: query }], truncated: false },
        diagnostics: { engines: [], unresponsive: [], resultCount: 1, redirect: destination, ms: Date.now() - started },
      }
    }
    if (!response.ok) {
      const status = response.status
      const hint = status === 401 || status === 403
        ? 'The instance answered without JSON. Enable "json" in its search.formats (settings.yml), and if it sits behind a proxy check the authentication in this card.'
        : status === 429
          ? 'The instance is rate limiting. Wait a moment, or relax its limiter for this client.'
          : `The instance answered HTTP ${status}.`
      throw new AryaSearchError(`AryaSearch was reached but refused the search (HTTP ${status}) - stage: HTTP status. ${hint}`, ARYASEARCH_ERRORS.http, { stage: 'http' })
    }
    const contentType = response.headers.get('content-type') ?? ''
    if (!contentType.includes('json')) {
      throw new AryaSearchError(`AryaSearch answered with ${contentType === '' ? 'an unknown content type' : contentType} instead of JSON - stage: JSON body. Enable "json" in its search.formats (settings.yml).`, ARYASEARCH_ERRORS.format, { stage: 'json' })
    }
    let body
    try {
      body = await response.json()
    } catch (error) {
      throw new AryaSearchError('AryaSearch returned a body that is not JSON - stage: JSON body.', ARYASEARCH_ERRORS.format, { cause: error, stage: 'json' })
    }
    const mapped = mapSearchResponse(body)
    return {
      result: mapped.result,
      diagnostics: { ...mapped.diagnostics, ms: Date.now() - started, url, base },
    }
  } finally {
    op.dispose()
  }
}

/**
 * Open one TCP connection and close it, resolving when the port accepts. This is
 * the step "fetch failed" hides: a refused port and a blocked packet both look
 * like the same generic error from fetch.
 * @param {string} host the host name or address.
 * @param {number} port the TCP port.
 * @param {number} timeoutMs how long to wait.
 * @returns {Promise<void>} resolves on connect, rejects with the OS error.
 */
function connectOnce(host, port, timeoutMs) {
  return new Promise((resolve, reject) => {
    const socket = netConnect({ host, port })
    let settled = false
    const finish = error => {
      if (settled) return
      settled = true
      socket.destroy()
      if (error === undefined) resolve()
      else reject(error)
    }
    socket.setTimeout(timeoutMs)
    socket.once('connect', () => finish())
    socket.once('timeout', () => finish(Object.assign(new Error(`no answer within ${timeoutMs} ms`), { code: 'ETIMEDOUT' })))
    socket.once('error', error => finish(error))
  })
}

/**
 * Prove the path to one instance in stages - name resolution, TCP connection,
 * HTTP status, JSON shape - and report what each stage saw. A failure names the
 * stage instead of collapsing into "fetch failed".
 * @param {string} baseURL the instance base address.
 * @param {{ timeoutMs?: number, lookupImpl?: Function, connectImpl?: Function, fetchImpl?: typeof fetch }} [options]
 *   injection points for the tests.
 * @returns {Promise<object>} the staged report.
 */
export async function diagnose(baseURL, options = {}) {
  const started = Date.now()
  const stages = []
  const timeoutMs = Math.max(1000, Number(options.timeoutMs) || 8000)
  const lookup = typeof options.lookupImpl === 'function' ? options.lookupImpl : dnsLookup
  const connect = typeof options.connectImpl === 'function' ? options.connectImpl : connectOnce
  const fetchImpl = options.fetchImpl ?? fetch
  let parsed
  try {
    parsed = new URL(baseURL)
  } catch {
    return { ok: false, baseURL, stage: 'config', error: 'The saved address is not a valid URL - stage: configuration.', stages, ms: Date.now() - started }
  }
  const host = parsed.hostname
  const port = Number(parsed.port === '' ? (parsed.protocol === 'https:' ? 443 : 80) : parsed.port)

  const at = Date.now()
  try {
    const addresses = await lookup(host, { all: true })
    const list = (Array.isArray(addresses) ? addresses : [addresses])
      .map(entry => (typeof entry === 'string' ? entry : entry?.address))
      .filter(value => typeof value === 'string' && value !== '')
    stages.push({ id: 'resolve', ok: true, ms: Date.now() - at, detail: list.join(', ') })
  } catch (error) {
    stages.push({ id: 'resolve', ok: false, ms: Date.now() - at, detail: describeError(error) })
    return { ok: false, baseURL, stage: 'resolve', error: transportMessage('resolve', baseURL, error), stages, ms: Date.now() - started }
  }

  const bt = Date.now()
  try {
    await connect(host, port, timeoutMs)
    stages.push({ id: 'connect', ok: true, ms: Date.now() - bt, detail: `TCP ${port} accepted` })
  } catch (error) {
    const classified = transportStage(error)
    const stage = classified === 'timeout' ? 'timeout' : classified === 'tls' ? 'tls' : 'connect'
    stages.push({ id: 'connect', ok: false, ms: Date.now() - bt, detail: describeError(error) })
    return { ok: false, baseURL, stage, error: transportMessage(stage, baseURL, error), stages, ms: Date.now() - started }
  }

  const ht = Date.now()
  const url = buildSearchUrl({ baseURL, language: '', safesearch: '', categories: '', timeRange: '' }, 'arya test', baseURL)
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  let response
  try {
    response = await fetchImpl(url, {
      method: 'GET',
      headers: { accept: 'application/json', 'user-agent': 'aryacode-polish/aryasearch' },
      redirect: 'manual',
      signal: controller.signal,
    })
  } catch (error) {
    const stage = controller.signal.aborted ? 'timeout' : transportStage(error)
    stages.push({ id: 'http', ok: false, ms: Date.now() - ht, detail: stage === 'timeout' ? `no answer within ${timeoutMs} ms` : describeError(error) })
    return { ok: false, baseURL, stage, error: transportMessage(stage, baseURL, error), stages, ms: Date.now() - started }
  } finally {
    clearTimeout(timer)
  }

  if (response.status >= 300 && response.status < 400) {
    const location = response.headers.get('location') ?? ''
    stages.push({ id: 'http', ok: true, ms: Date.now() - ht, detail: `HTTP ${response.status} redirect` })
    return { ok: true, baseURL, stages, ms: Date.now() - started, status: response.status, count: 1, redirect: location }
  }
  if (!response.ok) {
    stages.push({ id: 'http', ok: false, ms: Date.now() - ht, detail: `HTTP ${response.status}` })
    const hint = response.status === 401 || response.status === 403
      ? 'The instance answered, but not with JSON: enable "json" in its search.formats (settings.yml), and check the authentication in this card.'
      : response.status === 429
        ? 'The instance is rate limiting this machine.'
        : `The instance answered HTTP ${response.status}.`
    return { ok: false, baseURL, stage: 'http', status: response.status, error: `AryaSearch was reached but refused the search (HTTP ${response.status}) - stage: HTTP status. ${hint}`, stages, ms: Date.now() - started }
  }
  stages.push({ id: 'http', ok: true, ms: Date.now() - ht, detail: `HTTP ${response.status}` })

  const jt = Date.now()
  const contentType = response.headers.get('content-type') ?? ''
  if (!contentType.includes('json')) {
    const seen = contentType === '' ? 'no content type' : contentType
    stages.push({ id: 'json', ok: false, ms: Date.now() - jt, detail: seen })
    return { ok: false, baseURL, stage: 'json', status: response.status, error: `AryaSearch answered with ${seen} instead of JSON - stage: JSON body. Enable "json" in its search.formats (settings.yml).`, stages, ms: Date.now() - started }
  }
  let body
  try {
    body = await response.json()
  } catch {
    stages.push({ id: 'json', ok: false, ms: Date.now() - jt, detail: 'unparsable JSON' })
    return { ok: false, baseURL, stage: 'json', status: response.status, error: 'AryaSearch returned a body that is not JSON - stage: JSON body.', stages, ms: Date.now() - started }
  }
  const mapped = mapSearchResponse(body)
  stages.push({ id: 'json', ok: true, ms: Date.now() - jt, detail: `${mapped.result.sources.length} result(s)` })
  return { ok: true, baseURL, stages, ms: Date.now() - started, status: response.status, count: mapped.result.sources.length }
}

/**
 * Search the address in use, and - when the other address is saved and the
 * failure was transport, not the instance refusing - try that one too. HTTP and
 * JSON answers are never retried: the instance was reached, so the address is
 * not the problem.
 * @param {object} options the runSearch inputs, plus an optional explicit `baseURL`.
 * @returns {Promise<object>} the outcome, with `route` naming which address answered.
 */
export async function searchWithFallback(options) {
  const explicit = typeof options.baseURL === 'string' && options.baseURL !== '' ? options.baseURL : ''
  const primary = explicit !== '' ? explicit : activeBaseURL(options.settings)
  const alternate = explicit !== '' ? '' : alternateBaseURL(options.settings)
  const routeOf = base => (base === options.settings.baseURL ? 'primary' : 'fallback')
  try {
    const outcome = await runSearch({ ...options, baseURL: primary })
    return { ...outcome, route: routeOf(primary) }
  } catch (error) {
    const transport = error?.stage === 'resolve' || error?.stage === 'connect' || error?.stage === 'tls' || error?.stage === 'timeout'
    if (alternate === '' || alternate === primary || transport !== true || options.settings.autoFallback === false) throw error
    const outcome = await runSearch({ ...options, baseURL: alternate })
    return { ...outcome, route: routeOf(alternate), switchedFrom: primary }
  }
}

/**
 * Create the provider object `ctx.web.registerSearchProvider` expects.
 * @param {{ getSettings: () => object, resolveToken?: () => Promise<string | undefined>, fetchImpl?: typeof fetch }} options
 *   the settings source and the two injection points.
 * @returns {object} the provider.
 */
export function createAryaSearchProvider(options) {
  const provider = {
    id: ARYASEARCH_PROVIDER_ID,
    available: () => isConfigured(options.getSettings()),
    // No model-route credential is involved: a configured instance can search for
    // any route, which is what keeps web_search offered on a local model.
    ready: () => isConfigured(options.getSettings()),
    async search(request, signal) {
      const { result } = await searchWithFallback({
        settings: options.getSettings(),
        request,
        signal,
        fetchImpl: options.fetchImpl,
        resolveToken: options.resolveToken,
      })
      return result
    },
  }
  return provider
}
