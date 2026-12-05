import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { ColorField, Icon, Modal, Slider } from '../components/ui'
import { toast } from '../components/Toast'
import { assetUrl, importBlob, importFiles, loadImage } from '../lib/assets'
import { assetsRepo, type StoredAsset } from '../lib/db'
import { NO_SHADOW } from '../lib/factory'
import { DEFAULT_FILTER } from '../lib/filters'
import { FONTS } from '../lib/fonts'
import { segmentAt } from '../lib/segmenter'
import {
  BADGE_SHAPES, brushStroke, confidenceToMask, CUT_SHAPES, decorate, floodSelect, fullMask, isEmpty, makeCut, MARGIN,
  polygonSelection, renderBadge, shapeBox, shapePath, subtract, toPng, trim, workingCanvas,
  type BadgeOpts, type BadgeShape, type CutShape, type Finish, type ShapeOpts,
} from '../lib/stickerMaker'
import type { BoardElement, ImageElement } from '../lib/types'
import { t, useLang, type Key } from '../i18n'
import { insert } from './insert'
import { useStore } from './store'

// ---------- open/close from anywhere in the editor ----------

type Mode = 'photo' | 'text'
interface OpenState { open: boolean; mode: Mode; src?: string; targetId?: string; n: number }
let state: OpenState = { open: false, mode: 'photo', n: 0 }
const subs = new Set<() => void>()
const emit = (s: Partial<OpenState>) => ((state = { ...state, ...s }), subs.forEach((f) => f()))
export function openStickerMaker(o: { mode?: Mode; src?: string; targetId?: string } = {}) {
  emit({ open: true, mode: o.mode ?? 'photo', src: o.src, targetId: o.targetId, n: state.n + 1 })
}
/** Fired after a sticker is saved so lists (My stickers) can refresh. */
export const STICKERS_CHANGED = 'reverie:stickers-changed'
const useOpenState = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => state)

// ---------- dialog ----------

type Tool = 'smart' | 'wand' | 'erase' | 'restore' | 'lasso' | 'shape'
const TOOLS: { id: Tool; icon: string; label: Key; hint: Key }[] = [
  { id: 'smart', icon: 'sparkle', label: 'sm.tool.smart', hint: 'sm.hint.smart' },
  { id: 'wand', icon: 'wand', label: 'sm.tool.wand', hint: 'sm.hint.wand' },
  { id: 'lasso', icon: 'lasso', label: 'sm.tool.lasso', hint: 'sm.hint.lasso' },
  { id: 'erase', icon: 'eraser', label: 'sm.tool.erase', hint: 'sm.hint.erase' },
  { id: 'restore', icon: 'brush', label: 'sm.tool.restore', hint: 'sm.hint.restore' },
  { id: 'shape', icon: 'shapes', label: 'sm.tool.shape', hint: 'sm.hint.shape' },
]
const EMOJIS = ['✨', '🌸', '☀️', '💖', '🌿', '✈️', '🏡', '💰', '📚', '🧘', '☕', '🌊', '⭐', '🎯', '🦋', '🍋']
const BADGE_FONTS = FONTS.filter((f) => ['Archivo Black', 'Fraunces', 'Playfair Display', 'Bodoni Moda', 'Syne', 'Instrument Sans', 'Caveat', 'Permanent Marker', 'Homemade Apple', 'Space Mono'].includes(f.family))

export default function StickerMaker() {
  useLang()
  const s = useOpenState()
  const close = useCallback(() => emit({ open: false }), [])
  return (
    <Modal open={s.open} onClose={close} label={t('sm.title')} wide>
      {s.open && <MakerBody key={s.n} initial={s} onClose={close} />}
    </Modal>
  )
}

function MakerBody({ initial, onClose }: { initial: OpenState; onClose: () => void }) {
  const store = useStore()
  const [mode, setMode] = useState<Mode>(initial.mode)
  const [src, setSrc] = useState<string | undefined>(initial.src)
  const targetId = src === initial.src ? initial.targetId : undefined
  const [finish, setFinish] = useState<Finish>({ outline: 18, outlineColor: '#ffffff', shadow: true })
  const [badge, setBadge] = useState<BadgeOpts>(() => ({ text: t('sm.badge.sample'), emoji: '✨', shape: 'rounded', bg: '#f6d9d3', ink: '#2b2622', font: 'Archivo Black', bold: false, italic: false }))
  const [busy, setBusy] = useState(false)
  const getResult = useRef<() => Promise<HTMLCanvasElement | null>>(async () => null)

  const save = async (replace: boolean) => {
    setBusy(true)
    try {
      const art = await getResult.current()
      const out = art && trim(art)
      if (!out) return toast(t('sm.empty'), 'error')
      const blob = await toPng(out)
      const im = await importBlob(blob, { name: t('sm.assetName'), kind: 'sticker' })
      window.dispatchEvent(new Event(STICKERS_CHANGED))
      const el = targetId ? (store.get().board.elements.find((e) => e.id === targetId) as ImageElement | undefined) : undefined
      if (replace && el) {
        const patch: Partial<ImageElement> = {
          src: im.src, height: (el.width * im.height) / im.width, cropZoom: 1, focusX: 0.5, focusY: 0.5, mask: 'rect', frame: 'none',
          flipX: false, caption: undefined, filter: { ...DEFAULT_FILTER }, shadow: { ...NO_SHADOW },
        }
        store.actions.update([el.id], patch as Partial<BoardElement>)
      } else {
        const added = insert(store, { kind: 'image', ...im })
        store.actions.select([added.id])
      }
      toast(t('sm.done'), 'success')
      onClose()
    } catch {
      toast(t('sm.saveFail'), 'error')
    } finally {
      setBusy(false)
    }
  }

  const canSave = mode === 'text' ? !!(badge.text.trim() || badge.emoji.trim()) : !!src
  return (
    <div className="flex max-h-[94dvh] flex-col overflow-y-auto md:grid md:h-[min(800px,92dvh)] md:grid-cols-[340px_1fr] md:overflow-hidden">
      <div className="shrink-0 space-y-5 border-b border-[var(--line)] p-5 md:overflow-y-auto md:border-b-0 md:border-r">
        <div className="pr-8">
          <h2 className="font-display text-2xl">{t('sm.title')}</h2>
          <p className="text-xs text-[var(--muted)]">{t('sm.sub')}</p>
          <a href="/guide#stickers" target="_blank" rel="noopener" className="mt-1 inline-flex items-center gap-1 text-xs underline">{t('sm.help')} ↗</a>
        </div>
        <div className="segmented" role="radiogroup" aria-label={t('sm.title')}>
          {(['photo', 'text'] as const).map((m) => (
            <button key={m} type="button" role="radio" aria-checked={mode === m} className={mode === m ? 'is-active' : ''} onClick={() => setMode(m)}>
              {t(m === 'photo' ? 'sm.mode.photo' : 'sm.mode.text')}
            </button>
          ))}
        </div>
        {mode === 'text' && <BadgeControls o={badge} set={(p) => setBadge((b) => ({ ...b, ...p }))} />}
        <div id="sm-photo-controls" hidden={mode !== 'photo' || !src} />
        <FinishControls f={finish} set={(p) => setFinish((x) => ({ ...x, ...p }))} />
        <p className="text-[10px] leading-snug text-[var(--muted)]">{t('sm.privacy')}</p>
      </div>
      <div className="flex min-h-[62dvh] shrink-0 flex-col bg-[var(--sand)] md:min-h-0 md:shrink">
        <div className="relative flex min-h-0 flex-1 items-center justify-center p-3">
          {mode === 'text' ? (
            <BadgePreview o={badge} finish={finish} bind={(f) => (getResult.current = f)} />
          ) : src ? (
            <PhotoEditor key={src} src={src} finish={finish} bind={(f) => (getResult.current = f)} onChangePhoto={() => setSrc(undefined)} />
          ) : (
            <PhotoPicker onPick={setSrc} />
          )}
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--line)] bg-[var(--ivory)] p-3">
          {mode === 'photo' && targetId && (
            <button className="btn-soft" disabled={busy || !canSave} onClick={() => save(false)}>{t('sm.addSeparate')}</button>
          )}
          <button className="btn-primary" disabled={busy || !canSave} onClick={() => save(mode === 'photo' && !!targetId)}>
            {busy ? t('sm.saving') : mode === 'photo' && targetId ? t('sm.replace') : t('sm.add')} <Icon name="check" size={15} />
          </button>
        </div>
      </div>
    </div>
  )
}

// ---------- shared finish controls ----------

function FinishControls({ f, set }: { f: Finish; set: (p: Partial<Finish>) => void }) {
  return (
    <div className="space-y-3">
      <span className="field-label block">{t('sm.finish')}</span>
      <Slider label={t('sm.outline')} value={f.outline} min={0} max={40} step={1} onChange={(v) => set({ outline: v })} format={(v) => (v ? `${v}` : t('sm.none'))} />
      {f.outline > 0 && <ColorField label={t('sm.outlineColour')} value={f.outlineColor} onChange={(v) => set({ outlineColor: v })} />}
      <label className="flex items-center gap-2 text-xs">
        <input type="checkbox" checked={f.shadow} onChange={(e) => set({ shadow: e.target.checked })} className="accent-[var(--ink)]" />
        {t('sm.shadow')}
      </label>
    </div>
  )
}

// ---------- photo source picker ----------

function PhotoPicker({ onPick }: { onPick: (src: string) => void }) {
  const store = useStore()
  const fileRef = useRef<HTMLInputElement>(null)
  const [uploads, setUploads] = useState<StoredAsset[]>([])
  useEffect(() => {
    assetsRepo.list().then((l) => setUploads(l.filter((a) => a.kind !== 'sticker').slice(0, 24)))
  }, [])
  const onBoard = useMemo(() => {
    const seen = new Set<string>()
    return store.get().board.elements.filter((e): e is ImageElement => e.type === 'image' && !seen.has(e.src) && !!seen.add(e.src)).slice(0, 12)
  }, [store])
  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return
    const { images, errors } = await importFiles(files)
    errors.forEach((m) => toast(m, 'error'))
    if (images[0]) onPick(images[0].src)
  }
  return (
    <div className="max-h-full w-full max-w-lg space-y-4 overflow-y-auto rounded-xl bg-[var(--ivory)] p-5">
      <div className="text-center">
        <p className="mb-3 text-sm text-[var(--muted)]">{t('sm.pick')}</p>
        <input ref={fileRef} type="file" accept="image/*" className="sr-only" onChange={(e) => (onFiles(e.target.files), (e.target.value = ''))} />
        <button className="btn-primary" onClick={() => fileRef.current?.click()}><Icon name="upload" size={15} /> {t('common.upload')}</button>
      </div>
      {onBoard.length > 0 && <PickGrid title={t('sm.fromBoard')} srcs={onBoard.map((e) => e.src)} onPick={onPick} />}
      {uploads.length > 0 && <PickGrid title={t('sm.fromPhotos')} srcs={uploads.map((a) => 'asset:' + a.id)} onPick={onPick} />}
    </div>
  )
}

function PickGrid({ title, srcs, onPick }: { title: string; srcs: string[]; onPick: (s: string) => void }) {
  return (
    <div>
      <span className="field-label mb-2 block">{title}</span>
      <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6">
        {srcs.map((s) => <PickThumb key={s} src={s} onClick={() => onPick(s)} />)}
      </div>
    </div>
  )
}

function PickThumb({ src, onClick }: { src: string; onClick: () => void }) {
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    assetUrl(src).then(setUrl, () => {})
  }, [src])
  return (
    <button type="button" onClick={onClick} className="lib-item aspect-square overflow-hidden rounded-md bg-[var(--sand)]" aria-label={t('sm.usePhoto')}>
      {url && <img src={url} alt="" className="h-full w-full object-cover" crossOrigin={src.startsWith('asset:') ? undefined : 'anonymous'} />}
    </button>
  )
}

// ---------- photo editor ----------

const SHAPE_ICON: Record<CutShape, string> = { none: '▭', circle: '●', oval: '⬮', rounded: '▢', heart: '♥', star: '★', scallop: '✺' }

function PhotoEditor({ src, finish, bind, onChangePhoto }: { src: string; finish: Finish; bind: (f: () => Promise<HTMLCanvasElement | null>) => void; onChangePhoto: () => void }) {
  const [base, setBase] = useState<HTMLCanvasElement>()
  const [failed, setFailed] = useState(false)
  const mask = useRef<Uint8ClampedArray>(new Uint8ClampedArray(0))
  const history = useRef<Uint8ClampedArray[]>([])
  const pristine = useRef(true)
  const [v, setV] = useState(0) // bumps when the mask changes
  const [tool, setTool] = useState<Tool>('smart')
  const [smartAdd, setSmartAdd] = useState(true)
  const [tolerance, setTolerance] = useState(32)
  const [brush, setBrush] = useState(36)
  const [shape, setShape] = useState<ShapeOpts>({ shape: 'none', cx: 0.5, cy: 0.5, scale: 0.92 })
  const [working, setWorking] = useState<'' | 'model' | 'seg'>('')
  const [drawing, setDrawing] = useState(false)
  const view = useRef<HTMLCanvasElement>(null)
  const ptr = useRef<{ x: number; y: number } | null>(null)
  const lasso = useRef<{ x: number; y: number }[]>([])
  const last = useRef<{ x: number; y: number } | null>(null)
  const [portal, setPortal] = useState<HTMLElement | null>(null)

  useEffect(() => setPortal(document.getElementById('sm-photo-controls')), [])
  useEffect(() => {
    let alive = true
    loadImage(src).then(
      (img) => {
        if (!alive) return
        try {
          const b = workingCanvas(img)
          b.getContext('2d')!.getImageData(0, 0, 1, 1) // throws if the image taints the canvas
          mask.current = fullMask(b.width, b.height)
          setBase(b)
        } catch {
          setFailed(true)
        }
      },
      () => alive && setFailed(true),
    )
    return () => {
      alive = false
    }
  }, [src])

  const W = base?.width ?? 1
  const H = base?.height ?? 1
  const commit = () => (history.current.push(mask.current.slice()), history.current.length > 25 && history.current.shift())
  const changed = () => ((pristine.current = false), setV((n) => n + 1))
  const undo = () => {
    const prev = history.current.pop()
    if (!prev) return
    mask.current = prev
    setV((n) => n + 1)
  }
  const reset = () => {
    commit()
    mask.current = fullMask(W, H)
    pristine.current = true
    setShape((s) => ({ ...s, shape: 'none', cx: 0.5, cy: 0.5 }))
    setV((n) => n + 1)
  }

  const cutNow = useCallback(() => (base ? makeCut(base, mask.current, shape) : null), [base, shape])
  useEffect(() => bind(async () => { const c = cutNow(); return c ? decorate(c, finish) : null }), [bind, cutNow, finish])

  // ---- render ----
  const frame = useRef(0)
  const paint = useCallback(() => {
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => {
      const c = view.current
      if (!c || !base) return
      const ctx = c.getContext('2d')!
      c.width = W + MARGIN * 2
      c.height = H + MARGIN * 2
      ctx.globalAlpha = 0.16
      ctx.drawImage(base, MARGIN, MARGIN) // ghost of what's been removed
      ctx.globalAlpha = 1
      const cut = makeCut(base, mask.current, shape)
      ctx.drawImage(drawing ? cut : decorate(cut, finish), drawing ? MARGIN : 0, drawing ? MARGIN : 0)
      ctx.save()
      ctx.translate(MARGIN, MARGIN)
      const px = Math.max(1.5, W / 400)
      if (tool === 'shape' && shape.shape !== 'none') {
        const b = shapeBox(W, H, shape)
        ctx.setLineDash([px * 5, px * 4])
        ctx.lineWidth = px
        ctx.strokeStyle = '#2b2622'
        shapePath(ctx, shape.shape, b.cx, b.cy, b.w, b.h)
        ctx.stroke()
      }
      if (lasso.current.length > 1) {
        ctx.setLineDash([px * 4, px * 3])
        ctx.lineWidth = px * 1.2
        ctx.strokeStyle = '#d9817a'
        ctx.beginPath()
        lasso.current.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)))
        ctx.stroke()
      }
      if (ptr.current && (tool === 'erase' || tool === 'restore')) {
        ctx.setLineDash([])
        ctx.lineWidth = px
        ctx.strokeStyle = tool === 'erase' ? '#b5524b' : '#4e5a48'
        ctx.beginPath()
        ctx.arc(ptr.current.x, ptr.current.y, brush, 0, Math.PI * 2)
        ctx.stroke()
      }
      ctx.restore()
    })
  }, [base, W, H, shape, finish, drawing, tool, brush])
  useEffect(paint, [paint, v])

  // ---- pointer ----
  const toImage = (e: React.PointerEvent) => {
    const r = view.current!.getBoundingClientRect()
    return { x: ((e.clientX - r.left) * (W + MARGIN * 2)) / r.width - MARGIN, y: ((e.clientY - r.top) * (H + MARGIN * 2)) / r.height - MARGIN }
  }
  const inside = (p: { x: number; y: number }) => p.x >= 0 && p.y >= 0 && p.x < W && p.y < H

  const onDown = async (e: React.PointerEvent) => {
    if (!base || working) return
    const p = toImage(e)
    if (tool === 'smart') {
      if (!inside(p)) return
      setWorking('seg')
      const slow = setTimeout(() => setWorking('model'), 400)
      try {
        const r = await segmentAt(base, p.x / W, p.y / H)
        const sel = confidenceToMask(r.data, r.width, r.height, W, H)
        if (isEmpty(sel)) return toast(t('sm.smartNothing'), 'info')
        commit()
        if (!smartAdd) subtract(mask.current, sel)
        else if (pristine.current) mask.current = sel
        else for (let i = 0; i < sel.length; i++) mask.current[i] = Math.max(mask.current[i], sel[i])
        changed()
      } catch {
        toast(t('sm.smartFail'), 'error')
      } finally {
        clearTimeout(slow)
        setWorking('')
      }
      return
    }
    if (tool === 'wand') {
      if (!inside(p)) return
      commit()
      subtract(mask.current, floodSelect(base, p.x, p.y, tolerance))
      return changed()
    }
    if (tool === 'shape') {
      setShape((s) => ({ ...s, shape: s.shape === 'none' ? 'circle' : s.shape, cx: Math.min(1, Math.max(0, p.x / W)), cy: Math.min(1, Math.max(0, p.y / H)) }))
      pristine.current = false
      return
    }
    try {
      ;(e.target as Element).setPointerCapture(e.pointerId)
    } catch {
      /* capture is a nicety */
    }
    commit()
    setDrawing(true)
    if (tool === 'lasso') lasso.current = [p]
    else {
      last.current = p
      brushStroke(mask.current, W, H, p.x, p.y, p.x, p.y, brush, tool === 'restore')
      changed()
    }
  }
  const onMove = (e: React.PointerEvent) => {
    if (!base) return
    const p = toImage(e)
    ptr.current = p
    if (!drawing) {
      if (tool === 'erase' || tool === 'restore') paint()
      if (tool === 'shape' && e.buttons === 1) setShape((s) => ({ ...s, cx: Math.min(1, Math.max(0, p.x / W)), cy: Math.min(1, Math.max(0, p.y / H)) }))
      return
    }
    if (tool === 'lasso') {
      lasso.current.push(p)
      paint()
    } else if (last.current) {
      brushStroke(mask.current, W, H, last.current.x, last.current.y, p.x, p.y, brush, tool === 'restore')
      last.current = p
      changed()
    }
  }
  const onUp = () => {
    if (!drawing) return
    setDrawing(false)
    if (tool === 'lasso') {
      const pts = lasso.current
      lasso.current = []
      // shoelace area: ignore accidental scribbles that enclose (almost) nothing
      let area = 0
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length]
        area += a.x * b.y - b.x * a.y
      }
      if (pts.length > 2 && Math.abs(area / 2) > W * H * 0.005) {
        const keep = polygonSelection(pts, W, H)
        for (let i = 0; i < keep.length; i++) mask.current[i] = (mask.current[i] * keep[i]) / 255
      } else history.current.pop()
    }
    last.current = null
    changed()
  }

  if (failed) {
    return (
      <div className="max-w-sm text-center text-sm">
        <p className="mb-3">{t('sm.loadFail')}</p>
        <button className="btn-soft" onClick={onChangePhoto}>{t('sm.otherPhoto')}</button>
      </div>
    )
  }
  const hint = TOOLS.find((x) => x.id === tool)!.hint
  const controls = (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="field-label">{t('sm.tools')}</span>
        <button className="text-xs underline" onClick={onChangePhoto}>{t('sm.otherPhoto')}</button>
      </div>
      <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label={t('sm.tools')}>
        {TOOLS.map((x) => (
          <button key={x.id} type="button" role="radio" aria-checked={tool === x.id} onClick={() => setTool(x.id)}
            className={`flex flex-col items-center gap-1 rounded-lg border px-1 py-2 text-[11px] ${tool === x.id ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--ivory)]' : 'border-[var(--line)] bg-white/50 hover:bg-white'}`}>
            <ToolIcon name={x.icon} />
            {t(x.label)}
          </button>
        ))}
      </div>
      <p className="rounded-md bg-white/60 p-2 text-[11px] leading-snug">{t(hint)}</p>
      {tool === 'smart' && (
        <div className="segmented" role="radiogroup" aria-label={t('sm.tool.smart')}>
          <button type="button" role="radio" aria-checked={smartAdd} className={smartAdd ? 'is-active' : ''} onClick={() => setSmartAdd(true)}>{t('sm.smartAdd')}</button>
          <button type="button" role="radio" aria-checked={!smartAdd} className={!smartAdd ? 'is-active' : ''} onClick={() => setSmartAdd(false)}>{t('sm.smartRemove')}</button>
        </div>
      )}
      {tool === 'wand' && <Slider label={t('sm.tolerance')} value={tolerance} min={4} max={90} step={1} onChange={setTolerance} format={(x) => `${x}`} />}
      {(tool === 'erase' || tool === 'restore') && <Slider label={t('sm.brush')} value={brush} min={6} max={140} step={1} onChange={setBrush} format={(x) => `${x}`} />}
      {tool === 'shape' && (
        <>
          <div className="flex flex-wrap gap-1">
            {CUT_SHAPES.map((sh) => (
              <button key={sh} className={`chip ${shape.shape === sh ? 'is-active' : ''}`} onClick={() => setShape((s) => ({ ...s, shape: sh }))} title={t(`sm.shape.${sh}` as Key)}>
                <span aria-hidden>{SHAPE_ICON[sh]}</span> {t(`sm.shape.${sh}` as Key)}
              </button>
            ))}
          </div>
          {shape.shape !== 'none' && <Slider label={t('sm.shapeSize')} value={shape.scale} min={0.25} max={1} onChange={(x) => setShape((s) => ({ ...s, scale: x }))} format={(x) => `${Math.round(x * 100)}%`} />}
        </>
      )}
      <div className="grid grid-cols-2 gap-1.5">
        <button className="btn-soft" onClick={undo} disabled={!history.current.length}><Icon name="undo" size={15} /> {t('sm.undo')}</button>
        <button className="btn-soft" onClick={reset}>{t('sm.reset')}</button>
      </div>
    </div>
  )

  return (
    <>
      {portal && createPortal(controls, portal)}
      {!base ? (
        <p className="text-sm text-[var(--muted)]">{t('common.loading')}</p>
      ) : (
        <canvas
          ref={view}
          className="checker max-h-full max-w-full touch-none rounded-lg"
          style={{ cursor: tool === 'erase' || tool === 'restore' ? 'none' : tool === 'shape' ? 'move' : 'crosshair', aspectRatio: `${W + MARGIN * 2} / ${H + MARGIN * 2}` }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onPointerLeave={() => ((ptr.current = null), paint())}
          aria-label={t('sm.canvas')}
        />
      )}
      {working && (
        <div className="absolute inset-x-0 top-4 mx-auto w-fit rounded-full bg-[var(--ink)] px-4 py-2 text-xs text-[var(--ivory)] shadow-lg" role="status">
          {working === 'model' ? t('sm.loadingModel') : t('sm.segmenting')}
        </div>
      )}
    </>
  )
}


function ToolIcon({ name }: { name: string }) {
  const p: Record<string, React.ReactNode> = {
    sparkle: <path d="M12 3c.5 4 2.5 6 6.5 6.5-4 .5-6 2.5-6.5 6.5-.5-4-2.5-6-6.5-6.5 4-.5 6-2.5 6.5-6.5ZM19 15c.3 1.7.9 2.5 2.5 2.8-1.6.3-2.2 1.1-2.5 2.7-.3-1.6-.9-2.4-2.5-2.7 1.6-.3 2.2-1.1 2.5-2.8Z" />,
    wand: <path d="M4 20 15 9M14 4v3M19 9h3M17.5 5.5l2-2M12 6.5 10.5 5M17.5 12.5 19 14" />,
    lasso: <><ellipse cx="12" cy="9" rx="8" ry="5" strokeDasharray="3 2.5" /><path d="M7 13c-1 2 0 4 2 4s2 2 0 4" /></>,
    eraser: <path d="m8 20-4-4L15 5l6 6-9 9H8ZM12 20h8M9 11l6 6" />,
    brush: <path d="M14 4l6 6-8 8-6-6 8-8ZM6 12l-2 6 2 2 6-2" />,
    shapes: <><circle cx="8" cy="8" r="4" /><path d="M14 14h6v6h-6zM16 4l4 6h-8z" /></>,
  }
  return <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>{p[name]}</svg>
}

// ---------- text / emoji badge ----------

function BadgeControls({ o, set }: { o: BadgeOpts; set: (p: Partial<BadgeOpts>) => void }) {
  return (
    <div className="space-y-3">
      <div className="field">
        <label htmlFor="sm-text" className="field-label">{t('sm.badge.text')}</label>
        <textarea id="sm-text" rows={2} maxLength={60} value={o.text} onChange={(e) => set({ text: e.target.value })} className="input w-full resize-none" />
      </div>
      <div className="field">
        <label htmlFor="sm-emoji" className="field-label">{t('sm.badge.emoji')}</label>
        <div className="flex flex-wrap items-center gap-1">
          <input id="sm-emoji" value={o.emoji} maxLength={8} onChange={(e) => set({ emoji: e.target.value })} className="input w-16 text-center" />
          {EMOJIS.map((em) => (
            <button key={em} type="button" className={`rounded-md px-1 text-lg hover:bg-white ${o.emoji === em ? 'bg-white ring-1 ring-[var(--ink)]' : ''}`} onClick={() => set({ emoji: o.emoji === em ? '' : em })} aria-label={em}>{em}</button>
          ))}
        </div>
      </div>
      <div className="field">
        <span className="field-label">{t('sm.badge.shape')}</span>
        <div className="flex flex-wrap gap-1">
          {BADGE_SHAPES.map((sh: BadgeShape) => (
            <button key={sh} className={`chip ${o.shape === sh ? 'is-active' : ''}`} onClick={() => set({ shape: sh })}>
              <span aria-hidden>{sh === 'none' ? 'Aa' : SHAPE_ICON[sh]}</span> {t(sh === 'none' ? 'sm.shape.textOnly' : (`sm.shape.${sh}` as Key))}
            </button>
          ))}
        </div>
      </div>
      <div className="field">
        <label htmlFor="sm-font" className="field-label">{t('sm.badge.font')}</label>
        <div className="flex gap-1.5">
          <select id="sm-font" value={o.font} onChange={(e) => set({ font: e.target.value })} className="input min-w-0 flex-1">
            {BADGE_FONTS.map((f) => <option key={f.family} value={f.family}>{f.label}</option>)}
          </select>
          <button type="button" aria-pressed={o.bold} title={t('sm.badge.bold')} aria-label={t('sm.badge.bold')} className={`icon-btn font-bold ${o.bold ? 'is-active' : ''}`} onClick={() => set({ bold: !o.bold })}>B</button>
          <button type="button" aria-pressed={o.italic} title={t('sm.badge.italic')} aria-label={t('sm.badge.italic')} className={`icon-btn italic ${o.italic ? 'is-active' : ''}`} onClick={() => set({ italic: !o.italic })}>I</button>
        </div>
      </div>
      {o.shape !== 'none' && <ColorField label={t('sm.badge.bg')} value={o.bg} onChange={(v) => set({ bg: v })} />}
      <ColorField label={t('sm.badge.ink')} value={o.ink} onChange={(v) => set({ ink: v })} />
    </div>
  )
}

function BadgePreview({ o, finish, bind }: { o: BadgeOpts; finish: Finish; bind: (f: () => Promise<HTMLCanvasElement | null>) => void }) {
  const view = useRef<HTMLCanvasElement>(null)
  const key = JSON.stringify(o)
  useEffect(() => bind(async () => (o.text.trim() || o.emoji.trim() ? decorate(await renderBadge(o), finish) : null)), [bind, key, finish]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    let alive = true
    if (!(o.text.trim() || o.emoji.trim())) return
    renderBadge(o).then((b) => {
      const c = view.current
      if (!alive || !c) return
      const art = trim(decorate(b, finish)) ?? b
      c.width = art.width
      c.height = art.height
      c.getContext('2d')!.drawImage(art, 0, 0)
    })
    return () => {
      alive = false
    }
  }, [key, finish]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!(o.text.trim() || o.emoji.trim())) return <p className="text-sm text-[var(--muted)]">{t('sm.badge.empty')}</p>
  return <canvas ref={view} className="checker max-h-full max-w-full rounded-lg object-contain" aria-label={t('sm.preview')} />
}
