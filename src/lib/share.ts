import type { ProjectRecord } from './types'

/**
 * Sharing a video. The video's link is its key: a shared video is saved on the server
 * under its id, and anyone who opens the link gets it and can save changes back. The
 * last save wins; there is no merging. The server side is api/video.ts.
 */

interface SharedVideo {
  project: ProjectRecord
  logo: { type: string; data: string } | null
}

const toBase64 = async (blob: Blob) => {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(binary)
}

const fromBase64 = (data: string, type: string) => new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], { type })

/** Saves the video for everyone with its link. Throws when the server can't be reached. */
export async function pushShared(project: ProjectRecord, logo: Blob | undefined): Promise<void> {
  const body: SharedVideo = { project, logo: logo ? { type: logo.type, data: await toBase64(logo) } : null }
  const response = await fetch(`/api/video?id=${project.id}`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  if (!response.ok) throw new Error(`Sharing failed (${response.status})`)
}

/** The shared copy of a video, or null when there is none or the server can't be reached. */
export async function pullShared(id: string): Promise<{ project: ProjectRecord; logo: Blob | undefined } | null> {
  try {
    const response = await fetch(`/api/video?id=${id}`)
    if (!response.ok || !response.headers.get('content-type')?.includes('json')) return null
    const { project, logo } = (await response.json()) as SharedVideo
    if (project?.id !== id) return null
    return { project: { ...project, shared: true }, logo: logo ? fromBase64(logo.data, logo.type) : undefined }
  } catch {
    return null
  }
}
