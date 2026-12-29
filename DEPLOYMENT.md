# Deployment Guide

Pagefold PDF is a frontend-only React application. All PDF operations take place on the client.

```sh
npm ci
npm test
npm run build
```

The build generates the SEO guide pages and sitemap, then bundles the application and the matching PDF.js worker into `dist/`. GitHub Actions deploys this directory to the `gh-pages` branch on pushes to `main`.

Live site: https://kuefmz.github.io/process_pdfs/

Sitemap: https://kuefmz.github.io/process_pdfs/sitemap.xml

Submit the sitemap through a verified Google Search Console property for the project URL. The static `robots.txt` is provided under the project path; on github.io only the host-level robots file is authoritative, so use Search Console for sitemap discovery.

When moving to a new domain, update Vite's base path, canonical/OG URLs in `index.html`, the generation base in `scripts/generate-seo.mjs`, and the README links.
