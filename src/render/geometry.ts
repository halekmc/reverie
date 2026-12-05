import Konva from 'konva'
import type { BoardElement, ImageElement, ImageMask, TextElement } from '../lib/types'
import { rng } from '../lib/util'
import { fontsVersion } from '../lib/fonts'

export function maskPath(ctx: { beginPath(): void; moveTo(x: number, y: number): void; lineTo(x: number, y: number): void; arc(x: number, y: number, r: number, a0: number, a1: number, ccw?: boolean): void; arcTo(x1: number, y1: number, x2: number, y2: number, r: number): void; ellipse?: (x: number, y: number, rx: number, ry: number, rot: number, a0: number, a1: number) => void; closePath(): void; rect(x: number, y: number, w: number, h: number): void },
  x: number, y: number, w: number, h: number, mask: ImageMask, radius: number) {
  ctx.beginPath()
  switch (mask) {
    case 'circle': {
      const r = Math.min(w, h) / 2
      ctx.arc(x + w / 2, y + h / 2, r, 0, Math.PI * 2)
      break
    }
    case 'oval': {
      // ellipse via bezier for Konva context compatibility
      const k = 0.5522847498, ox = (w / 2) * k, oy = (h / 2) * k, xe = x + w, ye = y + h, xm = x + w / 2, ym = y + h / 2
      const c = ctx as unknown as CanvasRenderingContext2D
      c.moveTo(x, ym)
      c.bezierCurveTo(x, ym - oy, xm - ox, y, xm, y)
      c.bezierCurveTo(xm + ox, y, xe, ym - oy, xe, ym)
      c.bezierCurveTo(xe, ym + oy, xm + ox, ye, xm, ye)
      c.bezierCurveTo(xm - ox, ye, x, ym + oy, x, ym)
      break
    }
    case 'arch': {
      const r = w / 2
      ctx.moveTo(x, y + h)
      ctx.lineTo(x, y + Math.min(r, h))
      ctx.arc(x + r, y + Math.min(r, h), r, Math.PI, 0)
      ctx.lineTo(x + w, y + h)
      break
    }
    case 'rounded': {
      const r = Math.min(radius, w / 2, h / 2)
      ctx.moveTo(x + r, y)
      ctx.arcTo(x + w, y, x + w, y + h, r)
      ctx.arcTo(x + w, y + h, x, y + h, r)
      ctx.arcTo(x, y + h, x, y, r)
      ctx.arcTo(x, y, x + w, y, r)
      break
    }
    default:
      ctx.rect(x, y, w, h)
  }
  ctx.closePath()
}

/** Photo area inside an image element, depending on its frame. */
export function photoBox(el: ImageElement) {
  const { width: w, height: h } = el
  switch (el.frame) {
    case 'polaroid': {
      const pad = Math.max(6, w * 0.055)
      const bottom = Math.max(pad * 2, w * 0.2)
      return { x: pad, y: pad, w: Math.max(1, w - pad * 2), h: Math.max(1, h - pad - bottom), bottom }
    }
    case 'border':
    case 'sticker': {
      const b = Math.min(el.borderWidth, w / 3, h / 3)
      return { x: b, y: b, w: Math.max(1, w - b * 2), h: Math.max(1, h - b * 2), bottom: b }
    }
    default:
      return { x: 0, y: 0, w, h, bottom: 0 }
  }
}

/** Crop rectangle (in source pixels) for "cover" fitting with zoom & focal point. */
export function coverCrop(nw: number, nh: number, bw: number, bh: number, zoom: number, fx: number, fy: number) {
  const s = Math.max(bw / nw, bh / nh) * Math.max(1, zoom)
  const vw = Math.min(nw, bw / s)
  const vh = Math.min(nh, bh / s)
  const cx = Math.min(nw - vw / 2, Math.max(vw / 2, fx * nw))
  const cy = Math.min(nh - vh / 2, Math.max(vh / 2, fy * nh))
  return { x: cx - vw / 2, y: cy - vh / 2, width: vw, height: vh }
}

export const displayText = (el: TextElement) => (el.uppercase ? el.text.toUpperCase() : el.text)

const measureCache = new Map<string, number>()
let probe: Konva.Text | null = null

export function textHeight(el: TextElement): number {
  if (el.effect === 'ransom') return ransomLayout(el).height
  const key = [fontsVersion(), displayText(el), el.fontFamily, el.fontSize, el.fontStyle, el.width, el.letterSpacing, el.lineHeight].join('|')
  const hit = measureCache.get(key)
  if (hit != null) return hit
  probe ??= new Konva.Text({ wrap: 'word' })
  probe.setAttrs({ text: displayText(el) || ' ', fontFamily: el.fontFamily, fontSize: el.fontSize, fontStyle: el.fontStyle, width: Math.max(10, el.width), letterSpacing: el.letterSpacing, lineHeight: el.lineHeight })
  const h = probe.height()
  if (measureCache.size > 2000) measureCache.clear()
  measureCache.set(key, h)
  return h
}

export const RANSOM_FONTS = ['Archivo Black', 'Bodoni Moda', 'Playfair Display', 'Space Mono', 'DM Serif Display', 'Syne']
const RANSOM_BG = ['#fbf7ef', '#2b2622', '#e9b6ae', '#f2e3c7', '#ffffff', '#c9a57a']

export interface RansomTile { ch: string; x: number; y: number; w: number; h: number; font: string; bg: string; fg: string; rot: number; italic: boolean }

let measureCtx: CanvasRenderingContext2D | null = null
export function ransomLayout(el: TextElement) {
  measureCtx ??= document.createElement('canvas').getContext('2d')!
  const R = rng(hash(el.id))
  const fs = el.fontSize
  const tileH = fs * 1.25
  const gap = fs * 0.08
  const words = displayText(el).split(/\s+/).filter(Boolean)
  const tiles: RansomTile[] = []
  const lines: RansomTile[][] = [[]]
  let x = 0
  let y = 0
  for (const word of words) {
    const wt: RansomTile[] = []
    let ww = 0
    for (const ch of word) {
      const font = R.pick(RANSOM_FONTS)
      const italic = R.next() < 0.25
      measureCtx.font = `${italic ? 'italic ' : ''}${fs}px "${font}"`
      const w = measureCtx.measureText(ch).width + fs * 0.32
      const bg = el.effectColor && R.next() < 0.3 ? el.effectColor : R.pick(RANSOM_BG)
      const fg = ['#2b2622', '#1f1c1a'].includes(bg) ? '#fbf7ef' : R.next() < 0.2 ? '#b5524b' : '#2b2622'
      wt.push({ ch, x: ww, y: 0, w, h: tileH * R.range(0.92, 1.08), font, bg, fg, rot: R.range(-6, 6), italic })
      ww += w + gap
    }
    if (x > 0 && x + ww > el.width) {
      x = 0
      y += tileH + gap * 2
      lines.push([])
    }
    for (const t of wt) {
      t.x += x
      t.y = y
      lines[lines.length - 1].push(t)
      tiles.push(t)
    }
    x += ww + fs * 0.3
  }
  // alignment
  for (const line of lines) {
    if (!line.length) continue
    const lw = line[line.length - 1].x + line[line.length - 1].w
    const off = el.align === 'center' ? (el.width - lw) / 2 : el.align === 'right' ? el.width - lw : 0
    line.forEach((t) => (t.x += off))
  }
  return { tiles, height: y + tileH }
}

function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

export function elementHeight(el: BoardElement) {
  return el.type === 'text' ? textHeight(el) : el.height
}
