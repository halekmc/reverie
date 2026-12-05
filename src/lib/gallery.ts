import type { TemplateOpts } from './templates'

export type GalleryTag = 'Featured' | 'Trending' | 'Seasonal' | 'Travel' | 'Career' | 'Lifestyle' | '2027 Boards'

export interface GalleryItem {
  id: string
  title: string
  by: string
  tags: GalleryTag[]
  templateId: string
  opts: TemplateOpts
}

export const GALLERY: GalleryItem[] = [
  { id: 'g1', title: 'The year of becoming', by: 'Editorial Scrapbook', tags: ['Featured', '2027 Boards', 'Lifestyle'], templateId: 'editorial-scrapbook', opts: {} },
  { id: 'g2', title: 'Wander often', by: 'Travel Dreams', tags: ['Featured', 'Travel'], templateId: 'travel-dreams', opts: {} },
  { id: 'g3', title: 'soft life, 2027', by: 'Pinterest Aesthetic', tags: ['Trending', '2027 Boards', 'Lifestyle'], templateId: 'pinterest-aesthetic', opts: {} },
  { id: 'g4', title: 'Built, not wished for', by: 'Career & Success', tags: ['Featured', 'Career'], templateId: 'career-success', opts: {} },
  { id: 'g5', title: 'Coastal summer', by: 'Polaroid Memories', tags: ['Seasonal', 'Travel'], templateId: 'polaroid-memories', opts: { title: 'our coastal summer', photos: [16, 108, 77, 215, 244, 100], seed: 21 } },
  { id: 'g6', title: 'the main character era', by: 'Cinematic Moodboard', tags: ['Trending', 'Lifestyle'], templateId: 'cinematic', opts: {} },
  { id: 'g7', title: 'I am becoming', by: 'Manifestation', tags: ['Trending', '2027 Boards'], templateId: 'manifestation', opts: {} },
  { id: 'g8', title: 'home, sweet sanctuary', by: 'Dream Home', tags: ['Lifestyle', 'Featured'], templateId: 'dream-home', opts: {} },
  { id: 'g9', title: 'MAKE IT HAPPEN', by: 'Colorful & Playful', tags: ['Trending', '2027 Boards'], templateId: 'colorful-playful', opts: {} },
  { id: 'g10', title: 'Autumn slow days', by: 'Pinterest Aesthetic', tags: ['Seasonal', 'Lifestyle'], templateId: 'pinterest-aesthetic', opts: { title: 'autumn, slowly', photos: [167, 225, 30, 110, 112, 76, 289, 42, 312] } },
  { id: 'g11', title: 'Mountain chapter', by: 'Cinematic Moodboard', tags: ['Travel', 'Seasonal'], templateId: 'cinematic', opts: { title: 'into the mountains', photos: [29, 231, 177, 235] } },
  { id: 'g12', title: 'The studio era', by: 'Minimal Luxury', tags: ['Career', '2027 Boards'], templateId: 'minimal-luxury', opts: { title: 'STUDIO', photos: [201, 0, 60] } },
  { id: 'g13', title: 'Mediterranean', by: 'Travel Dreams', tags: ['Travel', 'Seasonal'], templateId: 'travel-dreams', opts: { title: 'Sun-soaked.', photos: [211, 49, 234, 164] } },
  { id: 'g14', title: 'Founder notes', by: 'Career & Success', tags: ['Career', 'Trending'], templateId: 'career-success', opts: { title: 'BOLD,', photos: [4, 48, 24, 20] } },
  { id: 'g15', title: 'Quiet luxury', by: 'Minimal Luxury', tags: ['Lifestyle', 'Featured'], templateId: 'minimal-luxury', opts: { photos: [311, 130, 225] } },
  { id: 'g16', title: 'New year, new pages', by: 'Editorial Scrapbook', tags: ['Seasonal', '2027 Boards'], templateId: 'editorial-scrapbook', opts: { title: 'new year, new pages', photos: [195, 56, 223, 63] } },
]

export const GALLERY_TAGS: GalleryTag[] = ['Featured', 'Trending', 'Seasonal', 'Travel', 'Career', 'Lifestyle', '2027 Boards']
