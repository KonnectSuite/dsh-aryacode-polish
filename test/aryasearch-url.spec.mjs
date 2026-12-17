/**
 * Result URLs that are not an absolute http(s) address are dropped.
 *
 * One engine returned `http:///go/v1/...` (empty host) in a live search. A
 * source the model cannot open is noise in the source list, so mapping keeps
 * only absolute http: and https: URLs with a host.
 */
import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { isUsableResultUrl, mapSearchResponse } from '../web/provider.js'

test('only absolute http(s) URLs with a host are usable', () => {
  assert.equal(isUsableResultUrl('https://example.com/a'), true)
  assert.equal(isUsableResultUrl('http://example.com'), true)
  assert.equal(isUsableResultUrl('http:///go/v1/broken'), false)
  assert.equal(isUsableResultUrl('ftp://files.example/x'), false)
  assert.equal(isUsableResultUrl('/relative/path'), false)
  assert.equal(isUsableResultUrl('javascript:alert(1)'), false)
  assert.equal(isUsableResultUrl(''), false)
  assert.equal(isUsableResultUrl(undefined), false)
})

test('a malformed URL from an engine is dropped and the good ones stay deduped', () => {
  const body = {
    results: [
      { url: 'http:///go/v1/broken', title: 'Broken', engine: 'brave' },
      { url: 'https://good.example/page', title: 'Good', content: 'snippet', engine: 'brave' },
      { url: 'https://good.example/page', title: 'Duplicate', engine: 'brave' },
      { url: 'https://second.example/', title: 'Second', engine: 'google cse' },
    ],
  }
  const { result, diagnostics } = mapSearchResponse(body)
  assert.deepEqual(result.sources.map(source => source.url), ['https://good.example/page', 'https://second.example/'])
  assert.equal(diagnostics.resultCount, 2)
  assert.deepEqual(diagnostics.engines, ['brave', 'google cse'])
})
