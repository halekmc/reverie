import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Group, Layer, Line, Rect, Stage, Transformer } from 'react-konva'
import Konva from 'konva'
import { useActions, useEditor, useStore, aabb } from './store'
import { BackgroundNodes, ElementNode, useFontsVersion, type NodeBindings } from '../render/BoardRenderer'
import type { BoardElement, ImageElement, TextElement } from '../lib/types'
import { DND_MIME, insert, insertRemoteImage, viewportRef, type InsertPayload } from './insert'
import { fitView, zoomAt } from './view'
import { getLoadedImage, importFiles } from '../lib/assets'
import { photoBox } from '../render/geometry'
import { toast } from '../components/Toast'
import { useT } from '../i18n'

Konva.dragButtons = [0]
Konva.hitOnDragEnabled = true

interface Guide { points: number[] }

export default function CanvasArea() {
  const t = useT()
  const store = useStore()
  const actions = useActions()
  const board = useEditor((s) => s.board)
  const selected = useEditor((s) => s.selected)
  const zoom = useEditor((s) => s.zoom)
  const panX = useEditor((s) => s.panX)
  const panY = useEditor((s) => s.panY)
  const showGrid = useEditor((s) => s.showGrid)
  const cropId = useEditor((s) => s.cropId)
  const fv = useFontsVersion()

  const wrapRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<Konva.Stage>(null)
  const trRef = useRef<Konva.Transformer>(null)
  const contentRef = useRef<Konva.Group>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [guides, setGuides] = useState<Guide[]>([])
  const [band, setBandState] = useState<null | { x1: number; y1: number; x2: number; y2: number }>(null)
  const bandRef = useRef<typeof band>(null)
  const setBand = (b: typeof band) => {
    bandRef.current = b
    setBandState(b)
  }
  const [dropHover, setDropHover] = useState(false)
  const spaceDown = useRef(false)
  const gesture = useRef<null | { type: 'pan' | 'band' | 'crop' | 'pinch'; sx: number; sy: number; px: number; py: number; dist?: number; zoom?: number; id?: string; fx?: number; fy?: number }>(null)
  const fitted = useRef(false)

  // viewport size
  useLayoutEffect(() => {
    const el = wrapRef.current!
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect()
      setSize({ w: Math.round(r.width), h: Math.round(r.height) })
      viewportRef.current = { w: r.width, h: r.height, panX: 0, panY: 0 }
      if (!fitted.current && r.width > 0) {
        fitted.current = true
        fitView(store)
      }
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [store])

  // refit when the canvas size changes
  const dims = `${board.width}x${board.height}`
  const lastDims = useRef(dims)
  useEffect(() => {
    if (lastDims.current !== dims) {
      lastDims.current = dims
      fitView(store)
    }
  }, [dims, store])

  // keyboard: space to pan
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !(e.target as HTMLElement).closest('input,textarea,[contenteditable]')) spaceDown.current = true
    }
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') spaceDown.current = false
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [])

  // attach transformer
  const selectedEls = useMemo(() => board.elements.filter((e) => selected.includes(e.id) && !e.hidden), [board.elements, selected])
  useEffect(() => {
    const tr = trRef.current
    const stage = stageRef.current
    if (!tr || !stage) return
    const nodes = selectedEls
      .filter((e) => !e.locked && e.id !== cropId)
      .map((e) => stage.findOne('#' + e.id))
      .filter(Boolean) as Konva.Node[]
    tr.nodes(nodes)
    tr.getLayer()?.batchDraw()
  }, [selectedEls, cropId, fv])

  const onlyText = selectedEls.length > 0 && selectedEls.every((e) => e.type === 'text')

  const toBoard = useCallback(
    (clientX: number, clientY: number) => {
      const r = wrapRef.current!.getBoundingClientRect()
      const s = store.get()
      return { x: (clientX - r.left - s.panX) / s.zoom, y: (clientY - r.top - s.panY) / s.zoom }
    },
    [store],
  )

  // ---------- element interaction ----------
  const dragTag = useRef('')
  const commitNodes = useCallback(
    (nodes: Konva.Node[], tag: string, anchor?: string | null) => {
      const patches = new Map<string, Partial<BoardElement>>()
      for (const n of nodes) {
        const el = store.get().board.elements.find((e) => e.id === n.id())
        if (!el) continue
        const sx = Math.abs(n.scaleX())
        const sy = Math.abs(n.scaleY())
        const p: Partial<BoardElement> = { x: n.x(), y: n.y(), rotation: ((n.rotation() % 360) + 360) % 360 }
        if (Math.abs(sx - 1) > 1e-3 || Math.abs(sy - 1) > 1e-3) {
          if (el.type === 'text') {
            const t = el as TextElement
            if (anchor === 'middle-left' || anchor === 'middle-right') (p as Partial<TextElement>).width = Math.max(20, t.width * sx)
            else Object.assign(p, { width: Math.max(20, t.width * sx), fontSize: Math.max(4, t.fontSize * sy) })
          } else {
            Object.assign(p, { width: Math.max(8, el.width * sx), height: Math.max(8, el.height * sy) })
          }
          n.scaleX(1)
          n.scaleY(1)
        }
        if (p.rotation! > 180) p.rotation = p.rotation! - 360
        patches.set(el.id, p)
      }
      store.actions.commit((b) => ({ ...b, elements: b.elements.map((e) => (patches.has(e.id) ? ({ ...e, ...patches.get(e.id) } as BoardElement) : e)) }), tag)
    },
    [store],
  )

  const snapLines = useCallback(
    (node: Konva.Node) => {
      const s = store.get()
      if (!s.snap || !contentRef.current) return
      const box = node.getClientRect({ relativeTo: contentRef.current })
      const sel = new Set(s.selected)
      const vs = [0, s.board.width / 2, s.board.width]
      const hs = [0, s.board.height / 2, s.board.height]
      for (const e of s.board.elements) {
        if (sel.has(e.id) || e.hidden) continue
        const b = aabb(e)
        vs.push(b.x1, (b.x1 + b.x2) / 2, b.x2)
        hs.push(b.y1, (b.y1 + b.y2) / 2, b.y2)
      }
      const th = 6 / s.zoom
      const mine = { v: [box.x, box.x + box.width / 2, box.x + box.width], h: [box.y, box.y + box.height / 2, box.y + box.height] }
      let bestV: { d: number; line: number } | null = null
      let bestH: { d: number; line: number } | null = null
      for (const m of mine.v) for (const l of vs) { const d = l - m; if (Math.abs(d) < th && (!bestV || Math.abs(d) < Math.abs(bestV.d))) bestV = { d, line: l } }
      for (const m of mine.h) for (const l of hs) { const d = l - m; if (Math.abs(d) < th && (!bestH || Math.abs(d) < Math.abs(bestH.d))) bestH = { d, line: l } }
      const g: Guide[] = []
      if (bestV) {
        node.x(node.x() + bestV.d)
        g.push({ points: [bestV.line, -4000, bestV.line, 8000] })
      }
      if (bestH) {
        node.y(node.y() + bestH.d)
        g.push({ points: [-4000, bestH.line, 8000, bestH.line] })
      }
      setGuides(g)
    },
    [store],
  )

  const bindings = useCallback(
    (el: BoardElement): NodeBindings => ({
      draggable: !el.locked && el.id !== cropId,
      onPointerDown: (e) => {
        if (spaceDown.current || e.evt.button === 1) return
        const s = store.get()
        if (s.cropId === el.id) {
          e.cancelBubble = true
          const img = el as ImageElement
          gesture.current = { type: 'crop', sx: e.evt.clientX, sy: e.evt.clientY, px: 0, py: 0, id: el.id, fx: img.focusX, fy: img.focusY }
          return
        }
        if (s.cropId) store.set({ cropId: null })
        const multi = e.evt.shiftKey || e.evt.metaKey || e.evt.ctrlKey
        if (multi) actions.select(s.selected.includes(el.id) ? s.selected.filter((i) => i !== el.id) : [...s.selected, el.id])
        else if (!s.selected.includes(el.id)) actions.select([el.id])
        e.cancelBubble = true
      },
      onDragStart: () => {
        dragTag.current = 'drag:' + Date.now()
        const s = store.get()
        if (!s.selected.includes(el.id)) actions.select([el.id])
      },
      onDragMove: (e) => {
        if (store.get().selected.length <= 1) snapLines(e.target)
      },
      onDragEnd: () => {
        setGuides([])
        const stage = stageRef.current!
        const nodes = store.get().selected.map((id) => stage.findOne('#' + id)).filter(Boolean) as Konva.Node[]
        commitNodes(nodes.length ? nodes : [], dragTag.current)
      },
      onDblClick: () => {
        if (el.type === 'image' && !el.locked) store.set({ cropId: el.id, selected: [el.id] })
        if (el.type === 'text') document.getElementById('text-content-input')?.focus()
      },
      onDblTap: () => {
        if (el.type === 'image' && !el.locked) store.set({ cropId: el.id, selected: [el.id] })
      },
    }),
    [actions, commitNodes, cropId, snapLines, store],
  )

  // ---------- stage-level gestures ----------
  const onStagePointerDown = (e: Konva.KonvaEventObject<PointerEvent>) => {
    const evt = e.evt
    const s = store.get()
    if (e.target.findAncestor('Transformer')) return
    if (evt.pointerType === 'touch' && (evt as PointerEvent).isPrimary === false) return
    if (spaceDown.current || evt.button === 1 || evt.pointerType === 'touch') {
      gesture.current = { type: 'pan', sx: evt.clientX, sy: evt.clientY, px: s.panX, py: s.panY }
      if (evt.pointerType === 'touch' && !e.target.findAncestor('.element', true)) actions.select([])
      return
    }
    // empty area: clear selection & start rubber band
    if (s.cropId) store.set({ cropId: null })
    if (!evt.shiftKey) actions.select([])
    const p = toBoard(evt.clientX, evt.clientY)
    gesture.current = { type: 'band', sx: p.x, sy: p.y, px: 0, py: 0 }
  }

  useEffect(() => {
    const move = (evt: PointerEvent) => {
      const g = gesture.current
      if (!g) return
      const s = store.get()
      if (g.type === 'pan') store.set({ panX: g.px + evt.clientX - g.sx, panY: g.py + evt.clientY - g.sy })
      else if (g.type === 'band') {
        const p = toBoard(evt.clientX, evt.clientY)
        setBand({ x1: g.sx, y1: g.sy, x2: p.x, y2: p.y })
      } else if (g.type === 'crop') {
        const el = s.board.elements.find((x) => x.id === g.id) as ImageElement | undefined
        const img = el && getLoadedImage(el.src)
        if (!el || !img) return
        const box = photoBox(el)
        const nw = img.naturalWidth
        const nh = img.naturalHeight
        const sc = Math.max(box.w / nw, box.h / nh) * el.cropZoom
        const rad = (-el.rotation * Math.PI) / 180
        const dx0 = (evt.clientX - g.sx) / s.zoom
        const dy0 = (evt.clientY - g.sy) / s.zoom
        const dx = dx0 * Math.cos(rad) - dy0 * Math.sin(rad)
        const dy = dx0 * Math.sin(rad) + dy0 * Math.cos(rad)
        const vw = box.w / sc / nw / 2
        const vh = box.h / sc / nh / 2
        const fx = Math.min(1 - vw, Math.max(vw, g.fx! - (dx * (el.flipX ? -1 : 1)) / (sc * nw)))
        const fy = Math.min(1 - vh, Math.max(vh, g.fy! - dy / (sc * nh)))
        actions.update([el.id], { focusX: fx, focusY: fy } as Partial<ImageElement>, 'crop-pan')
      }
    }
    const up = () => {
      const g = gesture.current
      gesture.current = null
      if (g?.type === 'band') {
        const b = bandRef.current
        setBand(null)
        if (b && (Math.abs(b.x2 - b.x1) > 4 || Math.abs(b.y2 - b.y1) > 4)) {
          const x1 = Math.min(b.x1, b.x2), x2 = Math.max(b.x1, b.x2), y1 = Math.min(b.y1, b.y2), y2 = Math.max(b.y1, b.y2)
          const s = store.get()
          const hits = s.board.elements.filter((e) => {
            if (e.hidden || e.locked) return false
            const a = aabb(e)
            return a.x1 < x2 && a.x2 > x1 && a.y1 < y2 && a.y2 > y1
          })
          actions.select([...new Set([...s.selected, ...hits.map((h) => h.id)])])
        }
      }
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
  }, [actions, store, toBoard])

  // wheel zoom/pan + pinch
  useEffect(() => {
    const el = wrapRef.current!
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      const r = el.getBoundingClientRect()
      const s = store.get()
      if (e.ctrlKey || e.metaKey) zoomAt(store, s.zoom * Math.exp(-e.deltaY * 0.01), e.clientX - r.left, e.clientY - r.top)
      else store.set({ panX: s.panX - e.deltaX, panY: s.panY - e.deltaY })
    }
    const touches = new Map<number, { x: number; y: number }>()
    let pinch: null | { d: number; z: number } = null
    const tdown = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') return
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (touches.size === 2) {
        const [a, b] = [...touches.values()]
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: store.get().zoom }
        stageRef.current?.find('.element').forEach((n) => n.isDragging() && n.stopDrag())
        gesture.current = null
      }
    }
    const tmove = (e: PointerEvent) => {
      if (!touches.has(e.pointerId)) return
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (pinch && touches.size === 2) {
        const [a, b] = [...touches.values()]
        const r = el.getBoundingClientRect()
        zoomAt(store, pinch.z * (Math.hypot(a.x - b.x, a.y - b.y) / pinch.d), (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top)
      }
    }
    const tup = (e: PointerEvent) => {
      touches.delete(e.pointerId)
      if (touches.size < 2) pinch = null
    }
    el.addEventListener('wheel', wheel, { passive: false })
    el.addEventListener('pointerdown', tdown, true)
    window.addEventListener('pointermove', tmove)
    window.addEventListener('pointerup', tup)
    window.addEventListener('pointercancel', tup)
    return () => {
      el.removeEventListener('wheel', wheel)
      el.removeEventListener('pointerdown', tdown, true)
      window.removeEventListener('pointermove', tmove)
      window.removeEventListener('pointerup', tup)
      window.removeEventListener('pointercancel', tup)
    }
  }, [store])

  // ---------- drag & drop from library / desktop ----------
  const onDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    setDropHover(false)
    const at = toBoard(e.clientX, e.clientY)
    const raw = e.dataTransfer.getData(DND_MIME)
    if (raw) {
      try {
        const p = JSON.parse(raw) as InsertPayload
        if (p.kind === 'image' && !p.src.startsWith('asset:')) await insertRemoteImage(store, p, at)
        else insert(store, p, at)
      } catch {
        toast(t('photos.loadFail'), 'error')
      }
      return
    }
    if (e.dataTransfer.files?.length) {
      const { images, errors } = await importFiles(e.dataTransfer.files)
      images.forEach((im, i) => insert(store, { kind: 'image', ...im }, { x: at.x + i * 30, y: at.y + i * 30 }))
      errors.forEach((m) => toast(m, 'error'))
    }
  }

  const gridStep = 54
  const gridLines = useMemo(() => {
    if (!showGrid) return []
    const out: number[][] = []
    for (let x = gridStep; x < board.width; x += gridStep) out.push([x, 0, x, board.height])
    for (let y = gridStep; y < board.height; y += gridStep) out.push([0, y, board.width, y])
    return out
  }, [showGrid, board.width, board.height])

  const cropEl = cropId ? (board.elements.find((e) => e.id === cropId) as ImageElement | undefined) : undefined

  return (
    <div
      ref={wrapRef}
      className={`canvas-desk relative h-full w-full overflow-hidden touch-none select-none ${dropHover ? 'ring-2 ring-inset ring-[var(--rose)]' : ''}`}
      onDragOver={(e) => {
        e.preventDefault()
        e.dataTransfer.dropEffect = 'copy'
        setDropHover(true)
      }}
      onDragLeave={() => setDropHover(false)}
      onDrop={onDrop}
      aria-label={t('editor.canvas')}
      role="application"
    >
      {size.w > 0 && (
        <Stage ref={stageRef} width={size.w} height={size.h} onPointerDown={onStagePointerDown}>
          <Layer>
            <Group x={panX} y={panY} scaleX={zoom} scaleY={zoom}>
              <Rect width={board.width} height={board.height} fill="#fff" shadowColor="#3b2a1a" shadowBlur={40} shadowOpacity={0.18} shadowOffsetY={14} listening={false} />
              <Group ref={contentRef} clipX={0} clipY={0} clipWidth={board.width} clipHeight={board.height}>
                <BackgroundNodes bg={board.background} width={board.width} height={board.height} />
                {board.elements.map((el) => (
                  <ElementNode key={el.id + ':' + fv} el={el} v={fv} b={bindings(el)} />
                ))}
              </Group>
            </Group>
          </Layer>
          <Layer>
            <Group x={panX} y={panY} scaleX={zoom} scaleY={zoom} listening={false}>
              {gridLines.map((pts, i) => (
                <Line key={i} points={pts} stroke="#8a6f57" strokeWidth={1 / zoom} opacity={0.22} />
              ))}
              {showGrid && <Line points={[board.width / 2, 0, board.width / 2, board.height]} stroke="#d9817a" strokeWidth={1 / zoom} opacity={0.6} />}
              {guides.map((g, i) => (
                <Line key={i} points={g.points} stroke="#e0567a" strokeWidth={1 / zoom} dash={[4 / zoom, 4 / zoom]} />
              ))}
              {band && (
                <Rect x={Math.min(band.x1, band.x2)} y={Math.min(band.y1, band.y2)} width={Math.abs(band.x2 - band.x1)} height={Math.abs(band.y2 - band.y1)} fill="rgba(217,129,122,0.12)" stroke="#d9817a" strokeWidth={1 / zoom} />
              )}
              {selectedEls
                .filter((e) => e.locked)
                .map((e) => {
                  const b = aabb(e)
                  return <Rect key={e.id} x={b.x1} y={b.y1} width={b.w} height={b.h} stroke="#8a7d70" dash={[6 / zoom, 4 / zoom]} strokeWidth={1.5 / zoom} />
                })}
              {cropEl && (
                <Group x={cropEl.x} y={cropEl.y} rotation={cropEl.rotation} offsetX={cropEl.width / 2} offsetY={cropEl.height / 2}>
                  <Rect width={cropEl.width} height={cropEl.height} stroke="#e0567a" strokeWidth={2 / zoom} dash={[8 / zoom, 6 / zoom]} />
                </Group>
              )}
            </Group>
            <Transformer
              ref={trRef}
              rotateAnchorOffset={28}
              anchorSize={size.w < 640 ? 16 : 10}
              anchorCornerRadius={6}
              anchorStroke="#2b2622"
              anchorFill="#fffdf8"
              borderStroke="#2b2622"
              borderDash={[4, 3]}
              rotationSnaps={[0, 45, 90, 135, 180, 225, 270, 315]}
              rotationSnapTolerance={4}
              keepRatio
              padding={4}
              enabledAnchors={onlyText ? ['top-left', 'top-right', 'bottom-left', 'bottom-right', 'middle-left', 'middle-right'] : undefined}
              boundBoxFunc={(oldB, newB) => (Math.abs(newB.width) < 12 || Math.abs(newB.height) < 12 ? oldB : newB)}
              onTransformStart={() => (dragTag.current = 'tf:' + Date.now())}
              onTransformEnd={() => {
                const tr = trRef.current!
                commitNodes(tr.nodes(), dragTag.current, tr.getActiveAnchor())
              }}
            />
          </Layer>
        </Stage>
      )}
      {cropEl && (
        <div className="pointer-events-none absolute inset-x-0 top-4 flex justify-center">
          <div className="pointer-events-auto flex items-center gap-3 rounded-full bg-[var(--ink)] px-4 py-2 text-sm text-[var(--ivory)] shadow-lg">
            <span>{t('editor.cropHint')}</span>
            <button className="rounded-full bg-[var(--ivory)] px-3 py-1 text-[var(--ink)]" onClick={() => store.set({ cropId: null })}>
              {t('common.done')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
