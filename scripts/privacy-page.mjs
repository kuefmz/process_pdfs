// Static privacy policy. Keep it in step with src/lib/analytics.js.
import { SITE_URL as base, SITE_NAME as brand, REPO_URL as repo } from '../site.config.mjs'

const title = `Privacy policy | ${brand}`
const description = `How ${brand} handles your data: PDFs stay on your device, and optional Google Analytics runs only if you allow it.`

export const privacyPage = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title><meta name="description" content="${description}">
<meta name="author" content="Jenifer Tabita Ciuciu-Kiss">
<meta name="robots" content="index, follow"><meta name="theme-color" content="#087b70">
<link rel="canonical" href="${base}privacy/"><link rel="icon" type="image/png" href="/favicon.png"><link rel="apple-touch-icon" href="/brand.png"><link rel="stylesheet" href="/guide.css">
<meta property="og:type" content="website"><meta property="og:site_name" content="${brand}"><meta property="og:title" content="${title}"><meta property="og:description" content="${description}"><meta property="og:url" content="${base}privacy/"><meta property="og:image" content="${base}social-card.png">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${title}"><meta name="twitter:description" content="${description}"><meta name="twitter:image" content="${base}social-card.png">
</head>
<body>
<main class="guide-wrap">
<a class="guide-brand" href="../"><img src="/brand.png" width="42" height="42" alt=""><strong>${brand}</strong></a>
<h1>Privacy policy</h1>
<p>Last updated: 30 December 2026</p>
<p class="guide-note">Your PDFs, filenames, typed text and signature images stay in your browser. They are never uploaded to us or sent to Google.</p>

<h2>Who is responsible</h2>
<p>${brand} is run by Jenifer Tabita Ciuciu-Kiss, Switzerland. You can get in touch through <a href="https://www.linkedin.com/in/jenifer-tabita-ciuciu-kiss/" rel="noopener noreferrer">LinkedIn</a> or the <a href="${repo}/issues" rel="noopener noreferrer">project's issue tracker</a>. The issue tracker is public, so please don't post personal details there.</p>

<h2>Your documents</h2>
<p>The editor opens, changes and saves files inside your browser. There is no processing server and no account. Closing the page discards what you loaded.</p>

<h2>Hosting</h2>
<p>The site is hosted on GitHub Pages. When you open a page, GitHub receives technical data such as your IP address and may log it for security. See the <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement" rel="noopener noreferrer">GitHub privacy statement</a>.</p>

<h2>Optional analytics</h2>
<p>If you choose “Allow analytics”, we load Google Tag Manager and Google Analytics 4 to learn which tools are useful and where they fail. Until then, no request is made to Google. The legal basis is your consent.</p>
<p>Google Analytics then receives:</p>
<ul>
<li>the pages you visit, the site that referred you, your browser and device type, and an approximate location</li>
<li>each PDF you open or download, and each use of a tool, such as merge or rotate, as a count</li>
<li>rough ranges for how many files and pages a document has, such as “2-5”</li>
<li>the general kind of error if something fails, such as “encrypted”</li>
<li>clicks on the Buy Me a Coffee links</li>
</ul>
<p>It never receives document contents, filenames, text you type, signature images or full error messages. Advertising features and ad personalisation are off.</p>
<p>Google acts as our service provider and may process this data outside Switzerland and the EU, including in the United States. See <a href="https://policies.google.com/technologies/partner-sites" rel="noopener noreferrer">how Google uses this information</a>.</p>

<h2>Cookies and storage</h2>
<ul>
<li><strong>pdfbyme-consent</strong> (local storage): remembers your choice. We ask again after about six months.</li>
<li><strong>_ga</strong> and <strong>_ga_*</strong> (cookies, only if you allow analytics): tell visits apart for up to two years.</li>
</ul>
<p><button type="button" class="guide-cta" data-consent-settings>Change cookie settings</button></p>
<p>If you switch analytics off, tracking stops at once and the Google Analytics cookies are deleted.</p>

<h2>External links</h2>
<p>Links to Buy Me a Coffee, GitHub and LinkedIn lead to other companies' sites, which have their own privacy policies.</p>

<h2>Your rights</h2>
<p>Under Swiss and, where it applies, EU data protection law you can ask for access to your data, or for it to be corrected or deleted. You can withdraw your consent at any time, and you can complain to a data protection authority. In Switzerland that is the <a href="https://www.edoeb.admin.ch/en" rel="noopener noreferrer">FDPIC</a>.</p>
<nav class="guide-nav" aria-label="Site"><a href="../">Back to the PDF editor</a></nav>
</main>
<script type="module" src="/src/main.jsx"></script>
</body>
</html>
`
