// Generate crawlable, functional PDF editor landing pages and sitemap.
// No network, accounts or build-time credentials are needed.
import { mkdirSync, writeFileSync } from 'node:fs'
import { SITE_URL as base, SITE_NAME as brand, SUPPORT_URL as support, REPO_URL as repo } from '../site.config.mjs'
import { privacyPage } from './privacy-page.mjs'
import { topics } from './seo-topics.mjs'

const escape = text => text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
const nav = current => topics.filter(t => t.slug !== current).map(t => `<a href="../${t.slug}/">${escape(t.name)}</a>`).join('')
const schema = item => JSON.stringify({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type':'WebPage', '@id':base+item.slug+'/#webpage', url:base+item.slug+'/',
      name:item.title+' | '+brand, description:item.description,
      isPartOf:{'@id':base+'#website'}, mainEntity:{'@id':base+'#app'},
      breadcrumb:{'@id':base+item.slug+'/#breadcrumbs'},
      inLanguage:'en',
    },
    {
      '@type':'WebSite', '@id':base+'#website', url:base, name:brand, inLanguage:'en',
    },
    {
      '@type':'WebApplication', '@id':base+'#app', url:base, name:brand,
      applicationCategory:'UtilitiesApplication', operatingSystem:'Any modern web browser',
      browserRequirements:'Requires JavaScript', isAccessibleForFree:true,
      description:'Free browser-based PDF editor for merging, splitting, reordering, deleting, rotating and signing PDF pages, and adding text.',
      offers:{'@type':'Offer',price:'0',priceCurrency:'CHF'},
      author:{'@type':'Person',name:'Jenifer Tabita Ciuciu-Kiss',url:'https://www.linkedin.com/in/jenifer-tabita-ciuciu-kiss/'},
    },
    {
      '@type':'BreadcrumbList','@id':base+item.slug+'/#breadcrumbs',itemListElement:[
        {'@type':'ListItem',position:1,name:brand,item:base},
        {'@type':'ListItem',position:2,name:item.name,item:base+item.slug+'/'},
      ],
    },
  ],
}).replace(/</g,'\\u003c')

for (const item of topics) {
  const url = base + item.slug + '/'
  const title = item.title + ' | '+brand
  const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)}</title><meta name="description" content="${escape(item.description)}">
<meta name="author" content="Jenifer Tabita Ciuciu-Kiss">
<meta name="robots" content="index, follow, max-image-preview:large"><meta name="theme-color" content="#087b70">
<link rel="canonical" href="${url}"><link rel="icon" type="image/png" href="/favicon.png"><link rel="apple-touch-icon" href="/brand.png"><link rel="stylesheet" href="/guide.css">
<link rel="sitemap" type="application/xml" href="${base}sitemap.xml">
<meta property="og:type" content="website"><meta property="og:site_name" content="${brand}"><meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(item.description)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${base}social-card.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${brand}: free private PDF workspace">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escape(title)}"><meta name="twitter:description" content="${escape(item.description)}"><meta name="twitter:image" content="${base}social-card.png">
<script type="application/ld+json">${schema(item)}</script>
</head>
<body>
<div id="root" data-page-title="${escape(item.title)}" data-page-summary="${escape(item.intro)}">
  <section class="guide-wrap"><h1>${escape(item.title)}</h1><p>${escape(item.intro)}</p><noscript><p>Enable JavaScript to use the editor on this page. The instructions below explain the workflow.</p></noscript></section>
</div>
<section id="pdf-guide" class="guide-wrap" aria-labelledby="guide-title">
<nav aria-label="Breadcrumb" class="guide-breadcrumb"><a href="../">PDF editor</a><span aria-hidden="true">/</span><span aria-current="page">${escape(item.name)}</span></nav>
<h2 id="guide-title">How to ${escape(item.name.toLowerCase())}</h2><ol>${item.steps.map(s=>`<li>${escape(s)}</li>`).join('')}</ol>
<a class="guide-cta" href="#editor">Use the free ${escape(item.name.toLowerCase())} tool</a>
<p class="guide-note">Files stay on your device. No account is needed, and your original PDF is not overwritten.</p>
<h2>Practical tips</h2>${item.tips.map(s=>`<p>${escape(s)}</p>`).join('')}
<h2>Frequently asked questions</h2>${item.faq.map(([q,a])=>`<details><summary>${escape(q)}</summary><p>${escape(a)}</p></details>`).join('')}
<h2>Other free PDF tools</h2>
<nav class="guide-nav" aria-label="Other PDF tools"><a href="../">PDF editor</a>${nav(item.slug)}<a href="${repo}">Source code</a><a href="${support}" rel="noopener noreferrer">Buy me a coffee</a><a href="../privacy/">Privacy policy</a></nav>
</section>
<script type="module" src="/src/main.jsx"></script>
</body>
</html>\n`
  mkdirSync(item.slug, {recursive: true})
  writeFileSync(item.slug+'/index.html', page)
}
writeFileSync('public/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[base,...topics.map(t=>base+t.slug+'/'),base+'privacy/'].map(url=>`  <url><loc>${url}</loc></url>`).join('\n')}\n</urlset>\n`)
writeFileSync('public/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${base}sitemap.xml\n`)
mkdirSync('privacy', {recursive: true})
writeFileSync('privacy/index.html', privacyPage)
// GitHub Pages reads the custom domain from this file on every deployment.
writeFileSync('public/CNAME', new URL(base).hostname+'\n')
