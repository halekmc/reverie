import { tx } from '../i18n'
import { importRemote } from '../lib/assets'
import { makeImage, makeSticker, makeText } from '../lib/factory'
import { STICKER_MAP } from '../lib/stickers'
import type { BoardElement, TextElement } from '../lib/types'
import type { EditorStore } from './store'

export type InsertPayload =
  | { kind: 'image'; src: string; width: number; height: number; credit?: string; sourceUrl?: string }
  | { kind: 'sticker'; id: string }
  | { kind: 'text'; preset: TextPreset }
  | { kind: 'affirmation'; text: string; style?: Partial<TextElement> }

export interface TextPreset {
  id: string
  label: string
  text: string
  style: Partial<TextElement>
  width: number
}

/** English defaults; the panel shows localized label/text from the dictionaries (tp.<id>.*). */
export const TEXT_PRESETS: TextPreset[] = [
  { id: 'heading', label: 'Heading', text: 'My 2027 Vision', width: 760, style: { fontFamily: 'Playfair Display', fontStyle: 'italic', fontSize: 84 } },
  { id: 'editorial', label: 'Editorial title', text: 'THE DREAM ISSUE', width: 860, style: { fontFamily: 'Bodoni Moda', fontSize: 78, letterSpacing: 10 } },
  { id: 'subtitle', label: 'Subtitle', text: 'a year of slow mornings & big leaps', width: 640, style: { fontFamily: 'Cormorant Garamond', fontStyle: 'italic', fontSize: 40, fill: '#5d5148' } },
  { id: 'smallcaps', label: 'Small caps', text: 'CHAPTER ONE', width: 460, style: { fontFamily: 'Instrument Sans', fontStyle: 'bold', fontSize: 22, letterSpacing: 8 } },
  { id: 'note', label: 'Handwritten note', text: 'you’ve got this ♡', width: 460, style: { fontFamily: 'Caveat', fontSize: 58, fill: '#5a4636' } },
  { id: 'script', label: 'Script', text: 'dream big', width: 520, style: { fontFamily: 'Homemade Apple', fontSize: 48 } },
  { id: 'bold', label: 'Bold statement', text: 'MAKE IT HAPPEN', width: 820, style: { fontFamily: 'Archivo Black', fontSize: 84, effect: 'highlight', effectColor: '#f9e27d' } },
  { id: 'ransom', label: 'Magazine cutout', text: 'DREAM BIG', width: 640, style: { effect: 'ransom', fontSize: 60, effectColor: '#e9b6ae' } },
  { id: 'body', label: 'Body text', text: 'Write the things you want to feel, see and do this year.', width: 520, style: { fontFamily: 'Instrument Sans', fontSize: 28, align: 'left', lineHeight: 1.45 } },
  { id: 'typewriter', label: 'Typewriter', text: 'note to self: begin.', width: 520, style: { fontFamily: 'Space Mono', fontSize: 28 } },
  { id: 'quote', label: 'Quote', text: '“What you seek is seeking you.”\n— Rumi', width: 700, style: { fontFamily: 'Instrument Serif', fontStyle: 'italic', fontSize: 52, lineHeight: 1.2 } },
  { id: 'outline', label: 'Outline', text: 'GLOW', width: 820, style: { fontFamily: 'Archivo Black', fontSize: 150, effect: 'outline' } },
]

let cascade = 0

/** Visible centre of the canvas in board units. */
export function viewCenter(store: EditorStore) {
  const s = store.get()
  const { board } = s
  const vp = viewportRef.current
  if (!vp) return { x: board.width / 2, y: board.height / 2 }
  const x = (vp.w / 2 - s.panX) / s.zoom
  const y = (vp.h / 2 - s.panY) / s.zoom
  return { x: Math.min(board.width * 0.9, Math.max(board.width * 0.1, x)), y: Math.min(board.height * 0.9, Math.max(board.height * 0.1, y)) }
}

export const viewportRef: { current: { w: number; h: number; panX: number; panY: number } | null } = { current: null }

export function buildElement(store: EditorStore, p: InsertPayload, at?: { x: number; y: number }): BoardElement {
  const { board } = store.get()
  let pt = at
  if (!pt) {
    const c = viewCenter(store)
    const o = (cascade++ % 6) * 24
    pt = { x: c.x + o, y: c.y + o }
  }
  const unit = Math.min(board.width, board.height) / 1080
  switch (p.kind) {
    case 'image': {
      const a = p.width / Math.max(1, p.height)
      const max = Math.min(board.width, board.height) * 0.45
      const w = a >= 1 ? max : max * a
      const h = a >= 1 ? max / a : max
      return makeImage(p.src, pt.x, pt.y, w, h, { credit: p.credit, ...(p.sourceUrl ? { sourceUrl: p.sourceUrl } : {}) })
    }
    case 'sticker': {
      const d = STICKER_MAP[p.id]
      const base = Math.max(d?.w ?? 100, d?.h ?? 100)
      const scale = (Math.min(board.width, board.height) * (base > 250 ? 0.34 : 0.17)) / base
      return makeSticker(p.id, pt.x, pt.y, scale)
    }
    case 'text':
      return makeText(p.preset.text, pt.x, pt.y, Math.min(board.width * 0.9, p.preset.width * unit), { ...p.preset.style, fontSize: (p.preset.style.fontSize ?? 56) * unit })
    case 'affirmation':
      return makeText(p.text, pt.x, pt.y, Math.min(board.width * 0.85, 700 * unit), { fontFamily: 'Cormorant Garamond', fontStyle: 'italic', fontSize: 52 * unit, ...p.style })
  }
}

export function insert(store: EditorStore, p: InsertPayload, at?: { x: number; y: number }) {
  const el = buildElement(store, p, at)
  store.actions.add([el])
  store.set({ panel: null })
  return el
}

export const DND_MIME = 'application/x-reverie'
export function setDragPayload(e: React.DragEvent, p: InsertPayload) {
  e.dataTransfer.setData(DND_MIME, JSON.stringify(p))
  e.dataTransfer.effectAllowed = 'copy'
}

/** Preset with its label and sample text in the current language. */
export function localizedPreset(p: TextPreset): TextPreset {
  return { ...p, label: tx(`tp.${p.id}.label`, p.label), text: tx(`tp.${p.id}.text`, p.text) }
}

/** Remote photos (library / search results) are copied into local storage first so boards work offline. */
export async function insertRemoteImage(store: EditorStore, p: Extract<InsertPayload, { kind: 'image' }>, at?: { x: number; y: number }) {
  const im = await importRemote(p.src, p.credit)
  return insert(store, { ...p, ...im }, at)
}
