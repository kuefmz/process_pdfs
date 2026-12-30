# Analytics and consent

PDFbyMe uses Google Analytics 4 through Google Tag Manager, only after a visitor chooses "Allow analytics".

## Accounts

These IDs are public identifiers, not secrets. The site needs no analytics API key.

| Item | ID |
| --- | --- |
| Google Analytics account | `398126771` (Jenifer Tabita Ciuciu-Kiss) |
| GA4 property | `571986418` (PDFbyMe, Switzerland time, CHF) |
| Web data stream | `16657674222` (PDFbyMe web, https://pdfbyme.com) |
| Measurement ID | `G-K9FSWZ7NVZ` |
| Tag Manager account | `6361079280` (JeniferCiuciuKiss) |
| Tag Manager container | `330337758` / `GTM-KT4QK8B7` (pdfbyme.com, web) |

The GTM and measurement IDs are set in `site.config.mjs`. Google Analytics also generated a default container, `GTM-KFLJWHTW`, with the data stream. The site does not use it.

## Consent

- Before a choice, and after "Decline", the site makes no request to Google and sets no analytics cookie.
- "Allow analytics" sets Consent Mode defaults to denied, grants `analytics_storage` only, then loads Tag Manager. Advertising storage, ad user data and ad personalisation stay denied.
- The choice is kept in local storage as `pdfbyme-consent` for 180 days.
- "Cookie settings" in the footer and on `/privacy/` reopens the choice. Switching off stops events, disables the measurement ID and deletes the `_ga` cookies.
- Analytics works only on `pdfbyme.com`. Local builds and forks stay silent unless built with `VITE_ANALYTICS_TEST=1`.

## Events

| Event | When | Parameters |
| --- | --- | --- |
| `pdf_uploaded` | Once per PDF opened in the editor | `page_count` |
| `pdf_downloaded` | Once per PDF created and downloaded | `operations`: comma-separated list of merge, split, reorder, rotate, text, signature, or none; `file_count`, `page_count` |
| `feature_merge` | A download combined pages from two or more PDFs | |
| `feature_split` | A download left out some of the uploaded pages | |
| `feature_reorder`, `feature_rotate`, `feature_delete` | Each page moved, rotated or deleted | |
| `feature_text`, `feature_signature` | Each text box or signature placed | |
| `pdf_error` | Something failed | `error_stage`: import, preview, signature, export; `error_type`: encrypted, invalid_pdf, invalid_image, memory, unknown |
| `support_click` | A Buy Me a Coffee link was opened | `placement`: header, footer, guide |

Counts are ranges: 0, 1, 2-5, 6-20, 21-50, 51+. `page_view` is sent by the Google tag.

`src/lib/analytics.js` rejects any event or value not on its list. No parameter accepts free text, so document contents, filenames, typed text, signatures and raw error messages cannot be sent. `tests/analytics.test.mjs` checks this. Enhanced measurement is off in GA4 because its automatic file-download event records filenames.

## Reading the numbers

In Google Analytics, open the PDFbyMe property and then Reports > View user engagement and retention > Events. "Event count" is the total for each row: PDFs uploaded, PDFs downloaded, and uses of each feature.

Only visitors who allow analytics are counted, so real totals are higher. "Uploaded" means opened in the editor: files never leave the device.

## Tag Manager setup

`analytics/gtm-container.json` holds the container configuration: a Google tag on Initialization, one GA4 event tag, one custom event trigger and seven data layer variables. To restore it, use Admin > Import Container, then publish.

To add an event or value: update `EVENTS` in `src/lib/analytics.js`, its test, this file, the privacy policy in `scripts/privacy-page.mjs`, and the trigger and variables in Tag Manager. Register new parameters as event-scoped custom dimensions in GA4.
