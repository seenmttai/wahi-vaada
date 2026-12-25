import { readFileSync, readdirSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'

let db: PGlite
beforeAll(async () => {
  db = new PGlite()
  await db.exec('create role anon; create role authenticated; create role service_role bypassrls; grant usage on schema public to anon, authenticated, service_role;')
  for (const f of readdirSync('migrations').sort()) await db.exec(readFileSync(`migrations/${f}`, 'utf8'))
  await db.query(`select save_paper($1, $2, 'promise', '{"payAmount":{"value":1800,"quote":"1800"}}', null)`, ['a'.repeat(64), 'b'.repeat(64)])
  await db.query(`select save_paper($1, $2, 'contract', '{"payAmount":{"value":1200,"quote":"1200"}}', null)`, ['a'.repeat(64), 'b'.repeat(64)])
})

describe('the database itself', () => {
  it.each(['anon', 'authenticated'])('%s can reach no table and no function', async (role) => {
    for (const sql of ['select * from records', 'select * from papers', 'select * from reading_counts', `select open_record('${'a'.repeat(64)}')`, `select delete_record('${'a'.repeat(64)}')`, `select take_reading('x', 1, 1)`]) {
      await db.exec(`set role ${role}`)
      await expect(db.query(sql), sql).rejects.toThrow(/permission denied/)
      await db.exec('reset role')
    }
  })
  it('refuses to edit a saved paper, even for its owner', async () => {
    await expect(db.query(`update papers set terms = '{}'`)).rejects.toThrow(/cannot be changed/)
  })
  it('shows a paper as broken when someone gets round that', async () => {
    const intact = async () => (await db.query<{ v: { papers: { intact: boolean }[] } }>(`select open_record($1) v`, ['a'.repeat(64)])).rows[0]!.v.papers.map((p) => p.intact)
    expect(await intact()).toEqual([true, true])
    await db.exec(`alter table papers disable trigger papers_no_update; update papers set terms = '{"payAmount":{"value":1200,"quote":"1200"}}' where kind = 'promise'`)
    expect(await intact()).toEqual([false, true])
  })
})
