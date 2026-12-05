// Sticker maker engine — everything runs locally on <canvas>, no service or API.
//
// A photo sticker is: source image × keep-mask (0..255 per pixel) × optional
// shape, then a die-cut outline and a soft shadow, trimmed to its content.

export const WORK_MAX = 1024 // working resolution (longest side)
export const MARGIN = 72 // room around the image for outline + shadow

export type CutShape = 'none' | 'circle' | 'oval' | 'rounded' | 'heart' | 'star' | 'scallop'
export const CUT_SHAPES: CutShape[] = ['none', 'circle', 'oval', 'rounded', 'heart', 'star', 'scallop']

export interface ShapeOpts {
  shape: CutShape
  cx: number // centre, 0..1 of the image
  cy: number
  scale: number // 0.3..1
}

export interface Finish {
  outline: number // px at working resolution, 0..40
  outlineColor: string
  shadow: boolean
}

export function makeCanvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(w))
  c.height = Math.max(1, Math.round(h))
  return c
}
const ctx2d = (c: HTMLCanvasElement) => c.getContext('2d', { willReadFrequently: true })!

/** Draws the source scaled to the working resolution. */
export function workingCanvas(img: HTMLImageElement | HTMLCanvasElement) {
  const nw = (img as HTMLImageElement).naturalWidth || img.width
  const nh = (img as HTMLImageElement).naturalHeight || img.height
  const s = Math.min(1, WORK_MAX / Math.max(nw, nh))
  const c = makeCanvas(nw * s, nh * s)
  ctx2d(c).drawImage(img, 0, 0, c.width, c.height)
  return c
}

// ---------- shapes ----------

/** Adds a closed shape path centred on (cx, cy) fitting a w×h box. */
export function shapePath(ctx: CanvasRenderingContext2D, shape: CutShape, cx: number, cy: number, w: number, h: number) {
  const x = cx - w / 2
  const y = cy - h / 2
  ctx.beginPath()
  switch (shape) {
    case 'none':
      ctx.rect(x, y, w, h)
      break
    case 'circle': {
      ctx.arc(cx, cy, Math.min(w, h) / 2, 0, Math.PI * 2)
      break
    }
    case 'oval':
      ctx.ellipse(cx, cy, w / 2, h / 2, 0, 0, Math.PI * 2)
      break
    case 'rounded': {
      const r = Math.min(w, h) * 0.18
      ctx.roundRect(x, y, w, h, r)
      break
    }
    case 'heart': {
      const s = Math.min(w, h)
      const hx = cx - s / 2
      const hy = cy - s / 2
      ctx.moveTo(cx, hy + s * 0.96)
      ctx.bezierCurveTo(hx + s * 0.1, hy + s * 0.62, hx - s * 0.06, hy + s * 0.3, hx + s * 0.16, hy + s * 0.1)
      ctx.bezierCurveTo(hx + s * 0.32, hy - s * 0.04, hx + s * 0.48, hy + s * 0.06, cx, hy + s * 0.22)
      ctx.bezierCurveTo(hx + s * 0.52, hy + s * 0.06, hx + s * 0.68, hy - s * 0.04, hx + s * 0.84, hy + s * 0.1)
      ctx.bezierCurveTo(hx + s * 1.06, hy + s * 0.3, hx + s * 0.9, hy + s * 0.62, cx, hy + s * 0.96)
      break
    }
    case 'star': {
      const R = Math.min(w, h) / 2
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? R * 0.48 : R
        const a = -Math.PI / 2 + (i * Math.PI) / 5
        const px = cx + Math.cos(a) * r
        const py = cy + Math.sin(a) * r * 1.02
        if (i) ctx.lineTo(px, py)
        else ctx.moveTo(px, py)
      }
      break
    }
    case 'scallop': {
      const R = Math.min(w, h) / 2
      const n = 18
      for (let i = 0; i <= 360; i++) {
        const a = (i / 360) * Math.PI * 2
        const r = R * (0.92 + 0.08 * Math.cos(a * n))
        const px = cx + Math.cos(a) * r
        const py = cy + Math.sin(a) * r
        if (i) ctx.lineTo(px, py)
        else ctx.moveTo(px, py)
      }
      break
    }
  }
  ctx.closePath()
}

/** Shape box in image pixels for the given options. */
export function shapeBox(W: number, H: number, o: ShapeOpts) {
  const square = o.shape === 'circle' || o.shape === 'heart' || o.shape === 'star' || o.shape === 'scallop'
  const w = (square ? Math.min(W, H) : W) * o.scale
  const h = (square ? Math.min(W, H) : H) * o.scale
  return { cx: o.cx * W, cy: o.cy * H, w, h }
}

// ---------- mask operations ----------

export const fullMask = (W: number, H: number) => new Uint8ClampedArray(W * H).fill(255)

/** Image × mask × shape → transparent cut-out at working size. */
export function makeCut(base: HTMLCanvasElement, mask: Uint8ClampedArray, shape?: ShapeOpts) {
  const W = base.width
  const H = base.height
  const c = makeCanvas(W, H)
  const x = ctx2d(c)
  x.drawImage(base, 0, 0)
  const id = x.getImageData(0, 0, W, H)
  const d = id.data
  for (let i = 0, j = 3; i < mask.length; i++, j += 4) d[j] = (d[j] * mask[i]) / 255
  x.putImageData(id, 0, 0)
  if (shape && shape.shape !== 'none') {
    const b = shapeBox(W, H, shape)
    x.globalCompositeOperation = 'destination-in'
    shapePath(x, shape.shape, b.cx, b.cy, b.w, b.h)
    x.fill()
    x.globalCompositeOperation = 'source-over'
  }
  return c
}

/** Contiguous colour-similar region from (sx, sy) — the "magic wand". Returns 0..255 strength. */
export function floodSelect(base: HTMLCanvasElement, sx: number, sy: number, tolerance: number) {
  const W = base.width
  const H = base.height
  const d = ctx2d(base).getImageData(0, 0, W, H).data
  const out = new Uint8ClampedArray(W * H)
  sx = Math.max(0, Math.min(W - 1, Math.round(sx)))
  sy = Math.max(0, Math.min(H - 1, Math.round(sy)))
  const s = (sy * W + sx) * 4
  const r0 = d[s], g0 = d[s + 1], b0 = d[s + 2]
  const tol = tolerance * tolerance * 3
  const soft = tol * 1.6
  const seen = new Uint8Array(W * H)
  const stack = new Int32Array(W * H)
  let sp = 0
  stack[sp++] = sy * W + sx
  seen[sy * W + sx] = 1
  while (sp) {
    const p = stack[--sp]
    const k = p * 4
    const dr = d[k] - r0, dg = d[k + 1] - g0, db = d[k + 2] - b0
    const dist = dr * dr + dg * dg + db * db
    if (dist > soft) continue
    // full strength inside the tolerance, fading out to the soft edge
    out[p] = dist <= tol ? 255 : Math.round(255 * (1 - (dist - tol) / (soft - tol)))
    if (dist > tol) continue
    const px = p % W
    const py = (p - px) / W
    if (px > 0 && !seen[p - 1]) (seen[p - 1] = 1), (stack[sp++] = p - 1)
    if (px < W - 1 && !seen[p + 1]) (seen[p + 1] = 1), (stack[sp++] = p + 1)
    if (py > 0 && !seen[p - W]) (seen[p - W] = 1), (stack[sp++] = p - W)
    if (py < H - 1 && !seen[p + W]) (seen[p + W] = 1), (stack[sp++] = p + W)
  }
  return out
}

/** Removes a 0..255 selection from the mask. */
export function subtract(mask: Uint8ClampedArray, sel: Uint8ClampedArray) {
  for (let i = 0; i < mask.length; i++) if (sel[i]) mask[i] = (mask[i] * (255 - sel[i])) / 255
}

/** Rasterises a polygon (lasso) into a 0..255 selection. */
export function polygonSelection(points: { x: number; y: number }[], W: number, H: number) {
  const c = makeCanvas(W, H)
  const x = ctx2d(c)
  x.beginPath()
  points.forEach((p, i) => (i ? x.lineTo(p.x, p.y) : x.moveTo(p.x, p.y)))
  x.closePath()
  x.fill()
  const d = x.getImageData(0, 0, W, H).data
  const out = new Uint8ClampedArray(W * H)
  for (let i = 0; i < out.length; i++) out[i] = d[i * 4 + 3]
  return out
}

/** Paints (erase) or restores a soft round brush dab along a segment. */
export function brushStroke(mask: Uint8ClampedArray, W: number, H: number, ax: number, ay: number, bx: number, by: number, radius: number, restore: boolean) {
  const len = Math.hypot(bx - ax, by - ay)
  const steps = Math.max(1, Math.ceil(len / Math.max(1, radius / 3)))
  for (let s = 0; s <= steps; s++) {
    const cx = ax + ((bx - ax) * s) / steps
    const cy = ay + ((by - ay) * s) / steps
    const x0 = Math.max(0, Math.floor(cx - radius)), x1 = Math.min(W - 1, Math.ceil(cx + radius))
    const y0 = Math.max(0, Math.floor(cy - radius)), y1 = Math.min(H - 1, Math.ceil(cy + radius))
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dd = Math.hypot(x - cx, y - cy) / radius
        if (dd > 1) continue
        const v = dd < 0.7 ? 1 : (1 - dd) / 0.3 // soft edge
        const i = y * W + x
        mask[i] = restore ? Math.max(mask[i], v * 255) : Math.min(mask[i], (1 - v) * 255)
      }
    }
  }
}

/** Confidence (0..1) mask from the segmenter → keep-mask at working size. */
export function confidenceToMask(conf: Float32Array, mw: number, mh: number, W: number, H: number) {
  const out = new Uint8ClampedArray(W * H)
  for (let y = 0; y < H; y++) {
    const sy = Math.min(mh - 1, Math.floor((y * mh) / H))
    for (let x = 0; x < W; x++) {
      const v = conf[sy * mw + Math.min(mw - 1, Math.floor((x * mw) / W))]
      out[y * W + x] = v <= 0.3 ? 0 : v >= 0.6 ? 255 : ((v - 0.3) / 0.3) * 255 // soft edge
    }
  }
  return out
}

export function isEmpty(mask: Uint8ClampedArray) {
  for (let i = 0; i < mask.length; i += 7) if (mask[i] > 16) return false
  return true
}

// ---------- finishing ----------

/** Cut-out + die-cut outline + shadow, centred in a canvas with MARGIN around it. */
export function decorate(cut: HTMLCanvasElement, f: Finish) {
  const M = MARGIN
  const out = makeCanvas(cut.width + M * 2, cut.height + M * 2)
  const o = ctx2d(out)
  const art = makeCanvas(out.width, out.height)
  const a = ctx2d(art)
  if (f.outline > 0) {
    // silhouette in the outline colour, stamped around rings = rounded dilation
    const sil = makeCanvas(cut.width, cut.height)
    const s = ctx2d(sil)
    s.drawImage(cut, 0, 0)
    s.globalCompositeOperation = 'source-in'
    s.fillStyle = f.outlineColor
    s.fillRect(0, 0, sil.width, sil.height)
    const r = f.outline
    for (const k of [1, 0.66, 0.33]) {
      const rr = r * k
      const n = Math.max(12, Math.ceil((2 * Math.PI * rr) / 3))
      for (let i = 0; i < n; i++) {
        const ang = (i / n) * Math.PI * 2
        a.drawImage(sil, M + Math.cos(ang) * rr, M + Math.sin(ang) * rr)
      }
    }
    a.drawImage(sil, M, M)
    // harden the semi-transparent stamping edge so the border reads as solid
    const id = a.getImageData(0, 0, art.width, art.height)
    const d = id.data
    for (let j = 3; j < d.length; j += 4) d[j] = d[j] < 40 ? (d[j] * 2) : Math.min(255, d[j] * 1.6)
    a.putImageData(id, 0, 0)
  }
  a.drawImage(cut, M, M)
  if (f.shadow) {
    o.shadowColor = 'rgba(40, 28, 18, 0.32)'
    o.shadowBlur = 18
    o.shadowOffsetY = 8
  }
  o.drawImage(art, 0, 0)
  return out
}

/** Crops to visible pixels (plus a small pad). Returns null when nothing is left. */
export function trim(c: HTMLCanvasElement, pad = 4) {
  const W = c.width
  const H = c.height
  const d = ctx2d(c).getImageData(0, 0, W, H).data
  let x0 = W, y0 = H, x1 = -1, y1 = -1
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (d[(y * W + x) * 4 + 3] > 6) {
        if (x < x0) x0 = x
        if (x > x1) x1 = x
        if (y < y0) y0 = y
        if (y > y1) y1 = y
      }
    }
  }
  if (x1 < 0) return null
  x0 = Math.max(0, x0 - pad)
  y0 = Math.max(0, y0 - pad)
  x1 = Math.min(W - 1, x1 + pad)
  y1 = Math.min(H - 1, y1 + pad)
  const out = makeCanvas(x1 - x0 + 1, y1 - y0 + 1)
  ctx2d(out).drawImage(c, -x0, -y0)
  return out
}

export const toPng = (c: HTMLCanvasElement) =>
  new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('encode failed'))), 'image/png'))

// ---------- text / emoji badge ----------

export type BadgeShape = 'none' | 'circle' | 'rounded' | 'scallop' | 'heart' | 'star'
export const BADGE_SHAPES: BadgeShape[] = ['none', 'rounded', 'circle', 'scallop', 'heart', 'star']

export interface BadgeOpts {
  text: string
  emoji: string
  shape: BadgeShape
  bg: string
  ink: string
  font: string
  bold: boolean
  italic: boolean
}

function fitFont(x: CanvasRenderingContext2D, lines: string[], font: (s: number) => string, maxW: number, maxH: number, lh: number) {
  let size = 160
  while (size > 14) {
    x.font = font(size)
    const w = Math.max(...lines.map((l) => x.measureText(l).width))
    if (w <= maxW && lines.length * size * lh <= maxH) break
    size -= 4
  }
  return size
}

/** Renders a text/emoji badge to a transparent canvas (ready for decorate()). */
export async function renderBadge(o: BadgeOpts) {
  const style = `${o.italic ? 'italic ' : ''}${o.bold ? '700 ' : ''}`
  const font = (s: number) => `${style}${s}px "${o.font}", system-ui, sans-serif`
  try {
    await document.fonts.load(font(80), o.text || 'A')
  } catch {
    /* fall back to system font */
  }
  const lines = o.text.trim() ? o.text.trim().split(/\n/).slice(0, 4) : []
  const hasEmoji = !!o.emoji.trim()
  const square = o.shape === 'circle' || o.shape === 'scallop' || o.shape === 'heart' || o.shape === 'star'
  const W = square ? 900 : 1100
  const H = square ? 900 : lines.length ? 260 + lines.length * 140 + (hasEmoji ? 220 : 0) : 700
  const c = makeCanvas(W, H)
  const x = ctx2d(c)
  if (o.shape !== 'none') {
    x.fillStyle = o.bg
    shapePath(x, o.shape === 'rounded' ? 'rounded' : o.shape, W / 2, H / 2, W - 20, H - 20)
    x.fill()
  }
  // usable text area inside the shape
  const inner = o.shape === 'heart' ? 0.5 : o.shape === 'star' ? 0.42 : square ? 0.66 : 0.84
  const areaW = W * inner
  const areaH = H * (square ? inner : 0.8)
  const emojiSize = hasEmoji ? (lines.length ? Math.min(200, areaH * 0.36) : Math.min(areaW, areaH) * 0.8) : 0
  const textH = areaH - (hasEmoji ? emojiSize * 1.05 : 0)
  const lh = 1.08
  const size = lines.length ? fitFont(x, lines, font, areaW, textH, lh) : 0
  const blockH = (hasEmoji ? emojiSize * 1.05 : 0) + lines.length * size * lh
  let y = H / 2 - blockH / 2 + (o.shape === 'heart' ? H * 0.05 : 0)
  x.textAlign = 'center'
  x.textBaseline = 'top'
  if (hasEmoji) {
    x.font = `${emojiSize}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`
    x.fillText(o.emoji.trim(), W / 2, y)
    y += emojiSize * 1.05
  }
  x.fillStyle = o.ink
  x.font = font(size)
  for (const l of lines) {
    x.fillText(l, W / 2, y + size * 0.02)
    y += size * lh
  }
  return trim(c, 0) ?? c
}
