# Deployment Guide

Pagefold PDF is a frontend-only React application. All PDF operations take place on the client.

```sh
npm ci
npm test
npm run build
```

The build generates the functional SEO landing pages and sitemap, then bundles the application and the matching PDF.js worker into `dist/`. GitHub Actions deploys this directory to the `gh-pages` branch on pushes to `main`.

Live site: https://kuefmz.github.io/process_pdfs/

Sitemap: https://kuefmz.github.io/process_pdfs/sitemap.xml

Submit the sitemap through a verified Google Search Console property for the project URL. The static `robots.txt` is provided under the project path; on github.io only the host-level robots file is authoritative, so use Search Console for sitemap discovery.

When moving to a new domain, set `SITE_URL` in `site.config.mjs` to the final HTTPS address (with a trailing slash), update the README links, and configure the custom domain and DNS in GitHub Pages. Vite derives the base path and the generator updates canonical URLs, social metadata, robots.txt and sitemap.xml. The build verifies all generated pages. Once the new domain resolves, verify it in Search Console and submit the new sitemap.
