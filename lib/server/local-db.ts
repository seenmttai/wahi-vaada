import 'server-only'
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { DbError, type Rpc } from './db'

const holder = globalThis as unknown as { __wahiDb?: Promise<Rpc> }

/** The real migrations in an in-memory Postgres (PGlite), so the app runs with no AWS account. */
export function localRpc(): Promise<Rpc> {
  return (holder.__wahiDb ??= start())
}

export async function start(): Promise<Rpc> {
  const { PGlite } = await import('@electric-sql/pglite')
  const db = new PGlite()
  await db.exec('create role anon; create role authenticated; create role service_role bypassrls;')
  const dir = join(process.cwd(), 'migrations')
  for (const file of (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort()) {
    await db.exec(await readFile(join(dir, file), 'utf8'))
  }
  await db.exec('grant usage on schema public to service_role; set role service_role;')
  return async <T>(fn: string, args: Record<string, unknown>) => {
    const names = Object.keys(args)
    if (!/^[a-z_]+$/.test(fn) || !names.every((n) => /^[a-z_]+$/.test(n))) throw new DbError('BAD_NAME', 'Bad name')
    const list = names.map((n, i) => `${n} => $${i + 1}`).join(', ')
    try {
      const out = await db.query<{ v: T }>(`select public.${fn}(${list}) as v`, names.map((n) => args[n]))
      return out.rows[0]?.v as T
    } catch (e) {
      throw new DbError(String((e as { code?: string }).code ?? ''), (e as Error).message)
    }
  }
}
