import 'server-only'
import { createHash } from 'node:crypto'
import { createClient } from '@aws-amplifygen3/backend-client-js'
import { fromNodeProviderChain } from '@aws-sdk/credential-providers'

/** One of the SQL functions in migrations/. Only this server may call them, signed with its AWS role. */
export type Rpc = <T>(fn: string, args: Record<string, unknown>) => Promise<T>

export class DbError extends Error {
  constructor(readonly code: string, message: string) { super(message) }
}

let override: Rpc | null = null
/** Local development and tests run the same SQL in an in-process Postgres (see lib/server/local-db.ts). */
export function setRpc(rpc: Rpc | null) { override = rpc }

let cloud: Rpc | null = null
function cloudRpc(url: string): Rpc {
  const client = createClient(url, { awsCredentialsProvider: fromNodeProviderChain() })
  return async <T>(fn: string, args: Record<string, unknown>) => {
    const { data, error } = await client.rpc(fn as never, args as never)
    if (error) throw new DbError(String((error as { code?: string }).code ?? ''), 'Database call failed')
    return data as T
  }
}

export async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  if (override) return override<T>(fn, args)
  const url = process.env.AMPLIFY_BACKEND_URL
  if (url) return (cloud ??= cloudRpc(url))<T>(fn, args)
  if (process.env.NODE_ENV !== 'production') {
    const { localRpc } = await import('./local-db')
    return (await localRpc())<T>(fn, args)
  }
  throw new DbError('NO_DATABASE', 'No database is configured')
}

export const sha256 = (s: string | Uint8Array) => createHash('sha256').update(s).digest('hex')
