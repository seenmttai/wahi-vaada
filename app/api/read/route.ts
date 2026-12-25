import { rpc } from '@/lib/server/db'
import { fail, json, sameOrigin, visitorTag } from '@/lib/server/http'
import { ReadError, readPaper, type Photo } from '@/lib/server/reader'

export const maxDuration = 60

const MAX_PHOTOS = 4
const MAX_BYTES = 4_500_000 // all files together; the page shrinks photos first
const EACH = Number(process.env.READS_PER_VISITOR ?? 40)
const ALL = Number(process.env.READS_PER_DAY ?? 1500)

function sniff(b: Uint8Array): Photo['format'] | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg'
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'png'
  if (b[0] === 0x52 && b[1] === 0x49 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42) return 'webp'
  if (b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46) return 'pdf'
  return null
}

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail('bad_origin', 403)
  if (Number(req.headers.get('content-length') ?? 0) > MAX_BYTES + 100_000) return fail('too_big', 413)
  let form: FormData
  try { form = await req.formData() } catch { return fail('bad_request', 400) }

  const kind = form.get('kind')
  if (kind !== 'promise' && kind !== 'contract') return fail('bad_request', 400)
  const text = String(form.get('text') ?? '').trim()
  const files = form.getAll('photo').filter((f): f is File => f instanceof File)
  if (text.length > 12_000 || files.length > MAX_PHOTOS || files.reduce((n, f) => n + f.size, 0) > MAX_BYTES) return fail('too_big', 413)
  if (!files.length && text.length < 8) return fail('empty', 400)

  const photos: Photo[] = []
  for (const f of files) {
    const bytes = new Uint8Array(await f.arrayBuffer())
    const format = sniff(bytes)
    if (!format) return fail('not_a_photo', 415)
    photos.push({ bytes, format })
  }

  try {
    if (!(await rpc<boolean>('take_reading', { p_bucket: visitorTag(req), p_each: EACH, p_all: ALL }))) return fail('limit', 429)
  } catch (e) {
    // Without the counter nothing stops a runaway bill, so reading waits; typing the terms by hand still works.
    console.error('counter_failed', (e as Error).name)
    return fail('offline', 503)
  }

  try {
    return json(await readPaper(kind, text, photos))
  } catch (e) {
    const code = e instanceof ReadError ? e.code : 'offline'
    return fail(code, code === 'unreadable' ? 422 : 503)
  }
}
