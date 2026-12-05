import { useCallback, useEffect, useRef, useState } from 'react'
import { Icon, Modal } from '../components/ui'
import { toast } from '../components/Toast'
import { locale, t, useLang, type Key } from '../i18n'
import { creditFor, getProviders, PROVIDER_NAMES, searchImages, type Orientation, type ProviderId, type ProviderInfo, type SearchImage, type SearchSource } from '../lib/imageSearch'
import { insertRemoteImage, setDragPayload, type InsertPayload } from './insert'
import { useStore } from './store'

const ORIENTATIONS: { value: Orientation; key: Key }[] = [
  { value: '', key: 'search.o.any' },
  { value: 'portrait', key: 'search.o.portrait' },
  { value: 'landscape', key: 'search.o.landscape' },
  { value: 'square', key: 'search.o.square' },
]

function licenseText(img: SearchImage) {
  switch (img.license) {
    case 'pd': return t('lic.pd')
    case 'cc0': return t('lic.cc0')
    default: return img.licenseLabel || 'Creative Commons'
  }
}

const payloadFor = (img: SearchImage): Extract<InsertPayload, { kind: 'image' }> => ({
  kind: 'image',
  src: img.full,
  width: img.width,
  height: img.height,
  credit: creditFor(img, licenseText(img)),
  sourceUrl: img.sourceUrl || undefined,
})

function useAddImage() {
  const store = useStore()
  const [busy, setBusy] = useState<string | null>(null)
  const add = useCallback(
    async (img: SearchImage) => {
      setBusy(img.id)
      try {
        await insertRemoteImage(store, payloadFor(img))
        toast(t('search.added'), 'success')
        return true
      } catch {
        toast(t('photos.loadFail'), 'error')
        return false
      } finally {
        setBusy(null)
      }
    },
    [store],
  )
  return { add, busy }
}

/** Google-Images-style search over official, licence-aware image APIs. */
export default function ImageSearch({ onActiveChange }: { onActiveChange: (active: boolean) => void }) {
  const lang = useLang()
  const [q, setQ] = useState('')
  const [query, setQuery] = useState('')
  const [provider, setProvider] = useState<ProviderId | 'all'>('all')
  const [orientation, setOrientation] = useState<Orientation>('')
  const [items, setItems] = useState<SearchImage[]>([])
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<'offline' | 'rate' | 'generic' | undefined>()
  const [sources, setSources] = useState<SearchSource[]>([])
  const [fallback, setFallback] = useState(false)
  const [providers, setProviders] = useState<ProviderInfo[] | null>(null)
  const [preview, setPreview] = useState<number | null>(null)
  const { add, busy } = useAddImage()
  const abortRef = useRef<AbortController | null>(null)
  const sentinel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    getProviders().then(setProviders)
  }, [])

  const run = useCallback(
    async (text: string, pg: number, prov: ProviderId | 'all', ori: Orientation) => {
      abortRef.current?.abort()
      const ac = new AbortController()
      abortRef.current = ac
      setLoading(true)
      if (pg === 1) setError(undefined)
      try {
        const r = await searchImages({ q: text, page: pg, provider: prov, orientation: ori, lang, signal: ac.signal })
        setItems((prev) => {
          if (pg === 1) return r.items
          const seen = new Set(prev.map((i) => i.id))
          return [...prev, ...r.items.filter((i) => !seen.has(i.id))]
        })
        setHasMore(r.hasMore && r.items.length > 0)
        setSources(r.sources)
        setFallback(!!r.fallback)
        setError(r.error)
        setPage(pg)
      } catch {
        /* aborted by a newer search */
      } finally {
        if (abortRef.current === ac) setLoading(false)
      }
    },
    [lang],
  )

  const submit = (text = q) => {
    const v = text.trim()
    if (!v) return
    setQ(v)
    setQuery(v)
    onActiveChange(true)
    run(v, 1, provider, orientation)
  }
  const clear = () => {
    abortRef.current?.abort()
    setQ('')
    setQuery('')
    setItems([])
    setSources([])
    setError(undefined)
    setLoading(false)
    onActiveChange(false)
  }
  const refilter = (prov: ProviderId | 'all', ori: Orientation) => {
    setProvider(prov)
    setOrientation(ori)
    if (query) run(query, 1, prov, ori)
  }

  // infinite scroll inside the panel
  useEffect(() => {
    const el = sentinel.current
    if (!el || !hasMore) return
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !loading) run(query, page + 1, provider, orientation)
    }, { rootMargin: '400px' })
    io.observe(el)
    return () => io.disconnect()
  }, [hasMore, loading, page, query, provider, orientation, run])

  const enabled = providers?.filter((p) => p.enabled) ?? []
  const failed = sources.filter((s) => !s.ok)
  const usedNames = new Intl.ListFormat(locale(), { type: 'conjunction' }).format(sources.length ? sources.filter((s) => s.ok).map((s) => s.name) : enabled.map((p) => p.name))
  const active = !!query

  return (
    <div className="space-y-3">
      <form
        role="search"
        className="img-search"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <Icon name="search" size={16} className="pointer-events-none text-[var(--muted)]" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t('search.placeholder')}
          aria-label={t('search.title')}
          enterKeyHint="search"
          className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[var(--muted)]"
        />
        {q && (
          <button type="button" className="grid h-6 w-6 place-items-center rounded-full text-[var(--muted)] hover:bg-black/5 hover:text-[var(--ink)]" onClick={clear} aria-label={t('search.clear')} title={t('search.clear')}>
            <Icon name="close" size={13} />
          </button>
        )}
        <button type="submit" className="img-search-go" aria-label={t('search.submit')} title={t('search.submit')}>
          <Icon name="arrowRight" size={15} />
        </button>
      </form>

      {!active && (
        <div className="flex flex-wrap items-center gap-1">
          <span className="mr-1 text-[11px] text-[var(--muted)]">{t('search.try')}:</span>
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const s = t(`search.s.${i}` as Key)
            return (
              <button key={i} type="button" className="chip" onClick={() => submit(s)}>
                {s}
              </button>
            )
          })}
        </div>
      )}

      {active && (
        <>
          <div className="flex flex-wrap items-center gap-1.5">
            {enabled.length > 1 && (
              <select className="input h-8 w-auto flex-1 py-0 text-xs" value={provider} onChange={(e) => refilter(e.target.value as ProviderId | 'all', orientation)} aria-label={t('search.sourceFilter')}>
                <option value="all">{t('search.allSources')}</option>
                {enabled.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            )}
            <select className="input h-8 w-auto flex-1 py-0 text-xs" value={orientation} onChange={(e) => refilter(provider, e.target.value as Orientation)} aria-label={t('search.orientation')}>
              {ORIENTATIONS.map((o) => (
                <option key={o.value} value={o.value}>{t(o.key)}</option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px] text-[var(--muted)]" aria-live="polite">
            <span className="min-w-0 [overflow-wrap:anywhere]">{loading && page === 1 ? t('search.searching') : items.length ? t('search.results', { n: items.length + (hasMore ? '+' : ''), q: query }) : ''}</span>
            <button className="shrink-0 underline" onClick={clear}>{t('search.back')}</button>
          </div>

          {error && <p className="rounded-md bg-[var(--blush)] p-2 text-xs">{t(`search.err.${error}` as Key)}</p>}
          {!error && failed.length > 0 && <p className="rounded-md bg-[var(--sand)] p-2 text-[11px]">{t('search.err.partial', { list: new Intl.ListFormat(locale(), { type: 'conjunction' }).format(failed.map((f) => f.name)) })}</p>}
          {fallback && <p className="rounded-md bg-[var(--sand)] p-2 text-[11px]">{t('search.err.noServer')}</p>}
          {!loading && !error && !items.length && <p className="py-6 text-center text-sm text-[var(--muted)]">{t('search.none', { q: query })}</p>}

          {loading && page === 1 && !items.length ? (
            <div className="grid grid-cols-2 gap-1.5" aria-hidden>
              {Array.from({ length: 8 }, (_, i) => <div key={i} className="shimmer rounded-md" style={{ aspectRatio: i % 3 ? '4/5' : '1' }} />)}
            </div>
          ) : (
            <div className="columns-2 gap-1.5 [column-fill:_balance]">
              {items.map((img, i) => (
                <ResultThumb key={img.id} img={img} busy={busy === img.id} onAdd={() => add(img)} onPreview={() => setPreview(i)} />
              ))}
            </div>
          )}
          {hasMore && (
            <div ref={sentinel} className="pt-1">
              <button className="btn-soft w-full" disabled={loading} onClick={() => run(query, page + 1, provider, orientation)}>
                {loading ? t('search.loadingMore') : t('search.more')}
              </button>
            </div>
          )}
          {items.length > 0 && <p className="text-[10px] leading-snug text-[var(--muted)]">{t('search.hint')}</p>}
        </>
      )}

      <p className="text-[10px] leading-snug text-[var(--muted)]">
        {t('search.footer', { providers: usedNames || 'Openverse' })}
      </p>

      <PreviewDialog
        items={items}
        index={preview}
        onIndex={setPreview}
        onClose={() => setPreview(null)}
        onAdd={async (img) => {
          if (await add(img)) setPreview(null)
        }}
        busyId={busy}
      />
    </div>
  )
}

function ResultThumb({ img, busy, onAdd, onPreview }: { img: SearchImage; busy: boolean; onAdd: () => void; onPreview: () => void }) {
  const [loaded, setLoaded] = useState(false)
  const [broken, setBroken] = useState(false)
  if (broken) return null
  const title = img.title || t('search.untitled')
  return (
    <div className="group relative mb-1.5 break-inside-avoid overflow-hidden rounded-md bg-[var(--sand)]" style={{ aspectRatio: `${img.width} / ${img.height}` }}>
      <button
        type="button"
        draggable
        onDragStart={(e) => setDragPayload(e, payloadFor(img))}
        onClick={onAdd}
        className="lib-item block h-full w-full"
        aria-label={t('search.addAria', { title })}
        title={`${title}${img.author ? ` — ${img.author}` : ''}`}
      >
        <img
          src={img.thumb}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          draggable={false}
          onLoad={() => setLoaded(true)}
          onError={() => setBroken(true)}
          className={`h-full w-full object-cover transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'}`}
        />
      </button>
      <span className="pointer-events-none absolute bottom-1 left-1 max-w-[calc(100%-8px)] truncate rounded-full bg-black/55 px-1.5 py-0.5 text-[9px] text-white opacity-0 transition group-hover:opacity-100">
        {PROVIDER_NAMES[img.provider]}
      </span>
      <button
        type="button"
        onClick={onPreview}
        className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-white/90 text-[var(--ink)] opacity-0 shadow transition hover:bg-white focus:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100"
        aria-label={t('search.preview', { title })}
        title={t('search.preview', { title })}
      >
        <Icon name="fit" size={12} />
      </button>
      {busy && <span className="absolute inset-0 grid place-items-center bg-white/70 text-xs">{t('search.adding')}</span>}
    </div>
  )
}

function PreviewDialog({ items, index, onIndex, onClose, onAdd, busyId }: { items: SearchImage[]; index: number | null; onIndex: (i: number) => void; onClose: () => void; onAdd: (img: SearchImage) => void; busyId: string | null }) {
  const img = index != null ? items[index] : undefined
  const [fullLoaded, setFullLoaded] = useState<string | null>(null)
  useEffect(() => {
    if (index == null) return
    const k = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' && index < items.length - 1) onIndex(index + 1)
      if (e.key === 'ArrowLeft' && index > 0) onIndex(index - 1)
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [index, items.length, onIndex])
  if (!img || index == null) return null
  const title = img.title || t('search.untitled')
  const provider = PROVIDER_NAMES[img.provider]
  const lic = licenseText(img)
  return (
    <Modal open onClose={onClose} label={t('search.preview', { title })} wide>
      <div className="flex max-h-[94dvh] flex-col overflow-y-auto md:grid md:h-[min(720px,88dvh)] md:grid-cols-[1fr_320px] md:overflow-hidden">
        <div className="relative flex min-h-[44dvh] items-center justify-center bg-[#1c1a18] p-4 md:min-h-0">
          <img src={img.thumb} alt="" referrerPolicy="no-referrer" className={`absolute max-h-[calc(100%-32px)] max-w-[calc(100%-32px)] object-contain blur-[2px] ${fullLoaded === img.id ? 'opacity-0' : 'opacity-100'}`} />
          <img key={img.id} src={img.full} alt={title} onLoad={() => setFullLoaded(img.id)} className={`relative max-h-full max-w-full object-contain transition-opacity duration-300 ${fullLoaded === img.id ? 'opacity-100' : 'opacity-0'}`} />
          <button className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-[var(--ink)] disabled:opacity-30" disabled={index === 0} onClick={() => onIndex(index - 1)} aria-label={t('search.prev')}>
            <Icon name="back" />
          </button>
          <button className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 rotate-180 place-items-center rounded-full bg-white/85 text-[var(--ink)] disabled:opacity-30" disabled={index === items.length - 1} onClick={() => onIndex(index + 1)} aria-label={t('search.next')}>
            <Icon name="back" />
          </button>
        </div>
        <aside className="space-y-4 p-6 md:overflow-y-auto">
          <h2 className="pr-8 font-display text-2xl leading-tight [overflow-wrap:anywhere]">{title.length > 140 ? title.slice(0, 140) + '…' : title}</h2>
          <button className="btn-primary w-full py-3" onClick={() => onAdd(img)} disabled={busyId === img.id}>
            <Icon name="plus" size={16} /> {busyId === img.id ? t('search.adding') : t('search.add')}
          </button>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            <dt className="text-[var(--muted)]">{t('search.author')}</dt>
            <dd className="min-w-0 [overflow-wrap:anywhere]">
              {img.author ? (img.authorUrl ? <a className="underline" href={img.authorUrl} target="_blank" rel="noreferrer noopener">{img.author}</a> : img.author) : t('search.unknownAuthor')}
            </dd>
            <dt className="text-[var(--muted)]">{t('search.source')}</dt>
            <dd>{img.sourceUrl ? <a className="underline" href={img.sourceUrl} target="_blank" rel="noreferrer noopener">{t('search.viewSource', { provider: img.via && img.provider === 'openverse' ? `${img.via[0].toUpperCase()}${img.via.slice(1)} (Openverse)` : provider })}</a> : provider}</dd>
            <dt className="text-[var(--muted)]">{t('search.license')}</dt>
            <dd>{img.licenseUrl ? <a className="underline" href={img.licenseUrl} target="_blank" rel="noreferrer noopener">{lic}</a> : lic}</dd>
            <dt className="text-[var(--muted)]">{t('search.size')}</dt>
            <dd className="tabular-nums">{img.width} × {img.height}px</dd>
          </dl>
          <p className="text-[11px] leading-snug text-[var(--muted)]">
            {t('search.licenseNote')} {img.license.startsWith('cc-') || img.license === 'cc' ? t('search.cc') : ''}
          </p>
        </aside>
      </div>
    </Modal>
  )
}
