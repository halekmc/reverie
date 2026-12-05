import { boardsRepo } from './db'
import { blankBoard, boardFromTemplate, TEMPLATES, type TemplateOpts } from './templates'
import type { Board } from './types'
import { PHOTO_THEMES } from './photos'
import { randomSeed, rng, uid } from './util'

export async function createFromTemplate(id: string, opts: TemplateOpts = {}) {
  const b = boardFromTemplate(id, opts)
  await boardsRepo.put(b)
  return b
}

export async function createBlank(w?: number, h?: number) {
  const b = blankBoard(w, h)
  await boardsRepo.put(b)
  return b
}

export async function createRandom() {
  const R = rng(randomSeed())
  const t = R.pick(TEMPLATES)
  const theme = R.pick(Object.values(PHOTO_THEMES))
  const b = boardFromTemplate(t.id, { photos: R.shuffle(theme.ids).slice(0, 9), seed: R.int(1, 1e6) })
  await boardsRepo.put(b)
  return b
}

export async function duplicateBoard(b: Board) {
  const now = Date.now()
  const copy: Board = { ...structuredClone(b), id: uid('b_'), title: `${b.title} (copy)`, createdAt: now, updatedAt: now }
  await boardsRepo.put(copy)
  return copy
}
