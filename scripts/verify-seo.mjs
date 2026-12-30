// Verify the production output, not just the source templates. Fail the Pages
// deployment on a missing landing page, canonical, app bundle or linked asset.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { SITE_URL, BASE_PATH, GTM_ID, GA_MEASUREMENT_ID } from '../site.config.mjs'
import { topics } from './seo-topics.mjs'

const editorPages = ['', ...topics.map(t => t.slug+'/')]
const pages = [...editorPages, 'privacy/']
const titles = new Set()
const descriptions = new Set()
const sitemap = readFileSync('dist/sitemap.xml','utf8')
const urls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1])
assert.deepEqual(urls,pages.map(p=>SITE_URL+p),'sitemap lists all canonical URLs')

for (const page of pages) {
  const html = readFileSync(resolve('dist',page,'index.html'),'utf8')
  const title = html.match(/<title>(.*?)<\/title>/)?.[1]
  const description = html.match(/<meta name="description" content="([^"]+)"/)?.[1]
  assert.ok(title && description, page+' has title and description')
  assert.ok(!titles.has(title), page+' title is unique')
  assert.ok(!descriptions.has(description), page+' description is unique')
  titles.add(title); descriptions.add(description)
  assert.ok(html.includes(`rel="canonical" href="${SITE_URL+page}"`),page+' canonical')
  assert.ok(html.includes(`property="og:url" content="${SITE_URL+page}"`),page+' Open Graph URL')
  assert.ok(html.includes(`content="${SITE_URL}social-card.png"`),page+' social image')
  if (editorPages.includes(page)) {
    assert.ok(html.includes('id="root"'),page+' functional PDF editor')
    assert.ok(html.includes('id="pdf-guide"'),page+' crawlable guide')
    assert.ok(html.includes(`href="${page?'../':'./'}privacy/"`),page+' links to the privacy policy')
  }
  assert.equal((html.match(/<h1\b/g)||[]).length,1,page+' one static H1')
  const bundle = html.match(/<script type="module"[^>]+src="([^"]+)"/)?.[1]
  assert.ok(bundle?.startsWith(BASE_PATH+'assets/'),page+' Vite app entry')
  assert.ok(existsSync(resolve('dist',bundle.slice(BASE_PATH.length))),page+' JS asset exists')
  for (const asset of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const value=asset[1]
    if(value.startsWith(BASE_PATH) && !value.startsWith('//')) {
      assert.ok(existsSync(resolve('dist',value.slice(BASE_PATH.length).split('#')[0])),page+' asset exists: '+value)
    }
  }
  for(const block of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    assert.doesNotThrow(()=>JSON.parse(block[1]),page+' valid structured data')
  }
  assert.ok(!html.includes('%SITE_URL%'),page+' canonical URL resolved')
  assert.ok(!/pagefold|github\.io/i.test(html),page+' has no trace of the old brand or address')
  assert.ok(!/googletagmanager|google-analytics/i.test(html.replace(/<main[\s\S]*<\/main>/,'')),page+' loads no Google code before consent')
  for (const related of editorPages.includes(page) ? topics.filter(t=>t.slug+'/'!==page) : []) {
    assert.ok(html.includes(`href="${page?'../':'./'}${related.slug}/"`), page+' links to '+related.slug)
  }
}
assert.equal(readFileSync('dist/CNAME','utf8').trim(),new URL(SITE_URL).hostname,'CNAME keeps the custom domain')
assert.ok(readFileSync('dist/robots.txt','utf8').includes(`Sitemap: ${SITE_URL}sitemap.xml`),'robots.txt sitemap')
const scripts = readdirSync('dist/assets').filter(f=>f.endsWith('.js')).map(f=>readFileSync(resolve('dist/assets',f),'utf8')).join('')
assert.ok(scripts.includes(GTM_ID)&&scripts.includes(GA_MEASUREMENT_ID),'analytics IDs are bundled')
console.log(`SEO verification passed: ${pages.length} indexable pages, unique metadata, valid sitemap, internal links and bundled assets.`)
