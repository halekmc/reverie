// Server-side image search.
//
// Why this exists: Google's Custom Search JSON API (the only official Google
// Images API) is closed to new customers and is discontinued on 1 Jan 2027, and
// Bing Image Search was retired in Aug 2025. Scraping either is not allowed.
// So we aggregate official, licence-aware image APIs instead:
//
//   • Openverse          – CC / public-domain images, no key needed
//   • Wikimedia Commons  – free-licence media, no key needed
//
// Neither needs an API key or an account. Full-size images are streamed through
// /api/images/file (host allow-list), so the editor can copy them into local
// storage and export without CORS issues.

import { translateTr } from './trGlossary.mjs'

const UA = 'ReverieVisionBoard/1.0 (vision board web app; image search proxy)'
const PER_PAGE = 20
const TTL = 24 * 60 * 60 * 1000 // cache API responses for 24h
// Vercel functions can return at most 4.5 MB, so stay under that there.
const MAX_IMAGE_BYTES = process.env.VERCEL ? 4.3 * 1024 * 1024 : 20 * 1024 * 1024

const PROVIDERS = {
  openverse: { name: 'Openverse' },
  wikimedia: { name: 'Wikimedia Commons' },
}

// Hosts the image proxy may fetch from (prevents the proxy being used for anything else).
const ALLOWED_HOSTS = ['api.openverse.org', 'upload.wikimedia.org', 'thumb.wikimedia.org']

export function createImageApi() {
  const cache = new Map()
  const enabled = () => Object.keys(PROVIDERS)

  async function cached(key, fn) {
    const hit = cache.get(key)
    if (hit && hit.exp > Date.now()) return hit.value
    const value = await fn()
    cache.set(key, { value, exp: Date.now() + TTL })
    if (cache.size > 500) cache.delete(cache.keys().next().value)
    return value
  }

  async function getJson(url, headers = {}) {
    const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json', ...headers }, signal: AbortSignal.timeout(9000) })
    if (!res.ok) {
      const err = new Error(`HTTP ${res.status}`)
      err.status = res.status
      throw err
    }
    return res.json()
  }

  const proxied = (url) => `/api/images/file?u=${encodeURIComponent(url)}`
  const cleanUrl = (u) => (u ?? '').replace(/\?utm_[^#]*$/, '')
  const stripHtml = (s) => (s ?? '').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim()

  // ---------------- providers ----------------
  const search = {
    async openverse({ q, page, orientation }) {
      const ar = { portrait: 'tall', landscape: 'wide', square: 'square' }[orientation] ?? 'tall,square,wide'
      const base = 'https://api.openverse.org/v1'
      const d = await getJson(`${base}/images/?q=${encodeURIComponent(q)}&page=${page}&page_size=${PER_PAGE}&license_type=modification&mature=false&aspect_ratio=${ar}`)
      return {
        hasMore: page < (d.page_count ?? 1),
        items: (d.results ?? []).map((r) => ({
          id: `openverse-${r.id}`,
          provider: 'openverse',
          title: r.title || '',
          thumb: `${base}/images/${r.id}/thumb/`,
          full: proxied(`${base}/images/${r.id}/thumb/?full_size=true&compressed=true`),
          width: r.width || 1000,
          height: r.height || 1000,
          author: r.creator || '',
          authorUrl: r.creator_url || '',
          sourceUrl: r.foreign_landing_url || '',
          license: r.license === 'cc0' ? 'cc0' : r.license === 'pdm' ? 'pd' : `cc-${r.license}`,
          licenseLabel: r.license === 'cc0' || r.license === 'pdm' ? '' : `CC ${String(r.license).toUpperCase()} ${r.license_version ?? ''}`.trim(),
          licenseUrl: r.license_url || '',
          via: r.source ? String(r.source) : '',
        })),
      }
    },

    async wikimedia({ q, page, orientation }) {
      const offset = (page - 1) * PER_PAGE
      const url =
        'https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&generator=search&gsrnamespace=6' +
        `&gsrsearch=${encodeURIComponent(`${q} filetype:bitmap`)}&gsrlimit=${PER_PAGE}&gsroffset=${offset}` +
        '&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=500&iiextmetadatafilter=LicenseShortName|LicenseUrl|Artist|ObjectName|ImageDescription'
      const d = await getJson(url)
      const pages = (d.query?.pages ?? []).sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
      let items = pages
        .map((p) => {
          const ii = p.imageinfo?.[0]
          if (!ii || !/^image\/(jpeg|png|webp)$/.test(ii.mime)) return null
          const m = ii.extmetadata ?? {}
          const lic = stripHtml(m.LicenseShortName?.value)
          const isPd = /public domain|pd|cc0/i.test(lic)
          const full = cleanUrl(ii.width > 1280 && ii.thumburl ? ii.thumburl.replace(/\/\d+px-/, '/1280px-') : ii.url)
          return {
            id: `wikimedia-${p.pageid}`,
            provider: 'wikimedia',
            title: stripHtml(m.ObjectName?.value).split(/\s*(?:title|label) QS:/)[0] || p.title.replace(/^File:/, '').replace(/\.[a-z]+$/i, ''),
            thumb: cleanUrl(ii.thumburl || ii.url),
            full: proxied(full),
            width: ii.width,
            height: ii.height,
            author: stripHtml(m.Artist?.value).slice(0, 120),
            authorUrl: '',
            sourceUrl: ii.descriptionurl || '',
            license: /cc0/i.test(lic) ? 'cc0' : isPd ? 'pd' : 'cc',
            licenseLabel: isPd ? '' : lic,
            licenseUrl: m.LicenseUrl?.value || '',
            via: '',
          }
        })
        .filter(Boolean)
      if (orientation) items = items.filter((i) => matchOrientation(i.width, i.height, orientation))
      return { hasMore: !!d.continue, items }
    },
  }

  function matchOrientation(w, h, o) {
    const r = w / h
    if (o === 'square') return r > 0.85 && r < 1.18
    if (o === 'portrait') return r <= 0.95
    if (o === 'landscape') return r >= 1.05
    return true
  }

  async function runSearch({ q, page = 1, provider = 'all', orientation = '', lang = 'en' }) {
    const ids = provider === 'all' ? enabled() : enabled().filter((p) => p === provider)
    if (!ids.length) {
      const e = new Error('Unknown or unconfigured provider')
      e.status = 400
      throw e
    }
    const settled = await Promise.all(
      ids.map(async (id) => {
        try {
          const run = (query) => cached(JSON.stringify([id, query.toLowerCase(), page, orientation, lang]), () => search[id]({ q: query, page, orientation, lang }))
          let r = await run(q)
          // Openverse & Commons are tagged mostly in English: retry thin Turkish searches with a glossary translation.
          const en = lang === 'tr' && (id === 'openverse' || id === 'wikimedia') && r.items.length < 10 ? translateTr(q) : null
          if (en && en !== q.toLowerCase()) {
            const alt = await run(en)
            if (alt.items.length > r.items.length) r = alt
          }
          return { id, ok: true, ...r }
        } catch (e) {
          return { id, ok: false, status: e.status ?? 0, items: [], hasMore: false }
        }
      }),
    )
    // interleave so every source is visible near the top, like one combined result set
    const items = []
    const seen = new Set()
    const max = Math.max(0, ...settled.map((s) => s.items.length))
    for (let i = 0; i < max; i++) for (const s of settled) {
      const it = s.items[i]
      if (it && it.thumb && !seen.has(it.id)) (seen.add(it.id), items.push(it))
    }
    return {
      query: q,
      page,
      items,
      hasMore: settled.some((s) => s.hasMore),
      sources: settled.map((s) => ({ id: s.id, name: PROVIDERS[s.id].name, ok: s.ok, status: s.status ?? 200, count: s.items.length })),
    }
  }

  async function streamImage(rawUrl, res) {
    let url
    try {
      url = new URL(rawUrl)
    } catch {
      return send(res, 400, { error: 'bad url' })
    }
    for (let hop = 0; hop < 4; hop++) {
      if (url.protocol !== 'https:' || !ALLOWED_HOSTS.includes(url.hostname)) return send(res, 403, { error: 'host not allowed' })
      const up = await fetch(url, { redirect: 'manual', headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(20000) })
      if (up.status >= 300 && up.status < 400 && up.headers.get('location')) {
        url = new URL(up.headers.get('location'), url)
        continue
      }
      const type = up.headers.get('content-type') ?? ''
      if (!up.ok || !type.startsWith('image/')) return send(res, 502, { error: `upstream ${up.status}` })
      const len = Number(up.headers.get('content-length') ?? 0)
      if (len > MAX_IMAGE_BYTES) return send(res, 413, { error: 'image too large' })
      const buf = Buffer.from(await up.arrayBuffer())
      if (buf.length > MAX_IMAGE_BYTES) return send(res, 413, { error: 'image too large' })
      res.writeHead(200, { 'Content-Type': type, 'Content-Length': buf.length, 'Cache-Control': 'public, max-age=86400' })
      return res.end(buf)
    }
    return send(res, 508, { error: 'too many redirects' })
  }

  function send(res, status, body) {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
    res.end(JSON.stringify(body))
  }

  /** Connect-style middleware: handles /api/images/* and passes everything else on. */
  return async function imageApi(req, res, next) {
    if (!req.url?.startsWith('/api/images')) return next?.()
    const u = new URL(req.url, 'http://local')
    try {
      if (u.pathname === '/api/images/providers') {
        return send(res, 200, {
          providers: Object.entries(PROVIDERS).map(([id, p]) => ({ id, name: p.name, enabled: true })),
        })
      }
      if (u.pathname === '/api/images/search') {
        const q = (u.searchParams.get('q') ?? '').trim().slice(0, 120)
        if (!q) return send(res, 400, { error: 'missing q' })
        const page = Math.min(50, Math.max(1, parseInt(u.searchParams.get('page') ?? '1', 10) || 1))
        const provider = u.searchParams.get('provider') ?? 'all'
        const o = u.searchParams.get('orientation') ?? ''
        const orientation = ['portrait', 'landscape', 'square'].includes(o) ? o : ''
        const lang = u.searchParams.get('lang') === 'tr' ? 'tr' : 'en'
        const out = await runSearch({ q, page, provider, orientation, lang })
        return send(res, 200, out)
      }
      if (u.pathname === '/api/images/file') return await streamImage(u.searchParams.get('u') ?? '', res)
      return send(res, 404, { error: 'not found' })
    } catch (e) {
      return send(res, e.status ?? 500, { error: e.message ?? 'error' })
    }
  }
}
