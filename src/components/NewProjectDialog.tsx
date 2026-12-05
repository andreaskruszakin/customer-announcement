import { useState } from 'react'
import { CUSTOMER_MAX } from '../lib/types'
import { useNavigate } from 'react-router-dom'
import { createProject } from '../lib/db'
import { Modal } from './Modal'

export function NewProjectDialog({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim() || busy) return
    setBusy(true)
    const project = await createProject(name)
    navigate(`/p/${project.id}`)
  }

  return (
    <Modal title="New video" onClose={onClose}>
      <form onSubmit={submit}>
        <label className="field">
          <span className="field-label">Customer</span>
          <input
            className="input"
            autoFocus
            placeholder="Acme"
            value={name}
            maxLength={CUSTOMER_MAX}
            onChange={(e) => setName(e.target.value)}
          />
          <span className="field-hint">Their name as they write it. It goes in the video, and you can change it later.</span>
        </label>
        <div className="modal-actions">
          <button type="button" className="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="button primary" disabled={!name.trim() || busy}>
            Create and open
          </button>
        </div>
      </form>
    </Modal>
  )
}
