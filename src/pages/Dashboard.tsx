import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { Segmented } from '../components/Segmented'
import { NewProjectDialog } from '../components/NewProjectDialog'
import { THEMES } from '../lib/brand'
import { createProject, deleteProject, duplicateProject, listProjects } from '../lib/db'
import { isAcceptedFile } from '../lib/logo'
import { CUSTOMER_MAX, getFormat, type ProjectRecord } from '../lib/types'
import lockup from '../assets/tldraw.svg'

/** "walter-p-moore.svg" reads as "Walter P Moore": a dropped file names its own video. */
function nameFromFile(fileName: string): string {
  return fileName
    .replace(/\.\w+$/, '')
    .replace(/[-_]+(logo|wordmark|mark|black|white|dark|light|rgb|full)\b/gi, '')
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(' ')
    .slice(0, CUSTOMER_MAX)
}

type Sort = 'recent' | 'name'
type Show = 'all' | 'shared' | 'no-logo'

/** Lower case with the accents off, so "emile" finds Émile and "zaneta" finds Żaneta. */
const fold = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ł/gi, 'l')
    .toLowerCase()

export function Dashboard() {
  const [projects, setProjects] = useState<ProjectRecord[] | null>(null)
  const [creating, setCreating] = useState(false)
  // Search, order and filter live in the address, so Back and a pasted link keep them.
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const sort: Sort = params.get('sort') === 'name' ? 'name' : 'recent'
  const show: Show = params.get('show') === 'shared' ? 'shared' : params.get('show') === 'no-logo' ? 'no-logo' : 'all'
  const setParam = (key: string, value: string, fallback: string) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (value === fallback) next.delete(key)
        else next.set(key, value)
        return next
      },
      { replace: true },
    )
  const [dragOver, setDragOver] = useState(false)
  const [dropError, setDropError] = useState<string | null>(null)
  const navigate = useNavigate()

  // Dropping a logo anywhere on this page starts its video: the fastest way in.
  const onDrop = async (file: File | undefined) => {
    setDragOver(false)
    if (!file) return
    if (!isAcceptedFile(file)) {
      setDropError('That file type won’t work. Drop an SVG or a PNG.')
      return
    }
    const project = await createProject(nameFromFile(file.name), file)
    navigate(`/p/${project.id}`)
  }

  const refresh = useCallback(() => {
    listProjects().then(setProjects)
  }, [])

  useEffect(refresh, [refresh])

  const filtered = useMemo(() => {
    if (!projects) return projects
    const q = fold(query.trim())
    const shown = projects.filter(
      (p) =>
        (show === 'all' || (show === 'shared' ? !!p.shared : !p.logoName)) &&
        (!q || fold(p.name).includes(q) || fold(p.settings.customer).includes(q)),
    )
    // The list arrives newest first; by name it sorts the way a person alphabetises, accents and numbers included.
    return sort === 'name' ? shown.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })) : shown
  }, [projects, query, sort, show])
  const narrowed = !!query.trim() || show !== 'all'

  return (
    <div
      className={`dashboard ${dragOver ? 'drag-over' : ''}`}
      onDragOver={(e) => {
        e.preventDefault()
        setDragOver(true)
      }}
      onDragLeave={(e) => e.currentTarget === e.target && setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        void onDrop(e.dataTransfer.files[0])
      }}
    >
      <header className="topbar">
        <div className="brand">
          <img src={lockup} alt="tldraw" />
          <span>Customer announcements</span>
        </div>
        <button className="button primary" onClick={() => setCreating(true)}>
          <Icon name="plus" />
          New video
        </button>
      </header>

      <main className="dashboard-main">
        <div className="dashboard-heading">
          <h1>Videos</h1>
          {dropError && <span className="notice error" role="alert">{dropError}</span>}
          {projects && projects.length > 0 && (
            <input
              className="input search"
              type="search"
              placeholder="Search by customer"
              aria-label="Search by customer"
              value={query}
              onChange={(e) => setParam('q', e.target.value, '')}
            />
          )}
        </div>

        {projects && projects.length > 1 && (
          <div className="toolbar">
            <Segmented
              label="Show"
              value={show}
              onChange={(v) => setParam('show', v, 'all')}
              options={[
                { value: 'all', label: 'All' },
                { value: 'shared', label: 'Shared' },
                { value: 'no-logo', label: 'No logo yet' },
              ]}
            />
            <span className="muted toolbar-count" role="status">
              {narrowed ? `${filtered!.length} of ${projects.length} videos` : `${projects.length} videos`}
            </span>
            <Segmented
              label="Order"
              value={sort}
              onChange={(v) => setParam('sort', v, 'recent')}
              options={[
                { value: 'recent', label: 'Last edited' },
                { value: 'name', label: 'A to Z' },
              ]}
            />
          </div>
        )}

        {projects === null ? null : projects.length === 0 ? (
          <div className="empty">
            <h2>Welcome a customer</h2>
            <p>Drop their logo anywhere on this page, or start with their name. You get an 8 second loop, ready to post at every size.</p>
            <button className="button primary" onClick={() => setCreating(true)}>
              New video
            </button>
          </div>
        ) : (
          <div className="grid">
            <button className="card new-card" onClick={() => setCreating(true)}>
              <Icon name="plus" />
              <span>New video</span>
              <span className="muted">or drop a logo here</span>
            </button>
            {filtered!.map((p) => (
              <ProjectCard key={p.id} project={p} onChange={refresh} />
            ))}
            {filtered!.length === 0 && (
              <div className="no-results">
                <p className="muted">{query.trim() ? `No video for “${query.trim()}”${show === 'all' ? '' : ' here'}.` : show === 'shared' ? 'No shared videos yet. Copy a video’s link to share it.' : 'Every video has its logo.'}</p>
                <button className="button" onClick={() => setParams({}, { replace: true })}>
                  Show all videos
                </button>
              </div>
            )}
          </div>
        )}
      </main>

      {creating && <NewProjectDialog onClose={() => setCreating(false)} />}
    </div>
  )
}

function ProjectCard({ project, onChange }: { project: ProjectRecord; onChange: () => void }) {
  // A thumbnail saved by the first prototype was a Blob; it is redrawn on the next edit.
  const thumbUrl = typeof project.thumbnail === 'string' ? project.thumbnail : null
  const [menuOpen, setMenuOpen] = useState(false)
  useEffect(() => {
    if (!menuOpen) return
    const close = () => setMenuOpen(false)
    window.addEventListener('click', close)
    return () => window.removeEventListener('click', close)
  }, [menuOpen])

  const formats = project.settings.formats.map((id) => getFormat(id).ratio)
  const uniqueRatios = [...new Set(formats)]

  return (
    <div className="card project-card">
      <Link to={`/p/${project.id}`} className="card-link">
        <div className="thumb" style={{ background: THEMES[project.settings.canvas].background }}>
          {thumbUrl ? <img src={thumbUrl} alt="" /> : <span className="thumb-empty">No logo yet</span>}
        </div>
        <div className="card-meta">
          <div className="card-title" title={project.name}>
            {project.name}
          </div>
          <div className="card-sub">
            {project.shared && <span className="card-shared">Shared</span>}
            Edited {formatDate(project.updatedAt)}
            {uniqueRatios.length > 0 && <span className="card-ratios">{uniqueRatios.join('  ')}</span>}
          </div>
        </div>
      </Link>
      <div className="card-menu">
        <button
          className="button ghost icon-only"
          aria-label={`More actions for ${project.name}`}
          aria-expanded={menuOpen}
          onClick={(e) => {
            e.stopPropagation()
            setMenuOpen((v) => !v)
          }}
        >
          <Icon name="more" />
        </button>
        {menuOpen && (
          <div className="menu" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={async () => {
                setMenuOpen(false)
                await duplicateProject(project.id)
                onChange()
              }}
            >
              Duplicate
            </button>
            <button
              className="danger"
              onClick={async () => {
                setMenuOpen(false)
                if (!window.confirm(`Delete the ${project.name} video? This can’t be undone.`)) return
                await deleteProject(project.id)
                onChange()
              }}
            >
              Delete
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

function formatDate(ts: number): string {
  const diff = Date.now() - ts
  const minute = 60_000
  if (diff < minute) return 'just now'
  if (diff < 60 * minute) return `${Math.floor(diff / minute)} min ago`
  if (diff < 24 * 60 * minute) return `${Math.floor(diff / (60 * minute))} h ago`
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}
