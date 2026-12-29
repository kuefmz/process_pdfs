// Generate the crawlable, static guide pages and sitemap. No network or build-time
// credentials are needed. Run with "npm run seo" after editing this file.
import { mkdirSync, writeFileSync } from 'node:fs'
const base = 'https://kuefmz.github.io/process_pdfs/'
const support = 'https://buymeacoffee.com/jenifertabitaciuciukiss'
const topics = [
  {
    slug: 'merge-pdf', name: 'Merge PDF', title: 'Merge PDF files online for free',
    description: 'Combine multiple PDF documents into one, reorder pages and download a merged PDF. Free browser-based PDF merger with no file uploads or account.',
    intro: 'Combine a set of invoices, reports, scans or attachments into one document without sending those files to a remote processing service.',
    steps: ['Open Pagefold PDF and choose Add PDFs. Select two or more PDF files.', 'Review the document pages. Drag pages by their headers or use the Move Prev and Move Next buttons to change the order.', 'Remove pages you do not need and rotate sideways scans if necessary.', 'Choose an output filename and download your combined document.'],
    tips: ['If you are combining a report with supporting documents, put the main report first and then arrange the attachments in the order they are referenced.', 'Check every page before exporting. A merged PDF accepts pages with different sizes and orientations; Pagefold does not force them into a single paper size.'],
    faq: [['Can I merge PDFs without uploading them to a server?', 'Yes. The editor reads the selected PDFs on your device and creates the new file locally.'], ['Can I reorder pages from different PDFs?', 'Yes. All imported pages are shown together and can be moved individually before you download.']],
  },
  {
    slug: 'split-pdf', name: 'Split & extract PDF', title: 'Split a PDF and extract pages online',
    description: 'Extract selected PDF pages or remove unwanted pages for free. Create a new PDF in your browser without uploading your original file.',
    intro: 'Extract the relevant pages of a long PDF, remove blank scans or save a smaller document containing only the pages a recipient needs.',
    steps: ['Add the PDF you want to split.', 'Inspect the thumbnails and remove every page you do not want in the new document.', 'Reorder the retained pages if required and choose a descriptive filename.', 'Download the new PDF. Your original file remains unchanged. To create another part, reopen the original PDF and keep a different set of pages.'],
    tips: ['For example, to save pages 3–5 of a ten-page document, remove pages 1–2 and 6–10 from the workspace, then download the remaining pages.', 'Removing pages is not a way to securely redact text or metadata inside the pages you retain. Review the resulting file before sharing it.'],
    faq: [['Does splitting overwrite my original PDF?', 'No. Pagefold creates a separate downloadable PDF.'], ['Can I extract non-consecutive pages?', 'Yes. Keep any combination of pages, arrange them as needed, and export them together.']],
  },
  {
    slug: 'sign-pdf', name: 'Sign PDF', title: 'Add a signature to a PDF online',
    description: 'Place a handwritten signature image on a PDF, drag and resize it, and download the signed document. Free, local PDF signing with PNG or JPEG.',
    intro: 'Add an existing handwritten signature image to a form, letter or agreement. A transparent PNG provides the cleanest appearance over document text.',
    steps: ['Add the PDF and select Upload signature to choose your PNG or JPEG image.', 'Select the signature thumbnail and choose Place signature.', 'Click or tap the page at the desired position. Drag the image to adjust its position and use a corner handle to change its size.', 'Review the signature placement, choose an output filename and download the PDF.'],
    tips: ['Pagefold uses the visible page position, image center and rotation to calculate the exported signature location, even on a rotated page.', 'A signature image is a visual annotation. It is not a certificate-based cryptographic digital signature, identity verification service or tamper-evident signing workflow.'],
    faq: [['Can I sign multiple pages?', 'Yes. Choose Place signature again and place a signature on each page you need.'], ['Is my signature image uploaded?', 'No. The PDF and signature image are processed locally in the browser.']],
  },
  {
    slug: 'rotate-pdf', name: 'Rotate PDF', title: 'Rotate PDF pages online for free',
    description: 'Rotate individual PDF pages left or right, fix sideways scans and download a corrected file. Free private browser PDF editor.',
    intro: 'Correct pages that are upside down or sideways while leaving the rest of the document in its original orientation.',
    steps: ['Open the editor and add your PDF.', 'Find the page with the incorrect orientation.', 'Click the left or right Rotate control. Each click turns the selected page by 90 degrees.', 'Review the resulting page order and download the corrected PDF.'],
    tips: ['You can rotate a single landscape page without changing the orientation of the other pages.', 'If a document contains a placed signature, turning the page also turns the annotation with it. Rotate two times to correct an upside-down scan.'],
    faq: [['Can I rotate by 180 degrees?', 'Yes. Click either rotation button twice.'], ['Does rotating change the original file?', 'No. The rotated pages are copied into a new PDF when you download.']],
  },
  {
    slug: 'add-text-to-pdf', name: 'Add text to PDF', title: 'Add text to a PDF online for free',
    description: 'Place new text on a PDF page, adjust the location and size, then download the annotated document. No account or file uploads.',
    intro: 'Fill in a reference number, date or short note by placing new text over the existing PDF page. This creates an annotation rather than rewriting the original text.',
    steps: ['Add a PDF to the editor.', 'Choose Add Text and click or tap the place where the new text should begin.', 'Type your text into the input. Drag the annotation and use a corner handle to adjust its size.', 'Review the result and choose Download PDF.'],
    tips: ['Use short text entries for form fields, dates or labels.', 'Pagefold adds new text; it does not edit the underlying source text, run OCR, or permanently redact sensitive information. The built-in PDF font supports a limited character set.'],
    faq: [['Can I edit existing words in a PDF?', 'No. This tool places new text over an existing page.'], ['Can I add text and a signature to the same page?', 'Yes. Use the annotation tools independently and download the finished document.']],
  },
]
const escape = text => text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
const nav = (current) => topics.filter(t => t.slug !== current).map(t => `<a href="../${t.slug}/">${escape(t.name)}</a>`).join('')
function schema(item) {
  return JSON.stringify({'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[
    {'@type':'ListItem',position:1,name:'Pagefold PDF',item:base},
    {'@type':'ListItem',position:2,name:item.name,item:base+item.slug+'/'},
  ]}).replace(/</g,'\\u003c')
}
for (const item of topics) {
  const url = base + item.slug + '/'
  const title = item.title + ' | Pagefold PDF'
  const page = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)}</title><meta name="description" content="${escape(item.description)}">
<meta name="robots" content="index, follow, max-image-preview:large"><meta name="theme-color" content="#087b70">
<link rel="canonical" href="${url}"><link rel="icon" type="image/png" href="../favicon.png"><link rel="stylesheet" href="../guide.css">
<meta property="og:type" content="website"><meta property="og:site_name" content="Pagefold PDF"><meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(item.description)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${base}social-card.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Pagefold PDF: free private PDF workspace">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escape(title)}"><meta name="twitter:description" content="${escape(item.description)}"><meta name="twitter:image" content="${base}social-card.png">
<script type="application/ld+json">${schema(item)}</script></head>
<body style="margin:0;background:#f8faf9"><main class="guide-wrap">
<a class="guide-brand" href="../"><img src="../brand.png" width="42" height="42" alt="">Pagefold PDF</a>
<h1>${escape(item.title)}</h1><p>${escape(item.intro)}</p><a class="guide-cta" href="../#editor">Open the free PDF editor</a>
<p class="guide-note">Files stay on your device. No account is needed, and your original PDF is not overwritten.</p>
<h2>How to ${escape(item.name.toLowerCase())}</h2><ol>${item.steps.map(s=>`<li>${escape(s)}</li>`).join('')}</ol>
<h2>Practical tips</h2>${item.tips.map(s=>`<p>${escape(s)}</p>`).join('')}
<h2>Frequently asked questions</h2>${item.faq.map(([q,a])=>`<details><summary>${escape(q)}</summary><p>${escape(a)}</p></details>`).join('')}
<nav class="guide-nav" aria-label="Other PDF tools"><a href="../">PDF editor</a>${nav(item.slug)}<a href="https://github.com/kuefmz/process_pdfs">Source code</a><a href="${support}" rel="noopener noreferrer">Buy me a coffee</a></nav>
</main></body></html>\n`
  mkdirSync('public/'+item.slug, {recursive: true})
  writeFileSync('public/'+item.slug+'/index.html', page)
}
writeFileSync('public/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[base,...topics.map(t=>base+t.slug+'/')].map(url=>`  <url><loc>${url}</loc></url>`).join('\n')}\n</urlset>\n`)
writeFileSync('public/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${base}sitemap.xml\n`)
