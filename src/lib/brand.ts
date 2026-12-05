import type { CanvasTheme } from './types'

/**
 * The rails. Everything a video takes from tldraw's own look lives here, so a rebrand
 * is an edit to this file and nobody on the marketing team can drift off it.
 *
 * Colours are the tldraw editor's default shape colours and its canvas, selection and
 * grid colours. Type is the pair the brand already uses: Shantell Sans, the editor's
 * "draw" font, for anything written by hand, and Archivo, tldraw.dev's heading face,
 * for the caption.
 */

export const PALETTE = {
  blue: '#4465e9',
  lightBlue: '#4ba1f1',
  violet: '#ae3ec9',
  lightViolet: '#e085f4',
  red: '#e03131',
  orange: '#e16919',
  yellow: '#f1ac4b',
  green: '#099268',
  lightGreen: '#4cb05e',
  grey: '#9fa8b2',
} as const

export type PaletteKey = keyof typeof PALETTE

export const PALETTE_LABELS: Record<PaletteKey, string> = {
  blue: 'Blue',
  lightBlue: 'Light blue',
  violet: 'Violet',
  lightViolet: 'Light violet',
  red: 'Red',
  orange: 'Orange',
  yellow: 'Yellow',
  green: 'Green',
  lightGreen: 'Light green',
  grey: 'Grey',
}

/** The colours offered for the note and the customer's cursor, in the editor's order. */
export const SWATCHES: PaletteKey[] = ['blue', 'lightBlue', 'violet', 'red', 'orange', 'yellow', 'green', 'grey']

export interface Theme {
  background: string
  ink: string
  grid: string
  selection: string
  handle: string
}

export const THEMES: Record<CanvasTheme, Theme> = {
  light: { background: '#f9fafb', ink: '#1d1d1d', grid: '#d5d9de', selection: '#2f80ed', handle: '#ffffff' },
  dark: { background: '#101011', ink: '#f2f2f2', grid: '#303034', selection: '#4f9cf7', handle: '#101011' },
}

/** The colour of tldraw's own cursor in every video. */
export const TLDRAW_CURSOR = PALETTE.blue

export const FONT_HAND = `"Shantell Sans", "Comic Sans MS", cursive`
export const FONT_TYPE = `"Archivo Variable", Archivo, Inter, system-ui, sans-serif`

/** The palette colour nearest a logo's own colour, so a customer's cursor stays in the family. */
export function nearestPaletteKey(hex: string): PaletteKey {
  const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
  const [r, g, b] = rgb(hex)
  let best: PaletteKey = 'violet'
  let bestDistance = Infinity
  for (const key of SWATCHES) {
    if (key === 'blue' || key === 'grey') continue // blue is tldraw's own cursor
    const [pr, pg, pb] = rgb(PALETTE[key])
    const d = (r - pr) ** 2 + (g - pg) ** 2 + (b - pb) ** 2
    if (d < bestDistance) {
      bestDistance = d
      best = key
    }
  }
  return best
}
