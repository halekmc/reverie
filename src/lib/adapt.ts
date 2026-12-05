import type { Board, BoardElement, TextElement } from './types'
import { elementHeight } from '../render/geometry'

/**
 * Adaptive re-layout: re-flows a composition into a new aspect ratio instead
 * of stretching or blindly cropping it.
 *  - element centres are re-mapped proportionally on each axis
 *  - element sizes scale uniformly (so nothing distorts)
 *  - full-bleed photos are re-framed to fill the new canvas (cover-crop)
 *  - everything is nudged back inside the safe area
 */
export function adaptBoard(board: Board, W2: number, H2: number): Board {
  const { width: W, height: H } = board
  const sx = W2 / W
  const sy = H2 / H
  const sMin = Math.min(sx, sy)
  const s = sMin + (Math.sqrt(sx * sy) - sMin) * 0.55
  const els = board.elements.map((el): BoardElement => {
    const eh = elementHeight(el)
    const isBleed = el.type === 'image' && el.width >= W * 0.85 && eh >= H * 0.85
    const isWide = el.type === 'image' && el.width >= W * 0.85
    const isTall = el.type === 'image' && eh >= H * 0.85
    if (isBleed) return { ...el, x: el.x * sx, y: el.y * sy, width: el.width * sx, height: el.height * sy }
    const n = { ...el, x: el.x * sx, y: el.y * sy, width: el.width * s, height: el.height * s }
    if (isWide) n.width = el.width * sx
    if (isTall) n.height = el.height * sy
    if (n.type === 'text') (n as TextElement).fontSize = (el as TextElement).fontSize * s
    // keep inside canvas
    const nh = n.type === 'text' ? elementHeight(n) : n.height
    const hw = Math.min(n.width / 2, W2 / 2)
    const hh = Math.min(nh / 2, H2 / 2)
    const pad = Math.min(W2, H2) * 0.01
    if (!isWide) n.x = Math.min(W2 - hw + pad, Math.max(hw - pad, n.x))
    if (!isTall) n.y = Math.min(H2 - hh + pad, Math.max(hh - pad, n.y))
    return n
  })
  return { ...board, width: W2, height: H2, elements: els }
}
