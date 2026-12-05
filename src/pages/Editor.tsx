import 'dialkit/styles.css'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Field, Group, SliderRow, Swatches, SwitchRow, TextRow } from '../components/controls'
import { Icon } from '../components/Icon'
import { Segmented } from '../components/Segmented'
import { ExportDialog } from '../components/ExportDialog'
import { Stage } from '../components/Stage'
import { PALETTE, SWATCHES, THEMES, nearestPaletteKey, type PaletteKey } from '../lib/brand'
import { hexToRgb } from '../lib/color'
import { getLogo, getProject, importProject, putLogo, updateProject } from '../lib/db'
import { pullShared, pushShared } from '../lib/share'
import { canExportVideo, renderThumbnail } from '../lib/export'
import { ACCEPTED_TYPES, isAcceptedFile, lowContrastShare, prepareLogo, type PreparedLogo } from '../lib/logo'
import { loadSampleLogo, SAMPLE_LOGOS } from '../lib/samples'
import { CUSTOMER_MAX, FORMATS, defaultCaption, getFormat, type CanvasTheme, type LogoTone, type ProjectRecord, type Settings } from '../lib/types'

type SaveState = 'saved' | 'saving' | 'error'

const CURSOR_OPTIONS: (PaletteKey | 'auto')[] = ['auto', ...SWATCHES.filter((k) => k !== 'blue')]

/**
 * One announcement: the preview on the left, the panel on the right. The panel runs in
 * the order a person works: the logo, the words, the look, then the sizes to export.
 */
/** Sends this computer's copy of a video to the server. */
async function pushCurrent(id: string) {
  const current = await getProject(id)
  if (current) await pushShared(current, await getLogo(id))
}

/** Light or dark, as the system has it, and again when it changes. */
function useSystemTheme(): 'light' | 'dark' {
  const [dark, setDark] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches)
  useEffect(() => {
    const query = matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => setDark(query.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])
  return dark ? 'dark' : 'light'
}

export function Editor() {
  const systemTheme = useSystemTheme()
  const { id } = useParams<{ id: string }>()
  const [project, setProject] = useState<ProjectRecord | null>(null)
  const [notFound, setNotFound] = useState(false)
  const [settings, setSettings] = useState<Settings | null>(null)
  const [name, setName] = useState('')
  const [logo, setLogo] = useState<PreparedLogo | null>(null)
  const [logoName, setLogoName] = useState<string | null>(null)
  const [logoError, setLogoError] = useState<string | null>(null)
  const [saveState, setSaveState] = useState<SaveState>('saved')
  const [shared, setShared] = useState(false)
  // Read by the delayed save, which must not restart when sharing turns on.
  const sharedRef = useRef(false)
  sharedRef.current = shared
  const [linkState, setLinkState] = useState<'idle' | 'working' | 'copied' | 'failed'>('idle')
  const [exporting, setExporting] = useState(false)
  const [allSizes, setAllSizes] = useState(false)
  const [samplesOpen, setSamplesOpen] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  // ── Load ──
  useEffect(() => {
    if (!id) return
    let cancelled = false
    ;(async () => {
      let p = await getProject(id)
      // A video opened from a link isn't on this computer yet, and a shared one may have
      // been changed by someone else since. The newer copy wins.
      if (!p || p.shared) {
        const remote = await pullShared(id)
        if (remote && (!p || remote.project.updatedAt > p.updatedAt)) {
          await importProject(remote.project, remote.logo)
          p = await getProject(id)
        }
      }
      if (cancelled) return
      if (!p) {
        setNotFound(true)
        return
      }
      setShared(!!p.shared)
      let prepared: PreparedLogo | null = null
      const blob = await getLogo(id)
      if (blob) {
        try {
          prepared = await prepareLogo(blob)
        } catch (e) {
          setLogoError((e as Error).message)
        }
      }
      if (cancelled) return
      setProject(p)
      setLogo(prepared)
      setSettings(p.settings)
      setName(p.name)
      setLogoName(p.logoName)
    })()
    return () => {
      cancelled = true
    }
  }, [id])

  // ── Autosave ──
  // Only save after a real change, so opening a video doesn't bump its "edited" time.
  const [logoVersion, setLogoVersion] = useState(0)
  const lastSaved = useRef<string | null>(null)
  useEffect(() => {
    if (!id || !settings) return
    const key = JSON.stringify([settings, name, logoName, logoVersion])
    if (lastSaved.current === null) lastSaved.current = key
    if (lastSaved.current === key) return
    lastSaved.current = key
    setSaveState('saving')
    const save = async () => {
      pendingSave.current = null
      try {
        const thumbnail = await renderThumbnail(settings, logo)
        await updateProject(id, { settings, name: name.trim() || 'Untitled', logoName, thumbnail })
        if (sharedRef.current) await pushCurrent(id)
        setSaveState('saved')
      } catch {
        setSaveState('error')
      }
    }
    pendingSave.current = save
    const t = setTimeout(save, 600)
    return () => clearTimeout(t)
  }, [id, settings, name, logo, logoName, logoVersion])

  /** Copies the link, and from then on every save also goes to everyone who has it. */
  const copyLink = async () => {
    if (!id) return
    setLinkState('working')
    try {
      await updateProject(id, { shared: true })
      await pushCurrent(id)
      setShared(true)
      await navigator.clipboard?.writeText(location.href).catch(() => {})
      setLinkState('copied')
    } catch {
      if (!shared) await updateProject(id, { shared: false })
      setLinkState('failed')
    }
    setTimeout(() => setLinkState('idle'), 2400)
  }

  // Flush an unsaved change when leaving the editor.
  const pendingSave = useRef<(() => void) | null>(null)
  useEffect(() => {
    // Also when the tab is closed or put away, which never unmounts anything.
    const flush = () => document.visibilityState === 'hidden' && pendingSave.current?.()
    document.addEventListener('visibilitychange', flush)
    return () => {
      document.removeEventListener('visibilitychange', flush)
      pendingSave.current?.()
    }
  }, [])

  const patch = useCallback((change: Partial<Settings>) => {
    setSettings((s) => (s ? { ...s, ...change } : s))
  }, [])

  /** The caption follows the customer's name until someone writes their own. */
  const renameCustomer = (customer: string) => {
    setSettings((s) => {
      if (!s) return s
      const followed = s.caption === defaultCaption(s.customer)
      return { ...s, customer, caption: followed ? defaultCaption(customer) : s.caption }
    })
  }

  const handleFile = useCallback(
    async (file: File) => {
      if (!id) return
      if (!isAcceptedFile(file)) {
        setLogoError('That file type won’t work. Choose an SVG or a PNG.')
        return
      }
      setLogoError(null)
      try {
        const prepared = await prepareLogo(file)
        await putLogo(id, file)
        // Written now, not with the delayed save: a tab closed straight after choosing a logo keeps it.
        await updateProject(id, { logoName: file.name })
        setLogo(prepared)
        setLogoName(file.name)
        setLogoVersion((v) => v + 1)
        setSettings((s) => (s ? { ...s, logoX: 0, logoY: 0 } : s))
      } catch (e) {
        setLogoError((e as Error).message)
      }
    },
    [id],
  )

  const handleSample = useCallback(
    async (fileName: string) => {
      const sample = SAMPLE_LOGOS.find((s) => s.fileName === fileName)
      if (!sample) return
      try {
        await handleFile(await loadSampleLogo(sample))
      } catch (e) {
        setLogoError((e as Error).message)
      }
    },
    [handleFile],
  )

  if (notFound) {
    return (
      <div className="centered">
        <p>This video isn’t here. Its link may be wrong, or nobody has shared it yet.</p>
        <Link to="/" className="button">
          Back to all videos
        </Link>
      </div>
    )
  }
  if (!project || !settings) return null

  const selectedFormats = FORMATS.filter((f) => settings.formats.includes(f.id))
  const previewFormat = selectedFormats.find((f) => f.id === settings.previewFormat) ?? selectedFormats[0] ?? getFormat('landscape')
  const stageFormats = allSizes && selectedFormats.length > 1 ? selectedFormats : [previewFormat]
  const exportSupported = canExportVideo()

  const background = hexToRgb(THEMES[settings.canvas].background)
  const hidden = logo ? lowContrastShare(logo, background) : 0
  const autoInked = settings.logoTone === 'auto' && hidden > 0.25
  const hardToSee = settings.logoTone === 'original' && hidden > 0.25
  const guestAuto = PALETTE[nearestPaletteKey(logo?.brandColors[0] ?? PALETTE.violet)]
  const moved = settings.logoX !== 0 || settings.logoY !== 0

  return (
    <div className="editor">
      <header className="topbar">
        <div className="topbar-left">
          <Link to="/" className="button ghost icon-only" aria-label="All videos" title="All videos">
            <Icon name="back" />
          </Link>
          <input className="title-input" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} aria-label="Video name" />
          <span className={`save-state ${saveState}`} role="status">
            {saveState === 'saving' ? 'Saving' : saveState === 'error' ? 'Not saved' : shared ? 'Saved for everyone with the link' : 'Saved on this computer'}
          </span>
        </div>
        <div className="topbar-actions">
          <button className="button" onClick={copyLink} disabled={linkState === 'working'} title="Anyone with the link can open this video and change it">
            {linkState === 'copied' ? 'Link copied' : linkState === 'failed' ? 'Couldn’t share, try again' : 'Copy link'}
          </button>
        <button
          className="button primary"
          disabled={!logo || selectedFormats.length === 0 || !exportSupported}
          title={!exportSupported ? 'Video export needs a recent Chrome, Edge or Safari' : undefined}
          onClick={() => setExporting(true)}
        >
          {selectedFormats.length > 1 ? `Export ${selectedFormats.length} videos` : 'Export video'}
        </button>
        </div>
      </header>

      <div className="editor-body">
        <main className="editor-main">
          <div className="format-tabs">
            <div className="tabs" role="tablist" aria-label="Preview size">
              {selectedFormats.length === 0 ? (
                <span className="muted">Choose a size to export and it previews here</span>
              ) : (
                selectedFormats.map((f) => (
                  <button
                    key={f.id}
                    role="tab"
                    aria-selected={!allSizes && f.id === previewFormat.id}
                    onClick={() => {
                      setAllSizes(false)
                      patch({ previewFormat: f.id })
                    }}
                  >
                    <RatioIcon w={f.width} h={f.height} />
                    {f.ratio}
                  </button>
                ))
              )}
              {selectedFormats.length > 1 && (
                <button role="tab" aria-selected={allSizes} onClick={() => setAllSizes(true)}>
                  All sizes
                </button>
              )}
            </div>
            <span className="muted tabular">
              {allSizes ? `${selectedFormats.length} sizes, one clock` : `${previewFormat.label}, ${previewFormat.width} × ${previewFormat.height}`}
            </span>
          </div>
          <Stage settings={settings} logo={logo} formats={stageFormats} onChange={patch} onDropFile={handleFile} />
        </main>

        <aside className="panel dialkit-root" data-theme={systemTheme} aria-label="Settings">
          <Group title="Logo">
            <input
              ref={fileInput}
              type="file"
              accept={ACCEPTED_TYPES}
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) handleFile(file)
                e.target.value = ''
              }}
            />
            {logo ? (
              <div className="logo-file">
                <div className="logo-file-thumb">
                  <LogoThumb logo={logo} />
                </div>
                <div className="logo-file-name" title={logoName ?? ''}>
                  {logoName ?? 'Logo'}
                </div>
                <button className="button small" onClick={() => fileInput.current?.click()}>
                  Replace
                </button>
              </div>
            ) : (
              <button className="dropzone" onClick={() => fileInput.current?.click()}>
                <strong>Choose the customer’s logo</strong>
                <span>SVG or PNG, or drop it on the preview</span>
              </button>
            )}
            {SAMPLE_LOGOS.length > 0 && (
              <div className="samples">
                <button className="disclosure" aria-expanded={samplesOpen} onClick={() => setSamplesOpen((v) => !v)}>
                  Try a sample logo
                </button>
                {samplesOpen && (
                  <div className="sample-grid">
                    {SAMPLE_LOGOS.map((s) => (
                      <button key={s.fileName} className="sample" title={s.name} aria-label={s.name} onClick={() => handleSample(s.fileName)}>
                        <img src={s.url} alt="" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
            {logoError && <p className="notice error">{logoError}</p>}
            {logo?.isOpaque && <p className="notice">This image has a solid background, so it shows as a box. Ask for a transparent PNG or an SVG.</p>}

            <SliderRow label="Size" value={settings.logoScale} min={0.2} max={0.6} onChange={(v) => patch({ logoScale: v })} />
            <Field
              label="Colours"
              hint={
                autoInked
                  ? 'Shown in one colour, because its own colours would vanish into the canvas.'
                  : hardToSee
                    ? 'Part of this logo is hard to see on this canvas. Try One colour, or the other canvas.'
                    : undefined
              }
            >
              <Segmented<LogoTone>
                label="Logo colours"
                value={settings.logoTone}
                onChange={(v) => patch({ logoTone: v })}
                options={[
                  { value: 'auto', label: 'Auto' },
                  { value: 'original', label: 'Its own' },
                  { value: 'ink', label: 'One colour' },
                ]}
              />
            </Field>
            {moved && (
              <button className="button small ghost" onClick={() => patch({ logoX: 0, logoY: 0 })}>
                <Icon name="center" />
                Back to the centre
              </button>
            )}
          </Group>

          <Group title="Words">
            <TextRow label="Customer" value={settings.customer} max={CUSTOMER_MAX} placeholder="Acme" onChange={renameCustomer} />
            <TextRow label="Note" value={settings.note} max={22} placeholder="No note" onChange={(v) => patch({ note: v })} />
            <TextRow label="Caption" value={settings.caption} max={64} placeholder="No caption" onChange={(v) => patch({ caption: v })} />
          </Group>

          <Group
            title="Look"
            aside={
              <button className="button small ghost" onClick={() => patch({ seed: (settings.seed % 99) + 1 })} title="Draw every line again, a little differently">
                <Icon name="redraw" />
                Redraw
              </button>
            }
          >
            <Field label="Canvas">
              <Segmented<CanvasTheme>
                label="Canvas"
                value={settings.canvas}
                onChange={(v) => patch({ canvas: v })}
                options={[
                  { value: 'light', label: 'Light' },
                  { value: 'dark', label: 'Dark' },
                ]}
              />
            </Field>
            <Field label="Note colour">
              <Swatches<PaletteKey> label="Note colour" value={settings.noteColor} options={SWATCHES} onChange={(v) => patch({ noteColor: v })} />
            </Field>
            <Field label="Customer’s cursor">
              <Swatches<PaletteKey | 'auto'> label="Customer’s cursor colour" value={settings.cursorColor} options={CURSOR_OPTIONS} auto={guestAuto} onChange={(v) => patch({ cursorColor: v })} />
            </Field>
            <SwitchRow label="Dot grid" checked={settings.grid} onChange={(v) => patch({ grid: v })} />
          </Group>

          <Group title="Sizes to export">
            <div className="formats">
              {FORMATS.map((f) => {
                const checked = settings.formats.includes(f.id)
                return (
                  <label key={f.id} className="format">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => patch({ formats: checked ? settings.formats.filter((x) => x !== f.id) : [...settings.formats, f.id] })}
                    />
                    <RatioIcon w={f.width} h={f.height} />
                    <span className="format-text">
                      <span className="format-title">
                        {f.label} <span className="muted">{f.ratio}</span>
                      </span>
                      <span className="format-use">{f.use}</span>
                    </span>
                  </label>
                )
              })}
            </div>
            {!exportSupported && <p className="notice">Video export needs a recent Chrome, Edge or Safari.</p>}
          </Group>
        </aside>
      </div>

      {exporting && <ExportDialog projectName={name} settings={settings} logo={logo} formats={selectedFormats} onClose={() => setExporting(false)} />}
    </div>
  )
}

function RatioIcon({ w, h }: { w: number; h: number }) {
  const max = 14
  const s = max / Math.max(w, h)
  return (
    <span className="ratio-icon" aria-hidden>
      <span style={{ width: Math.round(w * s), height: Math.round(h * s) }} />
    </span>
  )
}

function LogoThumb({ logo }: { logo: PreparedLogo }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current!
    const size = 80
    c.width = size
    c.height = size
    const ctx = c.getContext('2d')!
    ctx.clearRect(0, 0, size, size)
    const k = Math.min((size * 0.8) / logo.width, (size * 0.8) / logo.height)
    const w = logo.width * k
    const h = logo.height * k
    ctx.drawImage(logo.image, (size - w) / 2, (size - h) / 2, w, h)
  }, [logo])
  return <canvas ref={ref} />
}
