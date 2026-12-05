// Centralised localisation. English is the source dictionary (and the fallback);
// every other language must provide exactly the same keys (enforced by the type).
import { useSyncExternalStore } from 'react'
import { en } from './en'
import { tr } from './tr'

export type Key = keyof typeof en
export type Dict = Record<Key, string>
export type Lang = 'en' | 'tr'

export const LANGS: { id: Lang; label: string; name: string; locale: string }[] = [
  { id: 'en', label: 'EN', name: 'English', locale: 'en-GB' },
  { id: 'tr', label: 'TR', name: 'Türkçe', locale: 'tr-TR' },
]

const DICTS: Record<Lang, Dict> = { en, tr }
const STORAGE_KEY = 'reverie.lang'

function initial(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'en' || saved === 'tr') return saved
  } catch {
    /* storage unavailable */
  }
  return 'tr' // Turkish is the default, regardless of browser language
}

let current: Lang = initial()
const listeners = new Set<() => void>()

function apply() {
  document.documentElement.lang = current
}
apply()

export function getLang() {
  return current
}

export function setLang(l: Lang) {
  if (l === current) return
  current = l
  try {
    localStorage.setItem(STORAGE_KEY, l)
  } catch {
    /* ignore */
  }
  apply()
  listeners.forEach((f) => f())
}

export function subscribeLang(f: () => void) {
  listeners.add(f)
  return () => listeners.delete(f)
}

export type Vars = Record<string, string | number>

/** Translate outside React (toasts, error messages built in lib code). */
export function t(key: Key, vars?: Vars, lang: Lang = current): string {
  let s = DICTS[lang][key] ?? en[key] ?? key
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m))
  return s
}

/** Translate a dynamic key (e.g. `tpl.${id}.name`), falling back to the given text. */
export function tx(key: string, fallback: string, vars?: Vars): string {
  return key in en ? t(key as Key, vars) : fallback
}

export function locale() {
  return LANGS.find((l) => l.id === current)!.locale
}

/** Re-renders the component when the language changes. */
export function useLang() {
  return useSyncExternalStore(subscribeLang, getLang, getLang)
}

export function useT() {
  useLang()
  return t
}

/** Locale-aware percentage: "50%" in English, "%50" in Turkish. */
export function pct(fraction: number) {
  return new Intl.NumberFormat(locale(), { style: 'percent', maximumFractionDigits: 0 }).format(fraction)
}
