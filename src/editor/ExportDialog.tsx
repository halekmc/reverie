import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type Konva from 'konva'
import { Icon, Modal, Segmented, Slider } from '../components/ui'
import { FORMATS, type ExportFormat } from '../lib/formats'
import { exportFile, frameFor, nextFrames, outputSpec, preloadBoard, type FileType, type FitMode, type UserFrame } from '../lib/export'
import { StaticBoard } from '../render/BoardRenderer'
import type { Board } from '../lib/types'
import { downloadBlob, slug } from '../lib/util'
import { toast } from '../components/Toast'
import { pct, t, useLang } from '../i18n'
import { formatLabel, groupLabel } from '../i18n/labels'

const GROUPS = ['Social', 'Wallpaper', 'Print'] as const

export default function ExportDialog({ open, onClose, board }: { open: boolean; onClose: () => void; board: Board }) {
  useLang()
  const [fmt, setFmt] = useState<ExportFormat>(FORMATS[0])
  const [mode, setMode] = useState<FitMode>('adapt')
  const [type, setType] = useState<FileType>('png')
  const [dpi, setDpi] = useState(300)
  const [margin, setMargin] = useState(0)
  const [u, setU] = useState<UserFrame>({ k: 1, x: 0, y: 0 })
  const [busy, setBusy] = useState(false)
  const stageRef = useRef<Konva.Stage>(null)
  const boxRef = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState({ w: 400, h: 500 })

  const spec = outputSpec(fmt, dpi, margin)
  const aspect = spec.contentW / spec.contentH
  const sameAspect = Math.abs(aspect - board.width / board.height) < 0.01

  // sensible default per format
  useEffect(() => {
    setMode(Math.abs(fmt.width / fmt.height - board.width / board.height) < 0.01 ? 'fit' : 'adapt')
    setU({ k: 1, x: 0, y: 0 })
    if (fmt.group === 'Print') setType('pdf')
    else if (type === 'pdf') setType('png')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fmt.id])

  useLayoutEffect(() => {
    if (!open) return
    const el = boxRef.current
    if (!el) return
    const ro = new ResizeObserver(() => setBox({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [open])

  useEffect(() => {
    if (open) preloadBoard(board)
  }, [open, board])

  const { board: fb, framing } = useMemo(() => frameFor(board, aspect, mode, u), [board, aspect, mode, u])
  const pw = Math.max(80, Math.min(box.w - 32, (box.h - 32) * aspect))
  const scale = pw / framing.width

  const drag = useRef<null | { x: number; y: number; ux: number; uy: number }>(null)
  const onPointerDown = (e: React.PointerEvent) => {
    ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
    drag.current = { x: e.clientX, y: e.clientY, ux: u.x, uy: u.y }
  }
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d) return
    setU((v) => ({ ...v, x: d.ux + (e.clientX - d.x) / scale, y: d.uy + (e.clientY - d.y) / scale }))
  }

  const download = async () => {
    setBusy(true)
    try {
      await preloadBoard(fb)
      await nextFrames()
      const blob = await exportFile(stageRef.current!, fmt, type, dpi, margin, '#ffffff')
      downloadBlob(blob, `${slug(board.title)}-${fmt.id}.${type}`)
      toast(t('exp.exported', { format: formatLabel(fmt.id, fmt.label), type: type.toUpperCase() }), 'success')
    } catch (e) {
      toast((e as Error).message || t('exp.failed'), 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} label={t('exp.label')} wide>
      <div className="flex max-h-[94dvh] flex-col overflow-y-auto md:grid md:h-[min(800px,90dvh)] md:grid-cols-[250px_1fr_280px] md:overflow-hidden">
        <aside className="shrink-0 overflow-x-auto border-b border-[var(--line)] p-4 md:overflow-y-auto md:border-b-0 md:border-r md:p-5">
          <h2 className="font-display text-2xl">{t('exp.title')}</h2>
          <p className="mb-4 text-xs text-[var(--muted)]">{t('exp.where')}</p>
          <div className="flex gap-4 md:block md:space-y-4">
            {GROUPS.map((g) => (
              <div key={g} className="shrink-0">
                <div className="mb-1.5 text-[10px] uppercase tracking-[0.2em] text-[var(--muted)]">{groupLabel(g)}</div>
                <div className="flex gap-1 md:flex-col">
                  {FORMATS.filter((f) => f.group === g).map((f) => (
                    <button key={f.id} onClick={() => setFmt(f)} className={`format-btn ${fmt.id === f.id ? 'is-active' : ''}`}>
                      <span className="format-ratio" style={{ aspectRatio: `${f.mm ? f.mm.w : f.width} / ${f.mm ? f.mm.h : f.height}` }} />
                      <span className="min-w-0 text-left">
                        <span className="block whitespace-nowrap text-[13px]">{formatLabel(f.id, f.label)}</span>
                        <span className="block whitespace-nowrap text-[10px] text-[var(--muted)]">{f.hint}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </aside>
        <div className="flex min-h-[46dvh] shrink-0 flex-col bg-[var(--sand)] md:min-h-0 md:shrink">
          <div ref={boxRef} className="relative flex flex-1 items-center justify-center overflow-hidden">
            <div
              className="cursor-grab touch-none shadow-[0_20px_50px_-20px_rgba(43,32,21,.45)] active:cursor-grabbing"
              style={{ width: pw, background: '#fff', padding: margin && fmt.mm ? (margin / fmt.mm.w) * pw : 0 }}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={() => (drag.current = null)}
              title={t('exp.drag')}
            >
              <StaticBoard ref={stageRef} board={fb} framing={framing} width={pw - (margin && fmt.mm ? ((margin / fmt.mm.w) * pw) * 2 : 0)} />
            </div>
          </div>
          <p className="pb-3 text-center text-[11px] text-[var(--muted)]">{t('exp.previewInfo', { w: spec.pageW, h: spec.pageH })}{spec.dpi ? t('exp.atDpi', { dpi: spec.dpi }) : ''}</p>
        </div>
        <aside className="shrink-0 space-y-5 border-t md:overflow-y-auto border-[var(--line)] p-5 md:border-l md:border-t-0">
          <Segmented
            label={t('exp.composition')}
            value={mode}
            onChange={(v) => (setMode(v), setU({ k: 1, x: 0, y: 0 }))}
            options={[
              { value: 'adapt', label: t('exp.adapt'), title: t('exp.adaptTitle') },
              { value: 'fit', label: t('exp.fit'), title: t('exp.fitTitle') },
              { value: 'fill', label: t('exp.fill'), title: t('exp.fillTitle') },
            ]}
          />
          <p className="-mt-3 text-[11px] leading-snug text-[var(--muted)]">
            {mode === 'adapt' ? t('exp.modeAdapt') : mode === 'fit' ? (sameAspect ? t('exp.modeExact') : t('exp.modeFit')) : t('exp.modeFill')}
          </p>
          <Slider label={t('exp.zoom')} value={u.k} min={0.5} max={2} onChange={(k) => setU((v) => ({ ...v, k }))} format={pct} />
          <button className="text-xs underline" onClick={() => setU({ k: 1, x: 0, y: 0 })}>{t('exp.resetPos')}</button>
          <Segmented label={t('exp.fileType')} value={type} onChange={setType} options={[{ value: 'png', label: 'PNG' }, { value: 'jpg', label: 'JPG' }, { value: 'pdf', label: 'PDF' }]} />
          {fmt.mm && (
            <>
              <Segmented label={t('exp.quality')} value={String(dpi)} onChange={(v) => setDpi(+v)} options={[{ value: '150', label: '150 DPI' }, { value: '300', label: '300 DPI' }]} />
              <Segmented label={t('exp.margins')} value={String(margin)} onChange={(v) => setMargin(+v)} options={[{ value: '0', label: t('common.none') }, { value: '5', label: '5 mm' }, { value: '10', label: '10 mm' }]} />
              {spec.reduced && <p className="text-[11px] text-[#7a2f2a]">{t('exp.reduced', { dpi: spec.dpi ?? 0 })}</p>}
            </>
          )}
          <button className="btn-primary w-full py-3" onClick={download} disabled={busy}>
            <Icon name="download" size={16} /> {busy ? t('exp.rendering') : t('exp.download', { type: type.toUpperCase() })}
          </button>
          <p className="text-[11px] leading-snug text-[var(--muted)]">
            {t('exp.info', { w: spec.pageW, h: spec.pageH, mm: fmt.mm ? ` · ${fmt.mm.w} × ${fmt.mm.h} mm` : '' })}
          </p>
        </aside>
      </div>
    </Modal>
  )
}
