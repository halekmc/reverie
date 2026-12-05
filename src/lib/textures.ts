import type { PatternKind, TextureKind } from './types'

// Procedural paper textures & patterns. Generated once per session as tiles
// and drawn with canvas pattern fills, so they export at any resolution.

const cache = new Map<string, HTMLCanvasElement>()

function tile(size: number, draw: (ctx: CanvasRenderingContext2D, s: number) => void) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  draw(c.getContext('2d')!, size)
  return c
}

function noise(ctx: CanvasRenderingContext2D, s: number, amount: number, alpha = 1) {
  const img = ctx.getImageData(0, 0, s, s)
  const d = img.data
  for (let i = 0; i < d.length; i += 4) {
    const n = 128 + (Math.random() - 0.5) * amount
    d[i] = d[i + 1] = d[i + 2] = n
    d[i + 3] = 255 * alpha
  }
  ctx.putImageData(img, 0, 0)
}

export function textureTile(kind: TextureKind): HTMLCanvasElement | null {
  if (kind === 'none') return null
  const hit = cache.get(kind)
  if (hit) return hit
  let c: HTMLCanvasElement
  switch (kind) {
    case 'grain':
      c = tile(256, (ctx, s) => noise(ctx, s, 90))
      break
    case 'paper':
      c = tile(512, (ctx, s) => {
        noise(ctx, s, 36)
        ctx.globalAlpha = 0.06
        for (let i = 0; i < 900; i++) {
          ctx.strokeStyle = Math.random() < 0.5 ? '#000' : '#fff'
          ctx.lineWidth = Math.random() * 0.9
          const x = Math.random() * s
          const y = Math.random() * s
          const a = Math.random() * Math.PI
          const l = 4 + Math.random() * 18
          ctx.beginPath()
          ctx.moveTo(x, y)
          ctx.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 2, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l)
          ctx.stroke()
        }
      })
      break
    case 'kraft':
      c = tile(512, (ctx, s) => {
        noise(ctx, s, 60)
        ctx.globalAlpha = 0.12
        for (let i = 0; i < 1600; i++) {
          ctx.fillStyle = Math.random() < 0.6 ? '#3a2410' : '#fff6e0'
          ctx.fillRect(Math.random() * s, Math.random() * s, 1 + Math.random() * 6, 0.6 + Math.random())
        }
      })
      break
    case 'linen':
      c = tile(256, (ctx, s) => {
        ctx.fillStyle = '#808080'
        ctx.fillRect(0, 0, s, s)
        for (let i = 0; i < s; i += 2) {
          ctx.fillStyle = `rgba(0,0,0,${0.04 + Math.random() * 0.08})`
          ctx.fillRect(0, i, s, 1)
          ctx.fillStyle = `rgba(255,255,255,${0.04 + Math.random() * 0.08})`
          ctx.fillRect(i, 0, 1, s)
        }
      })
      break
    case 'cardboard':
      c = tile(256, (ctx, s) => {
        noise(ctx, s, 40)
        for (let x = 0; x < s; x += 16) {
          const g = ctx.createLinearGradient(x, 0, x + 16, 0)
          g.addColorStop(0, 'rgba(0,0,0,0.10)')
          g.addColorStop(0.5, 'rgba(255,255,255,0.06)')
          g.addColorStop(1, 'rgba(0,0,0,0.10)')
          ctx.fillStyle = g
          ctx.fillRect(x, 0, 16, s)
        }
      })
      break
    case 'watercolor':
      c = tile(768, (ctx, s) => {
        ctx.fillStyle = '#808080'
        ctx.fillRect(0, 0, s, s)
        for (let i = 0; i < 70; i++) {
          const x = Math.random() * s
          const y = Math.random() * s
          const r = 40 + Math.random() * 180
          for (const [dx, dy] of [[0, 0], [s, 0], [-s, 0], [0, s], [0, -s]]) {
            const g = ctx.createRadialGradient(x + dx, y + dy, r * 0.2, x + dx, y + dy, r)
            const light = Math.random() < 0.5
            g.addColorStop(0, light ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.08)')
            g.addColorStop(0.85, light ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.05)')
            g.addColorStop(1, 'rgba(0,0,0,0)')
            ctx.fillStyle = g
            ctx.beginPath()
            ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2)
            ctx.fill()
          }
        }
        const t = ctx.getImageData(0, 0, s, s)
        for (let i = 0; i < t.data.length; i += 4) {
          const n = (Math.random() - 0.5) * 14
          t.data[i] += n
          t.data[i + 1] += n
          t.data[i + 2] += n
        }
        ctx.putImageData(t, 0, 0)
      })
      break
    default:
      return null
  }
  cache.set(kind, c)
  return c
}

export function patternTile(kind: PatternKind, color: string, scale = 1): HTMLCanvasElement | null {
  if (kind === 'none') return null
  const key = `${kind}|${color}|${scale}`
  const hit = cache.get(key)
  if (hit) return hit
  const u = Math.round(36 * scale)
  let c: HTMLCanvasElement
  switch (kind) {
    case 'grid':
      c = tile(u, (ctx, s) => {
        ctx.strokeStyle = color
        ctx.lineWidth = 1.2
        ctx.strokeRect(0.5, 0.5, s, s)
      })
      break
    case 'dots':
      c = tile(u, (ctx, s) => {
        ctx.fillStyle = color
        ctx.beginPath()
        ctx.arc(s / 2, s / 2, Math.max(1.4, s * 0.06), 0, Math.PI * 2)
        ctx.fill()
      })
      break
    case 'ruled':
      c = tile(u, (ctx, s) => {
        ctx.fillStyle = color
        ctx.fillRect(0, s - 1.5, s, 1.5)
      })
      break
    case 'checks':
      c = tile(u * 2, (ctx, s) => {
        ctx.fillStyle = color
        ctx.fillRect(0, 0, s / 2, s / 2)
        ctx.fillRect(s / 2, s / 2, s / 2, s / 2)
      })
      break
    case 'stripes':
      c = tile(u * 2, (ctx, s) => {
        ctx.fillStyle = color
        ctx.fillRect(0, 0, s / 2, s)
      })
      break
    case 'halftone':
      c = tile(u / 2, (ctx, s) => {
        ctx.fillStyle = color
        ctx.beginPath()
        ctx.arc(s / 4, s / 4, s * 0.12, 0, Math.PI * 2)
        ctx.arc((3 * s) / 4, (3 * s) / 4, s * 0.12, 0, Math.PI * 2)
        ctx.fill()
      })
      break
    default:
      return null
  }
  cache.set(key, c)
  return c
}

export const TEXTURES: { id: TextureKind; label: string }[] = [
  { id: 'none', label: 'Smooth' },
  { id: 'paper', label: 'Cotton paper' },
  { id: 'watercolor', label: 'Watercolor' },
  { id: 'kraft', label: 'Kraft' },
  { id: 'linen', label: 'Linen' },
  { id: 'cardboard', label: 'Cardboard' },
  { id: 'grain', label: 'Film grain' },
]

export const PATTERNS: { id: PatternKind; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'grid', label: 'Grid' },
  { id: 'dots', label: 'Dots' },
  { id: 'ruled', label: 'Ruled' },
  { id: 'checks', label: 'Checks' },
  { id: 'stripes', label: 'Stripes' },
  { id: 'halftone', label: 'Halftone' },
]
