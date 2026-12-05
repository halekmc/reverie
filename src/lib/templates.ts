import { t } from '../i18n'
import { defaultBackground, makeImage, makeSticker, makeText, newBoard, SOFT_SHADOW } from './factory'
import { picsum } from './photos'
import type { Board, BoardElement, Category, ImageElement, TextElement } from './types'
import { rng } from './util'
import { DEFAULT_FILTER } from './filters'

export interface TemplateOpts {
  photos?: number[]
  title?: string
  seed?: number
}

export interface TemplateDef {
  id: string
  name: string
  blurb: string
  categories: Category[]
  swatch: string[]
  build: (o: TemplateOpts) => Pick<Board, 'background' | 'elements' | 'title' | 'categories' | 'width' | 'height'>
}

const W = 1080
const H = 1350

const P = (id: number, w: number, h: number) => {
  const s = Math.min(1.6, 1500 / Math.max(w, h))
  return picsum(id, w * s, h * s)
}
const f = (preset: ImageElement['filter']['preset']) => ({ ...DEFAULT_FILTER, preset })
const shadow = (o = {}) => ({ ...SOFT_SHADOW, ...o })

function photoPicker(o: TemplateOpts, defaults: number[]) {
  const list = o.photos?.length ? o.photos : defaults
  return (i: number) => list[i % list.length]
}

function img(id: number, x: number, y: number, w: number, h: number, o: Partial<ImageElement> = {}) {
  return makeImage(P(id, w, h), x, y, w, h, { credit: 'Unsplash via Lorem Picsum', ...o })
}
const title = (t: string, x: number, y: number, w: number, o: Partial<TextElement>) => makeText(t, x, y, w, { name: 'Title', ...o })

export const TEMPLATES: TemplateDef[] = [
  {
    id: 'editorial-scrapbook',
    name: 'Editorial Scrapbook',
    blurb: 'Torn paper, film tones and handwritten notes — a magazine you made yourself.',
    categories: ['lifestyle', 'growth'],
    swatch: ['#f1e9dc', '#2b2622', '#c9a57a', '#e9c9bf'],
    build: (o) => {
      const p = photoPicker(o, [65, 108, 211, 225, 49])
      const els: BoardElement[] = [
        img(p(0), 330, 430, 520, 640, { rotation: -4, frame: 'sticker', borderWidth: 16, frameColor: '#fffdf8', shadow: shadow(), filter: f('film') }),
        img(p(1), 800, 330, 360, 440, { rotation: 5, frame: 'polaroid', caption: 'golden hours', shadow: shadow(), filter: f('warm') }),
        img(p(2), 790, 860, 430, 330, { rotation: -2, frame: 'border', borderWidth: 12, frameColor: '#fffdf8', shadow: shadow(), filter: f('film') }),
        img(p(3), 290, 1080, 340, 400, { rotation: 4, frame: 'polaroid', caption: 'say yes', shadow: shadow(), filter: f('vintage') }),
        makeSticker('torn-strip', 560, 760, 1.65, { rotation: -2, color: '#fbf7ef', shadow: shadow({ blur: 14, offsetY: 6, opacity: 0.18 }) }),
        title(o.title ?? 'the year of becoming', 560, 758, 560, { fontFamily: 'Playfair Display', fontStyle: 'italic', fontSize: 62, rotation: -2 }),
        makeSticker('washi-stripe', 190, 130, 0.9, { rotation: -28 }),
        makeSticker('washi-plain', 880, 120, 0.75, { rotation: 16 }),
        makeSticker('tape-masking', 790, 700, 0.8, { rotation: 6 }),
        makeSticker('stamp-postage', 975, 1215, 0.66, { rotation: 8, shadow: shadow({ blur: 10, offsetY: 4, opacity: 0.2 }) }),
        makeText('more sunsets, less screens', 670, 1185, 420, { fontFamily: 'Caveat', fontSize: 50, rotation: -3, fill: '#5a4636' }),
        makeSticker('arrow-curve', 560, 1060, 0.7, { rotation: 150 }),
        makeSticker('sparkle', 95, 760, 0.55, { color: '#c9a24c' }),
        makeSticker('sparkle-trio', 1000, 560, 0.6),
        makeText('DREAM', 650, 560, 300, { effect: 'ransom', fontSize: 46, rotation: 6, effectColor: '#e9c9bf' }),
      ]
      return { title: 'The year of becoming', width: W, height: H, categories: ['lifestyle', 'growth'], background: defaultBackground({ color: '#f1e9dc', texture: 'paper', textureOpacity: 0.5 }), elements: els }
    },
  },
  {
    id: 'pinterest-aesthetic',
    name: 'Pinterest Aesthetic',
    blurb: 'Soft masonry, rounded corners and creamy film tones. Instantly pinnable.',
    categories: ['lifestyle', 'health'],
    swatch: ['#efe6da', '#d8b9a6', '#8b6f5a', '#ffffff'],
    build: (o) => {
      const p = photoPicker(o, [65, 225, 305, 106, 312, 129, 64, 239, 108])
      const r = { mask: 'rounded' as const, radius: 26, filter: f('dream') }
      const els: BoardElement[] = [
        img(p(0), 196, 246, 320, 420, r),
        img(p(1), 196, 670, 320, 380, r),
        img(p(2), 196, 1109, 320, 450, r),
        img(p(3), 540, 186, 320, 300, r),
        img(p(4), 540, 780, 320, 380, r),
        img(p(5), 540, 1164, 320, 340, r),
        img(p(6), 884, 296, 320, 520, r),
        img(p(7), 884, 750, 320, 340, r),
        img(p(8), 884, 1139, 320, 390, r),
        makeText('MY VISION BOARD', 540, 380, 320, { fontFamily: 'Instrument Sans', fontStyle: 'bold', fontSize: 17, letterSpacing: 6, fill: '#8b6f5a' }),
        title(o.title ?? 'soft life, 2027', 540, 478, 320, { fontFamily: 'Instrument Serif', fontStyle: 'italic', fontSize: 74, fill: '#3b2f27', lineHeight: 0.95 }),
        makeSticker('sparkle', 670, 395, 0.32, { color: '#c9a24c' }),
        makeSticker('hearts-trio', 420, 560, 0.42, { color: '#d8a59a' }),
      ]
      return { title: 'Soft life, 2027', width: W, height: H, categories: ['lifestyle'], background: defaultBackground({ color: '#efe6da', texture: 'paper', textureOpacity: 0.3 }), elements: els }
    },
  },
  {
    id: 'minimal-luxury',
    name: 'Minimal Luxury',
    blurb: 'Ivory space, Bodoni letterforms and one perfect arch. Quiet, expensive, calm.',
    categories: ['home', 'finance'],
    swatch: ['#f7f3ec', '#1f1c1a', '#c9a96e', '#d8cbb6'],
    build: (o) => {
      const p = photoPicker(o, [305, 311, 108])
      const els: BoardElement[] = [
        title(o.title ?? 'VISION', 540, 170, 1000, { fontFamily: 'Bodoni Moda', fontSize: 128, letterSpacing: 30, fill: '#1f1c1a' }),
        makeText('— the art of living well —', 540, 272, 700, { fontFamily: 'Cormorant Garamond', fontStyle: 'italic', fontSize: 36, fill: '#5d5148' }),
        makeSticker('ring', 190, 760, 1.35, { color: '#c9a96e' }),
        img(p(0), 540, 760, 500, 660, { mask: 'arch', filter: f('fade') }),
        img(p(1), 180, 1010, 230, 290, { filter: f('mono'), shadow: shadow({ opacity: 0.14 }) }),
        img(p(2), 905, 540, 230, 290, { filter: f('fade'), shadow: shadow({ opacity: 0.14 }) }),
        makeSticker('line', 540, 1170, 0.9, { color: '#1f1c1a' }),
        makeText('Quiet confidence. Slow mornings. Beautiful things.', 540, 1222, 780, { fontFamily: 'Cormorant Garamond', fontStyle: 'italic', fontSize: 36, fill: '#3a332d' }),
        makeText('MMXXVII', 540, 1290, 300, { fontFamily: 'Inter', fontSize: 16, letterSpacing: 9, fill: '#8a7d70' }),
      ]
      return { title: 'Vision — the art of living well', width: W, height: H, categories: ['home', 'finance'], background: defaultBackground({ color: '#f7f3ec', texture: 'paper', textureOpacity: 0.18 }), elements: els }
    },
  },
  {
    id: 'colorful-playful',
    name: 'Colorful & Playful',
    blurb: 'Sticker-cut photos, bold type and happy shapes. Energy you can feel.',
    categories: ['lifestyle', 'love'],
    swatch: ['#f6d5cc', '#f2c14e', '#9dc3b0', '#e7795e'],
    build: (o) => {
      const p = photoPicker(o, [102, 64, 174, 152, 248])
      const st = { frame: 'sticker' as const, borderWidth: 14, frameColor: '#ffffff', shadow: shadow({ blur: 16, offsetY: 8, opacity: 0.2 }), filter: f('vivid') }
      const els: BoardElement[] = [
        makeSticker('blob', 300, 320, 2.3, { color: '#f2c14e' }),
        makeSticker('blob', 810, 1060, 2.4, { color: '#9dc3b0', rotation: 40 }),
        makeSticker('circle', 930, 220, 1.25, { color: '#e7795e' }),
        img(p(0), 300, 340, 400, 400, { ...st, mask: 'circle' }),
        img(p(1), 790, 410, 400, 500, { ...st, mask: 'rounded', radius: 40, rotation: 6 }),
        img(p(2), 320, 960, 420, 440, { ...st, mask: 'rounded', radius: 40, rotation: -5 }),
        img(p(3), 830, 1030, 320, 320, { ...st, mask: 'circle' }),
        title(o.title ?? 'MAKE IT HAPPEN', 560, 690, 900, { fontFamily: 'Archivo Black', fontSize: 92, rotation: -3, effect: 'highlight', effectColor: '#f9e27d', fill: '#2b2622' }),
        makeSticker('star', 105, 640, 0.8, { color: '#e7795e', rotation: -12 }),
        makeSticker('sparkle', 975, 760, 0.55, { color: '#2b2622' }),
        makeSticker('hearts-trio', 620, 1240, 0.8, { color: '#e7795e' }),
        makeSticker('squiggle', 820, 1290, 0.8, { color: '#2b2622' }),
        makeSticker('starburst', 120, 1210, 1, { color: '#9dc3b0', label: 'YES!' }),
      ]
      return { title: 'Make it happen', width: W, height: H, categories: ['lifestyle'], background: defaultBackground({ color: '#f6d5cc', texture: 'grain', textureOpacity: 0.18, pattern: 'dots', patternColor: '#efc2b6', patternScale: 1.2 }), elements: els }
    },
  },
  {
    id: 'cinematic',
    name: 'Cinematic Moodboard',
    blurb: 'Letterbox frames, film grain and scene notes. Your life, directed.',
    categories: ['travel', 'growth'],
    swatch: ['#1c1a18', '#f4ede2', '#d4a24c', '#6d625a'],
    build: (o) => {
      const p = photoPicker(o, [265, 177, 223, 227])
      const els: BoardElement[] = [
        makeText('A  LIFE  IN  FRAMES', 540, 96, 700, { fontFamily: 'Space Mono', fontSize: 20, letterSpacing: 8, fill: '#bdb1a2' }),
        title(o.title ?? 'the main character era', 540, 210, 980, { fontFamily: 'Bodoni Moda', fontStyle: 'italic', fontSize: 88, fill: '#f4ede2', lineHeight: 1 }),
        img(p(0), 540, 530, 960, 400, { filter: f('film') }),
        makeText('SC. 01 — GOLDEN HOUR, SOMEWHERE NEW', 390, 758, 660, { fontFamily: 'Space Mono', fontSize: 17, letterSpacing: 2, fill: '#bdb1a2', align: 'left' }),
        makeText('00:01:24', 975, 758, 160, { fontFamily: 'Space Mono', fontSize: 17, fill: '#d4a24c', align: 'right' }),
        img(p(1), 297, 960, 474, 330, { filter: f('noir') }),
        img(p(2), 783, 960, 474, 330, { filter: f('film') }),
        makeText('SC. 02 — THE CLIMB', 297, 1150, 474, { fontFamily: 'Space Mono', fontSize: 17, letterSpacing: 2, fill: '#bdb1a2', align: 'left' }),
        makeText('SC. 03 — CITY LIGHTS', 783, 1150, 474, { fontFamily: 'Space Mono', fontSize: 17, letterSpacing: 2, fill: '#bdb1a2', align: 'left' }),
        makeText('Every frame is a choice.', 540, 1255, 900, { fontFamily: 'Instrument Serif', fontStyle: 'italic', fontSize: 48, fill: '#f4ede2' }),
        makeSticker('sparkle', 930, 220, 0.35, { color: '#d4a24c' }),
      ]
      return { title: 'The main character era', width: W, height: H, categories: ['growth'], background: defaultBackground({ color: '#1c1a18', texture: 'grain', textureOpacity: 0.55 }), elements: els }
    },
  },
  {
    id: 'polaroid-memories',
    name: 'Polaroid Memories',
    blurb: 'A corkboard of instant photos, tape and handwritten captions.',
    categories: ['family', 'love'],
    swatch: ['#c9a983', '#fdfcf8', '#2b2622', '#e8dcc0'],
    build: (o) => {
      const p = photoPicker(o, [129, 49, 305, 225, 174, 64])
      const R = rng(o.seed ?? 7)
      const caps = ['us, always', 'santorini', 'first home', 'slow sundays', 'up, up, away', 'yes!']
      const els: BoardElement[] = [
        makeSticker('label-paper', 540, 140, 2.5, { rotation: -2, label: o.title ?? 'memories in the making', shadow: shadow({ blur: 10, offsetY: 5, opacity: 0.25 }) }),
      ]
      const xs = [200, 540, 880]
      const ys = [480, 900]
      let i = 0
      for (const y of ys)
        for (const x of xs) {
          const rot = R.range(-7, 7)
          els.push(img(p(i), x + R.range(-14, 14), y + R.range(-12, 12), 300, 352, { rotation: rot, frame: 'polaroid', caption: caps[i], captionFont: 'Caveat', shadow: shadow({ blur: 18, offsetY: 10, opacity: 0.3 }), filter: f(i % 2 ? 'vintage' : 'film') }))
          els.push(makeSticker('tape-masking', x, y - 185, 0.75, { rotation: R.range(-10, 10) }))
          i++
        }
      els.push(makeSticker('heart-doodle', 150, 1215, 0.8, { color: '#7a2f2a' }))
      els.push(makeText('collect moments, not things', 600, 1225, 700, { fontFamily: 'Homemade Apple', fontSize: 36, fill: '#2b2622', rotation: -2 }))
      return { title: 'Memories in the making', width: W, height: H, categories: ['family', 'love'], background: defaultBackground({ color: '#c9a983', texture: 'cardboard', textureOpacity: 0.6 }), elements: els }
    },
  },
  {
    id: 'manifestation',
    name: 'Manifestation & Affirmations',
    blurb: 'A calm centre, words that orbit it, and soft watercolour light.',
    categories: ['growth', 'health'],
    swatch: ['#e9ede2', '#f6eee4', '#c9a96e', '#4e5a48'],
    build: (o) => {
      const p = photoPicker(o, [239, 306, 65])
      const word = (t: string, x: number, y: number, r: number) => makeText(t, x, y, 300, { fontFamily: 'Cormorant Garamond', fontStyle: 'italic', fontSize: 46, fill: '#4e5a48', rotation: r })
      const els: BoardElement[] = [
        title(o.title ?? 'I am becoming', 540, 165, 900, { fontFamily: 'Instrument Serif', fontStyle: 'italic', fontSize: 104, fill: '#2f362b' }),
        makeSticker('ring', 540, 620, 3.8, { color: '#c9a96e' }),
        img(p(0), 540, 620, 520, 520, { mask: 'circle', filter: f('dream'), shadow: shadow({ opacity: 0.18 }) }),
        word('worthy', 165, 390, -8),
        word('abundant', 920, 380, 7),
        word('radiant', 130, 860, 6),
        word('at peace', 945, 870, -6),
        makeText('Everything is aligning for me.', 540, 1035, 860, { fontFamily: 'Cormorant Garamond', fontStyle: 'italic', fontSize: 50, fill: '#2f362b' }),
        makeSticker('label-pill', 540, 1130, 1.25, { color: '#4e5a48', color2: '#f6eee4', label: 'MANIFEST · 2027' }),
        img(p(1), 170, 1205, 190, 190, { mask: 'circle', filter: f('dream') }),
        img(p(2), 910, 1205, 190, 190, { mask: 'circle', filter: f('dream') }),
        makeSticker('sparkle', 300, 290, 0.38, { color: '#c9a96e' }),
        makeSticker('sparkle', 800, 960, 0.3, { color: '#c9a96e' }),
        makeSticker('sparkle-trio', 845, 270, 0.45, { color: '#c9a96e' }),
        makeSticker('moon', 1000, 1060, 0.5, { color: '#c9a96e' }),
      ]
      return { title: 'I am becoming', width: W, height: H, categories: ['growth'], background: defaultBackground({ color: '#eef0e6', gradient: { from: '#e3e8da', to: '#f6eee4', angle: 90 }, texture: 'watercolor', textureOpacity: 0.7 }), elements: els }
    },
  },
  {
    id: 'travel-dreams',
    name: 'Travel Dreams',
    blurb: 'Postcards, air-mail stamps and a ticket to everywhere you’re going.',
    categories: ['travel'],
    swatch: ['#ede6d8', '#5f7a8c', '#b5524b', '#fdfcf8'],
    build: (o) => {
      const p = photoPicker(o, [49, 108, 164, 174])
      const card = { frame: 'border' as const, borderWidth: 14, frameColor: '#fdfcf8', shadow: shadow(), filter: f('warm') }
      const els: BoardElement[] = [
        title(o.title ?? 'Wander often.', 380, 150, 680, { fontFamily: 'DM Serif Display', fontSize: 104, align: 'left', fill: '#22303a' }),
        makeText('wonder always', 440, 252, 460, { fontFamily: 'Caveat', fontSize: 62, rotation: -4, fill: '#b5524b', align: 'left' }),
        makeSticker('postmark', 905, 255, 0.95, { rotation: -8, color: '#22303a' }),
        makeSticker('stamp-air', 960, 130, 0.72, { rotation: 10, shadow: shadow({ blur: 8, offsetY: 4, opacity: 0.2 }) }),
        img(p(0), 335, 610, 560, 410, { ...card, rotation: -3 }),
        img(p(1), 825, 560, 360, 470, { ...card, rotation: 4 }),
        img(p(2), 760, 1000, 520, 360, { ...card, rotation: -2 }),
        img(p(3), 260, 1050, 330, 400, { frame: 'polaroid', caption: 'cappadocia', rotation: 5, shadow: shadow(), filter: f('warm') }),
        makeSticker('washi-grid', 335, 400, 0.7, { rotation: -6 }),
        makeSticker('washi-dots', 840, 320, 0.6, { rotation: 8 }),
        makeSticker('arrow-squiggle', 560, 820, 0.7, { rotation: 25, color: '#22303a' }),
        makeSticker('ticket', 640, 1265, 1, { rotation: -3, label: 'LISBON → BALI' }),
      ]
      return { title: 'Wander often', width: W, height: H, categories: ['travel'], background: defaultBackground({ color: '#ede6d8', texture: 'paper', textureOpacity: 0.45 }), elements: els }
    },
  },
  {
    id: 'dream-home',
    name: 'Dream Home',
    blurb: 'Morning light, arches and a wish list on notebook paper.',
    categories: ['home', 'family'],
    swatch: ['#efe7da', '#7d8a5c', '#c9a57a', '#3a332d'],
    build: (o) => {
      const p = photoPicker(o, [305, 225, 311, 42])
      const els: BoardElement[] = [
        title(o.title ?? 'home, sweet sanctuary', 540, 140, 960, { fontFamily: 'Fraunces', fontStyle: 'italic', fontSize: 84, fill: '#3a332d' }),
        img(p(0), 330, 640, 480, 640, { mask: 'arch', filter: f('warm'), shadow: shadow({ opacity: 0.16 }) }),
        img(p(1), 805, 455, 390, 290, { frame: 'border', borderWidth: 10, frameColor: '#fdfbf5', filter: f('warm'), shadow: shadow({ opacity: 0.16 }) }),
        img(p(2), 805, 810, 390, 360, { frame: 'border', borderWidth: 10, frameColor: '#fdfbf5', filter: f('fade'), shadow: shadow({ opacity: 0.16 }) }),
        makeSticker('note-lined', 830, 1165, 1.05, { rotation: 3, shadow: shadow({ blur: 12, offsetY: 6, opacity: 0.2 }) }),
        makeText('morning light\nbig farmhouse table\nherb garden\na reading nook', 852, 1188, 225, { fontFamily: 'Caveat', fontSize: 34, align: 'left', lineHeight: 1.42, rotation: 3, fill: '#2b2622' }),
        makeText('a home that feels like a deep breath', 330, 1080, 520, { fontFamily: 'Cormorant Garamond', fontStyle: 'italic', fontSize: 40, fill: '#3a332d' }),
        makeSticker('sprig', 95, 1180, 1.1, { rotation: -14 }),
        makeSticker('sprig', 560, 1230, 0.8, { rotation: 30, flipX: true }),
        makeSticker('label-bracket', 330, 1170, 0.8, { label: 'est. 2027', color: '#7d8a5c', color2: '#3a332d' }),
      ]
      return { title: 'Home, sweet sanctuary', width: W, height: H, categories: ['home'], background: defaultBackground({ color: '#efe7da', texture: 'linen', textureOpacity: 0.45 }), elements: els }
    },
  },
  {
    id: 'career-success',
    name: 'Career & Success',
    blurb: 'Grid paper, bold type and a goals list that means business.',
    categories: ['career', 'finance', 'education'],
    swatch: ['#f6f3ee', '#1f1c1a', '#b5524b', '#f3e3a3'],
    build: (o) => {
      const p = photoPicker(o, [2, 60, 193, 175])
      const els: BoardElement[] = [
        title(o.title ?? 'BUILT,', 330, 150, 600, { fontFamily: 'Archivo Black', fontSize: 132, align: 'left', fill: '#1f1c1a', lineHeight: 1 }),
        makeText('not wished for.', 420, 262, 760, { fontFamily: 'Instrument Serif', fontStyle: 'italic', fontSize: 92, align: 'left', fill: '#b5524b' }),
        makeSticker('label-dymo', 900, 100, 0.75, { label: 'Q1 · 2027', rotation: 4 }),
        img(p(0), 300, 620, 480, 420, { filter: f('fade') }),
        img(p(1), 800, 545, 420, 270, { filter: f('mono') }),
        img(p(2), 800, 855, 420, 300, { filter: f('fade') }),
        img(p(3), 300, 1030, 480, 300, { filter: f('mono') }),
        makeSticker('torn-square', 800, 1150, 1, { color: '#f3e3a3', rotation: 3, shadow: shadow({ blur: 12, offsetY: 6, opacity: 0.18 }) }),
        makeText('01 — launch the studio\n02 — first 100 clients\n03 — speak on a stage\n04 — rest on purpose', 806, 1150, 250, { fontFamily: 'Space Mono', fontSize: 21, align: 'left', lineHeight: 1.6, rotation: 3 }),
        makeSticker('rubber', 330, 1250, 0.9, { rotation: -6, label: 'IN PROGRESS' }),
        makeSticker('arrow-loop', 560, 1250, 0.55, { rotation: -10, color: '#1f1c1a' }),
      ]
      return { title: 'Built, not wished for', width: W, height: H, categories: ['career'], background: defaultBackground({ color: '#f6f3ee', texture: 'paper', textureOpacity: 0.2, pattern: 'grid', patternColor: '#e6dfd3', patternScale: 1 }), elements: els }
    },
  },
]

export const TEMPLATE_MAP = Object.fromEntries(TEMPLATES.map((t) => [t.id, t])) as Record<string, TemplateDef>

export function boardFromTemplate(id: string, opts: TemplateOpts = {}): Board {
  const t = TEMPLATE_MAP[id] ?? TEMPLATES[0]
  const built = t.build(opts)
  return newBoard({ ...built, title: opts.title ? opts.title.replace(/\b\w/g, (c) => c.toUpperCase()) : built.title, templateId: t.id })
}

export function blankBoard(width = 1080, height = 1350): Board {
  return newBoard({ width, height, title: t('board.untitled') })
}
