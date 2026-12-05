// Long-form "How to" guide content. One file per language with the same
// shape (enforced by GuideContent), kept apart from the UI dictionaries.
import type { Lang } from './index'
import { guideEn } from './guide.en'
import { guideTr } from './guide.tr'

/** Icons drawn by the guide page (shared with the sticker maker's tool icons where they overlap). */
export type GuideIcon =
  | 'board' | 'photo' | 'search' | 'sticker' | 'text' | 'edit' | 'layers' | 'download' | 'help'
  | 'sparkle' | 'wand' | 'lasso' | 'eraser' | 'brush' | 'shapes' | 'finish' | 'lang' | 'save'

export interface GuideCard {
  icon: GuideIcon
  title: string
  /** when to use it */
  when?: string
  steps: string[]
  tip?: string
}

export interface GuideSection {
  id: 'start' | 'photos' | 'stickers' | 'edit' | 'export' | 'faq'
  icon: GuideIcon
  title: string
  intro: string
  cards: GuideCard[]
  /** optional short recipe shown as a highlighted strip */
  recipe?: { title: string; steps: string[] }
}

export interface GuideContent {
  eyebrow: string
  h1: string
  lead: string
  toc: string
  openEditor: string
  stepLabel: string
  whenLabel: string
  tipLabel: string
  backToTop: string
  faq: { q: string; a: string }[]
  sections: GuideSection[]
}

export const GUIDES: Record<Lang, GuideContent> = { en: guideEn, tr: guideTr }
