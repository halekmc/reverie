import { t } from '../i18n'
import { DEFAULT_FILTER } from './filters'
import { STICKER_MAP } from './stickers'
import type { Background, Board, BoardDraft, ImageElement, Shadow, StickerElement, TextElement } from './types'
import { uid } from './util'

export const NO_SHADOW: Shadow = { enabled: false, blur: 24, offsetX: 0, offsetY: 10, opacity: 0.25, color: '#2b2015' }
export const SOFT_SHADOW: Shadow = { enabled: true, blur: 28, offsetX: 0, offsetY: 12, opacity: 0.22, color: '#2b2015' }

export const defaultBackground = (over: Partial<Background> = {}): Background => ({
  color: '#f4ede2',
  gradient: null,
  texture: 'paper',
  textureOpacity: 0.35,
  pattern: 'none',
  patternColor: '#d8cbb6',
  patternScale: 1,
  ...over,
})

export function makeImage(src: string, x: number, y: number, w: number, h: number, o: Partial<ImageElement> = {}): ImageElement {
  return {
    id: uid('el_'), type: 'image', src, x, y, width: w, height: h, rotation: 0, opacity: 1,
    cropZoom: 1, focusX: 0.5, focusY: 0.5, mask: 'rect', radius: 24, frame: 'none', frameColor: '#fdfcf8', borderWidth: 14,
    filter: { ...DEFAULT_FILTER }, shadow: { ...NO_SHADOW }, ...o,
  }
}

export function makeText(text: string, x: number, y: number, w: number, o: Partial<TextElement> = {}): TextElement {
  return {
    id: uid('el_'), type: 'text', text, x, y, width: w, height: 0, rotation: 0, opacity: 1,
    fontFamily: 'Fraunces', fontSize: 56, fontStyle: 'normal', fill: '#2b2622', align: 'center', letterSpacing: 0, lineHeight: 1.15,
    effect: 'none', effectColor: '#f6d9d3', ...o,
  }
}

export function makeSticker(kind: string, x: number, y: number, scale = 1, o: Partial<StickerElement> = {}): StickerElement {
  const d = STICKER_MAP[kind]
  return {
    id: uid('el_'), type: 'sticker', kind, x, y, width: (d?.w ?? 100) * scale, height: (d?.h ?? 100) * scale, rotation: 0, opacity: 1,
    color: d?.c1 ?? '#2b2622', color2: d?.c2 ?? '#ffffff', label: d?.label, ...o,
  }
}

export function newBoard(draft: Partial<BoardDraft> = {}): Board {
  const now = Date.now()
  return {
    id: uid('b_'), title: t('board.untitled'), width: 1080, height: 1350, background: defaultBackground(), elements: [], categories: [],
    ...draft, createdAt: now, updatedAt: now, schema: 1,
  }
}

export const cloneElement = <T extends { id: string }>(e: T): T => ({ ...structuredClone(e), id: uid('el_') })
