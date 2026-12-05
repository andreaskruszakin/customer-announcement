import { get, put } from '@vercel/blob'

/**
 * Shared videos. A video someone has shared is one JSON file in a private Blob store,
 * named by the video's id. The id is a random UUID, so the link is the key: whoever has
 * it can open the video and save changes, the way a tldraw share link works. Nothing
 * lists the store, so a video without its link cannot be found.
 *
 *   GET /api/video?id=<uuid>   the shared video, or 404
 *   PUT /api/video?id=<uuid>   save it (last save wins)
 */

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
/** A logo is capped at 2 MB in the editor; base64 and a thumbnail fit well inside this. */
const MAX_BYTES = 4_000_000

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } })

const idFrom = (request: Request) => {
  const id = new URL(request.url).searchParams.get('id') ?? ''
  return ID.test(id) ? id : null
}

export async function GET(request: Request) {
  const id = idFrom(request)
  if (!id) return json({ error: 'bad id' }, 400)
  const found = await get(`videos/${id}.json`, { access: 'private', useCache: false }).catch(() => null)
  if (!found || found.statusCode !== 200) return json({ error: 'not found' }, 404)
  return new Response(found.stream, { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } })
}

export async function PUT(request: Request) {
  const id = idFrom(request)
  if (!id) return json({ error: 'bad id' }, 400)
  const text = await request.text()
  if (text.length > MAX_BYTES) return json({ error: 'too large' }, 413)
  let body: { project?: { id?: unknown; settings?: unknown }; logo?: unknown }
  try {
    body = JSON.parse(text)
  } catch {
    return json({ error: 'not json' }, 400)
  }
  // Only a video saved under its own id is stored, so the store can't be used as a file host.
  if (body.project?.id !== id || typeof body.project.settings !== 'object') return json({ error: 'not a video' }, 400)
  await put(`videos/${id}.json`, text, { access: 'private', allowOverwrite: true, addRandomSuffix: false, contentType: 'application/json' })
  return json({ ok: true })
}
