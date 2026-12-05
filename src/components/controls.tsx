import { Slider as DialSlider, TextControl, Toggle } from 'dialkit'
import type { KeyboardEvent, ReactNode } from 'react'
import { PALETTE, PALETTE_LABELS, type PaletteKey } from '../lib/brand'

// The panel's rows. Sliders, switches and text rows are DialKit's, the same rows the
// Design Studio's tool panels use, so a value is dragged, typed or stepped the same way
// everywhere. The segmented control and the swatches are built here to sit beside them.
// Nothing is borrowed from the operating system, so a row looks the same on every machine.

/** A titled group in the panel. */
export function Group({ title, children, aside }: { title: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="group">
      <div className="group-head">
        <h3>{title}</h3>
        {aside}
      </div>
      <div className="group-body">{children}</div>
    </section>
  )
}

/** A label above a control, with an optional line of help under it. */
export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: ReactNode }) {
  return (
    <div className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </div>
  )
}

/** Moves focus and selection together, the way a native radio group does. */
function radioKeys<T>(e: KeyboardEvent, values: T[], current: T, onChange: (v: T) => void) {
  const delta = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
  if (!delta) return
  e.preventDefault()
  const next = values[(values.indexOf(current) + delta + values.length) % values.length]
  onChange(next)
  const group = e.currentTarget as HTMLElement
  requestAnimationFrame(() => group.querySelector<HTMLElement>('[aria-checked="true"]')?.focus())
}

/** A few options, one chosen. */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
}) {
  return (
    <div
      className="segmented"
      role="radiogroup"
      aria-label={label}
      onKeyDown={(e) => radioKeys(e, options.map((o) => o.value), value, onChange)}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          tabIndex={value === o.value ? 0 : -1}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** A row of tldraw's own colours. `auto`, when offered, lets the logo decide. */
export function Swatches<T extends PaletteKey | 'auto'>({
  label,
  value,
  options,
  auto,
  onChange,
}: {
  label: string
  value: T
  options: T[]
  /** The colour `auto` currently resolves to, shown inside its swatch. */
  auto?: string
  onChange: (v: T) => void
}) {
  return (
    <div className="swatches" role="radiogroup" aria-label={label} onKeyDown={(e) => radioKeys(e, options, value, onChange)}>
      {options.map((key) => (
        <button
          key={key}
          type="button"
          role="radio"
          aria-checked={value === key}
          aria-label={key === 'auto' ? 'From the logo' : PALETTE_LABELS[key as PaletteKey]}
          title={key === 'auto' ? 'From the logo' : PALETTE_LABELS[key as PaletteKey]}
          tabIndex={value === key ? 0 : -1}
          className={key === 'auto' ? 'swatch auto' : 'swatch'}
          style={{ '--swatch': key === 'auto' ? auto : PALETTE[key as PaletteKey] } as React.CSSProperties}
          onClick={() => onChange(key)}
        >
          {key === 'auto' && 'Auto'}
        </button>
      ))}
    </div>
  )
}

/** An on or off setting: DialKit's toggle row. */
export function SwitchRow(props: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return <Toggle {...props} />
}

/**
 * A number on a rail: DialKit's slider row. Drag anywhere on the row, click the value to
 * type one, arrows step it. `percent` shows a 0 – 1 range of the setting as 0 – 100%.
 */
export function SliderRow({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  onChange: (v: number) => void
}) {
  const percent = Math.round(((value - min) / (max - min)) * 100)
  return <DialSlider label={label} value={percent} min={0} max={100} step={1} unit="%" onChange={(p) => onChange(min + (p / 100) * (max - min))} />
}

/** One line of text with a length budget: DialKit's text row. */
export function TextRow({
  label,
  value,
  placeholder,
  max,
  onChange,
}: {
  label: string
  value: string
  placeholder?: string
  max: number
  onChange: (v: string) => void
}) {
  return <TextControl label={label} value={value} placeholder={placeholder} onChange={(v) => onChange(v.replace(/\n/g, ' ').slice(0, max))} />
}
