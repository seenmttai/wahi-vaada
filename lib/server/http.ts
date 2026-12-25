import 'server-only'
import { sha256 } from './db'

export const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { 'cache-control': 'no-store' } })

export const fail = (code: string, status: number) => json({ error: code }, status)

/**
 * A long contract takes up to 40 seconds to read, and the network in front of the app hangs up when it hears
 * nothing for 25. So the answer starts at once with spaces, which JSON allows, and the real words follow.
 * The status is already sent by then: a failure is an `error` in the body.
 */
export function slowJson(answer: Promise<object>, every = 4_000): Response {
  const out = new TextEncoder()
  let beat: ReturnType<typeof setInterval> | undefined
  const stream = new ReadableStream<Uint8Array>({
    async start(c) {
      c.enqueue(out.encode(' '))
      beat = setInterval(() => c.enqueue(out.encode(' ')), every)
      const body = await answer.catch(() => ({ error: 'offline' }))
      clearInterval(beat)
      try { c.enqueue(out.encode(JSON.stringify(body))); c.close() } catch { /* the person closed the page */ }
    },
    cancel() { clearInterval(beat) },
  })
  return new Response(stream, { headers: { 'content-type': 'application/json', 'cache-control': 'no-store, no-transform' } })
}

/** Browsers send Origin on every POST; another site's page must not use this API through a visitor. */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get('origin')
  if (!origin) return req.headers.get('sec-fetch-site') !== 'cross-site'
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host')
  try { return new URL(origin).host === host } catch { return false }
}

/** A daily, one-way tag for "the same visitor", used only to count readings. The address is not stored. */
export function visitorTag(req: Request): string {
  const ip = req.headers.get('cloudfront-viewer-address') ?? req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
  return sha256(`${new Date().toISOString().slice(0, 10)}|${process.env.VISITOR_SALT ?? 'local'}|${ip}`)
}

export const isSecret = (s: unknown): s is string => typeof s === 'string' && /^[A-Za-z0-9_-]{22,64}$/.test(s)
