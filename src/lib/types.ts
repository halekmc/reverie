// Core document model. Coordinates are in board units (1 unit = 1 px at the
// board's native size). Every element is positioned by its CENTER so that
// rotation, adaptive re-layout and alignment are simple and predictable.

export type ElementType = 'image' | 'text' | 'sticker'

export interface BaseElement {
  id: string
  type: ElementType
  x: number // center x
  y: number // center y
  width: number
  height: number
  rotation: number
  opacity: number
  locked?: boolean
  hidden?: boolean
  name?: string
}

export type ImageMask = 'rect' | 'rounded' | 'circle' | 'arch' | 'oval'
export type ImageFrame = 'none' | 'polaroid' | 'border' | 'sticker'
export type FilterPreset = 'none' | 'mono' | 'noir' | 'vintage' | 'warm' | 'cool' | 'fade' | 'vivid' | 'film' | 'dream'

export interface ImageFilter {
  preset: FilterPreset
  brightness: number // -1..1
  contrast: number // -1..1
  saturation: number // -1..1
  warmth: number // -1..1
  fade: number // 0..1
  grain: number // 0..1
}

export interface Shadow {
  enabled: boolean
  blur: number
  offsetX: number
  offsetY: number
  opacity: number
  color: string
}

export interface ImageElement extends BaseElement {
  type: 'image'
  src: string // 'asset:<id>' for local blobs or an https URL (CORS-enabled)
  credit?: string
  /** Page where the photo was found (search results), for attribution. */
  sourceUrl?: string
  cropZoom: number // >= 1
  focusX: number // 0..1, center of the visible crop in the source
  focusY: number
  flipX?: boolean
  mask: ImageMask
  radius: number // for rounded mask
  frame: ImageFrame
  frameColor: string
  borderWidth: number
  caption?: string
  captionFont?: string
  captionColor?: string
  filter: ImageFilter
  shadow: Shadow
}

export type TextEffect = 'none' | 'highlight' | 'ransom' | 'outline'

export interface TextElement extends BaseElement {
  type: 'text'
  text: string
  fontFamily: string
  fontSize: number
  fontStyle: 'normal' | 'italic' | 'bold' | 'italic bold'
  fill: string
  align: 'left' | 'center' | 'right'
  letterSpacing: number
  lineHeight: number
  uppercase?: boolean
  effect: TextEffect
  effectColor: string
  shadow?: Shadow
}

export interface StickerElement extends BaseElement {
  type: 'sticker'
  kind: string
  color: string
  color2: string
  label?: string
  flipX?: boolean
  shadow?: Shadow
}

export type BoardElement = ImageElement | TextElement | StickerElement

export type TextureKind = 'none' | 'paper' | 'linen' | 'kraft' | 'grain' | 'watercolor' | 'cardboard'
export type PatternKind = 'none' | 'grid' | 'dots' | 'ruled' | 'checks' | 'stripes' | 'halftone'

export interface Background {
  color: string
  gradient: null | { from: string; to: string; angle: number }
  texture: TextureKind
  textureOpacity: number
  pattern: PatternKind
  patternColor: string
  patternScale: number
}

export type Category =
  | 'travel' | 'home' | 'career' | 'finance' | 'health' | 'love' | 'growth' | 'lifestyle' | 'education' | 'family'

export interface Board {
  id: string
  title: string
  width: number
  height: number
  background: Background
  elements: BoardElement[]
  categories: Category[]
  templateId?: string
  createdAt: number
  updatedAt: number
  schema: 1
  // reserved for future cloud sync
  remoteId?: string
  syncedAt?: number
}

export type BoardDraft = Omit<Board, 'id' | 'createdAt' | 'updatedAt' | 'schema'>
