import { FONT_HAND, FONT_TYPE, PALETTE, THEMES, TLDRAW_CURSOR, nearestPaletteKey, type Theme } from './brand'
import { hexToRgb } from './color'
import { boxPoints, curvePoints, inkPath, partial, tip, type Point } from './hand'
import { lowContrastShare, type PreparedLogo } from './logo'
import { T, clamp01, easeInOut, easeOut, easePen, span } from './timeline'
import { LOOP_SECONDS, type Settings } from './types'
import lockupSvg from '../assets/tldraw.svg?raw'

/**
 * Draws one frame of the announcement.
 *
 * The frame is a patch of tldraw canvas. tldraw's cursor sketches a box, writes the
 * customer's name in it, selects it, and the sketch becomes the customer's real logo.
 * The customer's own cursor joins, tldraw adds a handwritten note, and the canvas pans
 * to an empty patch. That empty patch is the first frame, so the video loops.
 *
 * Two rules keep every export honest. Every length is a fraction of the frame's short
 * side, so a composition is the same picture at every size. And the pan travels a whole
 * number of grid cells, so the last frame's dots land exactly on the first frame's.
 *
 * @param phase 0 – 1, position within the loop
 */
export function renderFrame(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  phase: number,
  s: Settings,
  logo: PreparedLogo | null,
) {
  const t = (((phase % 1) + 1) % 1) * LOOP_SECONDS
  const scene = getScene(W, H, s, logo)
  const { theme, m } = scene

  ctx.save()
  ctx.fillStyle = theme.background
  ctx.fillRect(0, 0, W, H)

  const pan = -scene.panDistance * easeInOut(span(t, T.pan))
  if (s.grid) drawGrid(ctx, W, H, scene, pan)

  ctx.save()
  ctx.translate(pan, 0)
  drawSketch(ctx, scene, t)
  drawLogo(ctx, scene, t, logo)
  drawNote(ctx, scene, t)
  drawSelection(ctx, scene, t)
  drawCursor(ctx, guestPosition(scene, t), scene.guestColor, scene.customer, m, W - pan)
  drawCursor(ctx, hostPosition(scene, t), TLDRAW_CURSOR, 'tldraw', m, W - pan)
  ctx.restore()

  drawCaption(ctx, scene, t)
  drawLockup(ctx, W, H, scene)
  ctx.restore()
}

// ── Layout ──────────────────────────────────────────────────────────────────

interface Rect {
  x: number
  y: number
  w: number
  h: number
}

interface Scene {
  W: number
  H: number
  /** Short side of the frame: the unit every size is a fraction of. */
  m: number
  theme: Theme
  customer: string
  logoRect: Rect
  /** Whether the logo is drawn in one ink colour instead of its own. */
  inked: boolean
  box: Rect
  boxStroke: Point[]
  label: { text: string; size: number; x: number; y: number; width: number }
  note: null | {
    text: string
    size: number
    x: number
    y: number
    width: number
    color: string
    arrow: Point[]
    headA: Point[]
    headB: Point[]
  }
  caption: null | { text: string; size: number; y: number }
  guestColor: string
  guestRest: [number, number]
  hostRest: [number, number]
  grid: number
  panDistance: number
  penSize: number
  done: Map<string, Path2D>
}

let cached: { key: string; logo: PreparedLogo | null; scene: Scene } | null = null
const measure = document.createElement('canvas').getContext('2d')!

/** Layout depends on the frame, the settings and the logo, never on time, so it's built once per change. */
function getScene(W: number, H: number, s: Settings, logo: PreparedLogo | null): Scene {
  const key = JSON.stringify([W, H, s.customer, s.logoScale, s.logoX, s.logoY, s.logoTone, s.canvas, s.note, s.noteColor, s.caption, s.cursorColor, s.seed])
  if (cached && cached.key === key && cached.logo === logo) return cached.scene
  const scene = buildScene(W, H, s, logo)
  cached = { key, logo, scene }
  return scene
}

function textWidth(text: string, font: string) {
  measure.font = font
  return measure.measureText(text).width
}

function buildScene(W: number, H: number, s: Settings, logo: PreparedLogo | null): Scene {
  const m = Math.min(W, H)
  const theme = THEMES[s.canvas]
  const customer = s.customer.trim() || 'Customer'
  const noteText = s.note.trim()
  const captionText = s.caption.trim()

  // Logo: equal area for every shape, so a wordmark and a square mark carry the same weight.
  const aspect = logo ? logo.width / logo.height : 3
  const area = Math.pow(s.logoScale * m, 2) * 0.8
  let lh = Math.sqrt(area / aspect)
  let lw = lh * aspect
  const fit = Math.min(1, (W * 0.72) / lw, (H * (noteText ? 0.36 : 0.44)) / lh)
  lw *= fit
  lh *= fit
  const cx = W / 2 + s.logoX * m
  const cy = H / 2 + (noteText ? 0.035 : 0) * m - (captionText ? 0.02 : 0) * m + s.logoY * m
  const logoRect = { x: cx - lw / 2, y: cy - lh / 2, w: lw, h: lh }

  // The sketch: a box around where the logo will be, never so flat that a name can't be written in it.
  const boxH = Math.max(lh + 0.07 * m, 0.17 * m)
  const boxW = Math.max(lw + 0.09 * m, boxH * 1.5)
  const box = { x: cx - boxW / 2, y: cy - boxH / 2, w: boxW, h: boxH }
  const boxStroke = boxPoints(box.x, box.y, box.w, box.h, 0.03 * m, 0.0035 * m, s.seed * 101)

  let labelSize = Math.min(boxH * 0.42, 0.11 * m)
  const labelFont = (size: number) => `600 ${size}px ${FONT_HAND}`
  let labelWidth = textWidth(customer, labelFont(labelSize))
  if (labelWidth > boxW * 0.78) {
    labelSize *= (boxW * 0.78) / labelWidth
    labelWidth = boxW * 0.78
  }
  const label = { text: customer, size: labelSize, x: cx - labelWidth / 2, y: cy, width: labelWidth }

  // The note sits above the logo's right half, with an arrow curling down to it.
  let note: Scene['note'] = null
  if (noteText) {
    const size = 0.064 * m
    const width = textWidth(noteText, `600 ${size}px ${FONT_HAND}`)
    const margin = 0.06 * m
    let tipX = cx + lw * 0.24
    const tipY = logoRect.y - 0.034 * m
    let startX = tipX + 0.095 * m
    const startY = tipY - 0.105 * m
    const overflow = startX + 0.02 * m + width - (W - margin)
    if (overflow > 0) {
      const shift = Math.min(overflow, tipX - (logoRect.x + lw * 0.12))
      tipX -= shift
      startX -= shift
    }
    const textX = Math.min(startX + 0.02 * m, W - margin - width)
    const start: [number, number] = [Math.min(startX, textX - 0.02 * m), startY]
    const end: [number, number] = [tipX, tipY]
    const head = 0.034 * m
    note = {
      text: noteText,
      size,
      x: textX,
      y: startY - 0.008 * m,
      width,
      color: PALETTE[s.noteColor],
      arrow: curvePoints(start, [tipX - 0.012 * m, startY + 0.012 * m], end, 0.003 * m, s.seed * 211),
      headA: curvePoints(end, [tipX - head * 0.5, tipY - head * 0.35], [tipX - head, tipY - head * 0.55], 0.001 * m, s.seed * 223),
      headB: curvePoints(end, [tipX + head * 0.3, tipY - head * 0.5], [tipX + head * 0.62, tipY - head * 0.95], 0.001 * m, s.seed * 227),
    }
  }

  let caption: Scene['caption'] = null
  if (captionText) {
    let size = 0.044 * m
    const width = textWidth(captionText, `600 ${size}px ${FONT_TYPE}`)
    if (width > W * 0.8) size *= (W * 0.8) / width
    caption = { text: captionText, size, y: Math.max(box.y + box.h + 0.075 * m, H - 0.135 * m) }
  }

  const inked =
    s.logoTone === 'ink' || (s.logoTone === 'auto' && !!logo && lowContrastShare(logo, hexToRgb(theme.background)) > 0.25)
  const guestKey = s.cursorColor === 'auto' ? nearestPaletteKey(logo?.brandColors[0] ?? PALETTE.violet) : s.cursorColor

  const grid = 0.04 * m
  return {
    W,
    H,
    m,
    theme,
    customer,
    logoRect,
    inked,
    box,
    boxStroke,
    label,
    note,
    caption,
    guestColor: PALETTE[guestKey],
    // Beside the logo's lower right corner, and never down in the caption's line.
    guestRest: [Math.min(logoRect.x + lw + 0.02 * m, W - 0.2 * m), Math.min(logoRect.y + lh + 0.035 * m, (caption ? caption.y : H) - 0.125 * m)],
    hostRest: note
      ? [Math.min(note.x + note.width + 0.03 * m, W - 0.16 * m), note.y + 0.06 * m]
      : [box.x - 0.03 * m, box.y + box.h + 0.03 * m],
    grid,
    panDistance: Math.ceil((W + 0.35 * m) / grid) * grid,
    penSize: 0.012 * m,
    done: new Map(),
  }
}

/** What the editor needs to know to let someone drag the logo on the preview. */
export function logoBounds(W: number, H: number, s: Settings, logo: PreparedLogo | null): Rect {
  return getScene(W, H, s, logo).logoRect
}

// ── Canvas furniture ────────────────────────────────────────────────────────

const gridTiles = new Map<string, HTMLCanvasElement>()

/** tldraw's dot grid, stamped from one cached tile. */
function drawGrid(ctx: CanvasRenderingContext2D, W: number, H: number, scene: Scene, pan: number) {
  const { grid, theme, m } = scene
  const key = `${grid}|${theme.grid}`
  let tile = gridTiles.get(key)
  if (!tile) {
    // Rendered at 2× so the dots stay round when the preview scales the frame down.
    const size = Math.round(grid * 2)
    tile = document.createElement('canvas')
    tile.width = size
    tile.height = size
    const g = tile.getContext('2d')!
    g.fillStyle = theme.grid
    g.beginPath()
    g.arc(size / 2, size / 2, 0.0022 * m * 2, 0, Math.PI * 2)
    g.fill()
    gridTiles.clear()
    gridTiles.set(key, tile)
  }
  // Dots are centred on the frame so the composition is symmetric at every aspect.
  const offsetX = ((((W / 2 + pan) % grid) + grid) % grid) - grid / 2
  const offsetY = (((H / 2) % grid) + grid) % grid - grid / 2
  for (let x = offsetX - grid; x < W; x += grid) {
    for (let y = offsetY - grid; y < H; y += grid) ctx.drawImage(tile, x, y, grid, grid)
  }
}

const lockups = new Map<string, HTMLImageElement>()
const lockupLoads = new Map<string, Promise<void>>()

/** tldraw's lockup, coloured for a canvas theme. An SVG has to be decoded before a canvas can draw it. */
function loadLockup(color: string): Promise<void> {
  let load = lockupLoads.get(color)
  if (!load) {
    load = new Promise((resolve) => {
      const image = new Image()
      image.onload = () => {
        lockups.set(color, image)
        resolve()
      }
      image.onerror = () => resolve()
      const svg = lockupSvg.replace('<svg ', '<svg width="700" height="180" ').replaceAll('currentColor', color)
      image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
    })
    lockupLoads.set(color, load)
  }
  return load
}

/** Fonts and the tldraw lockup have to be in memory before a frame can be trusted. */
export async function prepareBrand(): Promise<void> {
  await Promise.all([
    document.fonts.load(`600 40px ${FONT_HAND}`),
    document.fonts.load(`600 40px ${FONT_TYPE}`),
    document.fonts.load(`500 40px ${FONT_TYPE}`),
    loadLockup(THEMES.light.ink),
    loadLockup(THEMES.dark.ink),
  ])
  // Text was measured with fallback fonts until now.
  cached = null
}

/** tldraw's lockup in the corner, where the editor's own "made with tldraw" mark sits. */
function drawLockup(ctx: CanvasRenderingContext2D, W: number, H: number, scene: Scene) {
  const image = lockups.get(scene.theme.ink)
  if (!image) return
  const h = 0.04 * scene.m
  const w = h * (70 / 18)
  const margin = 0.055 * scene.m
  ctx.drawImage(image, W - margin - w, H - margin - h, w, h)
}

// ── The sketch ──────────────────────────────────────────────────────────────

/** A stroke that is still being drawn is rebuilt each frame; a finished one is kept. */
function stroke(ctx: CanvasRenderingContext2D, scene: Scene, id: string, points: Point[], progress: number, size: number) {
  if (progress <= 0) return
  let path: Path2D | undefined
  if (progress >= 1) {
    path = scene.done.get(id)
    if (!path) {
      path = inkPath(points, size, true)
      scene.done.set(id, path)
    }
  } else {
    path = inkPath(partial(points, progress), size, false)
  }
  ctx.fill(path)
}

/** Handwriting appears behind the pen: the text is uncovered left to right. */
function write(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, width: number, progress: number) {
  if (progress <= 0) return
  ctx.save()
  if (progress < 1) {
    ctx.beginPath()
    ctx.rect(x - size, y - size, size + width * progress, size * 2)
    ctx.clip()
  }
  ctx.font = `600 ${size}px ${FONT_HAND}`
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, x, y)
  ctx.restore()
}

/** How long the sketch takes to become the logo. */
const MORPH = 0.34

/** How far the sketch has given way to the real logo: 0 sketch, 1 logo. */
const realness = (t: number) => easeOut(clamp01((t - T.real) / MORPH))

/**
 * The reveal is a match cut. The drawn box pulls in to the logo's own bounds, the same
 * bounds the selection box tightens to, and the handwritten name stretches to the logo's
 * width as it fades. So the sketch reads as turning into the logo, never as one picture
 * swapped for another.
 */
function drawSketch(ctx: CanvasRenderingContext2D, scene: Scene, t: number) {
  const g = realness(t)
  if (g >= 1) return
  const { box, label, logoRect, theme } = scene
  const cx = box.x + box.w / 2
  const cy = box.y + box.h / 2
  const tx = logoRect.x + logoRect.w / 2
  const ty = logoRect.y + logoRect.h / 2
  const mix = (a: number, b: number) => a + (b - a) * g
  ctx.fillStyle = theme.ink

  ctx.save()
  ctx.globalAlpha = 1 - clamp01(g * 1.5)
  ctx.translate(mix(cx, tx), mix(cy, ty))
  ctx.scale(mix(1, logoRect.w / box.w), mix(1, logoRect.h / box.h))
  ctx.translate(-cx, -cy)
  stroke(ctx, scene, 'box', scene.boxStroke, easePen(span(t, T.box)), scene.penSize)
  ctx.restore()

  ctx.save()
  ctx.globalAlpha = 1 - clamp01(g * 2.2)
  const k = mix(1, logoRect.w / Math.max(1, label.width))
  ctx.translate(mix(cx, tx), mix(cy, ty))
  ctx.scale(k, k)
  ctx.translate(-cx, -cy)
  write(ctx, label.text, label.x, label.y, label.size, label.width, span(t, T.label))
  ctx.restore()
}

// ── The logo ────────────────────────────────────────────────────────────────

const inkedLogos = new WeakMap<PreparedLogo, Map<string, HTMLCanvasElement>>()

/** The logo's shape filled with one colour, for a logo that would vanish into the canvas. */
function inkLogo(logo: PreparedLogo, color: string): HTMLCanvasElement {
  let byColor = inkedLogos.get(logo)
  if (!byColor) inkedLogos.set(logo, (byColor = new Map()))
  let canvas = byColor.get(color)
  if (!canvas) {
    canvas = document.createElement('canvas')
    canvas.width = logo.image.width
    canvas.height = logo.image.height
    const c = canvas.getContext('2d')!
    c.drawImage(logo.image, 0, 0)
    c.globalCompositeOperation = 'source-in'
    c.fillStyle = color
    c.fillRect(0, 0, canvas.width, canvas.height)
    byColor.set(color, canvas)
  }
  return canvas
}

function drawLogo(ctx: CanvasRenderingContext2D, scene: Scene, t: number, logo: PreparedLogo | null) {
  const since = t - T.real
  if (since <= 0) return
  const { logoRect: r, theme } = scene
  // Grows out of the handwriting it replaces, then settles with one soft overshoot.
  const from = clamp01(scene.label.width / r.w)
  const k = 1 - (1 - from) * 0.5 * Math.exp(-11 * since) - 0.05 * Math.exp(-8 * since) * Math.sin(16 * since)
  ctx.save()
  ctx.globalAlpha = clamp01((since - 0.03) / 0.16)
  ctx.translate(r.x + r.w / 2, r.y + r.h / 2)
  ctx.scale(k, k)
  if (logo) {
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(scene.inked ? inkLogo(logo, theme.ink) : logo.image, -r.w / 2, -r.h / 2, r.w, r.h)
  }
  ctx.restore()
}

// ── Selection ───────────────────────────────────────────────────────────────

/** tldraw's selection box: it lands on the sketch, then tightens onto the logo. */
function drawSelection(ctx: CanvasRenderingContext2D, scene: Scene, t: number) {
  if (t < T.select || t > T.deselect + 0.12) return
  const { box, logoRect, theme, m } = scene
  const tighten = realness(t)
  const pad = 0.012 * m
  const from = { x: box.x - pad, y: box.y - pad, w: box.w + pad * 2, h: box.h + pad * 2 }
  const to = { x: logoRect.x - pad, y: logoRect.y - pad, w: logoRect.w + pad * 2, h: logoRect.h + pad * 2 }
  const mix = (a: number, b: number) => a + (b - a) * tighten
  const r = { x: mix(from.x, to.x), y: mix(from.y, to.y), w: mix(from.w, to.w), h: mix(from.h, to.h) }
  const appear = clamp01((t - T.select) / 0.08)
  const leave = clamp01((t - T.deselect) / 0.12)

  ctx.save()
  ctx.globalAlpha = appear * (1 - leave)
  ctx.strokeStyle = theme.selection
  ctx.lineWidth = 0.0028 * m
  ctx.strokeRect(r.x, r.y, r.w, r.h)
  const handle = 0.013 * m
  ctx.fillStyle = theme.handle
  for (const [hx, hy] of [
    [r.x, r.y],
    [r.x + r.w, r.y],
    [r.x + r.w, r.y + r.h],
    [r.x, r.y + r.h],
  ]) {
    ctx.beginPath()
    ctx.roundRect(hx - handle / 2, hy - handle / 2, handle, handle, handle * 0.22)
    ctx.fill()
    ctx.stroke()
  }
  ctx.restore()
}

// ── The note ────────────────────────────────────────────────────────────────

function drawNote(ctx: CanvasRenderingContext2D, scene: Scene, t: number) {
  const { note } = scene
  if (!note || t < T.arrow[0]) return
  ctx.save()
  ctx.fillStyle = note.color
  const size = scene.penSize * 0.9
  stroke(ctx, scene, 'arrow', note.arrow, easePen(span(t, T.arrow)), size)
  const head = span(t, T.arrowHead)
  stroke(ctx, scene, 'headA', note.headA, clamp01(head * 2), size)
  stroke(ctx, scene, 'headB', note.headB, clamp01(head * 2 - 1), size)
  // The note leans the way quick handwriting does.
  ctx.translate(note.x, note.y)
  ctx.rotate((-4 * Math.PI) / 180)
  write(ctx, note.text, 0, 0, note.size, note.width, span(t, T.note))
  ctx.restore()
}

// ── Cursors ─────────────────────────────────────────────────────────────────

type XY = [number, number]
const lerp = (a: XY, b: XY, k: number): XY => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]

/** Where tldraw's cursor is: it travels between jobs and rides the pen while drawing. */
function hostPosition(scene: Scene, t: number): XY {
  const { box, label, note, m, H } = scene
  // Far enough left that the name tag is off the frame too: the first frame has to be empty.
  const off: XY = [-0.32 * m, H * 0.78]
  const boxStart: XY = [scene.boxStroke[0][0], scene.boxStroke[0][1]]
  const labelAt = (k: number): XY => [label.x + label.width * k, label.y + Math.sin(k * 40) * label.size * 0.08]
  const selectAt: XY = [box.x + box.w * 0.86, box.y + box.h * 0.8]

  if (t < T.enter[1]) return lerp(off, boxStart, easeOut(span(t, T.enter)))
  if (t < T.box[1]) return tip(scene.boxStroke, easePen(span(t, T.box)))
  const boxEnd = tip(scene.boxStroke, 1)
  if (t < T.label[0]) return lerp(boxEnd, labelAt(0), easeInOut(span(t, [T.box[1], T.label[0]])))
  if (t < T.label[1]) return labelAt(span(t, T.label))
  if (t < T.toArrow[0]) return lerp(labelAt(1), selectAt, easeInOut(span(t, T.toSelect)))
  if (!note) return lerp(selectAt, scene.hostRest, easeInOut(span(t, [T.toArrow[0], T.rest[1]])))

  const arrowStart: XY = [note.arrow[0][0], note.arrow[0][1]]
  const noteAt = (k: number): XY => [note.x + note.width * k, note.y - note.width * k * 0.07 + Math.sin(k * 36) * note.size * 0.08]
  if (t < T.arrow[0]) return lerp(selectAt, arrowStart, easeInOut(span(t, T.toArrow)))
  if (t < T.arrow[1]) return tip(note.arrow, easePen(span(t, T.arrow)))
  if (t < T.toNote[0]) {
    // Two flicks for the arrowhead, each out from the tip.
    const head = span(t, T.arrowHead)
    return head < 0.5 ? tip(note.headA, head * 2) : tip(note.headB, head * 2 - 1)
  }
  if (t < T.note[0]) return lerp(tip(note.headB, 1), noteAt(0), easeInOut(span(t, T.toNote)))
  if (t < T.note[1]) return noteAt(span(t, T.note))
  return lerp(noteAt(1), scene.hostRest, easeInOut(span(t, T.rest)))
}

/** The customer's cursor: it arrives once the logo is real and settles beside it. */
function guestPosition(scene: Scene, t: number): XY | null {
  if (t < T.guestEnter[0]) return null
  const { W, H, m } = scene
  const from: XY = [W + 0.06 * m, H * 0.72]
  const k = easeOut(span(t, T.guestEnter))
  const [x, y] = lerp(from, scene.guestRest, k)
  // A slight arc on the way in, so it reads as a hand moving and not a tween.
  return [x, y - Math.sin(k * Math.PI) * 0.05 * m]
}

/** tldraw's collaborator cursor: a pointer in the person's colour with their name beside it. */
function drawCursor(ctx: CanvasRenderingContext2D, at: XY | null, color: string, name: string, m: number, rightEdge: number) {
  if (!at) return
  const u = 0.0028 * m
  ctx.save()
  ctx.translate(at[0], at[1])

  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(0, 17 * u)
  ctx.lineTo(4.6 * u, 12.9 * u)
  ctx.lineTo(11.8 * u, 12.9 * u)
  ctx.closePath()
  ctx.lineJoin = 'round'
  ctx.lineWidth = 2.6 * u
  ctx.strokeStyle = '#ffffff'
  ctx.stroke()
  ctx.fillStyle = color
  ctx.fill()

  const size = 0.028 * m
  ctx.font = `500 ${size}px ${FONT_TYPE}`
  const padX = size * 0.55
  const tagW = ctx.measureText(name).width + padX * 2
  const tagH = size * 1.62
  // The name hangs to the pointer's lower right, and tucks left if it would leave the frame.
  let tagX = 10 * u
  const overflow = at[0] + tagX + tagW - (rightEdge - 0.02 * m)
  if (overflow > 0 && at[0] < rightEdge) tagX -= Math.min(overflow, tagW)
  const tagY = 15 * u
  ctx.beginPath()
  ctx.roundRect(tagX, tagY, tagW, tagH, size * 0.42)
  ctx.fillStyle = color
  ctx.fill()
  ctx.fillStyle = '#ffffff'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText(name, tagX + padX, tagY + tagH / 2 + size * 0.04)
  ctx.restore()
}

// ── Caption ─────────────────────────────────────────────────────────────────

function drawCaption(ctx: CanvasRenderingContext2D, scene: Scene, t: number) {
  const { caption, theme, W, m } = scene
  if (!caption) return
  const arrive = easeOut(span(t, T.captionIn))
  const leave = span(t, T.captionOut)
  if (arrive <= 0 || leave >= 1) return
  ctx.save()
  ctx.globalAlpha = arrive * (1 - leave)
  ctx.font = `600 ${caption.size}px ${FONT_TYPE}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = theme.ink
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${-0.015 * caption.size}px`
  ctx.fillText(caption.text, W / 2, caption.y + (1 - arrive) * 0.012 * m)
  ctx.restore()
}
