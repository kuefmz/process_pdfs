// Privacy boundary for analytics. Only the events and values listed here can
// leave the page. There is no parameter that accepts free text, so document
// contents, filenames, typed text, signatures and raw error messages cannot be
// sent, even by mistake. Add new values here and document them in ANALYTICS.md.
import { GTM_ID, GA_MEASUREMENT_ID, SUPPORT_URL } from '../../site.config.mjs'
import { readConsent, saveConsent } from './consent.js'

export const TOOLS = ['merge', 'split', 'reorder', 'rotate', 'delete', 'text', 'signature']
const COUNT_RANGES = ['0', '1', '2-5', '6-20', '21-50', '51+']
const oneOf = values => value => values.includes(value)
const toolList = value => typeof value === 'string' && value.split(',').every(oneOf([...TOOLS, 'none']))

export const EVENTS = {
  pdf_uploaded: { page_count: oneOf(COUNT_RANGES) },
  ...Object.fromEntries(TOOLS.map(tool => [`feature_${tool}`, {}])),
  pdf_downloaded: { operations: toolList, file_count: oneOf(COUNT_RANGES), page_count: oneOf(COUNT_RANGES) },
  pdf_error: {
    error_stage: oneOf(['import', 'preview', 'signature', 'export']),
    error_type: oneOf(['encrypted', 'invalid_pdf', 'invalid_image', 'memory', 'unknown']),
  },
  support_click: { placement: oneOf(['header', 'footer', 'guide']) },
}
const PARAMS = [...new Set(Object.values(EVENTS).flatMap(Object.keys))]

export function countRange(n) {
  if (!(n > 0)) return '0'
  if (n === 1) return '1'
  if (n <= 5) return '2-5'
  if (n <= 20) return '6-20'
  if (n <= 50) return '21-50'
  return '51+'
}

// The message is inspected here and never sent.
export function errorType(err) {
  const message = String(err?.message || '')
  if (/encrypt|password/i.test(message)) return 'encrypted'
  if (/signature image/i.test(message)) return 'invalid_image'
  if (/memory|allocation|array length|canvas/i.test(message)) return 'memory'
  if (/pdf|parse|xref|trailer|header/i.test(message)) return 'invalid_pdf'
  return 'unknown'
}

// Which features shaped the exported document, worked out from editor state.
export function exportOperations(files, pages, overlays) {
  const used = new Set()
  const order = new Map(files.map((f, i) => [f.id, i]))
  const imported = files.filter(f => pages.some(p => p.fileId === f.id))
  if (imported.length > 1) used.add('merge')
  if (pages.length < files.reduce((sum, f) => sum + f.pageCount, 0)) used.add('split')
  if (pages.some((p, i) => {
    const previous = pages[i - 1]
    if (!previous) return false
    const step = order.get(p.fileId) - order.get(previous.fileId)
    return step < 0 || (step === 0 && p.pageIndex < previous.pageIndex)
  })) used.add('reorder')
  if (pages.some(p => p.rotate)) used.add('rotate')
  const placed = pages.flatMap(p => overlays[p.id] || [])
  if (placed.some(o => o.type === 'text' && o.text)) used.add('text')
  if (placed.some(o => o.type === 'signature')) used.add('signature')
  return TOOLS.filter(t => used.has(t)).join(',') || 'none'
}

export function createAnalytics(win, { enabled = true } = {}) {
  let active = false
  let loaded = false

  function gtag() {
    // Google's tag requires the arguments object itself, not an array.
    win.dataLayer.push(arguments)
  }

  function start() {
    if (!enabled || active) return
    active = true
    win.dataLayer = win.dataLayer || []
    win[`ga-disable-${GA_MEASUREMENT_ID}`] = false
    if (!loaded) {
      gtag('consent', 'default', {
        analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
        functionality_storage: 'denied', personalization_storage: 'denied', security_storage: 'granted',
      })
      gtag('set', 'ads_data_redaction', true)
    }
    gtag('consent', 'update', { analytics_storage: 'granted' })
    if (loaded) return
    loaded = true
    win.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' })
    const script = win.document.createElement('script')
    script.async = true
    script.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`
    win.document.head.appendChild(script)
  }

  function stop() {
    if (loaded) {
      gtag('consent', 'update', { analytics_storage: 'denied' })
      win[`ga-disable-${GA_MEASUREMENT_ID}`] = true
    }
    active = false
    const host = win.location.hostname
    for (const cookie of (win.document.cookie || '').split(';')) {
      const name = cookie.split('=')[0].trim()
      if (!/^_ga(_|$)/.test(name)) continue
      for (const domain of ['', `; domain=${host}`, `; domain=.${host.replace(/^www\./, '')}`]) {
        win.document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domain}`
      }
    }
  }

  function track(event, params = {}) {
    const allowed = Object.hasOwn(EVENTS, event) && EVENTS[event]
    if (!active || !allowed) return false
    // Tag Manager remembers earlier values, so every parameter is reset.
    const message = { event, ...Object.fromEntries(PARAMS.map(p => [p, undefined])) }
    for (const [name, isValid] of Object.entries(allowed)) {
      if (!isValid(params[name])) return false
      message[name] = params[name]
    }
    win.dataLayer.push(message)
    return true
  }

  return {
    enabled,
    track,
    // One event per use, so the event count is the number of uses.
    trackTool: tool => track(`feature_${tool}`),
    // One download event per PDF. Merging and splitting are counted here because
    // they are only known once the final document exists.
    trackDownload(operations, fileCount, pageCount) {
      track('pdf_downloaded', { operations, file_count: countRange(fileCount), page_count: countRange(pageCount) })
      for (const tool of ['merge', 'split']) if (operations.split(',').includes(tool)) track(`feature_${tool}`)
    },
    trackError(stage, err) {
      track('pdf_error', { error_stage: stage, error_type: errorType(err) })
    },
    status: () => readConsent(win),
    setConsent(granted) {
      saveConsent(granted, win)
      if (granted) start()
      else stop()
    },
    init() {
      if (!enabled) return
      if (readConsent(win) === 'granted') start()
      // Support links appear in the editor and in the static guides.
      const onLink = e => {
        const link = e.target.closest?.(`a[href^="${SUPPORT_URL}"]`)
        if (!link) return
        const placement = link.closest('.brand-header') ? 'header' : link.closest('.app-footer') ? 'footer' : 'guide'
        track('support_click', { placement })
      }
      win.document.addEventListener('click', onLink)
      win.document.addEventListener('auxclick', e => { if (e.button === 1) onLink(e) })
    },
  }
}

// Only the production domain reports data, so local builds, previews and forks
// stay silent. Set VITE_ANALYTICS_TEST=1 to try the consent flow locally.
let instance
export function analytics() {
  if (!instance) {
    const enabled = window.location.hostname === 'pdfbyme.com' || import.meta.env?.VITE_ANALYTICS_TEST === '1'
    instance = createAnalytics(window, { enabled })
  }
  return instance
}
