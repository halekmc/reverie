import { t, type Key } from '../i18n'
import type { Category } from './types'

export const CATEGORIES: { id: Category; label: string; emoji: string; theme: string }[] = [
  { id: 'travel', label: 'Travel & Adventure', emoji: '✈︎', theme: 'travel' },
  { id: 'home', label: 'Dream Home', emoji: '⌂', theme: 'home' },
  { id: 'career', label: 'Career & Success', emoji: '◆', theme: 'work' },
  { id: 'finance', label: 'Financial Freedom', emoji: '✦', theme: 'city' },
  { id: 'health', label: 'Health & Wellness', emoji: '❀', theme: 'wellness' },
  { id: 'love', label: 'Love & Relationships', emoji: '♡', theme: 'people' },
  { id: 'growth', label: 'Personal Growth', emoji: '☼', theme: 'nature' },
  { id: 'lifestyle', label: 'Lifestyle', emoji: '☕︎', theme: 'home' },
  { id: 'education', label: 'Education', emoji: '✎', theme: 'work' },
  { id: 'family', label: 'Family', emoji: '❦', theme: 'people' },
]

// The affirmation and quote texts live in the central dictionaries (src/i18n),
// so the library follows the selected language.
const AFFIRMATION_COUNT: Record<Category | 'general', number> = {
  general: 8, travel: 4, home: 4, career: 4, finance: 4, health: 4, love: 4, growth: 4, lifestyle: 4, education: 4, family: 4,
}

export function affirmations(cat: Category | 'general'): string[] {
  return Array.from({ length: AFFIRMATION_COUNT[cat] }, (_, i) => t(`aff.${cat}.${i}` as Key))
}

export function quotes(): { text: string; by: string }[] {
  return Array.from({ length: 6 }, (_, i) => ({ text: t(`quote.${i}.text` as Key), by: t(`quote.${i}.by` as Key) }))
}
