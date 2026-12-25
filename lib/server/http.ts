import 'server-only'
import { sha256 } from './db'

export const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { 'cache-control': 'no-store' } })

export const fail = (code: string, status: number) => json({ error: code }, status)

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
