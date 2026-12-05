export interface FontDef {
  family: string
  label: string
  group: 'Serif' | 'Sans' | 'Handwritten' | 'Display'
  italic?: boolean
  bold?: boolean
}

export const FONTS: FontDef[] = [
  { family: 'Fraunces', label: 'Fraunces', group: 'Serif', italic: true, bold: true },
  { family: 'Playfair Display', label: 'Playfair', group: 'Serif', italic: true, bold: true },
  { family: 'Cormorant Garamond', label: 'Cormorant', group: 'Serif', italic: true, bold: true },
  { family: 'Instrument Serif', label: 'Instrument Serif', group: 'Serif', italic: true },
  { family: 'DM Serif Display', label: 'DM Serif', group: 'Display', italic: true },
  { family: 'Bodoni Moda', label: 'Bodoni', group: 'Display', italic: true, bold: true },
  { family: 'Archivo Black', label: 'Archivo Black', group: 'Display' },
  { family: 'Syne', label: 'Syne', group: 'Sans', bold: true },
  { family: 'Inter', label: 'Inter', group: 'Sans', bold: true },
  { family: 'Instrument Sans', label: 'Instrument Sans', group: 'Sans', bold: true },
  { family: 'Space Mono', label: 'Space Mono', group: 'Sans', bold: true },
  { family: 'Caveat', label: 'Caveat', group: 'Handwritten', bold: true },
  { family: 'Homemade Apple', label: 'Homemade Apple', group: 'Handwritten' },
  { family: 'Reenie Beanie', label: 'Reenie Beanie', group: 'Handwritten' },
  { family: 'La Belle Aurore', label: 'Belle Aurore', group: 'Handwritten' },
  { family: 'Permanent Marker', label: 'Marker', group: 'Handwritten' },
]

let loaded: Promise<void> | null = null
const listeners = new Set<() => void>()
let version = 0

/** Loads every font face used by the canvas. Canvas text needs fonts loaded before drawing. */
export function ensureFonts(): Promise<void> {
  if (loaded) return loaded
  const loads: Promise<unknown>[] = []
  for (const f of FONTS) {
    loads.push(document.fonts.load(`400 40px "${f.family}"`))
    if (f.italic) loads.push(document.fonts.load(`italic 400 40px "${f.family}"`))
    if (f.bold) loads.push(document.fonts.load(`700 40px "${f.family}"`))
    if (f.italic && f.bold) loads.push(document.fonts.load(`italic 700 40px "${f.family}"`))
  }
  loaded = Promise.allSettled(loads).then(() => {
    version++
    listeners.forEach((l) => l())
  })
  return loaded
}

export const fontsVersion = () => version
export function onFontsLoaded(cb: () => void) {
  listeners.add(cb)
  return () => listeners.delete(cb)
}
