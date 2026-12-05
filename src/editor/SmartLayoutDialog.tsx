import { useEffect, useMemo, useRef, useState } from 'react'
import { Icon, Modal } from '../components/ui'
import { LAYOUT_STYLES, smartLayout, type LayoutPhoto, type LayoutStyle } from '../lib/smartLayout'
import { assetUrl, importFiles } from '../lib/assets'
import { assetsRepo } from '../lib/db'
import { useEditor, useStore } from './store'
import { StaticBoard } from '../render/BoardRenderer'
import { randomSeed } from '../lib/util'
import { toast } from '../components/Toast'
import { curatedPhotos } from '../lib/photos'
import { t, useLang } from '../i18n'
import { layoutHint, layoutLabel } from '../i18n/labels'

function Thumb({ src, on, onClick }: { src: string; on: boolean; onClick: () => void }) {
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    assetUrl(src).then(setUrl, () => {})
  }, [src])
  return (
    <button onClick={onClick} aria-pressed={on} className={`relative aspect-square overflow-hidden rounded-md ring-2 ${on ? 'ring-[var(--ink)]' : 'ring-transparent opacity-60'}`}>
      {url && <img src={url} alt="" className="h-full w-full object-cover" crossOrigin={src.startsWith('http') ? 'anonymous' : undefined} />}
      {on && <span className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-[var(--ink)] text-white"><Icon name="check" size={12} /></span>}
    </button>
  )
}

export default function SmartLayoutDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const lang = useLang()
  const store = useStore()
  const board = useEditor((s) => s.board)
  const [pool, setPool] = useState<LayoutPhoto[]>([])
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [style, setStyle] = useState<LayoutStyle>('scrapbook')
  const [seed, setSeed] = useState(randomSeed)
  const [keep, setKeep] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const [pw, setPw] = useState(360)
  const boxRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    ;(async () => {
      const onBoard = board.elements.filter((e) => e.type === 'image').map((e) => e as { src: string; width: number; height: number })
      const assets = await assetsRepo.list()
      const list: LayoutPhoto[] = []
      const seen = new Set<string>()
      for (const e of onBoard) if (!seen.has(e.src)) (seen.add(e.src), list.push({ src: e.src, width: e.width, height: e.height }))
      for (const a of assets.slice(0, 24)) if (!seen.has('asset:' + a.id)) (seen.add('asset:' + a.id), list.push({ src: 'asset:' + a.id, width: a.width, height: a.height }))
      setPool(list)
      setPicked(new Set(list.slice(0, 8).map((p) => p.src)))
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  useEffect(() => {
    if (!open) return
    const el = boxRef.current
    if (!el) return
    const ro = new ResizeObserver(() => setPw(Math.min(el.clientWidth - 24, (el.clientHeight - 24) * (board.width / board.height))))
    ro.observe(el)
    return () => ro.disconnect()
  }, [open, board.width, board.height])

  const photos = pool.filter((p) => picked.has(p.src))
  const keepEls = useMemo(() => (keep ? board.elements.filter((e) => e.type !== 'image') : []), [keep, board.elements])
  const title = (board.elements.find((e) => e.name === 'Title' && e.type === 'text') as { text?: string } | undefined)?.text
  const generated = useMemo(() => smartLayout(style, photos, board.width, board.height, seed, keep ? undefined : title ?? t('sl.defaultTitle')),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [style, photos, board.width, board.height, seed, keep, title, lang],
  )
  const preview = useMemo(() => ({ ...board, elements: [...generated, ...keepEls] }), [board, generated, keepEls])

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return
    const { images, errors } = await importFiles(files)
    errors.forEach((m) => toast(m, 'error'))
    setPool((p) => [...images, ...p])
    setPicked((s) => new Set([...images.map((i) => i.src), ...s]))
  }
  const useSamples = () => {
    const s = curatedPhotos('travel').slice(0, 4).concat(curatedPhotos('home').slice(0, 3))
    const list = s.map((p) => ({ src: p.full, width: p.width, height: p.height }))
    setPool((p) => [...list, ...p])
    setPicked(new Set(list.map((p) => p.src)))
  }

  const apply = () => {
    store.actions.replaceElements(preview.elements)
    toast(t('sl.applied'), 'success')
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} label={t('sl.title')} wide>
      <div className="flex max-h-[94dvh] flex-col overflow-y-auto md:grid md:h-[min(780px,90dvh)] md:grid-cols-[340px_1fr] md:overflow-hidden">
        <div className="shrink-0 space-y-5 border-b border-[var(--line)] p-5 md:overflow-y-auto md:border-b-0 md:border-r">
          <div>
            <h2 className="font-display text-2xl">{t('sl.title')}</h2>
            <p className="text-xs text-[var(--muted)]">{t('sl.sub')}</p>
          </div>
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="field-label">{t('sl.choose', { n: photos.length })}</span>
              <button className="text-xs underline" onClick={() => fileRef.current?.click()}>{t('common.upload')}</button>
            </div>
            <input ref={fileRef} type="file" accept="image/*" multiple className="sr-only" onChange={(e) => (onFiles(e.target.files), (e.target.value = ''))} />
            {pool.length ? (
              <div className="grid grid-cols-5 gap-1.5">
                {pool.map((p) => (
                  <Thumb key={p.src} src={p.src} on={picked.has(p.src)} onClick={() => setPicked((s) => { const n = new Set(s); if (n.has(p.src)) n.delete(p.src); else n.add(p.src); return n })} />
                ))}
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-[var(--line)] p-4 text-center text-sm">
                <p className="mb-3 text-[var(--muted)]">{t('sl.empty')}</p>
                <div className="flex justify-center gap-2">
                  <button className="btn-primary" onClick={() => fileRef.current?.click()}><Icon name="upload" size={15} /> {t('common.upload')}</button>
                  <button className="btn-soft" onClick={useSamples}>{t('sl.samples')}</button>
                </div>
              </div>
            )}
          </div>
          <div>
            <span className="field-label mb-2 block">{t('sl.style')}</span>
            <div className="space-y-1.5">
              {LAYOUT_STYLES.map((s) => (
                <button key={s.id} onClick={() => setStyle(s.id)} className={`w-full rounded-lg border px-3 py-2 text-left ${style === s.id ? 'border-[var(--ink)] bg-white' : 'border-[var(--line)] bg-white/40 hover:bg-white'}`}>
                  <span className="block text-sm">{layoutLabel(s.id, s.label)}</span>
                  <span className="block text-[11px] text-[var(--muted)]">{layoutHint(s.id, s.hint)}</span>
                </button>
              ))}
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} className="accent-[var(--ink)]" />
            {t('sl.keep')}
          </label>
        </div>
        <div className="flex min-h-[60dvh] shrink-0 flex-col bg-[var(--sand)] md:min-h-0 md:shrink">
          <div ref={boxRef} className="flex flex-1 items-center justify-center p-3">
            {photos.length ? (
              <div className="shadow-[0_20px_50px_-20px_rgba(43,32,21,.45)]">
                <StaticBoard board={preview} width={Math.max(120, pw)} />
              </div>
            ) : (
              <p className="text-sm text-[var(--muted)]">{t('sl.placeholder')}</p>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--line)] bg-[var(--ivory)] p-3">
            <button className="btn-soft" disabled={!photos.length} onClick={() => setSeed(randomSeed())}>
              <Icon name="shuffle" size={15} /> {t('sl.shuffle')}
            </button>
            <button className="btn-primary" disabled={!photos.length} onClick={apply}>
              {t('sl.use')} <Icon name="arrowRight" size={15} />
            </button>
          </div>
        </div>
      </div>
    </Modal>
  )
}
