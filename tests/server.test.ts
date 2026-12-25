import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { POST as read } from '@/app/api/read/route'
import { GET as health } from '@/app/api/health/route'
import { POST as records } from '@/app/api/records/route'
import { familyKey, newSecret } from '@/lib/link'
import { setRpc, type Rpc } from '@/lib/server/db'
import { start } from '@/lib/server/local-db'
import { firstOf, joinPages, setAsk } from '@/lib/server/reader'

let db: Rpc
beforeAll(async () => { db = await start() })
beforeEach(() => { setRpc(db); setAsk(null) })

const H = { origin: 'http://app.test', host: 'app.test' }
const call = (body: object, headers: Record<string, string> = {}) =>
  records(new Request('http://app.test/api/records', { method: 'POST', headers: { ...H, ...headers }, body: JSON.stringify(body) }))
const terms = { payAmount: { value: 1800, quote: '1800 AED' }, currency: { value: 'AED', quote: '1800 AED' } }

describe('folders', () => {
  it('saves a promise, adds a contract, and opens both with their seals', async () => {
    const key = newSecret()
    expect((await call({ action: 'save', key, kind: 'promise', terms })).status).toBe(201)
    expect((await call({ action: 'save', key, kind: 'contract', terms, sourceHash: 'a'.repeat(64) })).status).toBe(201)
    const r = await (await call({ action: 'open', key })).json()
    expect(r.canEdit).toBe(true)
    expect(r.papers.map((p: { kind: string; intact: boolean }) => [p.kind, p.intact])).toEqual([['promise', true], ['contract', true]])
    expect(r.papers[0].terms.payAmount.value).toBe(1800)
  })
  it('never lets the first promise be replaced', async () => {
    const key = newSecret()
    await call({ action: 'save', key, kind: 'promise', terms })
    const again = await call({ action: 'save', key, kind: 'promise', terms: { payAmount: { value: 1200, quote: '1200' } } })
    expect(again.status).toBe(409)
    expect((await (await call({ action: 'open', key })).json()).papers).toHaveLength(1)
  })
  it('gives family a key that reads and nothing else', async () => {
    const key = newSecret()
    await call({ action: 'save', key, kind: 'promise', terms })
    const family = await familyKey(key)
    const r = await (await call({ action: 'open', key: family })).json()
    expect(r.canEdit).toBe(false); expect(r.papers).toHaveLength(1)
    expect((await call({ action: 'save', key: family, kind: 'contract', terms })).status).toBe(404)
    expect((await call({ action: 'delete', key: family })).status).toBe(404)
  })
  it('deletes everything for good', async () => {
    const key = newSecret()
    await call({ action: 'save', key, kind: 'promise', terms })
    expect((await call({ action: 'delete', key })).status).toBe(200)
    expect((await call({ action: 'open', key })).status).toBe(404)
  })
  it('refuses strangers, other sites and rubbish', async () => {
    expect((await call({ action: 'open', key: newSecret() })).status).toBe(404)
    expect((await call({ action: 'open', key: 'short' })).status).toBe(400)
    expect((await call({ action: 'open', key: newSecret() }, { origin: 'http://evil.test' })).status).toBe(403)
    expect((await call({ action: 'save', key: newSecret(), kind: 'promise', terms: { hack: 1 } })).status).toBe(400)
    expect((await records(new Request('http://app.test/api/records', { method: 'POST', headers: H, body: '{' }))).status).toBe(400)
  })
  it('stops at 20 papers', async () => {
    const key = newSecret()
    await call({ action: 'save', key, kind: 'promise', terms })
    for (let i = 0; i < 19; i++) expect((await call({ action: 'save', key, kind: 'contract', terms })).status).toBe(201)
    expect((await (await call({ action: 'save', key, kind: 'contract', terms })).json()).error).toBe('full')
  })
  it('says so when the database is away', async () => {
    setRpc(async () => { throw new Error('down') })
    expect((await call({ action: 'open', key: newSecret() })).status).toBe(503)
    expect((await health()).status).toBe(503)
  })
})

const sendText = (text: string, kind = 'promise', ip = '1.1.1.1') => {
  const f = new FormData(); f.set('kind', kind); f.set('text', text)
  return read(new Request('http://app.test/api/read', { method: 'POST', headers: { ...H, 'x-forwarded-for': ip }, body: f }))
}

describe('reading', () => {
  it('returns only what the text supports', async () => {
    setAsk(async () => ({ text: '', terms: { payAmount: { value: 1800, quote: 'salary 1800' }, hoursPerDay: { value: 8, quote: 'duty 8 hours' }, food: { value: 'employer', quote: '' } } }))
    const r = await (await sendText('Electrician salary 1800 dirham')).json()
    expect(r.terms.payAmount).toEqual({ value: 1800, quote: 'salary 1800' })
    expect(r.terms.hoursPerDay.check).toBe(true)
    expect(r.terms.food).toBeUndefined()
  })
  it('survives a model that answers nonsense', async () => {
    setAsk(async () => undefined)
    expect(await (await sendText('some message here')).json()).toEqual({ terms: {}, found: 0 })
  })
  it('gives a clear error when the model is busy', async () => {
    setAsk(async () => { throw Object.assign(new Error(), { name: 'ThrottlingException' }) })
    const r = await sendText('some message here'); expect(r.status).toBe(503); expect((await r.json()).error).toBe('busy')
  })
  it('checks what is sent before paying for a reading', async () => {
    let asked = 0
    setAsk(async () => { asked++; return {} })
    expect((await sendText('hi')).status).toBe(400)
    expect((await sendText('x'.repeat(12_001))).status).toBe(413)
    expect((await sendText('long enough text', 'other')).status).toBe(400)
    const f = new FormData(); f.set('kind', 'contract'); f.append('photo', new File(['<svg/>'], 'a.jpg', { type: 'image/jpeg' }))
    expect((await read(new Request('http://app.test/api/read', { method: 'POST', headers: H, body: f }))).status).toBe(415)
    expect(asked).toBe(0)
  })
  it('stops one visitor after the daily limit, and not the next one', async () => {
    setAsk(async () => ({}))
    let last = 200
    for (let i = 0; i < 41; i++) last = (await sendText('long enough text', 'promise', '9.9.9.9')).status
    expect(last).toBe(429)
    expect((await sendText('long enough text', 'promise', '8.8.8.8')).status).toBe(200)
  })
})

describe('waiting and pages', () => {
  it('starts a second call when the first stalls, and never waits for ever', async () => {
    let n = 0
    expect(await firstOf(() => (++n === 1 ? new Promise<string>(() => {}) : Promise.resolve('second')), 10, 500)).toBe('second')
    await expect(firstOf(() => new Promise(() => {}), 5, 30)).rejects.toMatchObject({ name: 'TimeoutError' })
  })
  it('does not ask twice after a quick answer or a quick refusal', async () => {
    let n = 0
    expect(await firstOf(async () => { n++; return 'ok' }, 5, 100)).toBe('ok')
    await expect(firstOf(async () => { n++; throw new Error('no') }, 5, 100)).rejects.toThrow('no')
    await new Promise((r) => setTimeout(r, 20)); expect(n).toBe(2)
  })
  it('joins pages and asks the person when they disagree', () => {
    const out = joinPages([{ payAmount: { value: 1200, quote: 'a' }, food: { value: 'worker', quote: 'x', check: true } }, { payAmount: { value: 1000, quote: 'b' }, food: { value: 'employer', quote: 'y' }, leaveDays: { value: 30, quote: 'c' } }])
    expect(out).toEqual({ payAmount: { value: 1200, quote: 'a', check: true }, food: { value: 'employer', quote: 'y' }, leaveDays: { value: 30, quote: 'c' } })
  })
})
