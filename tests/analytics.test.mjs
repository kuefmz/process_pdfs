import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createAnalytics, countRange, EVENTS, errorType, exportOperations } from '../src/lib/analytics.js'
import { CONSENT_KEY, readConsent, saveConsent } from '../src/lib/consent.js'
import { GTM_ID, GA_MEASUREMENT_ID } from '../site.config.mjs'

function fakeWindow(cookie = '') {
  const store = new Map(), scripts = [], cookieWrites = []
  return {
    scripts, cookieWrites,
    location: { hostname: 'pdfbyme.com' },
    localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
    document: {
      get cookie() { return cookie }, set cookie(v) { cookieWrites.push(v) },
      createElement: () => ({}), head: { appendChild: s => scripts.push(s) }, addEventListener() {},
    },
  }
}
const events = win => (win.dataLayer || []).filter(m => m.event && m.event !== 'gtm.js')

test('nothing loads or is recorded before consent, or after declining', () => {
  const win = fakeWindow(), a = createAnalytics(win)
  a.init()
  assert.equal(a.track('feature_rotate'), false)
  a.setConsent(false)
  assert.equal(a.track('feature_rotate'), false)
  assert.equal(win.scripts.length, 0)
  assert.equal(win.dataLayer, undefined)
  assert.equal(a.status(), 'denied')
})
test('consent loads the container once, with advertising denied before analytics is granted', () => {
  const win = fakeWindow(), a = createAnalytics(win)
  a.init(); a.setConsent(true); a.setConsent(true)
  assert.equal(win.scripts.length, 1)
  assert.ok(win.scripts[0].src.endsWith(`gtm.js?id=${GTM_ID}`))
  const [first, , update, load] = win.dataLayer.map(m => m.length === undefined ? m : Array.from(m))
  assert.deepEqual(first.slice(0, 2), ['consent', 'default'])
  for (const key of ['analytics_storage', 'ad_storage', 'ad_user_data', 'ad_personalization']) assert.equal(first[2][key], 'denied')
  assert.deepEqual(update, ['consent', 'update', { analytics_storage: 'granted' }])
  assert.equal(load.event, 'gtm.js')
})
test('a saved opt-in starts analytics on the next page', () => {
  const win = fakeWindow()
  saveConsent(true, win)
  createAnalytics(win).init()
  assert.equal(win.scripts.length, 1)
})
test('withdrawing consent stops events, disables GA and removes its cookies', () => {
  const win = fakeWindow('_ga=1; theme=x; _ga_K9FSWZ7NVZ=2'), a = createAnalytics(win)
  a.setConsent(true); a.setConsent(false)
  assert.equal(a.track('feature_rotate'), false)
  assert.equal(win[`ga-disable-${GA_MEASUREMENT_ID}`], true)
  assert.ok(win.cookieWrites.some(c => c.startsWith('_ga=;') && c.includes('domain=.pdfbyme.com')))
  assert.ok(!win.cookieWrites.some(c => c.startsWith('theme')))
})
test('consent expires and unreadable values count as undecided', () => {
  const win = fakeWindow()
  saveConsent(true, win, 0)
  assert.equal(readConsent(win, 1000), 'granted')
  assert.equal(readConsent(win, 200 * 864e5), null)
  win.localStorage.setItem(CONSENT_KEY, 'broken')
  assert.equal(readConsent(win), null)
})
test('free text, filenames and unknown events can never be recorded', () => {
  const win = fakeWindow(), a = createAnalytics(win)
  a.setConsent(true)
  assert.equal(a.track('feature_secret-contract.pdf'), false)
  assert.equal(a.track('pdf_downloaded', { operations: 'merge,secret.pdf', file_count: '1', page_count: '1' }), false)
  assert.equal(a.track('custom', { a: 1 }), false)
  assert.equal(a.track('toString'), false)
  a.track('pdf_downloaded', { operations: 'merge', file_count: '2-5', page_count: '1', filename: 'secret.pdf' })
  a.trackError('import', new Error('Error loading secret.pdf: Input document is encrypted'))
  assert.equal(events(win).length, 2)
  assert.ok(!JSON.stringify(win.dataLayer).includes('secret'))
  assert.equal(events(win)[1].error_type, 'encrypted')
  assert.ok('operations' in events(win)[1] && events(win)[1].operations === undefined, 'earlier values are reset')
})
test('every use is counted, and disabled sites stay silent', () => {
  const win = fakeWindow(), a = createAnalytics(win)
  a.trackTool('rotate')
  a.setConsent(true); a.trackTool('rotate'); a.trackTool('rotate')
  assert.deepEqual(events(win).map(e => e.event), ['feature_rotate', 'feature_rotate'])
  const off = fakeWindow(), b = createAnalytics(off, { enabled: false })
  b.init(); b.setConsent(true)
  assert.equal(off.scripts.length, 0)
})
test('counts and errors are reduced to broad groups', () => {
  assert.deepEqual([0, 1, 5, 6, 21, 500].map(countRange), ['0', '1', '2-5', '6-20', '21-50', '51+'])
  assert.equal(errorType(new Error('Failed to parse PDF document')), 'invalid_pdf')
  assert.equal(errorType(new RangeError('Array buffer allocation failed')), 'memory')
  assert.equal(errorType(new Error('A signature image could not be read. Please use a valid PNG or JPEG.')), 'invalid_image')
  assert.equal(errorType(undefined), 'unknown')
})
test('exported operations reflect the final document', () => {
  const files = [{ id: 'a', pageCount: 2 }, { id: 'b', pageCount: 1 }]
  const page = (fileId, pageIndex, rotate = 0) => ({ id: `${fileId}-${pageIndex}`, fileId, pageIndex, rotate })
  assert.equal(exportOperations([files[0]], [page('a', 0), page('a', 1)], {}), 'none')
  assert.equal(exportOperations(files, [page('a', 0), page('a', 1), page('b', 0)], {}), 'merge')
  assert.equal(exportOperations(files, [page('b', 0), page('a', 0, 90)], { 'a-0': [{ type: 'text', text: 'x' }, { type: 'signature' }] }), 'merge,split,reorder,rotate,text,signature')
  assert.equal(exportOperations([files[0]], [page('a', 0)], { 'a-1': [{ type: 'signature' }] }), 'split')
})
test('each download is one event, and counts a merge or split when the document has one', () => {
  const win = fakeWindow(), a = createAnalytics(win)
  a.setConsent(true)
  a.trackDownload('merge,split,rotate', 2, 3)
  a.trackDownload('none', 1, 1)
  assert.deepEqual(events(win).map(e => e.event), ['pdf_downloaded', 'feature_merge', 'feature_split', 'pdf_downloaded'])
})
test('the Tag Manager trigger forwards exactly the events the site can send', () => {
  const container = JSON.parse(readFileSync(new URL('../analytics/gtm-container.json', import.meta.url)))
  const pattern = new RegExp(container.containerVersion.trigger[0].customEventFilter[0].parameter[1].value)
  for (const name of Object.keys(EVENTS)) assert.match(name, pattern)
  assert.doesNotMatch('gtm.js', pattern)
})
