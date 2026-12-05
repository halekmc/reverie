import type { FilterPreset, ImageFilter } from './types'
import type { Drawable } from './assets'

export const DEFAULT_FILTER: ImageFilter = { preset: 'none', brightness: 0, contrast: 0, saturation: 0, warmth: 0, fade: 0, grain: 0 }

export const PRESETS: Record<FilterPreset, { label: string; v: Omit<ImageFilter, 'preset'> }> = {
  none: { label: 'Original', v: { brightness: 0, contrast: 0, saturation: 0, warmth: 0, fade: 0, grain: 0 } },
  film: { label: 'Film', v: { brightness: 0.02, contrast: 0.08, saturation: -0.12, warmth: 0.18, fade: 0.28, grain: 0.35 } },
  warm: { label: 'Golden', v: { brightness: 0.04, contrast: 0.05, saturation: 0.08, warmth: 0.45, fade: 0.05, grain: 0 } },
  dream: { label: 'Dreamy', v: { brightness: 0.1, contrast: -0.18, saturation: -0.1, warmth: 0.12, fade: 0.45, grain: 0.1 } },
  vintage: { label: 'Vintage', v: { brightness: 0.02, contrast: -0.05, saturation: -0.35, warmth: 0.55, fade: 0.4, grain: 0.4 } },
  cool: { label: 'Coastal', v: { brightness: 0.04, contrast: 0.02, saturation: -0.05, warmth: -0.4, fade: 0.15, grain: 0 } },
  fade: { label: 'Matte', v: { brightness: 0.03, contrast: -0.12, saturation: -0.2, warmth: 0, fade: 0.55, grain: 0.05 } },
  vivid: { label: 'Vivid', v: { brightness: 0.02, contrast: 0.18, saturation: 0.4, warmth: 0.05, fade: 0, grain: 0 } },
  mono: { label: 'Mono', v: { brightness: 0.03, contrast: 0.1, saturation: -1, warmth: 0, fade: 0.1, grain: 0.15 } },
  noir: { label: 'Noir', v: { brightness: -0.04, contrast: 0.4, saturation: -1, warmth: 0, fade: 0, grain: 0.3 } },
}

export function effectiveFilter(f: ImageFilter) {
  const p = PRESETS[f.preset]?.v ?? PRESETS.none.v
  return {
    brightness: p.brightness + f.brightness,
    contrast: p.contrast + f.contrast,
    saturation: p.saturation + f.saturation,
    warmth: p.warmth + f.warmth,
    fade: Math.min(1, p.fade + f.fade),
    grain: Math.min(1, p.grain + f.grain),
  }
}

export const isIdentity = (f: ImageFilter) => {
  const e = effectiveFilter(f)
  return Object.values(e).every((v) => Math.abs(v) < 1e-4)
}

const cache = new Map<string, HTMLCanvasElement>()
const MAX = 2200

/** Applies colour grading to a full-resolution copy of the image, memoised per (image, settings). */
export function processImage(img: Drawable, src: string, f: ImageFilter): HTMLCanvasElement | Drawable {
  if (isIdentity(f)) return img
  const e = effectiveFilter(f)
  const key = src + JSON.stringify(e)
  const hit = cache.get(key)
  if (hit) return hit
  const nw = img.naturalWidth
  const nh = img.naturalHeight
  const s = Math.min(1, MAX / Math.max(nw, nh))
  const w = Math.max(1, Math.round(nw * s))
  const h = Math.max(1, Math.round(nh * s))
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(img, 0, 0, w, h)
  const data = ctx.getImageData(0, 0, w, h)
  const d = data.data
  const br = e.brightness * 90
  const cf = Math.max(0, 1 + e.contrast)
  const sat = 1 + e.saturation
  const wr = e.warmth * 28
  const lift = e.fade * 46
  const fk = 1 - lift / 255
  const gr = e.grain * 38
  let seed = 1234567
  for (let i = 0; i < d.length; i += 4) {
    let r = d[i] + br
    let g = d[i + 1] + br
    let b = d[i + 2] + br
    r = (r - 128) * cf + 128
    g = (g - 128) * cf + 128
    b = (b - 128) * cf + 128
    const l = 0.299 * r + 0.587 * g + 0.114 * b
    r = l + (r - l) * sat
    g = l + (g - l) * sat
    b = l + (b - l) * sat
    r += wr
    g += wr * 0.25
    b -= wr
    r = lift + r * fk
    g = lift + g * fk
    b = lift + b * fk * 0.98
    if (gr) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff
      const n = ((seed / 0x7fffffff) - 0.5) * gr
      r += n
      g += n
      b += n
    }
    d[i] = r
    d[i + 1] = g
    d[i + 2] = b
  }
  ctx.putImageData(data, 0, 0)
  if (cache.size > 60) cache.delete(cache.keys().next().value!)
  cache.set(key, c)
  return c
}
