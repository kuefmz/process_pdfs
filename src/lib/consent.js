// Analytics consent. Nothing from Google is requested until the visitor opts in.
export const CONSENT_KEY = 'pdfbyme-consent'
export const CONSENT_VERSION = 1
const MAX_AGE_MS = 180 * 24 * 60 * 60 * 1000 // Ask again after about six months.

// Returns 'granted', 'denied', or null when the visitor has not decided.
export function readConsent(win = window, now = Date.now()) {
  try {
    const saved = JSON.parse(win.localStorage.getItem(CONSENT_KEY))
    if (saved?.version !== CONSENT_VERSION) return null
    if (!(now - saved.savedAt < MAX_AGE_MS)) return null
    return saved.analytics === true ? 'granted' : 'denied'
  } catch {
    return null
  }
}

export function saveConsent(granted, win = window, now = Date.now()) {
  try {
    win.localStorage.setItem(CONSENT_KEY, JSON.stringify({ version: CONSENT_VERSION, analytics: granted, savedAt: now }))
  } catch {
    // Storage can be blocked. The choice then applies to this page view only.
  }
}
