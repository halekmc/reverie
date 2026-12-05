import { createContext, useContext, useSyncExternalStore } from 'react'
import type { Background, Board, BoardElement } from '../lib/types'
import { boardsRepo } from '../lib/db'
import { cloneElement } from '../lib/factory'
import { adaptBoard } from '../lib/adapt'
import { elementHeight } from '../render/geometry'
import { debounce } from '../lib/util'

export type SaveState = 'saved' | 'saving' | 'dirty' | 'error'

export interface EditorState {
  board: Board
  selected: string[]
  past: Board[]
  future: Board[]
  zoom: number
  fitZoom: number
  panX: number
  panY: number
  showGrid: boolean
  snap: boolean
  cropId: string | null
  saveState: SaveState
  preview: boolean
  panel: string | null // mobile: which sheet is open
}

const HISTORY = 120
let clipboard: BoardElement[] = []

export function aabb(el: BoardElement) {
  const h = elementHeight(el)
  const a = (el.rotation * Math.PI) / 180
  const c = Math.abs(Math.cos(a))
  const s = Math.abs(Math.sin(a))
  const w2 = (el.width * c + h * s) / 2
  const h2 = (el.width * s + h * c) / 2
  return { x1: el.x - w2, y1: el.y - h2, x2: el.x + w2, y2: el.y + h2, w: w2 * 2, h: h2 * 2 }
}

export function createEditorStore(initial: Board) {
  let state: EditorState = {
    board: initial, selected: [], past: [], future: [], zoom: 0.5, fitZoom: 0.5, panX: 0, panY: 0, showGrid: false, snap: true, cropId: null, saveState: 'saved', preview: false, panel: null,
  }
  let lastTag: string | undefined
  let lastTime = 0
  const listeners = new Set<() => void>()
  const emit = () => listeners.forEach((l) => l())
  const set = (patch: Partial<EditorState>) => {
    state = { ...state, ...patch }
    emit()
  }

  const persist = debounce(async () => {
    const b = { ...state.board, updatedAt: Date.now() }
    set({ saveState: 'saving' })
    try {
      await boardsRepo.put(b)
      if (state.saveState === 'saving') set({ saveState: 'saved' })
    } catch {
      set({ saveState: 'error' })
    }
  }, 700)

  /** Commit a new board version. Changes with the same tag in quick succession merge into one undo step. */
  function commit(fn: (b: Board) => Board, tag?: string) {
    const next = fn(state.board)
    if (next === state.board) return
    const now = Date.now()
    const merge = tag && tag === lastTag && now - lastTime < 900
    lastTag = tag
    lastTime = now
    const past = merge ? state.past : [...state.past, state.board].slice(-HISTORY)
    const ids = new Set(next.elements.map((e) => e.id))
    set({ board: next, past, future: [], saveState: 'dirty', selected: state.selected.filter((id) => ids.has(id)) })
    persist()
  }

  const mapEls = (ids: string[], fn: (e: BoardElement) => BoardElement) => (b: Board) => ({
    ...b,
    elements: b.elements.map((e) => (ids.includes(e.id) ? fn(e) : e)),
  })

  const actions = {
    commit,
    select(ids: string[]) {
      set({ selected: ids, cropId: state.cropId && ids.includes(state.cropId) ? state.cropId : null })
    },
    update(ids: string[], patch: Partial<BoardElement> | ((e: BoardElement) => Partial<BoardElement>), tag?: string) {
      commit(mapEls(ids, (e) => ({ ...e, ...(typeof patch === 'function' ? patch(e) : patch) }) as BoardElement), tag)
    },
    add(els: BoardElement[], select = true) {
      commit((b) => ({ ...b, elements: [...b.elements, ...els] }))
      if (select) set({ selected: els.map((e) => e.id) })
    },
    replaceElements(els: BoardElement[]) {
      commit((b) => ({ ...b, elements: els }))
      set({ selected: [] })
    },
    remove(ids = state.selected) {
      if (!ids.length) return
      commit((b) => ({ ...b, elements: b.elements.filter((e) => !ids.includes(e.id) || e.locked) }))
      set({ selected: [] , cropId: null })
    },
    duplicate(ids = state.selected) {
      const src = state.board.elements.filter((e) => ids.includes(e.id))
      if (!src.length) return
      const copies = src.map((e) => ({ ...cloneElement(e), x: e.x + 28, y: e.y + 28, locked: false }))
      actions.add(copies)
    },
    copy() {
      clipboard = state.board.elements.filter((e) => state.selected.includes(e.id)).map((e) => structuredClone(e))
      return clipboard.length
    },
    cut() {
      if (actions.copy()) actions.remove()
    },
    paste() {
      if (!clipboard.length) return false
      const copies = clipboard.map((e) => ({ ...cloneElement(e), x: e.x + 36, y: e.y + 36 }))
      clipboard = copies.map((e) => structuredClone(e))
      actions.add(copies)
      return true
    },
    hasClipboard: () => clipboard.length > 0,
    selectAll() {
      set({ selected: state.board.elements.filter((e) => !e.locked && !e.hidden).map((e) => e.id) })
    },
    undo() {
      const prev = state.past[state.past.length - 1]
      if (!prev) return
      lastTag = undefined
      set({ board: prev, past: state.past.slice(0, -1), future: [state.board, ...state.future], saveState: 'dirty', cropId: null })
      const ids = new Set(prev.elements.map((e) => e.id))
      set({ selected: state.selected.filter((i) => ids.has(i)) })
      persist()
    },
    redo() {
      const next = state.future[0]
      if (!next) return
      lastTag = undefined
      set({ board: next, past: [...state.past, state.board], future: state.future.slice(1), saveState: 'dirty', cropId: null })
      persist()
    },
    reorder(id: string, where: 'up' | 'down' | 'top' | 'bottom') {
      commit((b) => {
        const els = b.elements.slice()
        const i = els.findIndex((e) => e.id === id)
        if (i < 0) return b
        const [e] = els.splice(i, 1)
        const j = where === 'up' ? Math.min(els.length, i + 1) : where === 'down' ? Math.max(0, i - 1) : where === 'top' ? els.length : 0
        els.splice(j, 0, e)
        return { ...b, elements: els }
      })
    },
    moveLayer(id: string, toIndex: number) {
      commit((b) => {
        const els = b.elements.slice()
        const i = els.findIndex((e) => e.id === id)
        if (i < 0) return b
        const [e] = els.splice(i, 1)
        els.splice(Math.max(0, Math.min(els.length, toIndex)), 0, e)
        return { ...b, elements: els }
      })
    },
    align(mode: 'left' | 'hcenter' | 'right' | 'top' | 'vcenter' | 'bottom') {
      const sel = state.board.elements.filter((e) => state.selected.includes(e.id))
      if (!sel.length) return
      const W = state.board.width
      const H = state.board.height
      const boxes = sel.map(aabb)
      // single element aligns to canvas; multiple align to selection bounds
      const ref = sel.length === 1
        ? { x1: 0, y1: 0, x2: W, y2: H }
        : { x1: Math.min(...boxes.map((b) => b.x1)), y1: Math.min(...boxes.map((b) => b.y1)), x2: Math.max(...boxes.map((b) => b.x2)), y2: Math.max(...boxes.map((b) => b.y2)) }
      commit(mapEls(state.selected, (e) => {
        const b = aabb(e)
        switch (mode) {
          case 'left': return { ...e, x: e.x + (ref.x1 - b.x1) }
          case 'right': return { ...e, x: e.x + (ref.x2 - b.x2) }
          case 'hcenter': return { ...e, x: (ref.x1 + ref.x2) / 2 }
          case 'top': return { ...e, y: e.y + (ref.y1 - b.y1) }
          case 'bottom': return { ...e, y: e.y + (ref.y2 - b.y2) }
          case 'vcenter': return { ...e, y: (ref.y1 + ref.y2) / 2 }
        }
      }))
    },
    distribute(axis: 'h' | 'v') {
      const sel = state.board.elements.filter((e) => state.selected.includes(e.id))
      if (sel.length < 3) return
      const sorted = sel.slice().sort((a, b) => (axis === 'h' ? a.x - b.x : a.y - b.y))
      const boxes = sorted.map(aabb)
      const start = axis === 'h' ? boxes[0].x1 : boxes[0].y1
      const end = axis === 'h' ? boxes[boxes.length - 1].x2 : boxes[boxes.length - 1].y2
      const total = boxes.reduce((s, b) => s + (axis === 'h' ? b.w : b.h), 0)
      const gap = (end - start - total) / (sorted.length - 1)
      let cur = start
      const pos = new Map<string, number>()
      sorted.forEach((e, i) => {
        const size = axis === 'h' ? boxes[i].w : boxes[i].h
        pos.set(e.id, cur + size / 2)
        cur += size + gap
      })
      commit(mapEls(state.selected, (e) => (axis === 'h' ? { ...e, x: pos.get(e.id)! } : { ...e, y: pos.get(e.id)! })))
    },
    setBackground(patch: Partial<Background>, tag = 'bg') {
      commit((b) => ({ ...b, background: { ...b.background, ...patch } }), tag)
    },
    setTitle(title: string) {
      commit((b) => ({ ...b, title }), 'title')
    },
    resizeCanvas(width: number, height: number, adapt: boolean) {
      commit((b) => (adapt ? adaptBoard(b, width, height) : { ...b, width, height }))
    },
    setCategories(categories: Board['categories']) {
      commit((b) => ({ ...b, categories }), 'cats')
    },
    flushSave: () => {
      if (state.saveState === 'dirty') persist.flush()
    },
  }

  return {
    get: () => state,
    set,
    subscribe: (l: () => void) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    actions,
  }
}

export type EditorStore = ReturnType<typeof createEditorStore>
export const EditorCtx = createContext<EditorStore | null>(null)

export function useStore() {
  const s = useContext(EditorCtx)
  if (!s) throw new Error('EditorCtx missing')
  return s
}

export function useEditor<T>(sel: (s: EditorState) => T): T {
  const s = useStore()
  return useSyncExternalStore(s.subscribe, () => sel(s.get()))
}

export const useActions = () => useStore().actions
