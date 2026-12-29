import test from 'node:test'
import assert from 'node:assert/strict'
import { PDFDocument, degrees } from 'pdf-lib'
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs'
import { createCanvas } from '@napi-rs/canvas'
import { rotatePlacement, signaturePlacement, pdfPlacement, shortSideWidthFraction } from '../src/lib/placement.js'

const near = (a, b, tolerance = 1e-7) => assert.ok(Math.abs(a - b) <= tolerance, `${a} vs ${b}`)
const marks = createCanvas(80, 30)
marks.getContext('2d').fillStyle = '#ff0000'
marks.getContext('2d').fillRect(0, 0, 80, 30)
const mark = marks.toBuffer('image/png')

async function fixture(rotation, crop) {
  const pdf = await PDFDocument.create()
  const page = pdf.addPage([600, 780])
  if (crop) page.setCropBox(58, 76, 470, 630)
  page.setRotation(degrees(rotation))
  return pdf.save()
}

function markBounds(canvas) {
  const { width, height } = canvas
  const data = canvas.getContext('2d').getImageData(0, 0, width, height).data
  let minX = width, maxX = -1, minY = height, maxY = -1
  for (let y=0; y<height; y++) for (let x=0; x<width; x++) {
    const i = (y*width+x)*4
    if (data[i] > 220 && data[i+1] < 40 && data[i+2] < 40) {
      minX = Math.min(minX,x); maxX = Math.max(maxX,x)
      minY = Math.min(minY,y); maxY = Math.max(maxY,y)
    }
  }
  assert.ok(maxX >= minX && maxY >= minY, 'exported signature must be visible')
  return { x:(minX+maxX+1)/2, y:(minY+maxY+1)/2, w:maxX-minX+1, h:maxY-minY+1 }
}

for (const intrinsic of [0,90,180,270]) for (const turn of [0,90,180,270]) {
  test(`signature raster matches preview: intrinsic ${intrinsic}, editor turn ${turn}`, async () => {
    const source = await fixture(intrinsic, true)
    const sourceTask = pdfjs.getDocument({ data: source.slice() })
    const sourceDoc = await sourceTask.promise
    const page = await sourceDoc.getPage(1)
    const view = page.getViewport({ scale: .63, rotation: (intrinsic+turn)%360 })
    const initial = { x:.24, y:.64, w:.21, rotate:0 }
    const overlay = rotatePlacement(initial, turn)
    const {rotation,...bounds} = signaturePlacement(view, overlay, 80/30)
    // View scaling never changes physical document coordinates or dimensions.
    const second = signaturePlacement(page.getViewport({scale:2.4,rotation:(intrinsic+turn)%360}), overlay, 80/30)
    for (const key of ['x','y','width','height']) near(bounds[key], second[key], 1e-6)
    const input = await PDFDocument.load(source)
    const output = await PDFDocument.create()
    const [outPage] = await output.copyPages(input,[0])
    output.addPage(outPage)
    outPage.setRotation(degrees((intrinsic+turn)%360))
    outPage.drawImage(await output.embedPng(mark), {...bounds, rotate:degrees(rotation)})
    const outTask = pdfjs.getDocument({data:await output.save()})
    const out = await outTask.promise
    const rendered = await out.getPage(1)
    const vp = rendered.getViewport({scale:1.13})
    const canvas = createCanvas(Math.round(vp.width), Math.round(vp.height))
    await rendered.render({canvasContext:canvas.getContext('2d'),viewport:vp}).promise
    const actual = markBounds(canvas)
    const short = Math.min(vp.width,vp.height)
    const w = overlay.w * short, h = w * 30/80
    near(actual.x, overlay.x*vp.width, 2)
    near(actual.y, overlay.y*vp.height, 2)
    near(actual.w, turn%180 ? h:w, 3)
    near(actual.h, turn%180 ? w:h, 3)
    await sourceTask.destroy()
    await outTask.destroy()
  })
}
test('four quarter turns preserve the annotation and position', () => {
  const original = {x:.22,y:.78,w:.3,rotate:0}
  let result = original
  for(let i=0;i<4;i++) result=rotatePlacement(result,90)
  near(result.x,original.x); near(result.y,original.y)
  assert.equal(result.w,original.w)
  assert.equal(result.rotate,0)
})
test('short-side sizing is proportional and independent of viewport scaling', () => {
  near(shortSideWidthFraction(400,800),1)
  near(shortSideWidthFraction(800,400),.5)
  near(shortSideWidthFraction(1600,800),.5)
})
test('point mapping uses the actual crop-box offset, not media-box origin',async()=>{
  const task=pdfjs.getDocument({data:await fixture(0,true)})
  const doc=await task.promise
  const viewport=(await doc.getPage(1)).getViewport({scale:1})
  const placement=pdfPlacement(viewport,{x:0,y:0,rotate:0})
  near(placement.center[0],58)
  near(placement.center[1],706)
  await task.destroy()
})
