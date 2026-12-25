import type { SavedPaper, SavedRecord } from '@/app/api/records/route'
import type { Terms } from './terms'

export type { SavedPaper, SavedRecord }
export class ApiError extends Error { constructor(readonly code: string) { super(code) } }

async function post<T>(url: string, body: BodyInit, headers?: HeadersInit): Promise<T> {
  let res: Response
  try { res = await fetch(url, { method: 'POST', body, headers }) } catch { throw new ApiError('network') }
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new ApiError((data as { error?: string } | null)?.error ?? (res.status === 413 ? 'too_big' : res.status >= 502 ? 'busy' : 'other'))
  const late = (data as { error?: string } | null)?.error // a slow answer can only say so in its body
  if (late || !data) throw new ApiError(late ?? 'busy')
  return data as T
}
const record = <T,>(body: object) => post<T>('/api/records', JSON.stringify(body), { 'content-type': 'application/json' })

export const openRecord = (key: string) => record<SavedRecord>({ action: 'open', key })
export const savePaper = (key: string, kind: 'promise' | 'contract', terms: Terms, sourceHash: string | null) =>
  record<{ savedAt: string; seal: string }>({ action: 'save', key, kind, terms, sourceHash })
export const deleteRecord = (key: string) => record<{ deleted: true }>({ action: 'delete', key })

export function readPaper(kind: 'promise' | 'contract', text: string, files: File[]) {
  const f = new FormData()
  f.set('kind', kind); f.set('text', text)
  for (const file of files) f.append('photo', file)
  return post<{ terms: Terms; found: number }>('/api/read', f)
}

/** Phone photos are 3 to 12 MB. Text stays readable at 2000 px, and slow connections can send that. */
async function shrink(file: File): Promise<File> {
  let bmp: ImageBitmap
  try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }) } catch { throw new ApiError('not_a_photo') }
  const scale = Math.min(1, 2000 / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale)
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
  bmp.close()
  return toPhoto(c)
}
async function toPhoto(c: HTMLCanvasElement): Promise<File> {
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.82))
  if (!blob) throw new ApiError('not_a_photo')
  return new File([blob], 'page.jpg', { type: 'image/jpeg' })
}

/** One photo per page, so the person sees what is read and every paper is read the same way. */
export async function toPhotos(file: File, room: number): Promise<File[]> {
  if (file.type !== 'application/pdf') {
    if (room < 1) throw new ApiError('too_big')
    return [await shrink(file)]
  }
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
  pdfjs.GlobalWorkerOptions.workerPort ??= new Worker(new URL('pdfjs-dist/legacy/build/pdf.worker.min.mjs', import.meta.url), { type: 'module' })
  let task
  try {
    task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), useSystemFonts: true })
    const doc = await task.promise
    if (doc.numPages > room) throw new ApiError('too_big')
    const out: File[] = []
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n)
      const size = page.getViewport({ scale: 1 })
      const viewport = page.getViewport({ scale: Math.min(3, 2000 / Math.max(size.width, size.height)) })
      const c = document.createElement('canvas')
      c.width = Math.round(viewport.width); c.height = Math.round(viewport.height)
      await page.render({ canvas: c, viewport }).promise
      out.push(await toPhoto(c))
    }
    return out
  } catch (e) {
    throw e instanceof ApiError ? e : new ApiError('unreadable')
  } finally { await task?.destroy() }
}

/** Which folders were saved on this phone. Only the phone knows. */
export interface Kept { key: string; at: string; title: string }
const STORE = 'wv-folders'
export function kept(): Kept[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(STORE) ?? '[]')
    return Array.isArray(v) ? v.filter((k): k is Kept => typeof k?.key === 'string' && typeof k?.at === 'string') : []
  } catch { return [] }
}
export function keep(k: Kept) { write([k, ...kept().filter((x) => x.key !== k.key)]) }
export function forget(key: string) { write(kept().filter((x) => x.key !== key)) }
function write(list: Kept[]) { try { localStorage.setItem(STORE, JSON.stringify(list.slice(0, 50))) } catch { /* private mode */ } }

export const folderLink = (key: string) => `${location.origin}/folder#k=${key}`
