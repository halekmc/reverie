import { t } from '../i18n'
import { makeImage, makeSticker, makeText, SOFT_SHADOW } from './factory'
import { DEFAULT_FILTER } from './filters'
import type { BoardElement, ImageElement } from './types'
import { rng, type Rng } from './util'

// Offline, deterministic auto-layout. Each style is a small composition
// algorithm; the seed lets users "shuffle" until something clicks.

export type LayoutStyle = 'scrapbook' | 'editorial' | 'grid' | 'polaroid' | 'freeform'

export const LAYOUT_STYLES: { id: LayoutStyle; label: string; hint: string }[] = [
  { id: 'scrapbook', label: 'Scrapbook', hint: 'Overlapping, taped, a little imperfect' },
  { id: 'editorial', label: 'Editorial', hint: 'Hero image, clean columns, a headline' },
  { id: 'grid', label: 'Grid', hint: 'Balanced justified rows with even gutters' },
  { id: 'polaroid', label: 'Polaroid', hint: 'Instant photos scattered on the board' },
  { id: 'freeform', label: 'Freeform', hint: 'Organic sizes, breathing room' },
]

export interface LayoutPhoto {
  src: string
  width: number
  height: number
}

interface Ctx {
  W: number
  H: number
  R: Rng
  photos: LayoutPhoto[]
  title?: string
}

const ar = (p: LayoutPhoto) => p.width / Math.max(1, p.height)
const filt = (preset: ImageElement['filter']['preset']) => ({ ...DEFAULT_FILTER, preset })

/** Justified rows: partitions photos into rows whose heights fill the area exactly. */
function justified(x0: number, y0: number, w: number, h: number, gap: number, photos: LayoutPhoto[]) {
  const n = photos.length
  if (!n) return []
  // choose row count that best matches the target height
  let best: { rows: LayoutPhoto[][]; err: number; scale: number } | null = null
  for (let rows = 1; rows <= Math.min(n, 6); rows++) {
    const per = Math.ceil(n / rows)
    const groups: LayoutPhoto[][] = []
    for (let i = 0; i < n; i += per) groups.push(photos.slice(i, i + per))
    const heights = groups.map((g) => (w - gap * (g.length - 1)) / g.reduce((s, p) => s + Math.min(2.2, Math.max(0.55, ar(p))), 0))
    const total = heights.reduce((a, b) => a + b, 0) + gap * (groups.length - 1)
    const err = Math.abs(total - h)
    if (!best || err < best.err) best = { rows: groups, err, scale: (h - gap * (groups.length - 1)) / (total - gap * (groups.length - 1)) }
  }
  const out: BoardElement[] = []
  let y = y0
  for (const g of best!.rows) {
    const rh = ((w - gap * (g.length - 1)) / g.reduce((s, p) => s + Math.min(2.2, Math.max(0.55, ar(p))), 0)) * best!.scale
    const widths = g.map((p) => Math.min(2.2, Math.max(0.55, ar(p))) * rh)
    const totalW = widths.reduce((a, b) => a + b, 0) + gap * (g.length - 1)
    const sx = (w - gap * (g.length - 1)) / (totalW - gap * (g.length - 1))
    let x = x0
    g.forEach((p, i) => {
      const iw = widths[i] * sx
      out.push(makeImage(p.src, x + iw / 2, y + rh / 2, iw, rh, { mask: 'rounded', radius: 14, filter: filt('none') }))
      x += iw + gap
    })
    y += rh + gap
  }
  return out
}

function grid(c: Ctx): BoardElement[] {
  const m = c.W * 0.05
  const gap = c.W * 0.022
  const titleH = c.title ? c.H * 0.12 : 0
  const els = justified(m, m + titleH, c.W - m * 2, c.H - m * 2 - titleH, gap, c.R.shuffle(c.photos))
  if (c.title) els.push(makeText(c.title, c.W / 2, m + titleH / 2 - gap / 2, c.W * 0.86, { fontFamily: 'Instrument Serif', fontStyle: 'italic', fontSize: c.W * 0.075, name: 'Title' }))
  return els
}

function editorial(c: Ctx): BoardElement[] {
  const [hero, ...rest] = c.R.shuffle(c.photos).sort((a, b) => (ar(a) < 1 ? -1 : 0) - (ar(b) < 1 ? -1 : 0))
  const m = c.W * 0.06
  const els: BoardElement[] = []
  const heroW = c.W * 0.58
  const heroH = c.H * 0.62
  const heroX = c.R.next() < 0.5 ? m + heroW / 2 : c.W - m - heroW / 2
  const top = c.H * 0.2
  els.push(makeImage(hero.src, heroX, top + heroH / 2, heroW, heroH, { filter: filt('fade') }))
  const colX = heroX < c.W / 2 ? m + heroW + c.W * 0.04 : m
  const colW = c.W - m * 2 - heroW - c.W * 0.04
  const sideCount = Math.min(rest.length, 3)
  const sideGap = c.W * 0.03
  const sideH = (heroH - sideGap * (sideCount - 1)) / Math.max(1, sideCount)
  rest.slice(0, sideCount).forEach((p, i) => els.push(makeImage(p.src, colX + colW / 2, top + sideH / 2 + i * (sideH + sideGap), colW, sideH, { filter: filt(i % 2 ? 'mono' : 'fade') })))
  const bottom = rest.slice(sideCount, sideCount + 4)
  if (bottom.length) {
    const bw = (c.W - m * 2 - sideGap * (bottom.length - 1)) / bottom.length
    const by = top + heroH + c.H * 0.035
    const bh = Math.min(c.H - by - m, bw * 0.75)
    if (bh > 40) bottom.forEach((p, i) => els.push(makeImage(p.src, m + bw / 2 + i * (bw + sideGap), by + bh / 2, bw, bh, { filter: filt('fade') })))
  }
  const head = (c.title ?? t('sl.t.editorial')).toUpperCase()
  els.push(makeText(head, c.W / 2, c.H * 0.085, c.W - m * 2, { fontFamily: 'Bodoni Moda', fontSize: Math.min(c.W * 0.085, (c.W - m * 2) / (head.length * 0.78)), letterSpacing: c.W * 0.006, name: 'Title', lineHeight: 1 }))
  els.push(makeText('VOL. 27  ·  A LIFE BY DESIGN  ·  NO. 01', c.W / 2, c.H * 0.155, c.W - m * 2, { fontFamily: 'Instrument Sans', fontSize: c.W * 0.016, letterSpacing: c.W * 0.004, fill: '#6d625a' }))
  return els
}

function scrapbook(c: Ctx): BoardElement[] {
  const photos = c.R.shuffle(c.photos)
  const n = photos.length
  const cols = n <= 2 ? 1 : n <= 6 ? 2 : 3
  const rows = Math.ceil(n / cols)
  const cw = c.W / cols
  const rh = (c.H * 0.9) / rows
  const els: BoardElement[] = []
  const frames = ['sticker', 'polaroid', 'border', 'none'] as const
  photos.forEach((p, i) => {
    const col = i % cols
    const row = Math.floor(i / cols)
    const base = Math.min(cw, rh) * c.R.range(0.78, 0.95)
    const a = Math.min(1.6, Math.max(0.65, ar(p)))
    const w = a >= 1 ? base : base * a
    const h = a >= 1 ? base / a : base
    const frame = c.R.pick(frames)
    const x = cw * (col + 0.5) + c.R.range(-cw * 0.08, cw * 0.08)
    const y = c.H * 0.08 + rh * (row + 0.5) + c.R.range(-rh * 0.07, rh * 0.07)
    els.push(makeImage(p.src, x, y, w, frame === 'polaroid' ? h * 1.18 : h, {
      rotation: c.R.range(-6, 6), frame, borderWidth: Math.max(8, w * 0.035), frameColor: '#fffdf8', shadow: { ...SOFT_SHADOW, blur: 20, opacity: 0.22 }, filter: filt(c.R.pick(['film', 'warm', 'vintage', 'none'] as const)),
    }))
    if (c.R.next() < 0.7) els.push(makeSticker(c.R.pick(['washi-plain', 'washi-stripe', 'tape-masking', 'washi-dots']), x + c.R.range(-w * 0.25, w * 0.25), y - h / 2, (w / 220) * 0.55, { rotation: c.R.range(-25, 25) }))
  })
  const deco = ['sparkle', 'heart-doodle', 'star-doodle', 'arrow-curve', 'sparkle-trio', 'daisy', 'stamp-postage']
  for (let i = 0; i < 4; i++) els.push(makeSticker(c.R.pick(deco), c.R.range(c.W * 0.08, c.W * 0.92), c.R.range(c.H * 0.1, c.H * 0.95), c.W / 1080 * c.R.range(0.45, 0.8), { rotation: c.R.range(-20, 20) }))
  els.push(makeSticker('torn-strip', c.W / 2, c.H * 0.07, (c.W / 1080) * 1.5, { rotation: c.R.range(-2, 2) }))
  els.push(makeText(c.title ?? t('sl.t.grid'), c.W / 2, c.H * 0.07, c.W * 0.5, { fontFamily: 'Playfair Display', fontStyle: 'italic', fontSize: c.W * 0.05, name: 'Title' }))
  return els
}

function polaroid(c: Ctx): BoardElement[] {
  const photos = c.R.shuffle(c.photos)
  const n = photos.length
  const cols = Math.ceil(Math.sqrt(n * (c.W / c.H)))
  const rows = Math.ceil(n / cols)
  const cw = c.W / cols
  const rh = (c.H * 0.84) / rows
  const pw = Math.min(cw * 0.86, (rh * 0.9) / 1.17)
  const caps = ['dream', 'go', 'yes', 'soon', 'us', 'this', 'more', 'now', 'here']
  const els: BoardElement[] = []
  photos.forEach((p, i) => {
    const col = i % cols
    const row = Math.floor(i / cols)
    const inRow = Math.min(cols, n - row * cols)
    const off = ((cols - inRow) * cw) / 2
    const x = off + cw * (col + 0.5) + c.R.range(-cw * 0.06, cw * 0.06)
    const y = c.H * 0.13 + rh * (row + 0.5) + c.R.range(-rh * 0.05, rh * 0.05)
    els.push(makeImage(p.src, x, y, pw, pw * 1.17, { frame: 'polaroid', caption: c.R.pick(caps), rotation: c.R.range(-8, 8), shadow: { ...SOFT_SHADOW, blur: 18, opacity: 0.28 }, filter: filt(c.R.pick(['film', 'vintage', 'warm'] as const)) }))
    els.push(makeSticker('tape-masking', x + c.R.range(-10, 10), y - pw * 0.6, pw / 300, { rotation: c.R.range(-12, 12) }))
  })
  els.push(makeText(c.title ?? t('sl.t.polaroid'), c.W / 2, c.H * 0.055, c.W * 0.9, { fontFamily: 'Homemade Apple', fontSize: c.W * 0.04, name: 'Title' }))
  return els
}

function freeform(c: Ctx): BoardElement[] {
  const photos = c.R.shuffle(c.photos)
  const placed: { x: number; y: number; w: number; h: number }[] = []
  const els: BoardElement[] = []
  const area = c.W * c.H * 0.62
  const weights = photos.map((_, i) => (i === 0 ? 2.2 : c.R.range(0.7, 1.4)))
  const sum = weights.reduce((a, b) => a + b, 0)
  photos.forEach((p, i) => {
    const a = Math.min(1.7, Math.max(0.6, ar(p)))
    const target = (area * weights[i]) / sum
    const w = Math.sqrt(target * a)
    const h = w / a
    let best = { x: c.W / 2, y: c.H / 2, score: -Infinity }
    for (let t = 0; t < 90; t++) {
      const x = c.R.range(w / 2 + c.W * 0.03, c.W - w / 2 - c.W * 0.03)
      const y = c.R.range(h / 2 + c.H * 0.03, c.H - h / 2 - c.H * 0.03)
      let overlap = 0
      for (const q of placed) {
        const ox = Math.max(0, Math.min(x + w / 2, q.x + q.w / 2) - Math.max(x - w / 2, q.x - q.w / 2))
        const oy = Math.max(0, Math.min(y + h / 2, q.y + q.h / 2) - Math.max(y - h / 2, q.y - q.h / 2))
        overlap += ox * oy
      }
      const score = -overlap
      if (score > best.score) best = { x, y, score }
      if (overlap === 0) break
    }
    placed.push({ x: best.x, y: best.y, w, h })
    els.push(makeImage(p.src, best.x, best.y, w, h, { mask: c.R.pick(['rect', 'rounded', 'rounded', 'arch'] as const), radius: 30, rotation: c.R.range(-3, 3), shadow: { ...SOFT_SHADOW, opacity: 0.16 }, filter: filt('dream') }))
  })
  if (c.title) els.push(makeText(c.title, c.W / 2, c.H / 2, c.W * 0.7, { fontFamily: 'Instrument Serif', fontStyle: 'italic', fontSize: c.W * 0.07, effect: 'highlight', effectColor: '#fbf7ef', name: 'Title' }))
  return els
}

export function smartLayout(style: LayoutStyle, photos: LayoutPhoto[], W: number, H: number, seed: number, title?: string): BoardElement[] {
  if (!photos.length) return []
  const c: Ctx = { W, H, R: rng(seed), photos: photos.slice(0, 12), title }
  switch (style) {
    case 'grid': return grid(c)
    case 'editorial': return editorial(c)
    case 'polaroid': return polaroid(c)
    case 'freeform': return freeform(c)
    default: return scrapbook(c)
  }
}
