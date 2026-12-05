import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import type { PreparedLogo } from '../lib/logo'
import { logoBounds, prepareBrand, renderFrame } from '../lib/render'
import { POSTER_TIME, STAGES, T } from '../lib/timeline'
import { LOOP_SECONDS, type Format, type Settings } from '../lib/types'
import { Icon } from './Icon'

const PADDING = 40
const GAP = 24
const NUDGE_LIMIT = 0.08

/**
 * The live preview: one frame, or every chosen size side by side on one clock, with
 * the timeline under it. It owns playback so the panel doesn't re-render every frame.
 *
 * The logo can be handled on the frame itself. Drag it to nudge it, scroll or pinch to
 * resize it, or focus the frame and use the arrow keys.
 */
export function Stage({
  settings,
  logo,
  formats,
  onChange,
  onDropFile,
}: {
  settings: Settings
  logo: PreparedLogo | null
  /** One format for a single preview, several for the side-by-side check. */
  formats: Format[]
  onChange: (patch: Partial<Settings>) => void
  onDropFile: (file: File) => void
}) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvases = useRef(new Map<string, HTMLCanvasElement>())
  const [box, setBox] = useState({ w: 0, h: 0 })
  const [playing, setPlaying] = useState(true)
  const [time, setTime] = useState(0)
  const [dragOver, setDragOver] = useState(false)
  const [ready, setReady] = useState(false)

  // Latest values for the animation loop without restarting it.
  const live = useRef({ settings, logo, formats, time: 0, playing: true })
  live.current.settings = settings
  live.current.logo = logo
  live.current.formats = formats
  live.current.playing = playing

  useEffect(() => {
    prepareBrand().then(() => setReady(true))
  }, [])

  useLayoutEffect(() => {
    const el = wrapRef.current!
    const ro = new ResizeObserver(([entry]) => setBox({ w: entry.contentRect.width, h: entry.contentRect.height }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Fit the frames into the well: one shared height, widths by ratio.
  const single = formats.length === 1
  const availW = Math.max(0, box.w - PADDING * 2 - GAP * (formats.length - 1))
  const availH = Math.max(0, box.h - PADDING * 2 - (single ? 0 : 28))
  const ratioSum = formats.reduce((sum, f) => sum + f.width / f.height, 0)
  const frameH = Math.floor(Math.min(availH, availW / ratioSum))
  const sizes = formats.map((f) => ({ format: f, w: Math.floor((frameH * f.width) / f.height), h: frameH }))

  const draw = () => {
    const { settings, logo, time } = live.current
    const dpr = window.devicePixelRatio || 1
    for (const { format, w, h } of sizes) {
      const canvas = canvases.current.get(format.id)
      if (!canvas || !w || !h) continue
      const pw = Math.round(w * dpr)
      const ph = Math.round(h * dpr)
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw
        canvas.height = ph
      }
      const ctx = canvas.getContext('2d')!
      const scale = pw / format.width
      ctx.setTransform(scale, 0, 0, scale, 0, 0)
      // With no logo there is nothing to reveal, so the frame rests on the empty canvas.
      renderFrame(ctx, format.width, format.height, logo ? time / LOOP_SECONDS : 0, settings, logo)
    }
  }

  const seek = (seconds: number, pause = true) => {
    if (pause) setPlaying(false)
    live.current.time = ((seconds % LOOP_SECONDS) + LOOP_SECONDS) % LOOP_SECONDS
    setTime(live.current.time)
  }

  useEffect(() => {
    let raf = 0
    let last = performance.now()
    let lastReported = -1
    let drawn: { settings?: Settings; logo?: PreparedLogo | null; time?: number; dpr?: number } = {}
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      if (live.current.playing) live.current.time = (live.current.time + dt) % LOOP_SECONDS
      // A paused preview costs nothing: a frame is drawn only when something it shows changed.
      const { settings, logo, time } = live.current
      const dpr = window.devicePixelRatio
      if (drawn.settings !== settings || drawn.logo !== logo || drawn.time !== time || drawn.dpr !== dpr) {
        drawn = { settings, logo, time, dpr }
        draw()
      }
      const rounded = Math.round(live.current.time * 30) / 30
      if (rounded !== lastReported) {
        lastReported = rounded
        setTime(live.current.time)
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frameH, formats.map((f) => f.id).join(), ready])

  // Space plays and pauses from anywhere that isn't a control.
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      const target = e.target as HTMLElement
      if (e.code !== 'Space' || target.closest('input, textarea, button, [role="slider"], [role="radio"], [role="switch"]')) return
      e.preventDefault()
      setPlaying((p) => !p)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // ── Handling the logo on the frame ──
  const drag = useRef<{ x: number; y: number; logoX: number; logoY: number; perPixel: number } | null>(null)
  const clampNudge = (v: number) => Math.max(-NUDGE_LIMIT, Math.min(NUDGE_LIMIT, v))

  /** The logo is only on the canvas for part of the loop; handling it shows the moment it is. */
  const showLogo = () => {
    const t = live.current.time
    if (t < T.real + 0.4 || t > T.pan[0]) seek(POSTER_TIME)
    else setPlaying(false)
  }

  const overLogo = (e: PointerEvent<HTMLCanvasElement>, format: Format) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const k = format.width / rect.width
    const x = (e.clientX - rect.left) * k
    const y = (e.clientY - rect.top) * k
    const b = logoBounds(format.width, format.height, live.current.settings, live.current.logo)
    const pad = Math.min(format.width, format.height) * 0.03
    return x > b.x - pad && x < b.x + b.w + pad && y > b.y - pad && y < b.y + b.h + pad
  }

  const onPointerDown = (e: PointerEvent<HTMLCanvasElement>, format: Format) => {
    if (!logo || !overLogo(e, format)) return
    showLogo()
    e.currentTarget.setPointerCapture(e.pointerId)
    const rect = e.currentTarget.getBoundingClientRect()
    drag.current = {
      x: e.clientX,
      y: e.clientY,
      logoX: settings.logoX,
      logoY: settings.logoY,
      perPixel: format.width / rect.width / Math.min(format.width, format.height),
    }
  }

  const onPointerMove = (e: PointerEvent<HTMLCanvasElement>, format: Format) => {
    const d = drag.current
    if (!d) {
      e.currentTarget.style.cursor = logo && overLogo(e, format) ? 'grab' : ''
      return
    }
    onChange({
      logoX: clampNudge(d.logoX + (e.clientX - d.x) * d.perPixel),
      logoY: clampNudge(d.logoY + (e.clientY - d.y) * d.perPixel),
    })
  }

  const onFrameKey = (e: KeyboardEvent) => {
    if (!logo) return
    const step = e.shiftKey ? 0.01 : 0.002
    const moves: Record<string, Partial<Settings>> = {
      ArrowLeft: { logoX: clampNudge(settings.logoX - step) },
      ArrowRight: { logoX: clampNudge(settings.logoX + step) },
      ArrowUp: { logoY: clampNudge(settings.logoY - step) },
      ArrowDown: { logoY: clampNudge(settings.logoY + step) },
    }
    if (!(e.key in moves)) return
    e.preventDefault()
    showLogo()
    onChange(moves[e.key])
  }

  const wheel = useRef(onChange)
  wheel.current = onChange
  useEffect(() => {
    const el = wrapRef.current!
    const onWheel = (e: WheelEvent) => {
      if (!live.current.logo || !(e.target instanceof HTMLCanvasElement)) return
      e.preventDefault()
      const factor = e.ctrlKey ? 0.01 : 0.0015
      const next = Math.max(0.2, Math.min(0.6, live.current.settings.logoScale - e.deltaY * factor))
      wheel.current({ logoScale: next })
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  return (
    <div className="stage">
      <div
        ref={wrapRef}
        className={`stage-well ${dragOver ? 'drag-over' : ''}`}
        onDragOver={(e) => {
          e.preventDefault()
          setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragOver(false)
          const file = e.dataTransfer.files[0]
          if (file) onDropFile(file)
        }}
      >
        <div className="stage-frames" style={{ gap: GAP }}>
          {sizes.map(({ format, w, h }) => (
            <figure key={format.id} className="stage-frame" style={{ width: w }}>
              <canvas
                ref={(el) => {
                  if (el) canvases.current.set(format.id, el)
                  else canvases.current.delete(format.id)
                }}
                style={{ width: w, height: h }}
                tabIndex={single ? 0 : -1}
                role="img"
                aria-label={`Preview, ${format.label} ${format.ratio}${logo ? '. Arrow keys nudge the logo.' : ''}`}
                data-format={format.id}
                onPointerDown={(e) => onPointerDown(e, format)}
                onPointerMove={(e) => onPointerMove(e, format)}
                onPointerUp={() => (drag.current = null)}
                onPointerCancel={() => (drag.current = null)}
                onKeyDown={onFrameKey}
              />
              {!single && (
                <figcaption>
                  {format.ratio} <span>{format.width} × {format.height}</span>
                </figcaption>
              )}
              {!logo && single && (
                <div className="stage-placeholder">
                  <strong>Drop the customer's logo here</strong>
                  <span>SVG or PNG. A transparent background works best.</span>
                </div>
              )}
            </figure>
          ))}
        </div>
      </div>

      <Timeline time={logo ? time : 0} playing={playing && !!logo} idle={!logo} onPlay={() => setPlaying((p) => !p)} onSeek={seek} />
    </div>
  )
}

/**
 * Play, a scrubber and the loop's beats. The beats come from the same file the renderer
 * times itself by, so pressing one always lands on that moment of the video.
 */
function Timeline({ time, playing, idle, onPlay, onSeek }: { time: number; playing: boolean; idle: boolean; onPlay: () => void; onSeek: (s: number) => void }) {
  const track = useRef<HTMLDivElement>(null)
  const fromPointer = (e: PointerEvent) => {
    const rect = track.current!.getBoundingClientRect()
    onSeek(Math.max(0, Math.min(0.9999, (e.clientX - rect.left) / rect.width)) * LOOP_SECONDS)
  }
  const onKey = (e: KeyboardEvent) => {
    const frame = 1 / 30
    const moves: Record<string, number> = {
      ArrowRight: time + (e.shiftKey ? 0.5 : frame),
      ArrowLeft: time - (e.shiftKey ? 0.5 : frame),
      Home: 0,
      End: LOOP_SECONDS - frame,
    }
    if (!(e.key in moves)) return
    e.preventDefault()
    onSeek(Math.max(0, Math.min(LOOP_SECONDS - frame, moves[e.key])))
  }
  const current = STAGES.find((s) => time >= s.start && time < s.end) ?? STAGES[0]

  return (
    <div className={idle ? 'timeline idle' : 'timeline'} inert={idle}>
      <button className="button icon-only" onClick={onPlay} aria-label={playing ? 'Pause' : 'Play'} title={playing ? 'Pause (Space)' : 'Play (Space)'}>
        <Icon name={playing ? 'pause' : 'play'} />
      </button>
      <div className="timeline-main">
        <div
          ref={track}
          className="timeline-track"
          role="slider"
          tabIndex={0}
          aria-label="Timeline"
          aria-valuemin={0}
          aria-valuemax={LOOP_SECONDS}
          aria-valuenow={Number(time.toFixed(2))}
          aria-valuetext={`${time.toFixed(1)} seconds, ${current.label}`}
          onKeyDown={onKey}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            fromPointer(e)
          }}
          onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && fromPointer(e)}
        >
          {STAGES.map((s) => (
            <div
              key={s.id}
              className={`timeline-stage ${s.id === current.id ? 'current' : ''}`}
              style={{ left: `${(s.start / LOOP_SECONDS) * 100}%`, width: `${((s.end - s.start) / LOOP_SECONDS) * 100}%` }}
            />
          ))}
          <div className="timeline-head" style={{ left: `${(time / LOOP_SECONDS) * 100}%` }} />
        </div>
        <div className="timeline-labels">
          {STAGES.map((s) => (
            <button
              key={s.id}
              className={s.id === current.id ? 'current' : ''}
              style={{ left: `${(s.start / LOOP_SECONDS) * 100}%`, width: `${((s.end - s.start) / LOOP_SECONDS) * 100}%` }}
              onClick={() => onSeek(s.at)}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>
      <span className="timeline-time">
        {time.toFixed(1)} s
      </span>
    </div>
  )
}
