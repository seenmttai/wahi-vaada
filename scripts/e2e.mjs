// Walks the whole app in a headless browser against a running dev server.
// Usage: PLAYWRIGHT=/path/to/playwright-core CHROMIUM=/path/to/browser BASE=http://localhost:3477 SHOTS=dir node scripts/e2e.mjs
// The reader (Amazon Bedrock) is replaced with the stored sample reading, so this needs no AWS account. Everything else is real.
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright-core')
const BASE = process.env.BASE ?? 'http://localhost:3477', SHOTS = process.env.SHOTS
const src = readFileSync(new URL('../lib/sample.ts', import.meta.url), 'utf8')
const grab = (name) => Function(`return ${src.slice(src.indexOf('{', src.indexOf(`${name}: Terms`)), src.indexOf('\n}', src.indexOf(`${name}: Terms`)) + 2)}`)()
const P = grab('SAMPLE_PROMISE_TERMS'), C = grab('SAMPLE_CONTRACT_TERMS')

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
const problems = []
async function visit(size, lang) {
  const ctx = await browser.newContext({ viewport: size, deviceScaleFactor: size.width < 700 ? 2 : 1, locale: lang === 'hi' ? 'hi-IN' : 'en-IN', permissions: ['clipboard-read', 'clipboard-write'] })
  const page = await ctx.newPage()
  page.on('console', (m) => { if (m.type() === 'error') problems.push(`${lang} ${size.width}: ${m.text()}`) })
  page.on('pageerror', (e) => problems.push(`${lang} ${size.width}: ${e}`))
  const tag = `${lang}-${size.width}`
  const shot = async (n) => {
    await page.waitForTimeout(150)
    const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    if (over > 0) problems.push(`${tag} ${n}: ${over}px sideways scroll`)
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${tag}-${n}.png`, fullPage: true })
  }
  return { ctx, page, shot }
}
const stub = (page, terms) => page.route('**/api/read', (r) => r.fulfill({ json: { terms, found: Object.keys(terms).length } }))

for (const [size, lang] of [[{ width: 360, height: 740 }, 'hi'], [{ width: 390, height: 844 }, 'en'], [{ width: 1280, height: 800 }, 'en']]) {
  const { ctx, page, shot } = await visit(size, lang)
  await page.goto(BASE); await page.waitForFunction((l) => document.documentElement.lang === l, lang); await shot('1-home')
  for (const p of ['example', 'rights', 'about']) { await page.goto(`${BASE}/${p}`); await shot(p) }

  await page.goto(`${BASE}/folder?sample`)
  await page.locator('.sample button').click()
  assert.ok((await page.locator('textarea').inputValue()).includes('1800'))
  await shot('2-promise')
  await stub(page, P); await page.locator('.row .main').click()
  await page.locator('.fields').waitFor(); await shot('3-review')
  await page.locator('button[type=submit]').click(); await page.locator('.keep.loud').waitFor(); await shot('4-saved')
  const own = page.url(); assert.match(own, /#k=.{20,}/)
  await page.locator('.keep .row button').nth(1).click()
  const family = await page.evaluate(() => navigator.clipboard.readText())
  assert.match(family, /#k=[0-9a-f]{64}$/); assert.notEqual(family, own)

  await page.locator('.next .main').click(); await page.locator('.sample button').click(); await page.locator('.pages img').waitFor(); await shot('5-contract')
  await page.unroute('**/api/read'); await stub(page, { ...C, probationMonths: { ...C.probationMonths, check: true } })
  await page.locator('.row .main').click(); await page.locator('.fields .flag').waitFor()
  await page.locator('button[type=submit]').click(); await page.locator('.verdict').waitFor(); await shot('6-result')
  assert.match(await page.locator('.lost').innerText(), /600 AED[\s\S]*14,400 AED/)

  await page.reload(); await page.locator('.verdict').waitFor()
  assert.equal(await page.locator('.seal:not(.broken)').count(), 2)
  const kin = await ctx.newPage(); await kin.goto(family); await kin.locator('.verdict').waitFor()
  assert.equal(await kin.locator('.danger, .next, .keep').count(), 0, 'family can only look')
  await page.goto(BASE); await page.locator('.mine li').first().waitFor(); assert.equal(await page.locator('.mine li').count(), 1)
  await page.locator('.mine a').click(); await page.locator('.danger').click(); await page.locator('.danger.solid').click()
  await page.locator('.center').waitFor(); await kin.reload(); await kin.getByRole('alert').first().waitFor()
  await ctx.close(); console.log('ok', lang, size.width)
}

// When the database or the reader is away the worker can still compare, by hand and without saving.
{
  const { ctx, page, shot } = await visit({ width: 390, height: 844 }, 'en')
  await page.route('**/api/read', (r) => r.fulfill({ status: 503, json: { error: 'offline' } }))
  await page.route('**/api/records', (r) => r.fulfill({ status: 503, json: { error: 'offline' } }))
  await page.goto(`${BASE}/folder`); await page.locator('textarea').fill('Salary 1800 dirham every month'); await page.locator('.row .main').click()
  await page.locator('.error').waitFor(); await page.locator('.row .plain').click()
  await page.getByLabel('Pay', { exact: true }).fill('१८००'); await page.getByLabel('Currency').fill('aed'); await page.getByLabel('Paid every').selectOption('month')
  await page.locator('button[type=submit]').click(); await page.locator('.error').waitFor(); await shot('7-offline')
  await page.getByRole('button', { name: 'Compare without saving' }).click()
  await page.getByRole('button', { name: 'Fill it in myself' }).click()
  await page.getByLabel('Pay', { exact: true }).fill('1,200'); await page.getByLabel('Currency').fill('AED'); await page.getByLabel('Paid every').selectOption('month')
  await page.locator('button[type=submit]').click(); await page.locator('.verdict').waitFor()
  assert.match(await page.locator('.lost').innerText(), /600 AED/); await shot('8-unsaved')
  await ctx.close(); console.log('ok offline')
}
await browser.close()
const real = problems.filter((p) => !/503|404/.test(p))
if (real.length) { console.error([...new Set(real)].join('\n')); process.exit(1) }
console.log('all good')
