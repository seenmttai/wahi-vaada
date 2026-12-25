import { rpc } from '@/lib/server/db'
import { json } from '@/lib/server/http'

export const dynamic = 'force-dynamic'

/** Says whether saving works. Opening a folder that cannot exist touches the database without writing. */
export async function GET() {
  try {
    await rpc('open_record', { p_hash: '0'.repeat(64) })
    return json({ ok: true, saving: true })
  } catch {
    return json({ ok: true, saving: false }, 503)
  }
}
