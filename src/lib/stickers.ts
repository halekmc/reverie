import { rng } from './util'

// Decorative asset library, generated as SVG so stickers stay crisp at any
// export resolution and can be recoloured. Text on labels/stamps is drawn by
// the canvas renderer (labelBox) so it uses the real web fonts.

export type StickerCategory =
  | 'Stars' | 'Hearts' | 'Botanicals' | 'Arrows' | 'Doodles' | 'Washi tape' | 'Paper' | 'Stamps' | 'Frames' | 'Labels' | 'Shapes'

export interface LabelBox {
  x: number; y: number; w: number; h: number // fractions of the sticker box
  font: string
  style?: 'normal' | 'italic' | 'bold' | 'italic bold'
  size: number // fraction of sticker height
  color: 'c1' | 'c2' | string
  spacing?: number
  upper?: boolean
  align?: 'left' | 'center' | 'right'
}

export interface StickerDef {
  id: string
  name: string
  cat: StickerCategory
  w: number
  h: number
  c1: string
  c2: string
  label?: string
  labelBox?: LabelBox
  svg: (c1: string, c2: string) => string
}

const wrap = (w: number, h: number, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 2}" height="${h * 2}">${body}</svg>`

function starPath(cx: number, cy: number, R: number, r: number, n = 5) {
  let d = ''
  for (let i = 0; i < n * 2; i++) {
    const rad = i % 2 ? r : R
    const a = (Math.PI / n) * i - Math.PI / 2
    d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * rad).toFixed(2)} ${(cy + Math.sin(a) * rad).toFixed(2)}`
  }
  return d + 'Z'
}

const SPARKLE = 'M50 2 C54 34 66 46 98 50 C66 54 54 66 50 98 C46 66 34 54 2 50 C34 46 46 34 50 2Z'
const HEART = 'M50 90 C22 70 5 52 5 32 C5 15 17 5 31 5 C41 5 47 11 50 19 C53 11 59 5 69 5 C83 5 95 15 95 32 C95 52 78 70 50 90Z'

function jagged(w: number, h: number, seed: number, amp: number, sides: { t?: boolean; r?: boolean; b?: boolean; l?: boolean }) {
  const R = rng(seed)
  const pts: [number, number][] = []
  const step = 7
  // top
  for (let x = 0; x <= w; x += step) pts.push([x, sides.t ? R.range(0, amp) : 0])
  for (let y = step; y <= h; y += step) pts.push([sides.r ? w - R.range(0, amp) : w, y])
  for (let x = w - step; x >= 0; x -= step) pts.push([x, sides.b ? h - R.range(0, amp) : h])
  for (let y = h - step; y > 0; y -= step) pts.push([sides.l ? R.range(0, amp) : 0, y])
  return 'M' + pts.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L') + 'Z'
}

function zigzagTape(w: number, h: number) {
  const n = 6
  const s = h / n
  let d = `M4 0 L${w - 4} 0`
  for (let i = 0; i < n; i++) d += `L${w - (i % 2 ? 4 : 0)} ${(i + 0.5) * s} L${w - 4} ${(i + 1) * s}`
  d += `L4 ${h}`
  for (let i = n - 1; i >= 0; i--) d += `L${i % 2 ? 4 : 0} ${(i + 0.5) * s} L4 ${i * s}`
  return d + 'Z'
}

function tape(pattern: (w: number, h: number, c2: string) => string, w = 260, h = 64) {
  return (c1: string, c2: string) =>
    wrap(w, h, `<defs><clipPath id="t"><path d="${zigzagTape(w, h)}"/></clipPath></defs>
    <g clip-path="url(#t)" opacity="0.86"><rect width="${w}" height="${h}" fill="${c1}"/>${pattern(w, h, c2)}
    <rect width="${w}" height="${h}" fill="#fff" opacity="0.12"/></g>`)
}

function perforated(w: number, h: number, inner: string, c2: string) {
  const r = 5
  let holes = ''
  for (let x = r * 2; x < w; x += r * 3) holes += `<circle cx="${x}" cy="0" r="${r}"/><circle cx="${x}" cy="${h}" r="${r}"/>`
  for (let y = r * 2; y < h; y += r * 3) holes += `<circle cx="0" cy="${y}" r="${r}"/><circle cx="${w}" cy="${y}" r="${r}"/>`
  return wrap(w, h, `<defs><mask id="m"><rect width="${w}" height="${h}" fill="#fff"/><g fill="#000">${holes}</g></mask></defs>
  <g mask="url(#m)"><rect width="${w}" height="${h}" fill="${c2}"/>${inner}</g>`)
}

const stroke = (c: string, sw = 5) => `fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"`

export const STICKERS: StickerDef[] = [
  // Stars
  { id: 'sparkle', name: 'Sparkle', cat: 'Stars', w: 100, h: 100, c1: '#d4a24c', c2: '#fff', svg: (c) => wrap(100, 100, `<path d="${SPARKLE}" fill="${c}"/>`) },
  { id: 'sparkle-trio', name: 'Twinkles', cat: 'Stars', w: 120, h: 110, c1: '#2b2622', c2: '#fff', svg: (c) => wrap(120, 110, `<path transform="translate(0 20) scale(.7)" d="${SPARKLE}" fill="${c}"/><path transform="translate(70 0) scale(.42)" d="${SPARKLE}" fill="${c}"/><path transform="translate(78 70) scale(.3)" d="${SPARKLE}" fill="${c}"/>`) },
  { id: 'star', name: 'Star', cat: 'Stars', w: 100, h: 96, c1: '#e6b85c', c2: '#fff', svg: (c) => wrap(100, 96, `<path d="${starPath(50, 52, 48, 20)}" fill="${c}" stroke="${c}" stroke-width="4" stroke-linejoin="round"/>`) },
  { id: 'star-doodle', name: 'Doodle star', cat: 'Stars', w: 100, h: 96, c1: '#2b2622', c2: '#fff', svg: (c) => wrap(100, 96, `<path d="${starPath(50, 52, 44, 19)}" ${stroke(c, 3.5)}/><path d="${starPath(51, 53, 40, 17)}" ${stroke(c, 1.5)} opacity=".6"/>`) },
  { id: 'starburst', name: 'Starburst', cat: 'Stars', w: 140, h: 140, c1: '#e9b6ae', c2: '#2b2622', label: 'NEW', labelBox: { x: .15, y: .3, w: .7, h: .4, font: 'Archivo Black', size: .17, color: 'c2', spacing: 2 }, svg: (c) => wrap(140, 140, `<path d="${starPath(70, 70, 68, 54, 18)}" fill="${c}"/>`) },
  // Hearts
  { id: 'heart', name: 'Heart', cat: 'Hearts', w: 100, h: 94, c1: '#d9817a', c2: '#fff', svg: (c) => wrap(100, 94, `<path d="${HEART}" fill="${c}"/>`) },
  { id: 'heart-doodle', name: 'Drawn heart', cat: 'Hearts', w: 100, h: 94, c1: '#b5524b', c2: '#fff', svg: (c) => wrap(100, 94, `<path d="${HEART}" ${stroke(c, 4)}/><path d="M48 86 C20 66 9 50 9 34 C9 20 18 10 30 10" ${stroke(c, 2)} opacity=".5"/>`) },
  { id: 'hearts-trio', name: 'Little hearts', cat: 'Hearts', w: 130, h: 90, c1: '#e9a9a2', c2: '#fff', svg: (c) => wrap(130, 90, `<path transform="translate(0 20) scale(.62)" d="${HEART}" fill="${c}"/><path transform="translate(66 0) scale(.42) rotate(14 50 50)" d="${HEART}" fill="${c}"/><path transform="translate(84 52) scale(.3) rotate(-12 50 50)" d="${HEART}" fill="${c}"/>`) },
  // Botanicals
  { id: 'daisy', name: 'Daisy', cat: 'Botanicals', w: 110, h: 110, c1: '#fffaf0', c2: '#e3a93b', svg: (c, c2) => wrap(110, 110, Array.from({ length: 12 }, (_, i) => `<ellipse cx="55" cy="26" rx="9" ry="24" fill="${c}" stroke="#00000018" transform="rotate(${i * 30} 55 55)"/>`).join('') + `<circle cx="55" cy="55" r="14" fill="${c2}"/>`) },
  { id: 'blossom', name: 'Blossom', cat: 'Botanicals', w: 100, h: 100, c1: '#e9b6ae', c2: '#b5524b', svg: (c, c2) => wrap(100, 100, Array.from({ length: 5 }, (_, i) => `<path d="M50 50 C30 30 34 8 50 10 C66 8 70 30 50 50Z" fill="${c}" transform="rotate(${i * 72} 50 50)"/>`).join('') + `<circle cx="50" cy="50" r="8" fill="${c2}"/>`) },
  { id: 'sprig', name: 'Olive sprig', cat: 'Botanicals', w: 90, h: 200, c1: '#7d8a5c', c2: '#5d6a40', svg: (c, c2) => wrap(90, 200, `<path d="M45 196 C44 140 46 70 50 6" ${stroke(c2, 3)}/>` + Array.from({ length: 8 }, (_, i) => { const y = 170 - i * 20; const s = i % 2 ? 1 : -1; return `<path d="M${46} ${y} C${46 + s * 18} ${y - 6} ${46 + s * 34} ${y - 22} ${46 + s * 36} ${y - 30} C${46 + s * 18} ${y - 26} ${46 + s * 6} ${y - 14} ${46} ${y}Z" fill="${c}"/>` }).join('')) },
  { id: 'tulip', name: 'Tulip', cat: 'Botanicals', w: 80, h: 180, c1: '#d9817a', c2: '#7d8a5c', svg: (c, c2) => wrap(80, 180, `<path d="M40 176 C40 130 40 90 40 70" ${stroke(c2, 4)}/><path d="M40 140 C20 120 14 100 16 88 C30 98 38 116 40 132Z" fill="${c2}"/><path d="M20 30 C20 60 30 74 40 74 C50 74 60 60 60 30 L50 42 L40 20 L30 42Z" fill="${c}"/>`) },
  { id: 'leaf', name: 'Monstera', cat: 'Botanicals', w: 140, h: 140, c1: '#4e6b4a', c2: '#e9e2d0', svg: (c, c2) => wrap(140, 140, `<path d="M70 132 C20 120 6 70 30 30 C50 4 100 6 120 34 C140 66 120 118 70 132Z" fill="${c}"/><path d="M70 132 C72 90 76 50 86 20" ${stroke(c2, 3)}/>` + [40, 60, 80, 100].map((y) => `<path d="M${76 - (y - 40) * 0.12} ${y + 10} L${30} ${y - 4}" ${stroke(c2, 5)}/><path d="M${80 - (y - 40) * 0.12} ${y} L${122} ${y - 10}" ${stroke(c2, 5)}/>`).join('')) },
  { id: 'sun', name: 'Sun', cat: 'Botanicals', w: 120, h: 120, c1: '#e3a93b', c2: '#fff', svg: (c) => wrap(120, 120, `<circle cx="60" cy="60" r="26" fill="${c}"/>` + Array.from({ length: 12 }, (_, i) => `<path d="M60 8 L60 24" ${stroke(c, 5)} transform="rotate(${i * 30} 60 60)"/>`).join('')) },
  { id: 'moon', name: 'Moon', cat: 'Botanicals', w: 100, h: 100, c1: '#e6c88a', c2: '#fff', svg: (c) => wrap(100, 100, `<path d="M64 8 C36 12 18 36 20 60 C22 84 44 98 70 92 C48 86 36 66 38 46 C40 28 50 16 64 8Z" fill="${c}"/>`) },
  // Arrows
  { id: 'arrow-curve', name: 'Curved arrow', cat: 'Arrows', w: 160, h: 90, c1: '#2b2622', c2: '#fff', svg: (c) => wrap(160, 90, `<path d="M8 70 C40 10 110 6 146 40" ${stroke(c, 4)}/><path d="M128 40 L148 42 L144 22" ${stroke(c, 4)}/>`) },
  { id: 'arrow-loop', name: 'Loop arrow', cat: 'Arrows', w: 180, h: 100, c1: '#2b2622', c2: '#fff', svg: (c) => wrap(180, 100, `<path d="M8 80 C40 80 60 60 70 40 C80 12 50 8 52 34 C54 62 120 70 166 40" ${stroke(c, 3.5)}/><path d="M150 32 L168 38 L160 56" ${stroke(c, 3.5)}/>`) },
  { id: 'arrow-straight', name: 'Hand arrow', cat: 'Arrows', w: 170, h: 50, c1: '#b5524b', c2: '#fff', svg: (c) => wrap(170, 50, `<path d="M6 28 C60 24 110 26 160 24" ${stroke(c, 4)}/><path d="M142 10 L162 24 L140 40" ${stroke(c, 4)}/>`) },
  { id: 'arrow-squiggle', name: 'Squiggle arrow', cat: 'Arrows', w: 180, h: 70, c1: '#2b2622', c2: '#fff', svg: (c) => wrap(180, 70, `<path d="M6 40 C20 10 34 10 44 38 C54 64 68 64 80 38 C92 12 106 12 118 38 C128 58 146 50 168 30" ${stroke(c, 3.5)}/><path d="M150 24 L170 28 L164 48" ${stroke(c, 3.5)}/>`) },
  // Doodles
  { id: 'scribble-circle', name: 'Circled', cat: 'Doodles', w: 220, h: 110, c1: '#b5524b', c2: '#fff', svg: (c) => wrap(220, 110, `<path d="M120 12 C60 4 8 26 10 56 C12 90 90 104 160 94 C206 86 220 56 196 32 C170 8 100 6 60 18" ${stroke(c, 3.5)}/>`) },
  { id: 'underline', name: 'Underline', cat: 'Doodles', w: 240, h: 40, c1: '#d9817a', c2: '#fff', svg: (c) => wrap(240, 40, `<path d="M6 22 C60 12 160 10 234 16 M30 30 C90 24 160 24 200 26" ${stroke(c, 5)}/>`) },
  { id: 'squiggle', name: 'Squiggle', cat: 'Doodles', w: 200, h: 50, c1: '#2b2622', c2: '#fff', svg: (c) => wrap(200, 50, `<path d="M6 25 Q22 4 38 25 T70 25 T102 25 T134 25 T166 25 T194 25" ${stroke(c, 4)}/>`) },
  { id: 'swirl', name: 'Swirl', cat: 'Doodles', w: 120, h: 120, c1: '#2b2622', c2: '#fff', svg: (c) => wrap(120, 120, `<path d="M60 60 C60 52 70 52 70 60 C70 72 52 74 48 60 C44 42 70 36 80 52 C92 72 72 94 52 90 C26 84 22 50 40 32 C60 12 100 24 108 56" ${stroke(c, 3.5)}/>`) },
  { id: 'cloud', name: 'Cloud', cat: 'Doodles', w: 160, h: 96, c1: '#ffffff', c2: '#2b2622', svg: (c, c2) => wrap(160, 96, `<path d="M36 84 C14 84 6 64 18 52 C14 32 36 22 50 32 C56 12 90 8 100 28 C116 18 140 28 136 48 C156 52 156 84 130 84Z" fill="${c}" stroke="${c2}" stroke-width="3" stroke-linejoin="round"/>`) },
  { id: 'rays', name: 'Emphasis', cat: 'Doodles', w: 90, h: 80, c1: '#2b2622', c2: '#fff', svg: (c) => wrap(90, 80, `<path d="M20 74 L8 50 M42 66 L40 30 M64 74 L82 48" ${stroke(c, 4)}/>`) },
  { id: 'eye', name: 'Dreamy eye', cat: 'Doodles', w: 150, h: 90, c1: '#2b2622', c2: '#fff', svg: (c) => wrap(150, 90, `<path d="M10 50 C50 8 100 8 140 50 C100 88 50 88 10 50Z" ${stroke(c, 3)}/><circle cx="75" cy="50" r="16" fill="${c}"/><path d="M30 30 L22 18 M54 18 L50 4 M96 18 L100 4 M120 30 L128 18" ${stroke(c, 3)}/>`) },
  // Washi tapes
  { id: 'washi-plain', name: 'Plain washi', cat: 'Washi tape', w: 220, h: 56, c1: '#e9c9bf', c2: '#fff', svg: tape(() => '') },
  { id: 'washi-stripe', name: 'Striped washi', cat: 'Washi tape', w: 220, h: 56, c1: '#dfe3d3', c2: '#9aa58a', svg: tape((w, h, c2) => Array.from({ length: Math.ceil(w / 22) }, (_, i) => `<rect x="${i * 22}" y="0" width="9" height="${h}" fill="${c2}" opacity=".55" transform="skewX(-20)"/>`).join('')) },
  { id: 'washi-dots', name: 'Dotted washi', cat: 'Washi tape', w: 220, h: 56, c1: '#f1dcc0', c2: '#c68a5c', svg: tape((w, h, c2) => Array.from({ length: Math.ceil(w / 18) * 3 }, (_, i) => `<circle cx="${(i % Math.ceil(w / 18)) * 18 + (Math.floor(i / Math.ceil(w / 18)) % 2) * 9 + 6}" cy="${Math.floor(i / Math.ceil(w / 18)) * (h / 3) + h / 6}" r="3" fill="${c2}" opacity=".7"/>`).join('')) },
  { id: 'washi-grid', name: 'Grid washi', cat: 'Washi tape', w: 220, h: 56, c1: '#f4f0e6', c2: '#8aa0b8', svg: tape((w, h, c2) => Array.from({ length: Math.ceil(w / 12) }, (_, i) => `<rect x="${i * 12}" y="0" width="1.4" height="${h}" fill="${c2}" opacity=".6"/>`).join('') + Array.from({ length: Math.ceil(h / 12) }, (_, i) => `<rect x="0" y="${i * 12 + 4}" width="${w}" height="1.4" fill="${c2}" opacity=".6"/>`).join('')) },
  { id: 'washi-gingham', name: 'Gingham washi', cat: 'Washi tape', w: 220, h: 56, c1: '#f7e7e4', c2: '#d9817a', svg: tape((w, h, c2) => Array.from({ length: Math.ceil(w / 16) }, (_, i) => `<rect x="${i * 16}" y="0" width="8" height="${h}" fill="${c2}" opacity=".35"/>`).join('') + Array.from({ length: Math.ceil(h / 16) }, (_, i) => `<rect x="0" y="${i * 16}" width="${w}" height="8" fill="${c2}" opacity=".35"/>`).join('')) },
  { id: 'tape-masking', name: 'Masking tape', cat: 'Washi tape', w: 150, h: 46, c1: '#e8dcc0', c2: '#fff', svg: (c) => wrap(150, 46, `<path d="${jagged(150, 46, 7, 5, { l: true, r: true })}" fill="${c}" opacity=".9"/>`) },
  // Paper
  { id: 'torn-strip', name: 'Torn strip', cat: 'Paper', w: 360, h: 90, c1: '#fbf7ef', c2: '#fff', svg: (c) => wrap(360, 90, `<path d="${jagged(360, 90, 3, 9, { t: true, b: true })}" fill="${c}"/>`) },
  { id: 'torn-square', name: 'Torn paper', cat: 'Paper', w: 300, h: 300, c1: '#fbf7ef', c2: '#fff', svg: (c) => wrap(300, 300, `<path d="${jagged(300, 300, 11, 10, { t: true, r: true, b: true, l: true })}" fill="${c}"/>`) },
  { id: 'note-lined', name: 'Notebook page', cat: 'Paper', w: 260, h: 300, c1: '#fdfbf5', c2: '#a9bcd0', svg: (c, c2) => wrap(260, 300, `<path d="${jagged(260, 300, 5, 8, { t: true })}" fill="${c}"/>` + Array.from({ length: 11 }, (_, i) => `<rect x="0" y="${50 + i * 23}" width="260" height="1.2" fill="${c2}"/>`).join('') + `<rect x="36" y="0" width="1.4" height="300" fill="#d9817a" opacity=".7"/>`) },
  { id: 'kraft-tag', name: 'Kraft tag', cat: 'Paper', w: 220, h: 110, c1: '#c9a57a', c2: '#2b2622', label: 'dream big', labelBox: { x: .2, y: .22, w: .74, h: .56, font: 'Caveat', size: .3, color: 'c2', style: 'bold' }, svg: (c) => wrap(220, 110, `<path d="M30 4 L214 4 L214 106 L30 106 L4 55Z" fill="${c}"/><circle cx="30" cy="55" r="8" fill="#fff" opacity=".9"/>`) },
  { id: 'ticket', name: 'Ticket stub', cat: 'Paper', w: 280, h: 120, c1: '#f2e3c7', c2: '#2b2622', label: 'ADMIT ONE', labelBox: { x: .08, y: .25, w: .62, h: .5, font: 'Archivo Black', size: .18, color: 'c2', spacing: 3 }, svg: (c, c2) => wrap(280, 120, `<defs><mask id="tk"><rect width="280" height="120" fill="#fff"/><circle cx="0" cy="60" r="14" fill="#000"/><circle cx="280" cy="60" r="14" fill="#000"/></mask></defs><rect width="280" height="120" fill="${c}" mask="url(#tk)"/><rect x="10" y="10" width="260" height="100" fill="none" stroke="${c2}" stroke-width="1.5" stroke-dasharray="1 0"/><path d="M204 10 L204 110" stroke="${c2}" stroke-width="1.5" stroke-dasharray="5 5"/>`) },
  // Stamps
  { id: 'stamp-postage', name: 'Postage stamp', cat: 'Stamps', w: 150, h: 180, c1: '#b5524b', c2: '#fbf7ef', label: '2027', labelBox: { x: .1, y: .58, w: .8, h: .3, font: 'Bodoni Moda', style: 'italic', size: .2, color: 'c2' }, svg: (c, c2) => perforated(150, 180, `<rect x="14" y="14" width="122" height="152" fill="${c}"/><path d="${starPath(75, 66, 34, 13)}" fill="${c2}" opacity=".9"/>`, c2) },
  { id: 'stamp-air', name: 'Air mail stamp', cat: 'Stamps', w: 150, h: 180, c1: '#5f7a8c', c2: '#fbf7ef', label: 'PAR AVION', labelBox: { x: .1, y: .62, w: .8, h: .25, font: 'Archivo Black', size: .085, color: 'c2', spacing: 2 }, svg: (c, c2) => perforated(150, 180, `<rect x="14" y="14" width="122" height="152" fill="${c}"/><path d="M40 90 L112 54 L96 70 L120 82 L112 86 L88 78 L70 96 L64 92 L74 74 L48 84Z" fill="${c2}"/>`, c2) },
  { id: 'postmark', name: 'Postmark', cat: 'Stamps', w: 220, h: 140, c1: '#2b2622', c2: '#fff', label: 'DREAMS · 2027', labelBox: { x: 0.05, y: .4, w: .58, h: .2, font: 'Space Mono', style: 'bold', size: .1, color: 'c1', spacing: 1 }, svg: (c) => wrap(220, 140, `<g opacity=".8"><circle cx="70" cy="70" r="58" ${stroke(c, 3)}/><circle cx="70" cy="70" r="46" ${stroke(c, 1.5)}/>` + Array.from({ length: 5 }, (_, i) => `<path d="M136 ${36 + i * 17} C160 ${28 + i * 17} 180 ${44 + i * 17} 214 ${36 + i * 17}" ${stroke(c, 3)}/>`).join('') + '</g>') },
  { id: 'rubber', name: 'Rubber stamp', cat: 'Stamps', w: 240, h: 90, c1: '#b5524b', c2: '#fff', label: 'MANIFESTED', labelBox: { x: .05, y: .2, w: .9, h: .6, font: 'Archivo Black', size: .3, color: 'c1', spacing: 4 }, svg: (c) => wrap(240, 90, `<rect x="5" y="5" width="230" height="80" rx="8" ${stroke(c, 5)} opacity=".85"/><rect x="13" y="13" width="214" height="64" rx="4" ${stroke(c, 1.5)} opacity=".85"/>`) },
  // Frames
  { id: 'polaroid', name: 'Polaroid frame', cat: 'Frames', w: 220, h: 262, c1: '#fdfcf8', c2: '#e9e2d0', svg: (c, c2) => wrap(220, 262, `<defs><mask id="p"><rect width="220" height="262" fill="#fff"/><rect x="14" y="14" width="192" height="192" fill="#000"/></mask></defs><rect width="220" height="262" fill="${c}" mask="url(#p)"/><rect x="14" y="14" width="192" height="192" fill="none" stroke="${c2}" stroke-width="1"/>`) },
  { id: 'film', name: 'Film strip', cat: 'Frames', w: 360, h: 130, c1: '#1f1c1a', c2: '#f4ede2', svg: (c, c2) => wrap(360, 130, `<defs><mask id="f"><rect width="360" height="130" fill="#fff"/>` + [0, 1, 2].map((i) => `<rect x="${12 + i * 114}" y="24" width="108" height="82" fill="#000"/>`).join('') + Array.from({ length: 18 }, (_, i) => `<rect x="${6 + i * 20}" y="6" width="10" height="10" rx="2" fill="#000"/><rect x="${6 + i * 20}" y="114" width="10" height="10" rx="2" fill="#000"/>`).join('') + `</mask></defs><rect width="360" height="130" fill="${c}" mask="url(#f)"/><text x="300" y="20" font-family="monospace" font-size="7" fill="${c2}" opacity=".7">KODAK 400</text>`) },
  { id: 'oval-frame', name: 'Oval frame', cat: 'Frames', w: 200, h: 250, c1: '#c9a96e', c2: '#fff', svg: (c) => wrap(200, 250, `<ellipse cx="100" cy="125" rx="90" ry="115" ${stroke(c, 10)}/><ellipse cx="100" cy="125" rx="80" ry="105" ${stroke(c, 2)}/>`) },
  { id: 'arch-frame', name: 'Arch frame', cat: 'Frames', w: 200, h: 270, c1: '#2b2622', c2: '#fff', svg: (c) => wrap(200, 270, `<path d="M10 264 L10 100 A90 90 0 0 1 190 100 L190 264Z" ${stroke(c, 3)}/>`) },
  // Labels
  { id: 'label-pill', name: 'Pill label', cat: 'Labels', w: 240, h: 64, c1: '#2b2622', c2: '#f4ede2', label: 'CHAPTER 2027', labelBox: { x: .05, y: .2, w: .9, h: .6, font: 'Instrument Sans', style: 'bold', size: .3, color: 'c2', spacing: 4 }, svg: (c) => wrap(240, 64, `<rect width="240" height="64" rx="32" fill="${c}"/>`) },
  { id: 'label-ribbon', name: 'Ribbon banner', cat: 'Labels', w: 320, h: 90, c1: '#d9817a', c2: '#fffaf3', label: 'my year', labelBox: { x: .16, y: .1, w: .68, h: .62, font: 'Playfair Display', style: 'italic', size: .42, color: 'c2' }, svg: (c) => wrap(320, 90, `<path d="M0 26 L40 26 L40 80 L0 80 L18 53Z" fill="${c}" opacity=".75"/><path d="M320 26 L280 26 L280 80 L320 80 L302 53Z" fill="${c}" opacity=".75"/><rect x="40" y="6" width="240" height="62" fill="${c}"/><path d="M40 68 L52 80 L52 68Z M280 68 L268 80 L268 68Z" fill="#000" opacity=".25"/>`) },
  { id: 'label-dymo', name: 'Label tape', cat: 'Labels', w: 260, h: 54, c1: '#1f1c1a', c2: '#ffffff', label: 'BE BRAVE', labelBox: { x: .06, y: .18, w: .88, h: .64, font: 'Space Mono', style: 'bold', size: .38, color: 'c2', spacing: 5 }, svg: (c) => wrap(260, 54, `<rect width="260" height="54" rx="3" fill="${c}"/>`) },
  { id: 'label-bracket', name: 'Bracket label', cat: 'Labels', w: 260, h: 80, c1: '#2b2622', c2: '#2b2622', label: 'the dream', labelBox: { x: .1, y: .1, w: .8, h: .8, font: 'Instrument Serif', style: 'italic', size: .5, color: 'c2' }, svg: (c) => wrap(260, 80, `<path d="M18 6 L6 6 L6 74 L18 74 M242 6 L254 6 L254 74 L242 74" ${stroke(c, 2.5)}/>`) },
  { id: 'label-paper', name: 'Paper slip', cat: 'Labels', w: 300, h: 70, c1: '#fdfbf5', c2: '#2b2622', label: 'collect moments', labelBox: { x: .06, y: .16, w: .88, h: .68, font: 'Cormorant Garamond', style: 'italic', size: .44, color: 'c2' }, svg: (c) => wrap(300, 70, `<path d="${jagged(300, 70, 21, 4, { l: true, r: true })}" fill="${c}"/>`) },
  // Shapes
  { id: 'circle', name: 'Circle', cat: 'Shapes', w: 160, h: 160, c1: '#e9b6ae', c2: '#fff', svg: (c) => wrap(160, 160, `<circle cx="80" cy="80" r="80" fill="${c}"/>`) },
  { id: 'arch', name: 'Arch', cat: 'Shapes', w: 160, h: 220, c1: '#d8c3a5', c2: '#fff', svg: (c) => wrap(160, 220, `<path d="M0 220 L0 80 A80 80 0 0 1 160 80 L160 220Z" fill="${c}"/>`) },
  { id: 'blob', name: 'Blob', cat: 'Shapes', w: 200, h: 180, c1: '#cdd5c0', c2: '#fff', svg: (c) => wrap(200, 180, `<path d="M40 30 C80 -6 150 4 180 40 C206 74 190 140 140 164 C90 188 30 170 12 120 C-4 80 10 52 40 30Z" fill="${c}"/>`) },
  { id: 'rect', name: 'Block', cat: 'Shapes', w: 200, h: 200, c1: '#2b2622', c2: '#fff', svg: (c) => wrap(200, 200, `<rect width="200" height="200" fill="${c}"/>`) },
  { id: 'ring', name: 'Ring', cat: 'Shapes', w: 160, h: 160, c1: '#c9a96e', c2: '#fff', svg: (c) => wrap(160, 160, `<circle cx="80" cy="80" r="72" ${stroke(c, 6)}/>`) },
  { id: 'half', name: 'Half moon', cat: 'Shapes', w: 200, h: 100, c1: '#e3a93b', c2: '#fff', svg: (c) => wrap(200, 100, `<path d="M0 100 A100 100 0 0 1 200 100Z" fill="${c}"/>`) },
  { id: 'line', name: 'Fine rule', cat: 'Shapes', w: 300, h: 10, c1: '#2b2622', c2: '#fff', svg: (c) => wrap(300, 10, `<rect y="4" width="300" height="2" fill="${c}"/>`) },
]

export const STICKER_MAP = Object.fromEntries(STICKERS.map((s) => [s.id, s])) as Record<string, StickerDef>
export const STICKER_CATS: StickerCategory[] = ['Stars', 'Hearts', 'Botanicals', 'Arrows', 'Doodles', 'Washi tape', 'Paper', 'Stamps', 'Frames', 'Labels', 'Shapes']

const svgCache = new Map<string, string>()
export function stickerUrl(kind: string, c1: string, c2: string) {
  const key = `${kind}|${c1}|${c2}`
  let u = svgCache.get(key)
  if (!u) {
    const def = STICKER_MAP[kind] ?? STICKERS[0]
    u = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(def.svg(c1, c2))
    svgCache.set(key, u)
  }
  return u
}
