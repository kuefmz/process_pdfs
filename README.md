# Pagefold PDF

**A free, privacy-first PDF editor that works entirely in your browser.**

[![Build and deploy](https://github.com/kuefmz/process_pdfs/actions/workflows/deploy-frontend.yml/badge.svg)](https://github.com/kuefmz/process_pdfs/actions/workflows/deploy-frontend.yml)

[Open Pagefold PDF](https://kuefmz.github.io/process_pdfs/) · [Report a bug](https://github.com/kuefmz/process_pdfs/issues) · [Buy me a coffee](https://buymeacoffee.com/jenifertabitaciuciukiss)

![Pagefold PDF](public/social-card.png)

## Features

- [Merge PDFs](https://kuefmz.github.io/process_pdfs/merge-pdf/): combine documents and reorder pages.
- [Split PDFs](https://kuefmz.github.io/process_pdfs/split-pdf/): retain selected pages and export a new PDF.
- [Rotate PDF pages](https://kuefmz.github.io/process_pdfs/rotate-pdf/): rotate individual pages in either direction.
- [Place a signature](https://kuefmz.github.io/process_pdfs/sign-pdf/): use a PNG or JPEG image, then move and resize it on the document.
- [Reorder PDF pages](https://kuefmz.github.io/process_pdfs/reorder-pdf/): change the order of pages in a document.
- [Delete PDF pages](https://kuefmz.github.io/process_pdfs/delete-pdf-pages/): remove unwanted or blank pages.
- [Add text](https://kuefmz.github.io/process_pdfs/add-text-to-pdf/): add short notes and labels.

No account or PDF processing server; documents and signature images are processed locally. A visual signature is not a certificate-based digital signature.

## Development

```sh
npm ci
npm test
npm run dev
npm run build
```

The app uses React, Vite, PDF.js (preview) and pdf-lib (export). A PDF.js worker from the installed version is included by Vite. Annotation anchors are normalised to the visible rotated/cropped page; lengths are relative to its shorter side. See `src/lib/placement.js` and the regression tests for the export mapping.

`npm run seo` generates functional tool-specific landing pages and the sitemap; it also runs before each production build. Edit `scripts/seo-topics.mjs` for tool-specific content; the build validates all eight canonical URLs, metadata, internal links, assets and sitemap. To prepare for a new custom domain, update `site.config.mjs`. The app is deployed automatically from `main` via GitHub Actions.

The public URL is unchanged: https://kuefmz.github.io/process_pdfs/

Created by Jenifer Tabita Ciuciu-Kiss.
