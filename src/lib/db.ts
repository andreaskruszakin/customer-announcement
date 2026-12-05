import { openDB, type DBSchema } from 'idb'
import { DEFAULT_SETTINGS, defaultCaption, type ProjectRecord, type Settings } from './types'

interface Schema extends DBSchema {
  projects: { key: string; value: ProjectRecord }
  logos: { key: string; value: StoredFile | Blob }
}

/**
 * A logo as bytes plus its type. Safari in a private window refuses to put a Blob in
 * IndexedDB, and bytes go in everywhere. A Blob from an older save still reads back.
 */
interface StoredFile {
  type: string
  bytes: ArrayBuffer
}

const toStored = async (blob: Blob): Promise<StoredFile> => ({ type: blob.type, bytes: await blob.arrayBuffer() })
const fromStored = (value: StoredFile | Blob): Blob => (value instanceof Blob ? value : new Blob([value.bytes], { type: value.type }))

const dbPromise = openDB<Schema>('logo-loops', 1, {
  upgrade(db) {
    db.createObjectStore('projects', { keyPath: 'id' })
    db.createObjectStore('logos')
  },
})

export async function listProjects(): Promise<ProjectRecord[]> {
  const db = await dbPromise
  const all = await db.getAll('projects')
  return all.sort((a, b) => b.updatedAt - a.updatedAt)
}

export async function getProject(id: string): Promise<ProjectRecord | undefined> {
  const db = await dbPromise
  const p = await db.get('projects', id)
  if (!p) return undefined
  // Fill in any settings added after this project was created.
  return { ...p, settings: { ...DEFAULT_SETTINGS, ...p.settings } }
}

/** A new video starts from the customer's name: it is the title, the handwriting and the caption. */
export async function createProject(name: string, logo?: File): Promise<ProjectRecord> {
  const now = Date.now()
  const customer = name.trim() || 'Untitled'
  const project: ProjectRecord = {
    id: crypto.randomUUID(),
    name: customer,
    createdAt: now,
    updatedAt: now,
    settings: { ...DEFAULT_SETTINGS, customer, caption: defaultCaption(customer) },
    logoName: logo?.name ?? null,
    thumbnail: null,
  }
  const stored = logo && (await toStored(logo))
  const db = await dbPromise
  await db.put('projects', project)
  if (stored) await db.put('logos', stored, project.id)
  return project
}

export async function updateProject(
  id: string,
  patch: Partial<Omit<ProjectRecord, 'id' | 'settings'>> & { settings?: Settings },
): Promise<void> {
  const db = await dbPromise
  const tx = db.transaction('projects', 'readwrite')
  const existing = await tx.store.get(id)
  if (!existing) return
  await tx.store.put({ ...existing, ...patch, updatedAt: Date.now() })
  await tx.done
}

export async function deleteProject(id: string): Promise<void> {
  const db = await dbPromise
  const tx = db.transaction(['projects', 'logos'], 'readwrite')
  await tx.objectStore('projects').delete(id)
  await tx.objectStore('logos').delete(id)
  await tx.done
}

export async function duplicateProject(id: string): Promise<ProjectRecord | undefined> {
  const db = await dbPromise
  const source = await db.get('projects', id)
  if (!source) return undefined
  const logo = await db.get('logos', id)
  const now = Date.now()
  const copy: ProjectRecord = {
    ...source,
    id: crypto.randomUUID(),
    name: `${source.name} copy`,
    shared: false,
    createdAt: now,
    updatedAt: now,
  }
  const tx = db.transaction(['projects', 'logos'], 'readwrite')
  await tx.objectStore('projects').put(copy)
  if (logo) await tx.objectStore('logos').put(logo, copy.id)
  await tx.done
  return copy
}

/** Stores a video that came from its link, replacing any older copy on this computer. */
export async function importProject(project: ProjectRecord, logo: Blob | undefined): Promise<void> {
  const stored = logo && (await toStored(logo))
  const db = await dbPromise
  const tx = db.transaction(['projects', 'logos'], 'readwrite')
  await tx.objectStore('projects').put(project)
  if (stored) await tx.objectStore('logos').put(stored, project.id)
  else await tx.objectStore('logos').delete(project.id)
  await tx.done
}

export async function getLogo(id: string): Promise<Blob | undefined> {
  const db = await dbPromise
  const value = await db.get('logos', id)
  return value && fromStored(value)
}

export async function putLogo(id: string, blob: Blob): Promise<void> {
  const stored = await toStored(blob)
  const db = await dbPromise
  await db.put('logos', stored, id)
}
