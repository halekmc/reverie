import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { Board } from './types'

// Local-first persistence. The repository interface below is what the UI uses,
// so a cloud-backed implementation can be dropped in later without UI changes.

export interface StoredAsset {
  id: string
  blob: Blob
  width: number
  height: number
  name?: string
  credit?: string
  /** 'sticker' = made in the sticker maker (listed under My stickers, not Your photos) */
  kind?: 'sticker'
  createdAt: number
}

interface ReverieDB extends DBSchema {
  boards: { key: string; value: Board; indexes: { updatedAt: number } }
  assets: { key: string; value: StoredAsset; indexes: { createdAt: number } }
}

let dbp: Promise<IDBPDatabase<ReverieDB>> | null = null
function db() {
  if (!dbp) {
    dbp = openDB<ReverieDB>('reverie', 1, {
      upgrade(d) {
        const b = d.createObjectStore('boards', { keyPath: 'id' })
        b.createIndex('updatedAt', 'updatedAt')
        const a = d.createObjectStore('assets', { keyPath: 'id' })
        a.createIndex('createdAt', 'createdAt')
      },
    })
  }
  return dbp
}

export const boardsRepo = {
  async list(): Promise<Board[]> {
    const all = await (await db()).getAll('boards')
    return all.sort((a, b) => b.updatedAt - a.updatedAt)
  },
  async get(id: string) {
    return (await db()).get('boards', id)
  },
  async put(board: Board) {
    await (await db()).put('boards', board)
  },
  async delete(id: string) {
    await (await db()).delete('boards', id)
  },
}

export const assetsRepo = {
  async get(id: string) {
    return (await db()).get('assets', id)
  },
  async put(a: StoredAsset) {
    await (await db()).put('assets', a)
  },
  async list(): Promise<StoredAsset[]> {
    const all = await (await db()).getAll('assets')
    return all.sort((a, b) => b.createdAt - a.createdAt)
  },
  async delete(id: string) {
    await (await db()).delete('assets', id)
  },
}

export async function requestPersistentStorage() {
  try {
    if (navigator.storage?.persist) await navigator.storage.persist()
  } catch {
    /* not critical */
  }
}
