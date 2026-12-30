// Single source of truth for the public site. SITE_URL needs a trailing slash.
// Vite's base path, canonical URLs, sitemap, robots.txt and CNAME derive from it.
export const SITE_NAME = 'PDFbyMe'
export const SITE_URL = 'https://pdfbyme.com/'
export const BASE_PATH = new URL(SITE_URL).pathname
export const SUPPORT_URL = 'https://buymeacoffee.com/jenifertabitaciuciukiss'
export const REPO_URL = 'https://github.com/kuefmz/process_pdfs'

// Public identifiers, not secrets. See ANALYTICS.md.
export const GTM_ID = 'GTM-KT4QK8B7'
export const GA_MEASUREMENT_ID = 'G-K9FSWZ7NVZ'
