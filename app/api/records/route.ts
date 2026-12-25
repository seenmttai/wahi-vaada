import { DbError, rpc, sha256 } from '@/lib/server/db'
import { fail, isSecret, json, sameOrigin } from '@/lib/server/http'
import { parseTerms, type Terms } from '@/lib/terms'

export interface SavedPaper {
  kind: 'promise' | 'contract'
  terms: Terms
  sourceHash: string | null
  savedAt: string
  seal: string
  intact: boolean
}
export interface SavedRecord { canEdit: boolean; papers: SavedPaper[] }

async function body(req: Request): Promise<Record<string, unknown> | null> {
  if (Number(req.headers.get('content-length') ?? 0) > 60_000) return null
  try {
    const b = await req.json()
    return b && typeof b === 'object' ? b : null
  } catch { return null }
}

/** Every call is a POST with the key in its body, so a key never lands in an address or an access log. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail('bad_origin', 403)
  const b = await body(req)
  if (!b || !isSecret(b.key)) return fail('bad_request', 400)
  const hash = sha256(b.key)

  try {
    switch (b.action) {
      case 'open': {
        const rec = await rpc<SavedRecord | null>('open_record', { p_hash: hash })
        return rec ? json(rec) : fail('not_found', 404)
      }
      case 'save': {
        if (b.kind !== 'promise' && b.kind !== 'contract') return fail('bad_request', 400)
        const terms = parseTerms(b.terms)
        if (Object.keys(terms).length === 0) return fail('empty', 400)
        const sourceHash = typeof b.sourceHash === 'string' && /^[0-9a-f]{64}$/.test(b.sourceHash) ? b.sourceHash : null
        const saved = await rpc<object | null>('save_paper', {
          p_secret_hash: hash,
          p_view_hash: sha256(sha256(`wahi-vaada family ${b.key}`)),
          p_kind: b.kind, p_terms: terms, p_source_hash: sourceHash,
        })
        return saved ? json(saved, 201) : fail('not_found', 404)
      }
      case 'delete':
        return (await rpc<boolean>('delete_record', { p_secret_hash: hash })) ? json({ deleted: true }) : fail('not_found', 404)
      default:
        return fail('bad_request', 400)
    }
  } catch (e) {
    const code = e instanceof DbError ? e.code : ''
    if (code === '23505' || code === 'WRITE_CONFLICT') return fail('already_saved', 409)
    if (code === 'WV002') return fail('full', 409)
    console.error('record_failed', b.action, code || (e as Error).name)
    return fail('offline', 503)
  }
}
