import type { PaletteKey } from './brand'

export const LOOP_SECONDS = 8
export const FPS = 60
export const FRAME_COUNT = LOOP_SECONDS * FPS

/** Longest customer name the sketch, the cursor tag and the caption all still fit. */
export const CUSTOMER_MAX = 40

export type CanvasTheme = 'light' | 'dark'
/** `auto` keeps the logo's own colours unless too much of it would vanish into the canvas. */
export type LogoTone = 'auto' | 'original' | 'ink'

export interface Settings {
  /** The customer's name: handwritten in the sketch and shown on their cursor. */
  customer: string
  /** Logo size relative to the short side of the frame, 0.2 – 0.6 */
  logoScale: number
  /** Optical nudge, as a fraction of the short side, -0.08 – 0.08 */
  logoX: number
  logoY: number
  logoTone: LogoTone
  canvas: CanvasTheme
  /** Handwritten note beside the logo. Empty hides it and its arrow. */
  note: string
  noteColor: PaletteKey
  /** Line of plain type under the logo. Empty hides it. */
  caption: string
  /** Colour of the customer's cursor. `auto` takes it from the logo. */
  cursorColor: PaletteKey | 'auto'
  /** Changes the wobble of every hand-drawn line, so two videos never share a stroke. */
  seed: number
  grid: boolean
  formats: string[]
  previewFormat: string
}

export interface Format {
  id: string
  label: string
  ratio: string
  width: number
  height: number
  use: string
}

export const FORMATS: Format[] = [
  { id: 'landscape', label: 'Landscape', ratio: '16:9', width: 1920, height: 1080, use: 'X, LinkedIn, YouTube' },
  { id: 'square', label: 'Square', ratio: '1:1', width: 1080, height: 1080, use: 'X, LinkedIn and Instagram feeds' },
  { id: 'classic', label: 'Classic', ratio: '4:3', width: 1440, height: 1080, use: 'Slides and web embeds' },
  { id: 'portrait', label: 'Portrait', ratio: '4:5', width: 1080, height: 1350, use: 'LinkedIn and Instagram feeds' },
  { id: 'vertical', label: 'Vertical', ratio: '9:16', width: 1080, height: 1920, use: 'Stories, Reels, Shorts' },
  { id: 'link', label: 'Link post', ratio: '1.91:1', width: 1200, height: 628, use: 'Link previews' },
]

export function getFormat(id: string): Format {
  return FORMATS.find((f) => f.id === id) ?? FORMATS[0]
}

export const defaultCaption = (customer: string) => `${customer.trim() || 'They'} builds with tldraw`

export const DEFAULT_SETTINGS: Settings = {
  customer: '',
  logoScale: 0.4,
  logoX: 0,
  logoY: 0,
  logoTone: 'auto',
  canvas: 'light',
  note: 'welcome aboard!',
  noteColor: 'blue',
  caption: '',
  cursorColor: 'auto',
  seed: 1,
  grid: true,
  formats: ['landscape', 'square', 'classic'],
  previewFormat: 'landscape',
}

export interface ProjectRecord {
  id: string
  name: string
  createdAt: number
  updatedAt: number
  settings: Settings
  logoName: string | null
  /** A small JPEG of the hold frame, as a data URL. */
  thumbnail: string | null
  /** Saved on the server too, for everyone who has the video's link. */
  shared?: boolean
}
