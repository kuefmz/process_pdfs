# Deployment Guide

PDFbyMe is a frontend-only React application. All PDF operations take place on the client.

```sh
npm ci
npm test
npm run build
```

The build generates the functional SEO landing pages and sitemap, then bundles the application and the matching PDF.js worker into `dist/`. GitHub Actions deploys this directory to the `gh-pages` branch on pushes to `main`.

Live site: https://pdfbyme.com/

Sitemap: https://pdfbyme.com/sitemap.xml

## Domain

| Item | Value |
| --- | --- |
| Domain | pdfbyme.com, registered at Hostpoint |
| Hosting | GitHub Pages, `gh-pages` branch of `kuefmz/process_pdfs` |
| Custom domain | `pdfbyme.com`, from `public/CNAME` |

DNS records at Hostpoint for the website:

| Name | Type | Value |
| --- | --- | --- |
| `pdfbyme.com` | A | `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` |
| `pdfbyme.com` | AAAA | `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153` |
| `www.pdfbyme.com` | CNAME | `kuefmz.github.io` |

GitHub redirects `www.pdfbyme.com` and the former project address to `https://pdfbyme.com/`. It issues and renews the HTTPS certificate; "Enforce HTTPS" is a setting under Settings > Pages.

`public/CNAME` is generated from `SITE_URL` and must stay in the build: each deployment replaces the `gh-pages` branch, and without that file the custom domain is dropped.

## Search Console

The property is the domain property `sc-domain:pdfbyme.com`, verified with a `google-site-verification` TXT record at Hostpoint. Keep that record, or ownership is lost. The submitted sitemap is `https://pdfbyme.com/sitemap.xml`.

## Analytics

See [ANALYTICS.md](ANALYTICS.md) for account IDs, consent behaviour and events.

## Changing the domain

Set `SITE_URL` in `site.config.mjs` to the new HTTPS address with a trailing slash. The base path, canonical URLs, social metadata, robots.txt, sitemap.xml and CNAME follow from it. Then update the README links, the analytics hostname check in `src/lib/analytics.js`, the DNS records and Search Console.
