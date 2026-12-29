// View-space coordinates are normalised to the visible (rotated, cropped) PDF.
// Lengths are fractions of the shorter visible side, so resizing the window or
// rotating the page never changes an annotation's physical size.
export function clamp01(value) {
  return Math.max(0, Math.min(1, value))
}

export function rotatePlacement(overlay, delta) {
  const rotation = ((delta % 360) + 360) % 360
  const { x, y } = overlay
  const points = { 0: [x, y], 90: [1 - y, x], 180: [1 - x, 1 - y], 270: [y, 1 - x] }
  if (!points[rotation]) throw new Error('Only right-angle page rotations are supported')
  const [nextX, nextY] = points[rotation]
  return { ...overlay, x: nextX, y: nextY, rotate: ((overlay.rotate || 0) + rotation) % 360 }
}

export function shortSideWidthFraction(width, height) {
  return Math.min(width, height) / width
}

// PDF.js handles CropBox offsets, UserUnit and all intrinsic/user page rotations.
// Convert the anchor and a unit-length right/up basis through its inverse.
// Screen rotation is clockwise; PDF drawing rotation is counter-clockwise.
export function pdfPlacement(viewport, overlay) {
  const x = overlay.x * viewport.width
  const y = overlay.y * viewport.height
  const angle = (overlay.rotate || 0) * Math.PI / 180
  const c = Math.cos(angle), s = Math.sin(angle)
  const center = viewport.convertToPdfPoint(x, y)
  const right = viewport.convertToPdfPoint(x + c, y + s)
  const up = viewport.convertToPdfPoint(x + s, y - c)
  const u = [right[0] - center[0], right[1] - center[1]]
  const v = [up[0] - center[0], up[1] - center[1]]
  const unit = Math.hypot(...u)
  return {
    center, u, v, unit,
    shortSide: Math.min(viewport.width, viewport.height) * unit,
    rotation: Math.atan2(u[1], u[0]) * 180 / Math.PI,
    offset: (dx, dy) => [
      center[0] + (dx * u[0] + dy * v[0]) / unit,
      center[1] + (dx * u[1] + dy * v[1]) / unit,
    ],
  }
}

export function signaturePlacement(viewport, overlay, imageAspectRatio) {
  const placement = pdfPlacement(viewport, overlay)
  const width = overlay.w * placement.shortSide
  const height = width / imageAspectRatio
  // The preview is centred on the image. pdf-lib draws from its lower-left
  // corner and does not support an "origin" option: explicitly translate it.
  const [x, y] = placement.offset(-width / 2, -height / 2)
  return { x, y, width, height, rotation: placement.rotation }
}
