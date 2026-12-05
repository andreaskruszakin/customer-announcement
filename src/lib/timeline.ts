import { LOOP_SECONDS } from './types'

/**
 * Every timing in the loop, in seconds. The renderer and the editor's storyboard both
 * read this file, so the strip under the preview always shows what the video plays.
 *
 * The story: tldraw's cursor sketches a box and writes the customer's name in it,
 * selects the sketch, and it becomes the real logo. The customer's cursor joins the
 * canvas, tldraw adds a handwritten note, and the canvas pans on to an empty patch,
 * which is the first frame again.
 */
export const T = {
  enter: [0.08, 0.34],
  box: [0.34, 1.2],
  label: [1.3, 2.2],
  toSelect: [2.2, 2.5],
  select: 2.56,
  real: 2.95,
  deselect: 3.7,
  guestEnter: [3.25, 3.95],
  captionIn: [3.3, 3.7],
  toArrow: [3.75, 4.1],
  arrow: [4.1, 4.5],
  arrowHead: [4.52, 4.7],
  toNote: [4.7, 4.82],
  note: [4.82, 5.5],
  rest: [5.5, 6.0],
  captionOut: [6.5, 6.75],
  pan: [6.7, 7.72],
} as const

export interface Stage {
  id: string
  label: string
  start: number
  end: number
  /** The moment pressing this beat's name shows: the beat at its fullest. */
  at: number
}

/** The beats a person scrubbing the timeline thinks in. */
export const STAGES: Stage[] = [
  { id: 'sketch', label: 'Sketch', start: 0, end: T.select, at: 2.3 },
  { id: 'real', label: 'Logo', start: T.select, end: T.toArrow[0], at: 3.6 },
  { id: 'note', label: 'Note', start: T.toArrow[0], end: T.rest[1], at: 5.6 },
  { id: 'hold', label: 'Hold', start: T.rest[1], end: T.pan[0], at: 6.2 },
  { id: 'pan', label: 'Pan away', start: T.pan[0], end: LOOP_SECONDS, at: 7.2 },
]

/** The moment that stands for a video in a thumbnail or a still: everything is on the canvas. */
export const POSTER_TIME = 6.2

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v))

/** 0 before `from`, 1 after `to`, linear between. */
export const span = (t: number, [from, to]: readonly [number, number]) => clamp01((t - from) / (to - from))

export const easeOut = (x: number) => 1 - Math.pow(1 - x, 3)
export const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)
/** A hand speeds up into a line and slows before it lifts. */
export const easePen = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2)
