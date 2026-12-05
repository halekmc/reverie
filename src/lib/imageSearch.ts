// Client for the server-side image search (/api/images/*, see server/imageSearch.mjs).
// API keys stay on the server. If the API isn't reachable (e.g. a static-only deploy),
// we fall back to calling Openverse directly from the browser, which needs no key.
import { searchOpenverse } from './photos'

export type ProviderId = 'openverse' | 'wikimedia'
export type Orientation = '' | 'portrait' | 'landscape' | 'square'

export interface SearchImage {
  id: string
  provider: ProviderId
  title: string
  thumb: string
  /** same-origin proxied full-size URL (or a CORS-enabled URL in fallback mode) */
  full: string
  width: number
  height: number
  author: string
  authorUrl: string
  sourceUrl: string
  /** 'cc-by', 'cc-by-sa', 'cc', 'cc0', 'pd' */
  license: string
  licenseLabel: string
  licenseUrl: string
  via?: string
}

export interface SearchSource { id: ProviderId; name: string; ok: boolean; status: number; count: number }
export interface SearchPage { items: SearchImage[]; hasMore: boolean; sources: SearchSource[]; fallback?: boolean; error?: 'offline' | 'rate' | 'generic' }
export interface ProviderInfo { id: ProviderId; name: string; enabled: boolean }

export const PROVIDER_NAMES: Record<ProviderId, string> = { openverse: 'Openverse', wikimedia: 'Wikimedia Commons' }

let providersPromise: Promise<ProviderInfo[] | null> | null = null
export function getProviders() {
  providersPromise ??= fetch('/api/images/providers')
    .then((r) => (r.ok && r.headers.get('content-type')?.includes('json') ? r.json() : null))
    .then((d: { providers: ProviderInfo[] } | null) => d?.providers ?? null)
    .catch(() => null)
  return providersPromise
}

export async function searchImages(opts: { q: string; page: number; provider: ProviderId | 'all'; orientation: Orientation; lang: string; signal?: AbortSignal }): Promise<SearchPage> {
  const providers = await getProviders()
  if (!providers) return fallbackSearch(opts.q, opts.page, opts.signal)
  const p = new URLSearchParams({ q: opts.q, page: String(opts.page), provider: opts.provider, lang: opts.lang })
  if (opts.orientation) p.set('orientation', opts.orientation)
  try {
    const res = await fetch(`/api/images/search?${p}`, { signal: opts.signal })
    if (res.status === 429) return { items: [], hasMore: false, sources: [], error: 'rate' }
    if (!res.ok) return { items: [], hasMore: false, sources: [], error: 'generic' }
    const data = (await res.json()) as SearchPage
    if (!data.items.length && data.sources.length && data.sources.every((s) => !s.ok)) {
      return { ...data, error: data.sources.some((s) => s.status === 429) ? 'rate' : 'generic' }
    }
    return data
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e
    return { items: [], hasMore: false, sources: [], error: navigator.onLine ? 'generic' : 'offline' }
  }
}

async function fallbackSearch(q: string, page: number, signal?: AbortSignal): Promise<SearchPage> {
  const r = await searchOpenverse(q, page, signal)
  return {
    fallback: true,
    hasMore: r.items.length >= 20,
    sources: [{ id: 'openverse', name: 'Openverse', ok: !r.error, status: 200, count: r.items.length }],
    error: r.error ? (navigator.onLine ? 'generic' : 'offline') : undefined,
    items: r.items.map((i) => ({
      id: i.id,
      provider: 'openverse',
      title: '',
      thumb: i.thumb,
      full: i.full,
      width: i.width,
      height: i.height,
      author: '',
      authorUrl: '',
      sourceUrl: '',
      license: i.license ? `cc-${i.license}` : 'cc',
      licenseLabel: i.license ? `CC ${i.license.toUpperCase()}` : '',
      licenseUrl: '',
    })),
  }
}

/** Attribution line saved with the photo on the board. */
export function creditFor(img: SearchImage, licenseText: string) {
  const parts = [img.title && `“${img.title.slice(0, 80)}”`, img.author && img.author.slice(0, 80), licenseText, PROVIDER_NAMES[img.provider]].filter(Boolean)
  return parts.join(' · ')
}
