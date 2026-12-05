import { Link } from 'react-router-dom'
import { useActions, useEditor, useStore } from './store'
import { Icon, IconButton } from '../components/ui'
import { fitView, zoomStep } from './view'
import { Logo } from '../components/Logo'
import LangSwitch from '../components/LangSwitch'
import { pct, useT } from '../i18n'

export default function TopBar({ onExport }: { onExport: () => void }) {
  const t = useT()
  const store = useStore()
  const a = useActions()
  const title = useEditor((s) => s.board.title)
  const canUndo = useEditor((s) => s.past.length > 0)
  const canRedo = useEditor((s) => s.future.length > 0)
  const zoom = useEditor((s) => s.zoom)
  const save = useEditor((s) => s.saveState)
  const grid = useEditor((s) => s.showGrid)
  const snap = useEditor((s) => s.snap)
  return (
    <header className="editor-topbar">
      <div className="flex min-w-0 items-center gap-2">
        <Link to="/boards" className="icon-btn" aria-label={t('top.back')} title={t('top.boards')}>
          <Icon name="back" />
        </Link>
        <Link to="/" className="hidden md:block" aria-label={t('nav.homeAria')}>
          <Logo small />
        </Link>
        <span className="mx-1 hidden h-6 w-px bg-[var(--line)] md:block" />
        <input className="title-input" value={title} onChange={(e) => a.setTitle(e.target.value)} aria-label={t('top.title')} />
        <span className={`save-dot ${save}`} title={save === 'saved' ? t('save.savedLong') : save === 'error' ? t('save.errorLong') : t('save.saving')} aria-live="polite">
          <span className="hidden lg:inline">{save === 'saved' ? t('save.saved') : save === 'error' ? t('save.error') : t('save.saving')}</span>
        </span>
      </div>
      <div className="flex items-center gap-0.5">
        <LangSwitch className="topbar-lang mr-1" />
        <IconButton icon="undo" label={t('top.undo')} onClick={a.undo} disabled={!canUndo} />
        <IconButton icon="redo" label={t('top.redo')} onClick={a.redo} disabled={!canRedo} />
        <span className="mx-1 hidden h-6 w-px bg-[var(--line)] sm:block" />
        <div className="hidden items-center sm:flex">
          <IconButton icon="minus" label={t('top.zoomOut')} onClick={() => zoomStep(store, -1)} />
          <button className="min-w-[52px] rounded-md px-1 text-xs tabular-nums hover:bg-black/5" onClick={() => fitView(store)} title={t('top.fit')} aria-label={t('top.fit')}>
            {pct(zoom)}
          </button>
          <IconButton icon="plus" label={t('top.zoomIn')} onClick={() => zoomStep(store, 1)} />
        </div>
        <IconButton icon="grid" label={t('top.grid')} active={grid} onClick={() => store.set({ showGrid: !grid })} className="hidden md:inline-grid" />
        <IconButton icon="magnet" label={t('top.snap')} active={snap} onClick={() => store.set({ snap: !snap })} className="hidden md:inline-grid" />
        <IconButton icon="play" label={t('top.preview')} onClick={() => store.set({ preview: true, selected: [] })} />
        <button className="btn-primary ml-1" onClick={onExport}>
          <Icon name="download" size={16} /> <span className="hidden sm:inline">{t('top.export')}</span>
        </button>
      </div>
    </header>
  )
}
