import React, { useState, useRef, useEffect } from 'react'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { clamp01, rotatePlacement, shortSideWidthFraction, pdfPlacement, signaturePlacement } from '../lib/placement.js'
import { analytics, countRange, exportOperations } from '../lib/analytics.js'
import { REPO_URL, SUPPORT_URL } from '../../site.config.mjs'
import './Pages.css'

// Load PDF processing libraries only when a user selects a document. The editor
// and static SEO content can render immediately without downloading the engines.
const loadPDFLib = () => import('pdf-lib')
const loadPDFJs = async () => {
  const lib = await import('pdfjs-dist')
  lib.GlobalWorkerOptions.workerSrc = workerUrl
  return lib
}

const CANVAS_MAX_W = 1600
const CANVAS_MAX_H = 2000

const USER_NAME = 'Jenifer Tabita Ciuciu-Kiss';
const LINKEDIN_URL = 'https://www.linkedin.com/in/jenifer-tabita-ciuciu-kiss/';

let _ovId = 0
const newId = () => `ov-${Date.now()}-${++_ovId}`

function Home() {
  const { pageTitle = "Free online PDF editor", pageSummary = "Merge, split, reorder, delete, rotate and sign PDFs in your browser." } = document.getElementById("root").dataset
  const [files, setFiles] = useState([])
  const [pages, setPages] = useState([]) // { id, fileId, pageIndex, rotate }
  const [signatures, setSignatures] = useState([]) // [{ file, preview }]
  const [selectedSignatureIdx, setSelectedSignatureIdx] = useState(0)
  const [error, setError] = useState('')
  const [draggedPageId, setDraggedPageId] = useState(null)
  const [hoveredPageIdx, setHoveredPageIdx] = useState(null)
  const [tool, setTool] = useState(null) // null | 'signature' | 'text'
  const [overlays, setOverlays] = useState({}) // Normalised anchors; sizes relative to the shorter page side.
  const [geometry, setGeometry] = useState({})
  const [exporting, setExporting] = useState(false)
  const [outputFilename, setOutputFilename] = useState('output')

  const canvasRefs = useRef({})
  const wrapperRefs = useRef({})
  const fileInputRef = useRef(null)
  const sigInputRef = useRef(null)
  const pdfDocCacheRef = useRef({})
  const renderKeyRef = useRef({}) // { pageId: 'fileId-pageIndex-rotate' }
  const previewErrorSentRef = useRef(false)

  // ── File upload ─────────────────────────────────────────────────────────────
  const handleFiles = async (ev) => {
    const arr = Array.from(ev.target.files || [])
    setError('')
    let addedFiles = 0, addedPages = 0
    for (const f of arr) {
      try {
        const { PDFDocument } = await loadPDFLib()
        const buffer = await f.arrayBuffer()
        const pdf = await PDFDocument.load(buffer)
        const pageCount = pdf.getPageCount()
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
        setFiles(prev => [...prev, { id, file: f, previewBuffer: buffer, pageCount }])
        setPages(prev => [
          ...prev,
          ...Array.from({ length: pageCount }, (_, i) => ({
            id: `${id}-${i}`,
            fileId: id,
            pageIndex: i,
            rotate: 0,
          })),
        ])
        addedFiles += 1
        addedPages += pageCount
      } catch (err) {
        setError(`Error loading ${f.name}: ${err.message}`)
        analytics().trackError('import', err)
      }
    }
    if (addedFiles) {
      analytics().track('pdf_files_added', { file_count: countRange(addedFiles), page_count: countRange(addedPages) })
      if (files.length + addedFiles > 1) analytics().trackTool('merge')
    }
    ev.target.value = ''
  }

  // ── Signature upload ────────────────────────────────────────────────────────
  const handleSignatureUpload = (ev) => {
    const f = ev.target?.files?.[0]
    if (!f) return
    if (!/\.(png|jpe?g)$/i.test(f.name)) {
      setError('Choose a PNG or JPEG signature image.')
      analytics().track('pdf_error', { error_stage: 'signature', error_type: 'invalid_image' })
      return
    }
    setError('')
    const reader = new FileReader()
    reader.onload = (e) => {
      setSignatures(prev => [...prev, { file: f, preview: e.target.result }])
      setSelectedSignatureIdx(signatures.length)
    }
    reader.readAsDataURL(f)
    ev.target.value = ''
  }


  // ── PDF rendering ───────────────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false

    const renderPage = async (pageObj) => {
      const { id: pageId, fileId, pageIndex, rotate } = pageObj
      const key = `${fileId}-${pageIndex}-${rotate}`
      if (renderKeyRef.current[pageId] === key) return

      const canvas = canvasRefs.current[pageId]
      if (!canvas) return

      const fileObj = files.find(f => f.id === fileId)
      if (!fileObj) return

      try {
        let pdfDoc = pdfDocCacheRef.current[fileId]
        if (!pdfDoc) {
          const pdfjsLib = await loadPDFJs()
          const data = new Uint8Array(fileObj.previewBuffer.slice(0))
          pdfDoc = await pdfjsLib.getDocument({ data }).promise
          if (cancelled) return
          pdfDocCacheRef.current[fileId] = pdfDoc
        }

        const page = await pdfDoc.getPage(pageIndex + 1)
        if (cancelled) return

        // Total rotation: intrinsic + user rotation
        const intrinsic = page.rotate || 0
        const totalRot = (intrinsic + rotate + 360) % 360

        // Use an independent render canvas so a stale asynchronous render
        // cannot overwrite a newer rotation. CSS scales the visible canvas and
        // overlay wrapper together, including on narrow mobile screens.
        const vp0 = page.getViewport({ scale: 1, rotation: totalRot })
        const scale = Math.min(CANVAS_MAX_W / vp0.width, CANVAS_MAX_H / vp0.height)
        const viewport = page.getViewport({ scale, rotation: totalRot })
        const dpr = Math.min(window.devicePixelRatio || 1, 2)
        const renderCanvas = document.createElement('canvas')
        renderCanvas.width = Math.round(viewport.width * dpr)
        renderCanvas.height = Math.round(viewport.height * dpr)
        await page.render({
          canvasContext: renderCanvas.getContext('2d'),
          viewport,
          transform: [renderCanvas.width / viewport.width, 0, 0, renderCanvas.height / viewport.height, 0, 0],
        }).promise
        if (!cancelled) {
          canvas.width = renderCanvas.width
          canvas.height = renderCanvas.height
          canvas.getContext('2d').drawImage(renderCanvas, 0, 0)
          renderKeyRef.current[pageId] = key
          setGeometry(prev => ({ ...prev, [pageId]: { width: vp0.width, height: vp0.height, rotate } }))
        }
      } catch (err) {
        if (!cancelled) { console.error('Render error:', err); setError('Could not display a PDF page: ' + err.message)
          // A damaged file can fail on every page; report it once.
          if (!previewErrorSentRef.current) { previewErrorSentRef.current = true; analytics().trackError('preview', err) }
        }
      }
    }

    const renderAll = async () => {
      for (const p of pages) {
        if (cancelled) break
        const key = `${p.fileId}-${p.pageIndex}-${p.rotate}`
        if (renderKeyRef.current[p.id] !== key) {
          await renderPage(p)
          if (!cancelled) await new Promise(r => setTimeout(r, 20))
        }
      }
    }

    renderAll()
    return () => { cancelled = true }
  }, [files, pages])

  // ── Page operations ─────────────────────────────────────────────────────────
  const rotatePage = (pageId, delta) => {
    analytics().trackTool('rotate')
    setOverlays(prev => ({
      ...prev,
      [pageId]: (prev[pageId] || []).map(ov => rotatePlacement(ov, delta)),
    }))
    setPages(prev => prev.map(p =>
      p.id === pageId ? { ...p, rotate: ((p.rotate + delta) % 360 + 360) % 360 } : p
    ))
  }

  const deletePage = (pageId) => {
    analytics().trackTool('delete')
    setPages(prev => prev.filter(p => p.id !== pageId))
    setOverlays(prev => { const n = { ...prev }; delete n[pageId]; return n })
  }

  const movePage = (fromIdx, toIdx) => {
    if (toIdx < 0 || toIdx >= pages.length) return
    if (fromIdx !== toIdx) analytics().trackTool('reorder')
    setPages(prev => {
      const arr = [...prev]
      const [item] = arr.splice(fromIdx, 1)
      arr.splice(toIdx, 0, item)
      return arr
    })
  }

  // ── Drag & drop pages ───────────────────────────────────────────────────────
  const onDragStart = (e, pageId) => {
    setDraggedPageId(pageId)
    e.dataTransfer.effectAllowed = 'move'
  }

  const onDragOver = (e, idx) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    setHoveredPageIdx(idx)
  }

  const onDrop = (e, toIdx) => {
    e.preventDefault()
    if (!draggedPageId) return
    const fromIdx = pages.findIndex(p => p.id === draggedPageId)
    if (fromIdx !== -1) movePage(fromIdx, toIdx)
    setDraggedPageId(null)
    setHoveredPageIdx(null)
  }

  // ── Overlay CRUD ────────────────────────────────────────────────────────────
  const addOverlay = (pageId, x, y, type) => {
    const id = newId()
    const rect = wrapperRefs.current[pageId]?.getBoundingClientRect()
    if (!rect?.width || !rect?.height) return
    const shortSide = Math.min(rect.width, rect.height)
    const base = type === 'signature'
      ? { w: 0.22, signatureIdx: selectedSignatureIdx }
      : { fontSize: 14 / shortSide, w: Math.min(0.7, 180 / shortSide) }
    setOverlays(prev => ({
      ...prev,
      [pageId]: [...(prev[pageId] || []), { id, type, x, y, text: '', ...base }],
    }))
    analytics().trackTool(type)
    return id
  }

  const removeOverlay = (pageId, overlayId) => {
    setOverlays(prev => ({
      ...prev,
      [pageId]: (prev[pageId] || []).filter(o => o.id !== overlayId),
    }))
  }

  const updateOverlay = (pageId, overlayId, updates) => {
    setOverlays(prev => ({
      ...prev,
      [pageId]: (prev[pageId] || []).map(o =>
        o.id === overlayId ? { ...o, ...updates } : o
      ),
    }))
  }

  // Pointer events support mouse, pen and touch. Sizes and positions are
  // recorded in the same normalised space used by the final export.
  const startResizeDrag = (e, pageId, overlayId, corner) => {
    e.stopPropagation()
    e.preventDefault()
    const ov = (overlays[pageId] || []).find(o => o.id === overlayId)
    const rect = wrapperRefs.current[pageId]?.getBoundingClientRect()
    if (!ov || !rect?.width || !rect?.height) return
    const startX = e.clientX, startY = e.clientY
    const angle = (ov.rotate || 0) * Math.PI / 180
    const sign = (corner === 'nw' || corner === 'sw') ? -1 : 1
    const shortSide = Math.min(rect.width, rect.height)
    const handle = e.currentTarget
    handle.setPointerCapture(e.pointerId)
    const onMove = me => {
      const along = ((me.clientX - startX) * Math.cos(angle) + (me.clientY - startY) * Math.sin(angle)) * sign
      // The signature resizes about its centre, so moving a handle by d
      // changes the full width by 2d.
      const w = Math.max(20 / shortSide, Math.min(2, ov.w + along / shortSide * (ov.type === 'signature' ? 2 : 1)))
      updateOverlay(pageId, overlayId, { w, ...(ov.type === 'text' ? { fontSize: ov.fontSize * w / ov.w } : {}) })
    }
    const finish = () => {
      handle.removeEventListener('pointermove', onMove)
      handle.removeEventListener('lostpointercapture', finish)
    }
    handle.addEventListener('pointermove', onMove)
    handle.addEventListener('lostpointercapture', finish)
  }

  const startOverlayDrag = (e, pageId, overlayId) => {
    if (e.target.closest('input,button,.resize-handle')) return
    e.stopPropagation()
    e.preventDefault()
    const ov = (overlays[pageId] || []).find(o => o.id === overlayId)
    const rect = wrapperRefs.current[pageId]?.getBoundingClientRect()
    if (!ov || !rect?.width || !rect?.height) return
    const startX = e.clientX, startY = e.clientY
    const handle = e.currentTarget
    handle.setPointerCapture(e.pointerId)
    const onMove = me => updateOverlay(pageId, overlayId, {
      x: clamp01(ov.x + (me.clientX - startX) / rect.width),
      y: clamp01(ov.y + (me.clientY - startY) / rect.height),
    })
    const finish = () => {
      handle.removeEventListener('pointermove', onMove)
      handle.removeEventListener('lostpointercapture', finish)
    }
    handle.addEventListener('pointermove', onMove)
    handle.addEventListener('lostpointercapture', finish)
  }

  // ── Canvas wrapper click → add overlay ──────────────────────────────────────
  const onWrapperClick = (e, pageId) => {
    if (!tool) return
    if (e.target.closest('.overlay-item')) return
    const wrapper = wrapperRefs.current[pageId]
    if (!wrapper) return
    const geom = geometry[pageId]
    if (!geom || geom.rotate !== pages.find(p => p.id === pageId)?.rotate) return
    const rect = wrapper.getBoundingClientRect()
    const x = clamp01((e.clientX - rect.left) / rect.width)
    const y = clamp01((e.clientY - rect.top) / rect.height)
    if (tool === 'signature') {
      if (!signatures.length || selectedSignatureIdx < 0 || selectedSignatureIdx >= signatures.length) return
      addOverlay(pageId, x, y, 'signature')
      setTool(null)
    } else if (tool === 'text') {
      addOverlay(pageId, x, y, 'text')
      setTool(null)
    }
  }

  // ── Export ───────────────────────────────────────────────────────────────────
  const exportPDF = async () => {
    if (pages.length === 0) { setError('No pages to export'); return }
    if (exporting) return
    setError('')
    setExporting(true)
    try {
      const { PDFDocument, degrees, rgb, StandardFonts } = await loadPDFLib()
      const pdfjsLib = await loadPDFJs()
      const newPdf = await PDFDocument.create()
      const font = await newPdf.embedFont(StandardFonts.Helvetica)

      // Embed signature images used on the output pages. Fail visibly rather
      // than silently dropping an unsupported or damaged signature.
      const usedSigs = new Set(pages.flatMap(p => (overlays[p.id] || []).filter(ov => ov.type === 'signature').map(ov => ov.signatureIdx)))
      const embeddedSigs = [];
      for (let i = 0; i < signatures.length; ++i) {
        const sig = signatures[i];
        if (!usedSigs.has(i)) continue;
        if (!sig) throw new Error('A placed signature image is missing.');
        try {
          const res = await fetch(sig.preview);
          const rawBytes = await res.arrayBuffer();
          const bytesForPng = rawBytes.slice(0);
          const bytesForJpg = rawBytes.slice(0);
          try { embeddedSigs[i] = await newPdf.embedPng(bytesForPng); }
          catch { try { embeddedSigs[i] = await newPdf.embedJpg(bytesForJpg); } catch { embeddedSigs[i] = null; } }
        } catch { embeddedSigs[i] = null; }
        if (!embeddedSigs[i]) throw new Error('A signature image could not be read. Please use a valid PNG or JPEG.');
      }

      const sourceDocs = new Map()
      const viewDocs = new Map()
      for (const p of pages) {
        const fileObj = files.find(f => f.id === p.fileId)
        if (!fileObj) continue

        if (!sourceDocs.has(p.fileId)) {
          sourceDocs.set(p.fileId, await PDFDocument.load(await fileObj.file.arrayBuffer()))
        }
        const [pdfPage] = await newPdf.copyPages(sourceDocs.get(p.fileId), [p.pageIndex])
        newPdf.addPage(pdfPage)
        const pageRotation = ((pdfPage.getRotation().angle + p.rotate) % 360 + 360) % 360
        pdfPage.setRotation(degrees(pageRotation))

        const pageOvs = overlays[p.id] || []
        if (!pageOvs.length) continue

        // Recreate the exact visible viewport from the source PDF, independent
        // of preview DPI, browser sizing and asynchronous render completion.
        if (!viewDocs.has(p.fileId)) {
          const cached = pdfDocCacheRef.current[p.fileId]
          viewDocs.set(p.fileId, cached || await pdfjsLib.getDocument({ data: new Uint8Array(await fileObj.file.arrayBuffer()) }).promise)
        }
        const sourcePage = await viewDocs.get(p.fileId).getPage(p.pageIndex + 1)
        const viewport = sourcePage.getViewport({ scale: 1, rotation: ((sourcePage.rotate + p.rotate) % 360 + 360) % 360 })

        for (const ov of pageOvs) {
          if (ov.type === 'signature') {
            const sig = embeddedSigs[ov.signatureIdx]
            if (!sig) throw new Error('A placed signature image could not be exported.')
            const { rotation, ...bounds } = signaturePlacement(viewport, ov, sig.width / sig.height)
            pdfPage.drawImage(sig, { ...bounds, rotate: degrees(rotation), opacity: 1 })
          } else if (ov.type === 'text' && ov.text) {
            const placement = pdfPlacement(viewport, ov)
            const fontSize = ov.fontSize * placement.shortSide
            const ascent = font.heightAtSize(fontSize, { descender: false })
            const descent = font.heightAtSize(fontSize) - ascent
            const [x, y] = placement.offset(0, -(ascent - descent) / 2)
            pdfPage.drawText(ov.text, { x, y, size: fontSize, font, color: rgb(0, 0, 0), rotate: degrees(placement.rotation) })
          }
        }
      }

      const bytes = await newPdf.save()
      const blob = new Blob([bytes], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      const fname = outputFilename.trim() || 'output'
      a.download = fname.endsWith('.pdf') ? fname : `${fname}.pdf`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      analytics().track('pdf_exported', {
        operations: exportOperations(files, pages, overlays),
        file_count: countRange(new Set(pages.map(p => p.fileId)).size),
        page_count: countRange(pages.length),
      })
    } catch (err) {
      console.error(err)
      setError(`Export error: ${err.message}`)
      analytics().trackError('export', err)
    } finally {
      setExporting(false)
    }
  }

  // ── Render ───────────────────────────────────────────────────────────────────
  return (
    <div className="workspace-container" >
      <header className="brand-header">
        <a className="brand" href={import.meta.env.BASE_URL} aria-label="PDFbyMe home">
          <img src={`${import.meta.env.BASE_URL}brand.png`} width="42" height="42" alt="" />
          <span>PDF<span className="brand-accent">byMe</span><small>Private PDF workspace</small></span>
        </a>
        <nav className="header-actions" aria-label="Project links">
          <a href="#pdf-guide" className="guide-link">How it works</a>
          <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className="header-link">GitHub</a>
          <a href={SUPPORT_URL} target="_blank" rel="noopener noreferrer" className="support-link">☕ Buy me a coffee</a>
        </nav>
      </header>
      {/* Error message (if any) */}
      {error && (
        <div className="error-message" role="alert">{error}</div>
      )}

      <section className="workspace-intro"><div><h1>{pageTitle}</h1><p>{pageSummary}</p></div><div className="privacy-pill">✓ Files stay on your device</div></section>
      <div className="main-content" id="editor">
        {/* Left sidebar */}
        <div className="sidebar-left">
          <div className="sidebar-section">
            <h2 className="sidebar-label">Add files</h2>
            <button className="btn btn-secondary" onClick={() => fileInputRef.current?.click()}>
              ＋ Add PDFs
            </button>
            <input ref={fileInputRef} type="file" multiple accept=".pdf" onChange={handleFiles} style={{ display: 'none' }} />

            <button className="btn btn-secondary" onClick={() => sigInputRef.current?.click()}>
              ＋ Upload signature
            </button>
            <input ref={sigInputRef} type="file" accept=".png,.jpg,.jpeg" onChange={handleSignatureUpload} style={{ display: 'none' }} />
          </div>

          <div className="sidebar-section">
            <h2 className="sidebar-label">Annotate</h2>
            {signatures.length > 0 && (
              <button
                className={`tool-btn${tool === 'signature' ? ' active' : ''}`} aria-pressed={tool === 'signature'} disabled={!pages.length}
                onClick={() => setTool(t => t === 'signature' ? null : 'signature')}
              >
                ✍ Place signature
              </button>
            )}
            <button
              className={`tool-btn${tool === 'text' ? ' active' : ''}`} aria-pressed={tool === 'text'} disabled={!pages.length}
              onClick={() => setTool(t => t === 'text' ? null : 'text')}
            >
              Add Text
            </button>
            {tool && (
              <div className="tool-hint">
                Click on a page to place {tool === 'signature' ? 'signature' : 'text'}
              </div>
            )}
          </div>

          {signatures.length > 0 && (
            <div className="signature-panel">
              <div className="sidebar-label">Signatures</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {signatures.map((sig, idx) => (
                  <div key={idx} style={{ textAlign: 'center' }}>
                    <img
                      src={sig.preview}
                      alt={`signature-${idx}`}
                      style={{
                        border: selectedSignatureIdx === idx ? '2px solid #007bff' : '1px solid #ccc',
                        borderRadius: 4,
                        width: 60,
                        height: 40,
                        objectFit: 'contain',
                        cursor: 'pointer',
                        marginBottom: 2,
                      }}
                      onClick={() => setSelectedSignatureIdx(idx)}
                      role="button" tabIndex={0} aria-pressed={selectedSignatureIdx === idx}
                      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedSignatureIdx(idx) } }}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Center area (reduced height, scrollable) */}
        <div className="center-area">
          <div className="pages-heading"><h2 className="pages-title">Document pages</h2><span>{pages.length} {pages.length === 1 ? 'page' : 'pages'}</span></div>
          {!pages.length && <div className="empty-state" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); handleFiles({ target: { files: e.dataTransfer.files, value: '' } }) }}><img src={`${import.meta.env.BASE_URL}brand.png`} alt="" width="72" height="72"/><h3>Make your PDFs work for you.</h3><p>Drop one or more PDF files here, or choose files from your device.</p><button className="btn btn-primary" onClick={() => fileInputRef.current?.click()}>Choose PDFs</button><small>Free to use · No account · No file uploads</small></div>}
          <div className="pages-grid">
            {pages.map((p, idx) => {
              const fileObj = files.find(f => f.id === p.fileId)
              const isDragOver = hoveredPageIdx === idx
              const pageOvs = overlays[p.id] || []
              return (
                <div
                  key={p.id}
                  draggable={!tool}
                  onDragStart={(e) => onDragStart(e, p.id)}
                  onDragOver={(e) => onDragOver(e, idx)}
                  onDragLeave={() => setHoveredPageIdx(null)}
                  onDrop={(e) => onDrop(e, idx)}
                  className={`page-card${draggedPageId === p.id ? ' dragging' : ''}${isDragOver ? ' drag-over' : ''}`}
                >
                  <div className="page-header">
                    {fileObj?.file.name} • Page {p.pageIndex + 1}
                  </div>
                  {/* Canvas + overlays */}
                  <div
                    ref={el => wrapperRefs.current[p.id] = el}
                    className={`page-canvas-wrapper${tool ? ' tool-active' : ''}`}
                    onClick={(e) => onWrapperClick(e, p.id)}
                    onDragStart={e => e.preventDefault()}
                  >
                    <canvas
                      ref={el => canvasRefs.current[p.id] = el}
                      className="page-canvas"
                    />
                    {geometry[p.id]?.rotate === p.rotate && pageOvs.map(ov => {
                      const geom = geometry[p.id]
                      const fraction = shortSideWidthFraction(geom.width, geom.height)
                      const overlayW = ov.w * fraction * 100
                      return (
                        <div
                          key={ov.id}
                          className={`overlay-item ${ov.type === 'signature' ? 'sig-overlay' : 'text-overlay'}`}
                          style={{
                            left: `${ov.x * 100}%`,
                            top: `${ov.y * 100}%`,
                            width: `${overlayW}%`,
                            transform: ov.type === 'signature' ? 'translate(-50%, -50%)' : 'translate(0, -50%)',
                          }}
                          onPointerDown={(e) => startOverlayDrag(e, p.id, ov.id)}
                        >
                          <div className="overlay-content" style={{ transform: ov.rotate ? `rotate(${ov.rotate}deg)` : undefined }}>
                            {ov.type === 'signature' ? (
                              signatures[ov.signatureIdx] && (
                                <img
                                  src={signatures[ov.signatureIdx].preview}
                                  alt={`sig${ov.signatureIdx}`}
                                  draggable={false}
                                />
                              )
                            ) : (
                              <input
                                className="text-overlay-input"
                                value={ov.text}
                                autoFocus={ov.text === ''}
                                placeholder="Type text…"
                                onChange={(e) => updateOverlay(p.id, ov.id, { text: e.target.value })}
                                onPointerDown={(e) => e.stopPropagation()}
                                style={{ fontSize: `${ov.fontSize * fraction * 100}cqw` }}
                              />
                            )}
                            {['nw', 'ne', 'sw', 'se'].map(corner => (
                              <div
                                key={corner}
                                className={`resize-handle ${corner}`}
                                onPointerDown={(e) => startResizeDrag(e, p.id, ov.id, corner)}
                              />
                            ))}
                          </div>
                          <button
                            className="overlay-delete"
                            onClick={(e) => { e.stopPropagation(); removeOverlay(p.id, ov.id) }}
                            title="Remove annotation" aria-label="Remove annotation"
                          >×</button>
                        </div>
                      )
                    })}
                  </div>
                  {/* Controls */}
                  <div className="page-controls">
                    <button onClick={() => rotatePage(p.id, -90)}>↶ Rotate</button>
                    <button onClick={() => rotatePage(p.id, 90)}>↷ Rotate</button>
                  </div>
                  <div className="page-controls">
                    <button onClick={() => movePage(idx, idx - 1)} disabled={idx === 0}>
                      Move ← Prev
                    </button>
                    <button onClick={() => movePage(idx, idx + 1)} disabled={idx >= pages.length - 1}>
                      Move Next →
                    </button>
                  </div>
                  <div className="page-controls">
                    <button className="delete-btn" onClick={() => deletePage(p.id)}>
                      🗑 Delete
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Right sidebar */}
        <div className="sidebar-right">
          <h2 className="sidebar-label">Download</h2>
          <button className="btn btn-primary" disabled={!pages.length || exporting} onClick={exportPDF}>{exporting ? 'Preparing PDF…' : '↓ Download PDF'}</button>
          <div className="sidebar-section" style={{ marginBottom: 16 }}>
            <label className="sidebar-label" htmlFor="output-name">Output filename</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <input
                id="output-name" type="text"
                value={outputFilename}
                onChange={(e) => setOutputFilename(e.target.value)}
                placeholder="output"
                style={{ flex: 1, padding: '5px 7px', fontSize: 12, border: '1px solid #ddd', borderRadius: 4, minWidth: 0 }}
              />
              <span style={{ fontSize: 12, color: '#888', whiteSpace: 'nowrap' }}>.pdf</span>
            </div>
          </div>
          <div className="sidebar-label">Uploaded Files</div>
          <div className="files-list">
            {files.map(f => (
              <div key={f.id} className="file-item">
                <div className="file-name">{f.file.name}</div>
                <div className="file-pages">{f.pageCount} pages</div>
              </div>
            ))}
            {files.length === 0 && (
              <div style={{ fontSize: 12, color: '#999', textAlign: 'center', padding: '20px 0' }}>
                No files uploaded
              </div>
            )}
          </div>
        </div>
      </div>
      <footer className="app-footer"><span>Created by <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer">{USER_NAME}</a></span><a href={REPO_URL} target="_blank" rel="noopener noreferrer">Source code</a><a href={SUPPORT_URL} target="_blank" rel="noopener noreferrer">Support this project</a><a href={`${import.meta.env.BASE_URL}privacy/`}>Privacy</a>{analytics().enabled && <button type="button" className="footer-button" data-consent-settings>Cookie settings</button>}</footer>
    </div>
  )
}

export default Home
