// Image library.
// 1) Curated collection served by Lorem Picsum (photos from Unsplash, free to use
//    under the Unsplash License, CORS-enabled so canvas export is never tainted).
// 2) Optional live search through the Openverse API (openly licensed media,
//    anonymous access, ~20k thumbnails/day). We only use licenses that permit
//    reuse and keep attribution with the element.

export interface LibraryPhoto {
  id: string
  thumb: string
  full: string
  width: number
  height: number
  credit?: string
  license?: string
  source: 'picsum' | 'openverse'
}

export const picsum = (id: number | string, w: number, h: number) =>
  `https://picsum.photos/id/${id}/${Math.round(w)}/${Math.round(h)}`

export const PHOTO_THEMES: Record<string, { label: string; ids: number[] }> = {
  travel: { label: 'Travel', ids: [49, 108, 174, 164, 211, 215, 244, 77, 183, 16, 234, 257, 100, 314, 12, 271, 128, 162] },
  nature: { label: 'Nature', ids: [10, 15, 17, 28, 29, 235, 287, 231, 11, 216, 112, 110, 18, 106, 152, 306, 239, 159] },
  home: { label: 'Home & Cozy', ids: [42, 305, 311, 163, 225, 30, 63, 312, 76, 78, 308, 146, 192, 195, 39, 24] },
  work: { label: 'Career', ids: [0, 2, 3, 4, 6, 9, 20, 26, 36, 48, 60, 180, 201, 175, 193, 250, 119] },
  city: { label: 'City', ids: [238, 259, 274, 249, 299, 43, 57, 84, 122, 214, 283, 288] },
  people: { label: 'People & Love', ids: [64, 65, 129, 177, 173, 91, 103, 203, 22, 158] },
  moody: { label: 'Cinematic', ids: [220, 223, 56, 227, 265, 186, 135, 291, 232, 117, 149, 202, 229] },
  minimal: { label: 'Minimal', ids: [130, 131, 194, 279, 300, 302, 37, 269, 275, 213, 293, 204, 280] },
  wellness: { label: 'Wellness', ids: [225, 312, 159, 189, 306, 102, 292, 248, 239, 65, 18, 109] },
}

export function curatedPhotos(theme: string): LibraryPhoto[] {
  const t = PHOTO_THEMES[theme] ?? PHOTO_THEMES.travel
  return t.ids.map((id) => ({
    id: `picsum-${id}`,
    thumb: picsum(id, 300, 375),
    full: picsum(id, 1200, 1500),
    width: 1200,
    height: 1500,
    credit: 'Unsplash via Lorem Picsum',
    source: 'picsum' as const,
  }))
}

interface OpenverseResult {
  id: string
  title?: string
  creator?: string
  license: string
  license_version?: string
  width?: number
  height?: number
  attribution?: string
}

/** Search Openverse. Resolves to [] (never throws) so the UI can fall back gracefully. */
export async function searchOpenverse(q: string, page = 1, signal?: AbortSignal): Promise<{ items: LibraryPhoto[]; error?: string }> {
  const base = 'https://api.openverse.org/v1'
  const url = `${base}/images/?q=${encodeURIComponent(q)}&page=${page}&page_size=20&license_type=modification&mature=false&aspect_ratio=tall,square,wide`
  try {
    const res = await fetch(url, { signal })
    if (res.status === 401 || res.status === 403) return { items: [], error: 'Image search needs an API key for this request. Curated photos below always work.' }
    if (res.status === 429) return { items: [], error: 'The open image library is busy right now. Try again in a minute — curated photos below always work.' }
    if (!res.ok) return { items: [], error: `Image search unavailable (${res.status}).` }
    const data = (await res.json()) as { results: OpenverseResult[] }
    return {
      items: data.results.map((r) => ({
        id: `ov-${r.id}`,
        thumb: `${base}/images/${r.id}/thumb/`,
        full: `${base}/images/${r.id}/thumb/?full_size=true&compressed=true`,
        width: r.width ?? 1000,
        height: r.height ?? 1000,
        credit: r.attribution ?? `${r.title ?? 'Image'} by ${r.creator ?? 'unknown'} (CC ${r.license.toUpperCase()} ${r.license_version ?? ''})`,
        license: r.license,
        source: 'openverse' as const,
      })),
    }
  } catch (e) {
    if ((e as Error).name === 'AbortError') return { items: [] }
    return { items: [], error: 'You seem to be offline — upload your own photos or use the curated set.' }
  }
}
