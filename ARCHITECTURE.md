# PDFbyMe architecture

PDFbyMe is a static React/Vite application. It does not use a backend, an upload API, a database or a remote PDF service. The editor operates on files explicitly selected by the user.

## Preview and export

- `src/pages/Home.jsx` manages source files, page ordering/rotation, signature images, annotations and export.
- PDF.js reads and renders source PDF pages. Its preview library and version-matched worker are loaded lazily. Every page is rendered to a temporary canvas before the current preview is replaced.
- CSS scales each canvas and its overlay wrapper together. An annotation's center (signature) or left-center (text) is recorded as fractions of the visible page width and height.
- `src/lib/placement.js` keeps annotation positions and size independent of CSS size and device pixels. Width and font size are fractions of the shorter visible page side. Right-angle rotation transforms the normalized position and annotation angle.
- During export, pdf-lib copies source pages and applies their final rotation. A fresh, scale-one PDF.js viewport provides the inverse transform for the rotated visible crop box. The image's lower-left drawing origin is calculated from its center, width, height and local PDF right/up axes; it is not the preview anchor.
- Signatures are embedded as PNG or JPEG images. Text uses the standard Helvetica font; it is not arbitrary editing or secure redaction of the original page. Existing cryptographic signatures on source documents may not survive editing.

## SEO and branding

- The root HTML includes a crawlable content section, canonical URL, social metadata and WebApplication structured data.
- `scripts/generate-seo.mjs` creates seven task-specific HTML pages with static instructions, unique metadata, the full functional editor, and sitemap.xml. Vite builds each route as an independent HTML entry sharing the same JavaScript and CSS bundles. `site.config.mjs` centralizes the canonical URL and base path; `scripts/verify-seo.mjs` validates the built SEO outputs.
- Local logo and social preview images are served by GitHub Pages. PDF-processing engines load on demand.
- Support links point to the creator's Buy Me a Coffee profile and do not load third-party scripts.

## Analytics and consent

- `src/lib/consent.js` stores the visitor's choice. `src/lib/analytics.js` loads Google Tag Manager only after opt-in, and accepts only listed events with listed values, so free text cannot be sent. See [ANALYTICS.md](ANALYTICS.md).
- `scripts/privacy-page.mjs` generates `/privacy/`, which reuses the app entry for its cookie controls.

## Regression coverage

`npm test` rasterizes actual pdf-lib exports with PDF.js and measures the signature bounds across combinations of intrinsic and editor rotations, crop-box offsets, and viewport scales. The test runs before the deployment build.

## Deployment

GitHub Actions builds on pushes to main and publishes dist to gh-pages. See [DEPLOYMENT.md](DEPLOYMENT.md).
