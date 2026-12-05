import { t } from '../i18n'
import type Konva from 'konva'
import { jsPDF } from 'jspdf'
import type { Board } from './types'
import { loadImage } from './assets'
import { stickerUrl } from './stickers'
import { ensureFonts } from './fonts'
import { MAX_CANVAS_AREA, mmToPx, type ExportFormat } from './formats'
import { adaptBoard } from './adapt'
import type { Framing } from '../render/BoardRenderer'

export type FitMode = 'adapt' | 'fit' | 'fill'
export type FileType = 'png' | 'jpg' | 'pdf'

export interface UserFrame {
  k: number
  x: number
  y: number
}

export async function preloadBoard(board: Board) {
  const jobs: Promise<unknown>[] = [ensureFonts()]
  for (const e of board.elements) {
    if (e.type === 'image') jobs.push(loadImage(e.src).catch(() => null))
    if (e.type === 'sticker') jobs.push(loadImage(stickerUrl(e.kind, e.color, e.color2)).catch(() => null))
  }
  await Promise.all(jobs)
}

export const nextFrames = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 60))))

/** Output geometry for a format: pixel size of the composition and (for print) the page. */
export function outputSpec(f: ExportFormat, dpi: number, marginMm: number) {
  if (!f.mm) return { contentW: f.width, contentH: f.height, pageW: f.width, pageH: f.height, marginPx: 0, dpi: 0, reduced: false }
  let d = dpi
  let reduced = false
  while (mmToPx(f.mm.w, d) * mmToPx(f.mm.h, d) > MAX_CANVAS_AREA && d > 100) {
    d -= 10
    reduced = true
  }
  const pageW = mmToPx(f.mm.w, d)
  const pageH = mmToPx(f.mm.h, d)
  const marginPx = mmToPx(marginMm, d)
  return { contentW: pageW - marginPx * 2, contentH: pageH - marginPx * 2, pageW, pageH, marginPx, dpi: d, reduced }
}

/** Logical frame + board used to render a target aspect ratio. */
export function frameFor(board: Board, aspect: number, mode: FitMode, u: UserFrame): { board: Board; framing: Framing } {
  const area = board.width * board.height
  const fw = Math.sqrt(area * aspect)
  const fh = fw / aspect
  let b = board
  let k0 = 1
  let bx = 0
  let by = 0
  if (mode === 'adapt') {
    b = adaptBoard(board, fw, fh)
  } else {
    k0 = mode === 'fit' ? Math.min(fw / board.width, fh / board.height) : Math.max(fw / board.width, fh / board.height)
    bx = (fw - board.width * k0) / 2
    by = (fh - board.height * k0) / 2
  }
  const k = k0 * u.k
  // zoom around the frame centre, then apply user offset
  const ox = fw / 2 - (fw / 2 - bx) * u.k + u.x
  const oy = fh / 2 - (fh / 2 - by) * u.k + u.y
  return { board: b, framing: { width: fw, height: fh, k, ox, oy } }
}

export async function renderToCanvas(stage: Konva.Stage, outW: number, outH: number) {
  const pr = outW / stage.width()
  const src = stage.toCanvas({ pixelRatio: pr })
  const c = document.createElement('canvas')
  c.width = outW
  c.height = outH
  const ctx = c.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(src, 0, 0, outW, outH)
  return c
}

const toBlob = (c: HTMLCanvasElement, type: string, q?: number) =>
  new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error(t('exp.oom')))), type, q))

export async function exportFile(stage: Konva.Stage, f: ExportFormat, type: FileType, dpi: number, marginMm: number, paper: string): Promise<Blob> {
  const spec = outputSpec(f, dpi, marginMm)
  const content = await renderToCanvas(stage, spec.contentW, spec.contentH)
  let page = content
  if (spec.marginPx > 0 && type !== 'pdf') {
    page = document.createElement('canvas')
    page.width = spec.pageW
    page.height = spec.pageH
    const ctx = page.getContext('2d')!
    ctx.fillStyle = paper
    ctx.fillRect(0, 0, page.width, page.height)
    ctx.drawImage(content, spec.marginPx, spec.marginPx)
  }
  if (type === 'png') return toBlob(page, 'image/png')
  if (type === 'jpg') return toBlob(page, 'image/jpeg', 0.95)
  // PDF
  const jpg = content.toDataURL('image/jpeg', 0.95)
  if (f.mm) {
    const pdf = new jsPDF({ orientation: f.mm.w > f.mm.h ? 'landscape' : 'portrait', unit: 'mm', format: [f.mm.w, f.mm.h], compress: true })
    if (marginMm > 0) {
      pdf.setFillColor(paper)
      pdf.rect(0, 0, f.mm.w, f.mm.h, 'F')
    }
    pdf.addImage(jpg, 'JPEG', marginMm, marginMm, f.mm.w - marginMm * 2, f.mm.h - marginMm * 2, undefined, 'NONE')
    pdf.setProperties({ title: t('board.pdfTitle'), creator: 'Reverie' })
    return pdf.output('blob')
  }
  const pdf = new jsPDF({ orientation: f.width > f.height ? 'landscape' : 'portrait', unit: 'px', format: [f.width, f.height], hotfixes: ['px_scaling'], compress: true })
  pdf.addImage(jpg, 'JPEG', 0, 0, f.width, f.height, undefined, 'NONE')
  return pdf.output('blob')
}
