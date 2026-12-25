// Draws the fictional sample contract as a phone photo: public/examples/contract.jpg
// Usage: PLAYWRIGHT=/path/to/playwright-core node scripts/make-example.mjs
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright-core')
const src = readFileSync(new URL('../lib/sample.ts', import.meta.url), 'utf8')
const block = src.slice(src.indexOf('SAMPLE_CONTRACT_LINES'), src.indexOf('export const SAMPLE_CONTRACT ='))
const rows = [...block.matchAll(/\['([^']+)', '([^']+)'\]/g)].map(([, a, b]) => `<tr><th>${a}</th><td>${b}</td></tr>`).join('')
const html = `<body style="margin:0;width:1200px;height:1600px;background:#8a8378;display:grid;place-items:center;font-family:Georgia,serif">
<div style="width:1080px;height:1480px;background:#fdfcf7;box-shadow:0 12px 40px #0006;transform:rotate(-.7deg);padding:64px 70px;box-sizing:border-box;color:#1c1c1c">
<h1 style="font-size:40px;text-align:center;margin:0 0 8px">EMPLOYMENT CONTRACT</h1>
<p style="text-align:center;font-size:23px;margin:0 0 34px;color:#a32020">SAMPLE ONLY. NOT A REAL COMPANY OR PERSON.</p>
<style>table{width:100%;border-collapse:collapse;font-size:27px}th,td{border:1.5px solid #777;padding:15px 18px;text-align:left;vertical-align:top}th{width:32%}</style>
<table>${rows}</table>
<p style="font-size:25px;margin-top:60px;display:flex;justify-content:space-between"><span>Employer: ____________</span><span>Employee: ____________</span></p></div></body>`
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
const page = await browser.newPage({ viewport: { width: 1200, height: 1600 } })
await page.setContent(html)
await page.screenshot({ path: new URL('../public/examples/contract.jpg', import.meta.url).pathname, type: 'jpeg', quality: 82 })
await browser.close()
console.log(rows.split('<tr>').length - 1, 'lines drawn')
