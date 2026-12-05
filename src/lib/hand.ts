import { getStroke } from 'perfect-freehand'

/**
 * Hand-drawn lines, made the way the tldraw editor makes them: a list of points with
 * pressure goes through perfect-freehand, which returns the outline of an ink stroke.
 * The points here come from seeded noise instead of a pointer, so the same seed always
 * draws the same line and an export matches its preview frame for frame.
 */

export type Point = [x: number, y: number, pressure: number]

/** Small deterministic generator, so a seed fully decides a drawing. */
function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Smooth 1D noise in -1 – 1: random values every unit, eased between. */
export function makeNoise(seed: number) {
  const random = mulberry32(seed)
  const table = Array.from({ length: 256 }, () => random() * 2 - 1)
  return (x: number) => {
    const i = Math.floor(x)
    const f = x - i
    const a = table[((i % 256) + 256) % 256]
    const b = table[(((i + 1) % 256) + 256) % 256]
    return a + (b - a) * (f * f * (3 - 2 * f))
  }
}

/**
 * A rounded rectangle as a person draws one: clockwise from the top-left corner, a
 * little wobble along the way, and a short overshoot past the start.
 */
export function boxPoints(x: number, y: number, w: number, h: number, radius: number, wobble: number, seed: number): Point[] {
  const noise = makeNoise(seed)
  const pressure = makeNoise(seed + 7)
  const r = Math.min(radius, w / 2, h / 2)
  const straightW = w - 2 * r
  const straightH = h - 2 * r
  const arc = (Math.PI / 2) * r
  const perimeter = 2 * (straightW + straightH) + 4 * arc
  const total = perimeter * 1.045
  const step = Math.max(2, Math.min(w, h) / 36)
  const count = Math.ceil(total / step)
  const points: Point[] = []

  // Position and outward normal at a distance along the outline, starting after the top-left corner.
  const at = (distance: number): [number, number, number, number] => {
    let d = ((distance % perimeter) + perimeter) % perimeter
    const corner = (cx: number, cy: number, startAngle: number): [number, number, number, number] => {
      const a = startAngle + (d / arc) * (Math.PI / 2)
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, Math.cos(a), Math.sin(a)]
    }
    if (d < straightW) return [x + r + d, y, 0, -1]
    d -= straightW
    if (d < arc) return corner(x + w - r, y + r, -Math.PI / 2)
    d -= arc
    if (d < straightH) return [x + w, y + r + d, 1, 0]
    d -= straightH
    if (d < arc) return corner(x + w - r, y + h - r, 0)
    d -= arc
    if (d < straightW) return [x + w - r - d, y + h, 0, 1]
    d -= straightW
    if (d < arc) return corner(x + r, y + h - r, Math.PI / 2)
    d -= arc
    if (d < straightH) return [x, y + h - r - d, -1, 0]
    d -= straightH
    return corner(x + r, y + r, Math.PI)
  }

  for (let i = 0; i <= count; i++) {
    const distance = (i / count) * total
    const [px, py, nx, ny] = at(distance)
    // Slow drift plus a finer tremor; the drift is what stops the ends from meeting exactly.
    const off = (noise(distance / (wobble * 28)) * 1 + noise(100 + distance / (wobble * 7)) * 0.35) * wobble
    points.push([px + nx * off, py + ny * off, 0.5 + pressure(distance / (wobble * 18)) * 0.22])
  }
  return points
}

/** A curved stroke from one point to another, bowed through a control point. */
export function curvePoints(from: [number, number], control: [number, number], to: [number, number], wobble: number, seed: number): Point[] {
  const noise = makeNoise(seed)
  const length = Math.hypot(control[0] - from[0], control[1] - from[1]) + Math.hypot(to[0] - control[0], to[1] - control[1])
  const count = Math.max(8, Math.ceil(length / Math.max(2, wobble * 2)))
  const points: Point[] = []
  for (let i = 0; i <= count; i++) {
    const t = i / count
    const u = 1 - t
    const px = u * u * from[0] + 2 * u * t * control[0] + t * t * to[0]
    const py = u * u * from[1] + 2 * u * t * control[1] + t * t * to[1]
    const off = noise(t * 5) * wobble * 0.6
    points.push([px + off, py - off, 0.42 + Math.sin(t * Math.PI) * 0.25])
  }
  return points
}

/** The first `fraction` of a stroke, cut between two points so it grows smoothly. */
export function partial(points: Point[], fraction: number): Point[] {
  if (fraction >= 1) return points
  const position = Math.max(0, fraction) * (points.length - 1)
  const whole = Math.floor(position)
  const rest = position - whole
  const out = points.slice(0, whole + 1)
  const next = points[whole + 1]
  if (next && rest > 0) {
    const last = points[whole]
    out.push([last[0] + (next[0] - last[0]) * rest, last[1] + (next[1] - last[1]) * rest, last[2] + (next[2] - last[2]) * rest])
  }
  return out
}

/** Where the pen is after drawing `fraction` of a stroke. */
export function tip(points: Point[], fraction: number): [number, number] {
  const cut = partial(points, fraction)
  const last = cut[cut.length - 1]
  return [last[0], last[1]]
}

/** The filled outline of an ink stroke through `points`. */
export function inkPath(points: Point[], size: number, complete: boolean): Path2D {
  const outline = getStroke(points, {
    size,
    thinning: 0.55,
    smoothing: 0.62,
    streamline: 0.4,
    simulatePressure: false,
    last: complete,
    start: { taper: size * 1.5 },
    end: { taper: complete ? size * 2 : 0 },
  })
  const path = new Path2D()
  if (outline.length < 2) return path
  path.moveTo(outline[0][0], outline[0][1])
  for (let i = 0; i < outline.length; i++) {
    const [x0, y0] = outline[i]
    const [x1, y1] = outline[(i + 1) % outline.length]
    path.quadraticCurveTo(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2)
  }
  path.closePath()
  return path
}
