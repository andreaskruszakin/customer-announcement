import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Icon } from '../components/controls'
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

export function Dashboard() {
  const [projects, setProjects] = useState<ProjectRecord[] | null>(null)
  const [creating, setCreating] = useState(false)
  const [query, setQuery] = useState('')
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
    const q = query.trim().toLowerCase()
    if (!projects || !q) return projects
    return projects.filter((p) => p.name.toLowerCase().includes(q))
  }, [projects, query])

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
              onChange={(e) => setQuery(e.target.value)}
            />
          )}
        </div>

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
            {filtered!.length === 0 && <p className="muted no-results">No video for “{query.trim()}”.</p>}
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
