import { useEffect, useMemo, useRef, useState } from 'react'
import { useActions, useEditor, useStore } from './store'
import { Icon, Section, ColorField, Slider, SWATCHES } from '../components/ui'
import { assetUrl, importFiles, importRemote } from '../lib/assets'
import { assetsRepo, type StoredAsset } from '../lib/db'
import { curatedPhotos, PHOTO_THEMES, type LibraryPhoto } from '../lib/photos'
import { insert, localizedPreset, setDragPayload, TEXT_PRESETS, type InsertPayload } from './insert'
import { STICKERS, STICKER_CATS, stickerUrl } from '../lib/stickers'
import { affirmations, CATEGORIES, quotes } from '../lib/affirmations'
import { PATTERNS, TEXTURES } from '../lib/textures'
import { CANVAS_PRESETS } from '../lib/formats'
import { TEMPLATES } from '../lib/templates'
import { toast } from '../components/Toast'
import type { Category, TextElement } from '../lib/types'
import { RANSOM_FONTS } from '../render/geometry'
import { pct, t, useLang, type Key } from '../i18n'
import { catLabel, patternLabel, presetLabel, stickerCat, stickerName, textureLabel, themeLabel, tplName } from '../i18n/labels'
import ImageSearch from './ImageSearch'
import { openStickerMaker, STICKERS_CHANGED } from './StickerMaker'

export const TABS = [
  { id: 'photos', key: 'tab.photos', icon: 'photo' },
  { id: 'text', key: 'tab.text', icon: 'text' },
  { id: 'stickers', key: 'tab.stickers', icon: 'sticker' },
  { id: 'affirm', key: 'tab.affirm', icon: 'quote' },
  { id: 'background', key: 'tab.background', icon: 'palette' },
  { id: 'layouts', key: 'tab.layouts', icon: 'layout' },
  { id: 'layers', key: 'tab.layers', icon: 'layers' },
] as const satisfies readonly { id: string; key: Key; icon: string }[]
export type TabId = (typeof TABS)[number]['id']

function Draggable({ payload, children, className = '', label }: { payload: InsertPayload; children: React.ReactNode; className?: string; label: string }) {
  const store = useStore()
  return (
    <button type="button" draggable onDragStart={(e) => setDragPayload(e, payload)} onClick={() => insert(store, payload)} className={`lib-item ${className}`} aria-label={t('common.addItem', { label })} title={label}>
      {children}
    </button>
  )
}

function UploadThumb({ a, onDelete }: { a: StoredAsset; onDelete: () => void }) {
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    assetUrl('asset:' + a.id).then(setUrl, () => {})
  }, [a.id])
  return (
    <div className="group relative">
      <Draggable payload={{ kind: 'image', src: 'asset:' + a.id, width: a.width, height: a.height }} label={a.name ?? t('photos.yourPhoto')} className="aspect-square w-full overflow-hidden rounded-md bg-[var(--sand)]">
        {url && <img src={url} alt="" className="h-full w-full object-cover" draggable={false} />}
      </Draggable>
      <button onClick={onDelete} aria-label={t('photos.removeUpload')} className="absolute right-1 top-1 hidden rounded-full bg-black/60 p-1 text-white group-hover:block focus:block">
        <Icon name="close" size={12} />
      </button>
    </div>
  )
}

function LibraryThumb({ p }: { p: LibraryPhoto }) {
  const store = useStore()
  const [busy, setBusy] = useState(false)
  const add = async (at?: { x: number; y: number }) => {
    setBusy(true)
    try {
      const im = await importRemote(p.full, p.credit)
      insert(store, { kind: 'image', ...im, credit: p.credit }, at)
    } catch {
      toast(t('photos.loadFail'), 'error')
    } finally {
      setBusy(false)
    }
  }
  return (
    <button
      type="button"
      draggable
      onDragStart={(e) => setDragPayload(e, { kind: 'image', src: p.full, width: p.width, height: p.height, credit: p.credit })}
      onClick={() => add()}
      className="lib-item relative aspect-[4/5] w-full overflow-hidden rounded-md bg-[var(--sand)]"
      aria-label={t('photos.addPhoto')}
      title={p.credit}
    >
      <img src={p.thumb} alt="" loading="lazy" className="h-full w-full object-cover" draggable={false} crossOrigin="anonymous" />
      {busy && <span className="absolute inset-0 grid place-items-center bg-white/60 text-xs">{t('photos.adding')}</span>}
    </button>
  )
}

function PhotosTab() {
  const store = useStore()
  const [uploads, setUploads] = useState<StoredAsset[]>([])
  const [theme, setTheme] = useState('travel')
  const [searching, setSearching] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const refresh = () => assetsRepo.list().then((l) => setUploads(l.filter((a) => a.kind !== 'sticker')))
  useEffect(() => {
    refresh()
  }, [])
  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return
    const { images, errors } = await importFiles(files)
    errors.forEach((m) => toast(m, 'error'))
    images.forEach((im) => insert(store, { kind: 'image', ...im }))
    if (images.length) toast(images.length === 1 ? t('photos.added1') : t('photos.addedN', { n: images.length }), 'success')
    refresh()
  }
  const curated = useMemo(() => curatedPhotos(theme), [theme])
  return (
    <div>
      <Section title={t('photos.yours')}>
        <input ref={fileRef} type="file" accept="image/*" multiple className="sr-only" onChange={(e) => (onFiles(e.target.files), (e.target.value = ''))} />
        <button className="btn-primary w-full" onClick={() => fileRef.current?.click()}>
          <Icon name="upload" size={16} /> {t('photos.upload')}
        </button>
        <p className="text-[11px] leading-snug text-[var(--muted)]">{t('photos.dropHint')}</p>
        {uploads.length > 0 && (
          <div className="grid grid-cols-3 gap-1.5">
            {uploads.slice(0, 30).map((a) => (
              <UploadThumb key={a.id} a={a} onDelete={() => assetsRepo.delete(a.id).then(refresh)} />
            ))}
          </div>
        )}
      </Section>
      <Section title={t('search.title')}>
        <ImageSearch onActiveChange={setSearching} />
      </Section>
      {!searching && (
        <Section title={t('photos.curated')}>
          <div className="chips">
            {Object.entries(PHOTO_THEMES).map(([k, v]) => (
              <button key={k} className={`chip ${theme === k ? 'is-active' : ''}`} onClick={() => setTheme(k)}>
                {themeLabel(k, v.label)}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {curated.map((p) => <LibraryThumb key={p.id} p={p} />)}
          </div>
          <p className="text-[10px] text-[var(--muted)]">{t('photos.curatedNote')}</p>
        </Section>
      )}
    </div>
  )
}

function TextTab() {
  return (
    <Section title={t('text.add')}>
      <div className="space-y-2">
        {TEXT_PRESETS.map(localizedPreset).map((p) => {
          const st = p.style
          const isRansom = st.effect === 'ransom'
          return (
            <Draggable key={p.id} payload={{ kind: 'text', preset: p }} label={p.label} className="block w-full rounded-lg border border-[var(--line)] bg-white/60 px-3 py-3 text-left hover:border-[var(--ink)]">
              <span className="block text-[10px] uppercase tracking-[0.18em] text-[var(--muted)]">{p.label}</span>
              {isRansom ? (
                <span className="mt-1 flex flex-wrap gap-0.5">
                  {p.text.split('').map((c, i) =>
                    c === ' ' ? <span key={i} className="w-2" /> : (
                      <span key={i} className="px-1 text-lg" style={{ fontFamily: RANSOM_FONTS[i % RANSOM_FONTS.length], background: ['#fbf7ef', '#2b2622', '#e9b6ae', '#f2e3c7'][i % 4], color: i % 4 === 1 ? '#fbf7ef' : '#2b2622', transform: `rotate(${(i % 3) - 1 * 3}deg)` }}>{c}</span>
                    ),
                  )}
                </span>
              ) : (
                <span
                  className="mt-1 block truncate"
                  style={{
                    fontFamily: st.fontFamily,
                    fontStyle: st.fontStyle?.includes('italic') ? 'italic' : 'normal',
                    fontWeight: st.fontStyle?.includes('bold') ? 700 : 400,
                    fontSize: Math.min(30, Math.max(14, (st.fontSize ?? 40) * 0.42)),
                    letterSpacing: (st.letterSpacing ?? 0) * 0.3,
                    color: st.effect === 'outline' ? 'transparent' : st.fill ?? '#2b2622',
                    WebkitTextStroke: st.effect === 'outline' ? '1px #2b2622' : undefined,
                    background: st.effect === 'highlight' ? st.effectColor : undefined,
                  }}
                >
                  {p.text.split('\n')[0]}
                </span>
              )}
            </Draggable>
          )
        })}
      </div>
    </Section>
  )
}

function MyStickers() {
  const [mine, setMine] = useState<StoredAsset[]>([])
  const refresh = () => assetsRepo.list().then((l) => setMine(l.filter((a) => a.kind === 'sticker')))
  useEffect(() => {
    refresh()
    window.addEventListener(STICKERS_CHANGED, refresh)
    return () => window.removeEventListener(STICKERS_CHANGED, refresh)
  }, [])
  return (
    <Section title={t('sm.section')}>
      <div className="grid grid-cols-2 gap-1.5">
        <button className="btn-primary !px-2 text-[13px]" onClick={() => openStickerMaker({ mode: 'photo' })}>
          <Icon name="photo" size={15} /> {t('sm.fromPhoto')}
        </button>
        <button className="btn-soft" onClick={() => openStickerMaker({ mode: 'text' })}>
          <Icon name="text" size={15} /> {t('sm.fromText')}
        </button>
      </div>
      <p className="text-[11px] leading-snug text-[var(--muted)]">{t('sm.tabHint')}</p>
      {mine.length > 0 && (
        <>
          <span className="field-label block">{t('sm.mine')}</span>
          <div className="grid grid-cols-3 gap-2">
            {mine.slice(0, 30).map((a) => (
              <StickerThumb key={a.id} a={a} onDelete={() => assetsRepo.delete(a.id).then(refresh)} />
            ))}
          </div>
        </>
      )}
    </Section>
  )
}

function StickerThumb({ a, onDelete }: { a: StoredAsset; onDelete: () => void }) {
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    assetUrl('asset:' + a.id).then(setUrl, () => {})
  }, [a.id])
  return (
    <div className="group relative">
      <Draggable payload={{ kind: 'image', src: 'asset:' + a.id, width: a.width, height: a.height }} label={a.name ?? t('sm.assetName')} className="checker grid aspect-square w-full place-items-center rounded-lg p-1.5">
        {url && <img src={url} alt="" className="max-h-full max-w-full" draggable={false} />}
      </Draggable>
      <button onClick={onDelete} aria-label={t('sm.delete')} className="absolute right-1 top-1 hidden rounded-full bg-black/60 p-1 text-white group-hover:block focus:block">
        <Icon name="close" size={12} />
      </button>
    </div>
  )
}

function StickersTab() {
  const [cat, setCat] = useState<string>('All')
  const list = cat === 'All' ? STICKERS : STICKERS.filter((s) => s.cat === cat)
  return (
    <>
    <MyStickers />
    <Section title={t('stk.title')}>
      <div className="chips">
        {['All', ...STICKER_CATS].map((c) => (
          <button key={c} className={`chip ${cat === c ? 'is-active' : ''}`} onClick={() => setCat(c)}>
            {c === 'All' ? t('common.all') : stickerCat(c)}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2">
        {list.map((s) => (
          <Draggable key={s.id} payload={{ kind: 'sticker', id: s.id }} label={stickerName(s.id, s.name)} className="grid aspect-square place-items-center rounded-lg bg-white/50 p-2 hover:bg-white">
            <img src={stickerUrl(s.id, s.c1, s.c2)} alt="" className="max-h-full max-w-full drop-shadow-sm" draggable={false} />
          </Draggable>
        ))}
      </div>
    </Section>
    </>
  )
}

const AFFIRM_STYLES: { label: Key; style: Partial<TextElement> }[] = [
  { label: 'aff.s.serif', style: { fontFamily: 'Cormorant Garamond', fontStyle: 'italic' } },
  { label: 'aff.s.script', style: { fontFamily: 'Caveat', fontStyle: 'normal' } },
  { label: 'aff.s.label', style: { fontFamily: 'Instrument Sans', fontStyle: 'bold', uppercase: true, letterSpacing: 4, effect: 'highlight', effectColor: '#2b2622', fill: '#fbf7ef' } },
  { label: 'aff.s.editorial', style: { fontFamily: 'Bodoni Moda', fontStyle: 'italic' } },
]

function AffirmTab() {
  const [cat, setCat] = useState<Category | 'general'>('general')
  const [styleIx, setStyleIx] = useState(0)
  const style = AFFIRM_STYLES[styleIx].style
  return (
    <div>
      <Section title={t('aff.title')}>
        <div className="chips">
          <button className={`chip ${cat === 'general' ? 'is-active' : ''}`} onClick={() => setCat('general')}>{t('aff.everyday')}</button>
          {CATEGORIES.map((c) => (
            <button key={c.id} className={`chip ${cat === c.id ? 'is-active' : ''}`} onClick={() => setCat(c.id)}>
              {catLabel(c.id, c.label)}
            </button>
          ))}
        </div>
        <div className="segmented" role="radiogroup" aria-label={t('aff.style')}>
          {AFFIRM_STYLES.map((s, i) => (
            <button key={s.label} role="radio" aria-checked={styleIx === i} className={styleIx === i ? 'is-active' : ''} onClick={() => setStyleIx(i)}>
              {t(s.label)}
            </button>
          ))}
        </div>
        <div className="space-y-1.5">
          {affirmations(cat).map((a) => (
            <Draggable key={a} payload={{ kind: 'affirmation', text: style.uppercase ? a.replace(/\.$/, '') : a, style }} label={a} className="block w-full rounded-lg bg-white/60 px-3 py-2.5 text-left text-[15px] leading-snug hover:bg-white">
              <span style={{ fontFamily: style.fontFamily, fontStyle: style.fontStyle?.includes('italic') ? 'italic' : 'normal', fontSize: style.fontFamily === 'Caveat' ? 20 : 16 }}>{a}</span>
            </Draggable>
          ))}
        </div>
      </Section>
      <Section title={t('aff.quotes')}>
        <div className="space-y-1.5">
          {quotes().map((q) => (
            <Draggable key={q.text} payload={{ kind: 'affirmation', text: `“${q.text}”\n— ${q.by}`, style: { fontFamily: 'Instrument Serif', fontStyle: 'italic', lineHeight: 1.2 } }} label={q.text} className="block w-full rounded-lg bg-white/60 px-3 py-2.5 text-left hover:bg-white">
              <span className="block font-['Instrument_Serif'] text-[17px] italic leading-snug">“{q.text}”</span>
              <span className="mt-1 block text-[11px] text-[var(--muted)]">— {q.by}</span>
            </Draggable>
          ))}
        </div>
      </Section>
    </div>
  )
}

const GRADIENTS = [
  { from: '#f6e7dc', to: '#e9c9bf', angle: 90 },
  { from: '#e3e8da', to: '#f6eee4', angle: 90 },
  { from: '#f4ede2', to: '#d8c3a5', angle: 120 },
  { from: '#fde9d9', to: '#f5c7b8', angle: 45 },
  { from: '#dfe7ec', to: '#f4ede2', angle: 90 },
  { from: '#2b2622', to: '#5a4636', angle: 90 },
  { from: '#1c1a18', to: '#3a332d', angle: 135 },
  { from: '#f9e7c2', to: '#e7795e', angle: 60 },
]

function BackgroundTab() {
  const bg = useEditor((s) => s.board.background)
  const board = useEditor((s) => s.board)
  const a = useActions()
  const [adapt, setAdapt] = useState(true)
  return (
    <div>
      <Section title={t('bg.colour')}>
        <ColorField label={t('bg.paper')} value={bg.color} onChange={(c) => a.setBackground({ color: c, gradient: null })} />
        <div className="field">
          <span className="field-label">{t('bg.gradients')}</span>
          <div className="grid grid-cols-4 gap-1.5">
            {GRADIENTS.map((g, i) => (
              <button key={i} aria-label={t('bg.gradientAria')} className={`h-10 rounded-md border ${bg.gradient?.from === g.from && bg.gradient?.to === g.to ? 'border-[var(--ink)]' : 'border-[var(--line)]'}`} style={{ background: `linear-gradient(${g.angle + 90}deg, ${g.from}, ${g.to})` }} onClick={() => a.setBackground({ gradient: g })} />
            ))}
          </div>
          {bg.gradient && <Slider label={t('bg.angle')} value={bg.gradient.angle} min={0} max={360} step={1} format={(v) => `${v}°`} onChange={(v) => a.setBackground({ gradient: { ...bg.gradient!, angle: v } })} />}
        </div>
      </Section>
      <Section title={t('bg.texture')}>
        <div className="grid grid-cols-2 gap-1.5">
          {TEXTURES.map((x) => (
            <button key={x.id} className={`chip justify-center ${bg.texture === x.id ? 'is-active' : ''}`} onClick={() => a.setBackground({ texture: x.id })}>
              {textureLabel(x.id, x.label)}
            </button>
          ))}
        </div>
        {bg.texture !== 'none' && <Slider label={t('bg.textureStrength')} value={bg.textureOpacity} min={0} max={1} onChange={(v) => a.setBackground({ textureOpacity: v })} format={pct} />}
      </Section>
      <Section title={t('bg.pattern')}>
        <div className="grid grid-cols-3 gap-1.5">
          {PATTERNS.map((x) => (
            <button key={x.id} className={`chip justify-center ${bg.pattern === x.id ? 'is-active' : ''}`} onClick={() => a.setBackground({ pattern: x.id })}>
              {patternLabel(x.id, x.label)}
            </button>
          ))}
        </div>
        {bg.pattern !== 'none' && (
          <>
            <ColorField label={t('bg.patternColour')} value={bg.patternColor} onChange={(c) => a.setBackground({ patternColor: c })} />
            <Slider label={t('bg.patternScale')} value={bg.patternScale} min={0.5} max={3} onChange={(v) => a.setBackground({ patternScale: Math.round(v * 10) / 10 })} format={(v) => `${v.toFixed(1)}×`} />
          </>
        )}
      </Section>
      <Section title={t('bg.size')}>
        <div className="grid grid-cols-2 gap-1.5">
          {CANVAS_PRESETS.map((p) => (
            <button key={p.id} className={`chip justify-center ${board.width === p.width && board.height === p.height ? 'is-active' : ''}`} onClick={() => a.resizeCanvas(p.width, p.height, adapt)}>
              {presetLabel(p.id, p.label)}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-xs">
          <input type="checkbox" checked={adapt} onChange={(e) => setAdapt(e.target.checked)} className="accent-[var(--ink)]" />
          {t('bg.adapt')}
        </label>
        <p className="text-[11px] text-[var(--muted)]">{t('bg.current', { w: board.width, h: board.height })}</p>
      </Section>
      <Section title={t('bg.categories')}>
        <div className="chips">
          {CATEGORIES.map((c) => {
            const on = board.categories.includes(c.id)
            return (
              <button key={c.id} className={`chip ${on ? 'is-active' : ''}`} aria-pressed={on} onClick={() => a.setCategories(on ? board.categories.filter((x) => x !== c.id) : [...board.categories, c.id])}>
                {c.emoji} {catLabel(c.id, c.label)}
              </button>
            )
          })}
        </div>
      </Section>
    </div>
  )
}

function LayoutsTab({ onSmart }: { onSmart: () => void }) {
  const store = useStore()
  return (
    <div>
      <Section title={t('lay.smart')}>
        <p className="text-[13px] leading-snug text-[var(--muted)]">{t('lay.smartP')}</p>
        <button className="btn-primary w-full" onClick={onSmart}>
          <Icon name="sparkle" size={16} /> {t('lay.open')}
        </button>
      </Section>
      <Section title={t('lay.apply')}>
        <p className="text-[11px] text-[var(--muted)]">{t('lay.applyP')}</p>
        <div className="space-y-1.5">
          {TEMPLATES.map((tp) => (
            <button
              key={tp.id}
              className="flex w-full items-center gap-3 rounded-lg bg-white/60 px-3 py-2 text-left hover:bg-white"
              onClick={() => {
                const s = store.get()
                const built = tp.build({})
                store.actions.commit((b) => ({ ...b, background: built.background, elements: built.elements, width: built.width, height: built.height, templateId: tp.id }))
                store.set({ selected: [], panel: null })
                void s
              }}
            >
              <span className="flex shrink-0 overflow-hidden rounded-full border border-[var(--line)]">
                {tp.swatch.map((c) => (
                  <span key={c} className="h-6 w-3" style={{ background: c }} />
                ))}
              </span>
              <span className="text-sm">{tplName(tp.id, tp.name)}</span>
            </button>
          ))}
        </div>
      </Section>
    </div>
  )
}

function LayersTab() {
  const elements = useEditor((s) => s.board.elements)
  const selected = useEditor((s) => s.selected)
  const a = useActions()
  const [dragId, setDragId] = useState<string | null>(null)
  const list = elements.slice().reverse()
  const label = (e: (typeof elements)[number]) =>
    (e.name === 'Title' ? t('layers.titleName') : e.name) ?? (e.type === 'text' ? (e as TextElement).text.slice(0, 28) || t('layers.text') : e.type === 'image' ? t('layers.photo') : stickerName((e as { kind: string }).kind, STICKERS.find((s) => s.id === (e as { kind: string }).kind)?.name ?? t('layers.sticker')))
  return (
    <Section title={t('layers.title', { n: elements.length })}>
      {!list.length && <p className="text-sm text-[var(--muted)]">{t('layers.empty')}</p>}
      <ul className="space-y-1" role="listbox" aria-label={t('tab.layers')} aria-multiselectable>
        {list.map((e) => {
          const idx = elements.indexOf(e)
          const on = selected.includes(e.id)
          return (
            <li
              key={e.id}
              role="option"
              aria-selected={on}
              draggable
              onDragStart={(ev) => {
                setDragId(e.id)
                ev.dataTransfer.effectAllowed = 'move'
              }}
              onDragOver={(ev) => ev.preventDefault()}
              onDrop={(ev) => {
                ev.preventDefault()
                if (dragId && dragId !== e.id) a.moveLayer(dragId, idx)
                setDragId(null)
              }}
              className={`group flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm ${on ? 'bg-[var(--ink)] text-[var(--ivory)]' : 'bg-white/50 hover:bg-white'} ${e.hidden ? 'opacity-50' : ''}`}
              onClick={(ev) => a.select(ev.shiftKey || ev.metaKey ? (on ? selected.filter((i) => i !== e.id) : [...selected, e.id]) : [e.id])}
            >
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded bg-black/5">
                <Icon name={e.type === 'image' ? 'photo' : e.type === 'text' ? 'text' : 'sticker'} size={14} />
              </span>
              <span className="min-w-0 flex-1 truncate">{label(e)}</span>
              <button className="opacity-60 hover:opacity-100" aria-label={e.hidden ? t('layers.show') : t('layers.hide')} onClick={(ev) => (ev.stopPropagation(), a.update([e.id], { hidden: !e.hidden }))}>
                <Icon name={e.hidden ? 'eyeOff' : 'eye'} size={15} />
              </button>
              <button className="opacity-60 hover:opacity-100" aria-label={e.locked ? t('layers.unlock') : t('layers.lock')} onClick={(ev) => (ev.stopPropagation(), a.update([e.id], { locked: !e.locked }))}>
                <Icon name={e.locked ? 'lock' : 'unlock'} size={15} />
              </button>
            </li>
          )
        })}
      </ul>
      <p className="text-[11px] text-[var(--muted)]">{t('layers.hint')}</p>
    </Section>
  )
}

export function PanelContent({ tab, onSmart }: { tab: TabId; onSmart: () => void }) {
  useLang()
  switch (tab) {
    case 'photos': return <PhotosTab />
    case 'text': return <TextTab />
    case 'stickers': return <StickersTab />
    case 'affirm': return <AffirmTab />
    case 'background': return <BackgroundTab />
    case 'layouts': return <LayoutsTab onSmart={onSmart} />
    case 'layers': return <LayersTab />
  }
}

export { SWATCHES }
