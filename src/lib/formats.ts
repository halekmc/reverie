export interface ExportFormat {
  id: string
  label: string
  group: 'Social' | 'Wallpaper' | 'Print'
  width: number // px (for print: computed from mm at chosen DPI)
  height: number
  mm?: { w: number; h: number }
  hint: string
}

export const FORMATS: ExportFormat[] = [
  { id: 'ig-portrait', label: 'Instagram Portrait', group: 'Social', width: 1080, height: 1350, hint: '1080 × 1350 · 4:5' },
  { id: 'ig-square', label: 'Instagram Square', group: 'Social', width: 1080, height: 1080, hint: '1080 × 1080 · 1:1' },
  { id: 'ig-story', label: 'Instagram Story', group: 'Social', width: 1080, height: 1920, hint: '1080 × 1920 · 9:16' },
  { id: 'pinterest', label: 'Pinterest Pin', group: 'Social', width: 1000, height: 1500, hint: '1000 × 1500 · 2:3' },
  { id: 'phone', label: 'Phone Wallpaper', group: 'Wallpaper', width: 1080, height: 1920, hint: '1080 × 1920' },
  { id: 'desktop', label: 'Desktop Wallpaper', group: 'Wallpaper', width: 1920, height: 1080, hint: '1920 × 1080 · 16:9' },
  { id: 'a4', label: 'A4 Print', group: 'Print', width: 2480, height: 3508, mm: { w: 210, h: 297 }, hint: '210 × 297 mm' },
  { id: 'a3', label: 'A3 Print', group: 'Print', width: 3508, height: 4961, mm: { w: 297, h: 420 }, hint: '297 × 420 mm' },
]

export const CANVAS_PRESETS = [
  { id: 'portrait', label: 'Portrait 4:5', width: 1080, height: 1350 },
  { id: 'square', label: 'Square 1:1', width: 1080, height: 1080 },
  { id: 'story', label: 'Story 9:16', width: 1080, height: 1920 },
  { id: 'pin', label: 'Pin 2:3', width: 1000, height: 1500 },
  { id: 'landscape', label: 'Landscape 16:9', width: 1920, height: 1080 },
  { id: 'a4', label: 'A4 portrait', width: 1240, height: 1754 },
]

export const mmToPx = (mm: number, dpi: number) => Math.round((mm / 25.4) * dpi)
// Safari & iOS cap canvas area at ~16.7 MP.
export const MAX_CANVAS_AREA = 16_700_000
