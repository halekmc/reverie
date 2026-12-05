import { t } from '../i18n'
import { useEffect, useState } from 'react'
import { assetsRepo } from './db'
import { uid } from './util'

export type Drawable = HTMLImageElement

const cache = new Map<string, Promise<Drawable>>()
const resolved = new Map<string, Drawable>()
const objectUrls = new Map<string, string>()

function loadHtmlImage(url: string, cors: boolean): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    if (cors) img.crossOrigin = 'anonymous'
    img.decoding = 'async'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Image failed to load'))
    img.src = url
  })
}

export async function assetUrl(src: string): Promise<string> {
  if (!src.startsWith('asset:')) return src
  const id = src.slice(6)
  const existing = objectUrls.get(id)
  if (existing) return existing
  const a = await assetsRepo.get(id)
  if (!a) throw new Error('Missing asset')
  const url = URL.createObjectURL(a.blob)
  objectUrls.set(id, url)
  return url
}

export function loadImage(src: string): Promise<Drawable> {
  let p = cache.get(src)
  if (!p) {
    p = (async () => {
      const url = await assetUrl(src)
      const img = await loadHtmlImage(url, !src.startsWith('asset:'))
      resolved.set(src, img)
      return img
    })()
    p.catch(() => cache.delete(src))
    cache.set(src, p)
  }
  return p
}

export const getLoadedImage = (src: string) => resolved.get(src)

export function useImage(src: string | undefined) {
  const [img, setImg] = useState<Drawable | undefined>(() => (src ? resolved.get(src) : undefined))
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (!src) return
    let alive = true
    const r = resolved.get(src)
    if (r) {
      setImg(r)
      setFailed(false)
      return
    }
    setImg(undefined)
    setFailed(false)
    loadImage(src).then(
      (i) => alive && setImg(i),
      () => alive && setFailed(true),
    )
    return () => {
      alive = false
    }
  }, [src])
  return { img, failed }
}

const MAX_SIDE = 3200

/** Normalises an image blob (downscales huge photos), stores it locally and returns an asset src. */
export async function importBlob(blob: Blob, meta: { name?: string; credit?: string; kind?: 'sticker' } = {}) {
  if (!blob.type.startsWith('image/')) throw new Error(t('asset.notImage'))
  const url = URL.createObjectURL(blob)
  let img: HTMLImageElement
  try {
    img = await loadHtmlImage(url, false)
  } catch {
    URL.revokeObjectURL(url)
    throw new Error(t('asset.unreadable', { name: meta.name ?? t('asset.thisImage') }))
  }
  let out: Blob = blob
  let w = img.naturalWidth
  let h = img.naturalHeight
  const scale = Math.min(1, MAX_SIDE / Math.max(w, h))
  if (scale < 1 || blob.size > 6_000_000) {
    w = Math.round(w * scale)
    h = Math.round(h * scale)
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    c.getContext('2d')!.drawImage(img, 0, 0, w, h)
    const keepAlpha = blob.type === 'image/png' || blob.type === 'image/webp'
    out = await new Promise<Blob>((res, rej) =>
      c.toBlob((b) => (b ? res(b) : rej(new Error('encode failed'))), keepAlpha ? 'image/png' : 'image/jpeg', 0.92),
    )
  }
  URL.revokeObjectURL(url)
  const id = uid('a_')
  await assetsRepo.put({ id, blob: out, width: w, height: h, name: meta.name, credit: meta.credit, ...(meta.kind ? { kind: meta.kind } : {}), createdAt: Date.now() })
  return { src: `asset:${id}`, width: w, height: h }
}

export async function importFiles(files: FileList | File[]) {
  const out: { src: string; width: number; height: number }[] = []
  const errors: string[] = []
  for (const f of Array.from(files)) {
    try {
      out.push(await importBlob(f, { name: f.name }))
    } catch (e) {
      errors.push((e as Error).message)
    }
  }
  return { images: out, errors }
}

/** Fetches a remote CORS-enabled image and keeps a local copy so boards work offline. */
export async function importRemote(url: string, credit?: string) {
  try {
    const res = await fetch(url)
    if (!res.ok) throw new Error(String(res.status))
    const blob = await res.blob()
    return await importBlob(blob, { credit })
  } catch {
    // fall back to referencing the URL directly
    const img = await loadImage(url)
    return { src: url, width: img.naturalWidth, height: img.naturalHeight }
  }
}
