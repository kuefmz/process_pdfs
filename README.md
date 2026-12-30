# PDFbyMe

**A free, privacy-first PDF editor that works entirely in your browser.**

[![Build and deploy](https://github.com/kuefmz/process_pdfs/actions/workflows/deploy-frontend.yml/badge.svg)](https://github.com/kuefmz/process_pdfs/actions/workflows/deploy-frontend.yml)

[Open PDFbyMe](https://pdfbyme.com/) · [Report a bug](https://github.com/kuefmz/process_pdfs/issues) · [Buy me a coffee](https://buymeacoffee.com/jenifertabitaciuciukiss)

![PDFbyMe](public/social-card.png)

## Features

- [Merge PDFs](https://pdfbyme.com/merge-pdf/): combine documents and reorder pages.
- [Split PDFs](https://pdfbyme.com/split-pdf/): retain selected pages and export a new PDF.
- [Rotate PDF pages](https://pdfbyme.com/rotate-pdf/): rotate individual pages in either direction.
- [Place a signature](https://pdfbyme.com/sign-pdf/): use a PNG or JPEG image, then move and resize it on the document.
- [Reorder PDF pages](https://pdfbyme.com/reorder-pdf/): change the order of pages in a document.
- [Delete PDF pages](https://pdfbyme.com/delete-pdf-pages/): remove unwanted or blank pages.
- [Add text](https://pdfbyme.com/add-text-to-pdf/): add short notes and labels.

No account or PDF processing server; documents and signature images are processed locally. Google Analytics runs only after a visitor allows it and never receives document contents, filenames, text or signatures. See the [privacy policy](https://pdfbyme.com/privacy/) and [ANALYTICS.md](ANALYTICS.md). A visual signature is not a certificate-based digital signature.

## Development

```sh
npm ci
npm test
npm run dev
npm run build
```

The app uses React, Vite, PDF.js (preview) and pdf-lib (export). A PDF.js worker from the installed version is included by Vite. Annotation anchors are normalised to the visible rotated/cropped page; lengths are relative to its shorter side. See `src/lib/placement.js` and the regression tests for the export mapping.

`npm run seo` generates functional tool-specific landing pages and the sitemap; it also runs before each production build. Edit `scripts/seo-topics.mjs` for tool-specific content; the build validates all nine canonical URLs, metadata, internal links, assets and sitemap. The domain is set in `site.config.mjs`. The app is deployed automatically from `main` via GitHub Actions.

Domain, hosting and account details are in [DEPLOYMENT.md](DEPLOYMENT.md).

Created by Jenifer Tabita Ciuciu-Kiss.
