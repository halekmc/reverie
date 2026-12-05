import type { EditorStore } from './store'
import { viewportRef } from './insert'

export const MIN_ZOOM = 0.05
export const MAX_ZOOM = 6

export function fitView(store: EditorStore) {
  const vp = viewportRef.current
  if (!vp) return
  const { board } = store.get()
  const pad = vp.w < 640 ? 20 : 64
  const z = Math.max(MIN_ZOOM, Math.min((vp.w - pad * 2) / board.width, (vp.h - pad * 2) / board.height))
  store.set({ zoom: z, fitZoom: z, panX: (vp.w - board.width * z) / 2, panY: (vp.h - board.height * z) / 2 })
}

export function zoomAt(store: EditorStore, z: number, cx?: number, cy?: number) {
  const vp = viewportRef.current
  if (!vp) return
  const s = store.get()
  const nz = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z))
  const px = cx ?? vp.w / 2
  const py = cy ?? vp.h / 2
  const bx = (px - s.panX) / s.zoom
  const by = (py - s.panY) / s.zoom
  store.set({ zoom: nz, panX: px - bx * nz, panY: py - by * nz })
}

export const zoomStep = (store: EditorStore, dir: 1 | -1) => zoomAt(store, store.get().zoom * (dir > 0 ? 1.2 : 1 / 1.2))
