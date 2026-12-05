import { useEffect, useState, useSyncExternalStore } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { boardsRepo } from '../lib/db'
import { createEditorStore, EditorCtx, useEditor, useStore, type EditorStore } from './store'
import CanvasArea from './CanvasArea'
import TopBar from './TopBar'
import { PanelContent, TABS, type TabId } from './LeftPanel'
import Inspector from './Inspector'
import ExportDialog from './ExportDialog'
import SmartLayoutDialog from './SmartLayoutDialog'
import StickerMaker from './StickerMaker'
import { Icon } from '../components/ui'
import { StaticBoard } from '../render/BoardRenderer'
import { toast } from '../components/Toast'
import { t, useLang } from '../i18n'
import LangSwitch from '../components/LangSwitch'
import { ensureFonts } from '../lib/fonts'
import type { ImageElement } from '../lib/types'

function useShortcuts(store: EditorStore) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tgt = e.target as HTMLElement
      if (tgt.closest('input,textarea,select,[contenteditable]')) return
      if (document.querySelector('[role="dialog"][aria-modal]')) return // a dialog has the keyboard
      const s = store.get()
      const a = store.actions
      const mod = e.metaKey || e.ctrlKey
      const k = e.key.toLowerCase()
      if (s.preview) {
        if (k === 'escape') store.set({ preview: false })
        return
      }
      if (mod && k === 'z') (e.preventDefault(), e.shiftKey ? a.redo() : a.undo())
      else if (mod && k === 'y') (e.preventDefault(), a.redo())
      else if (mod && k === 'c') { if (s.selected.length) (e.preventDefault(), a.copy()) }
      else if (mod && k === 'x') { if (s.selected.length) (e.preventDefault(), a.cut()) }
      else if (mod && k === 'v') { if (a.paste()) e.preventDefault() }
      else if (mod && k === 'd') (e.preventDefault(), a.duplicate())
      else if (mod && k === 'a') (e.preventDefault(), a.selectAll())
      else if (mod && k === 's') (e.preventDefault(), a.flushSave(), toast(t('editor.saved'), 'success'))
      else if (k === 'delete' || k === 'backspace') { if (s.selected.length) (e.preventDefault(), a.remove()) }
      else if (k === 'escape') store.set({ selected: [], cropId: null })
      else if (k === 'enter' && s.selected.length === 1) {
        const el = s.board.elements.find((x) => x.id === s.selected[0])
        if (el?.type === 'image') store.set({ cropId: s.cropId ? null : el.id })
      } else if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(k) && s.selected.length) {
        e.preventDefault()
        const d = e.shiftKey ? 10 : 1
        const dx = k === 'arrowleft' ? -d : k === 'arrowright' ? d : 0
        const dy = k === 'arrowup' ? -d : k === 'arrowdown' ? d : 0
        a.update(s.selected, (el) => ({ x: el.x + dx, y: el.y + dy }), 'nudge')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [store])
}

function PreviewOverlay() {
  useLang()
  const store = useStore()
  const board = useEditor((s) => s.board)
  const on = useEditor((s) => s.preview)
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight })
  useEffect(() => {
    const r = () => setVp({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', r)
    return () => window.removeEventListener('resize', r)
  }, [])
  if (!on) return null
  const w = Math.min(vp.w - 40, (vp.h - 100) * (board.width / board.height))
  return (
    <div className="fixed inset-0 z-[70] flex flex-col items-center justify-center gap-5 bg-[#1c1a18]" onClick={() => store.set({ preview: false })}>
      <div className="fade-in shadow-[0_40px_120px_-30px_rgba(0,0,0,.8)]" onClick={(e) => e.stopPropagation()}>
        <StaticBoard board={board} width={w} />
      </div>
      <button className="rounded-full border border-white/20 px-5 py-2 text-sm text-white/80 hover:bg-white/10" onClick={() => store.set({ preview: false })}>
        {t('preview.close')}
      </button>
    </div>
  )
}

function MobileSelectionBar({ onEdit }: { onEdit: () => void }) {
  useLang()
  const sel = useEditor((s) => s.selected)
  const a = useStore().actions
  const store = useStore()
  const els = useEditor((s) => s.board.elements)
  if (!sel.length) return null
  const el = els.find((e) => e.id === sel[0])
  return (
    <div className="mobile-selbar">
      <button onClick={onEdit}><Icon name="sliders" size={18} /><span>{t('sel.edit')}</span></button>
      {sel.length === 1 && el?.type === 'image' && <button onClick={() => store.set({ cropId: (el as ImageElement).id })}><Icon name="crop" size={18} /><span>{t('sel.crop')}</span></button>}
      <button onClick={() => a.reorder(sel[0], 'up')}><Icon name="up" size={18} /><span>{t('sel.forward')}</span></button>
      <button onClick={() => a.duplicate()}><Icon name="copy" size={18} /><span>{t('sel.copy')}</span></button>
      <button onClick={() => a.remove()}><Icon name="trash" size={18} /><span>{t('sel.delete')}</span></button>
      <button onClick={() => a.select([])}><Icon name="check" size={18} /><span>{t('sel.done')}</span></button>
    </div>
  )
}

function EditorShell() {
  useLang()
  const store = useStore()
  const [tab, setTab] = useState<TabId>('photos')
  const [exportOpen, setExportOpen] = useState(false)
  const [smartOpen, setSmartOpen] = useState(false)
  const [params, setParams] = useSearchParams()
  const panel = useEditor((s) => s.panel)
  const board = useEditor((s) => s.board)
  useShortcuts(store)

  useEffect(() => {
    if (params.get('smart')) {
      setSmartOpen(true)
      setParams({}, { replace: true })
    }
  }, [params, setParams])

  useEffect(() => {
    const flush = () => store.actions.flushSave()
    window.addEventListener('beforeunload', flush)
    document.addEventListener('visibilitychange', flush)
    return () => {
      flush()
      window.removeEventListener('beforeunload', flush)
      document.removeEventListener('visibilitychange', flush)
    }
  }, [store])

  const openMobile = (t: TabId) => {
    setTab(t)
    store.set({ panel: panel === t ? null : t })
  }

  return (
    <div className="editor-root">
      <TopBar onExport={() => setExportOpen(true)} />
      <div className="editor-body">
        <nav className="editor-rail" aria-label={t('editor.library')}>
          {TABS.map((tb) => (
            <button key={tb.id} className={`rail-btn ${tab === tb.id ? 'is-active' : ''}`} onClick={() => setTab(tb.id)} aria-pressed={tab === tb.id}>
              <Icon name={tb.icon} size={20} />
              <span>{t(tb.key)}</span>
            </button>
          ))}
          <LangSwitch className="is-vertical" />
        </nav>
        <aside className="editor-panel" aria-label={t('editor.panelAria', { tab: t(TABS.find((x) => x.id === tab)!.key) })}>
          <PanelContent tab={tab} onSmart={() => setSmartOpen(true)} />
        </aside>
        <main className="editor-canvas">
          <CanvasArea />
        </main>
        <aside className="editor-inspector" aria-label={t('editor.properties')}>
          <Inspector />
        </aside>
      </div>

      {/* mobile */}
      <MobileSelectionBar onEdit={() => store.set({ panel: 'inspector' })} />
      <nav className="mobile-tabs" aria-label={t('editor.library')}>
        {TABS.map((tb) => (
          <button key={tb.id} className={panel === tb.id ? 'is-active' : ''} onClick={() => openMobile(tb.id)}>
            <Icon name={tb.icon} size={20} />
            <span>{t(tb.key)}</span>
          </button>
        ))}
      </nav>
      {panel && (
        <div className="mobile-sheet-backdrop" onClick={() => store.set({ panel: null })}>
          <div className="mobile-sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={t('editor.panel')}>
            <div className="mx-auto mb-1 mt-2 h-1 w-10 rounded-full bg-black/15" />
            <div className="overflow-y-auto pb-6">{panel === 'inspector' ? <Inspector /> : <PanelContent tab={panel as TabId} onSmart={() => (store.set({ panel: null }), setSmartOpen(true))} />}</div>
          </div>
        </div>
      )}

      <PreviewOverlay />
      <ExportDialog open={exportOpen} onClose={() => setExportOpen(false)} board={board} />
      <SmartLayoutDialog open={smartOpen} onClose={() => setSmartOpen(false)} />
      <StickerMaker />
    </div>
  )
}

export default function EditorPage() {
  useLang()
  const { id } = useParams()
  const [state, setState] = useState<{ id?: string; store: EditorStore | null } | undefined>(undefined)
  useEffect(() => {
    ensureFonts()
    if (!id) return
    let alive = true
    boardsRepo.get(id).then(
      (b) => alive && setState({ id, store: b ? createEditorStore(b) : null }),
      () => alive && setState({ id, store: null }),
    )
    return () => {
      alive = false
    }
  }, [id])
  const store = state?.id === id ? state?.store : undefined
  const title = useSyncExternalStore(
    (cb) => store?.subscribe(cb) ?? (() => {}),
    () => store?.get().board.title,
  )
  useEffect(() => {
    document.title = title ? `${title} — Reverie` : t('meta.title')
  }, [title])

  if (store === undefined) return <div className="grid h-dvh place-items-center bg-[var(--paper)] text-sm text-[var(--muted)]">{t('editor.loading')}</div>
  if (store === null)
    return (
      <div className="grid h-dvh place-items-center bg-[var(--paper)] p-6 text-center">
        <div>
          <h1 className="font-display text-4xl">{t('editor.missing.h')}</h1>
          <p className="mt-2 text-[var(--muted)]">{t('editor.missing.p')}</p>
          <Link to="/templates" className="btn-primary mt-6 inline-flex">{t('editor.missing.cta')}</Link>
        </div>
      </div>
    )
  return (
    <EditorCtx.Provider value={store}>
      <EditorShell key={state?.id} />
    </EditorCtx.Provider>
  )
}
