# Development

Install Node.js 20.19+ or 22.12+ and npm. Run:

```sh
npm ci
npm test
npm run dev
npm run build
npm run preview
```

Open the development/preview address printed by Vite.

## Verify a change

- Import PDFs in portrait and landscape orientations.
- Add a signature PNG or JPEG, place it, drag it and resize it.
- Rotate a page before and after placement, then resize the browser.
- Download the PDF, open it and compare the signature position and size against the preview.
- Test page deletion, merging, reordering, text placement, filename handling, mobile touch controls and error messages.
- Run `npm test` and `npm run build`. Check that the built guide URLs, sitemap and social images exist.

Edit the editor in src/pages/Home.jsx and CSS in src/pages/Pages.css. Read the placement helper and its tests before changing annotation geometry. Update scripts/generate-seo.mjs to change static guide content.

Analytics is off outside pdfbyme.com. To try the consent flow locally, run `VITE_ANALYTICS_TEST=1 npm run dev`; allowing analytics there sends real events to the live property.

No backend or credentials are required.
