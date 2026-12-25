// Films the app in a headless phone-sized browser and joins it with the narration.
// BASE=https://… PLAYWRIGHT=… CHROMIUM=… node video/record.mjs        films the real app, real reader included
// REHEARSE=1 …                                                       uses the stored sample reading instead
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { SCENES, voiceFile as voice } from './scenes.mjs'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright-core')
const BASE = process.env.BASE ?? 'http://localhost:3477', REHEARSE = !!process.env.REHEARSE
const OUT = new URL('./out/', import.meta.url).pathname, TMP = `${OUT}frames/`
rmSync(TMP, { recursive: true, force: true }); mkdirSync(TMP, { recursive: true })
const ff = (...a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a], { stdio: ['ignore', 'inherit', 'inherit'] })
const len = (f) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]))
const wait = (ms) => new Promise((r) => setTimeout(r, Math.max(0, ms)))
for (const s of SCENES) s.secs = len(voice(s)) + 0.7

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
const src = readFileSync(new URL('../lib/sample.ts', import.meta.url), 'utf8')
const grab = (n) => Function(`return ${src.slice(src.indexOf('{', src.indexOf(`${n}: Terms`)), src.indexOf('\n}', src.indexOf(`${n}: Terms`)) + 2)}`)()
const message = src.match(/SAMPLE_MESSAGE = `([^`]+)`/)[1]

// Stage pictures
const W = 464, H = 1005, X = 1290, Y = 37
const paper = readFileSync(new URL('../public/examples/contract.jpg', import.meta.url)).toString('base64')
const css = `*{box-sizing:border-box;margin:0}body{width:1920px;height:1080px;background:#f3f5fa;color:#14213d;font-family:Mukta,'Kohinoor Devanagari','Helvetica Neue',sans-serif;position:relative;overflow:hidden}
h1{font-size:92px;line-height:1.08;font-weight:800;letter-spacing:-1px}p{font-size:42px;line-height:1.35;color:#55607a;margin-top:28px}.l{position:absolute;left:120px;top:50%;transform:translateY(-50%);width:1020px}
.ph{position:absolute;left:${X - 14}px;top:${Y - 14}px;width:${W + 28}px;height:${H + 28}px;border-radius:44px;background:#14213d}.slip{background:#fff;border-radius:20px;border-top:14px solid #ffc531;padding:36px 40px;position:absolute}.t{font-size:28px;color:#55607a;margin:0 0 14px}`
const mark = `<svg viewBox="0 0 32 32" width="170"><rect x="2" y="4" width="13" height="24" rx="2.5" fill="#ffc531"/><rect x="17" y="4" width="13" height="24" rx="2.5" fill="#14213d"/><path d="M5.5 11h6M5.5 16h6M5.500 21h6" stroke="#14213d" stroke-width="2" stroke-linecap="round"/><path d="M20.500 11h6M20.500 16h3M20.500 21h6" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>`
const CARDS = {
  problem: `<div class="slip" style="left:110px;top:120px;width:860px;height:800px"><p class="t">The agent’s message</p><p style="font-size:38px;line-height:1.6;color:#14213d;white-space:pre-line;margin:0">${message}</p></div><div class="slip" style="right:110px;top:60px;width:760px;height:960px;border-color:#14213d;overflow:hidden"><p class="t">The contract</p><img src="data:image/jpeg;base64,${paper}" style="width:680px"></div><p style="position:absolute;left:110px;bottom:52px;font-size:30px">A made-up example. No real person, agent or company.</p>`,
  built: `<div class="l" style="width:1680px"><h1>Runs on AWS Amplify</h1><p>The app and its server · Postgres with row level security · Amazon Nova on Amazon Bedrock</p><p>Built with the AWS Agent Toolkit for the Amplify Your Ideas Competition</p></div>`,
  end: `<div class="l" style="width:1680px;text-align:center">${mark}<h1 style="margin-top:20px">Check the promise before you sign.</h1><p>Wahi Vaada · वही वादा</p><p style="font-size:30px">Narration: AI voice. Example people and company are fictional.</p></div>`,
}
const stage = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
for (const s of SCENES) {
  await stage.setContent(`<style>${css}</style>${s.card ? CARDS[s.card] : `<div class="l"><h1>${s.title}</h1><p>${s.text}</p></div><div class="ph"></div>`}`)
  await stage.waitForTimeout(80); await stage.screenshot({ path: `${TMP}stage-${s.id}.png` })
}
await stage.close()

// The phone
const ctx = await browser.newContext({ viewport: { width: 390, height: 845 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'en-IN' })
const page = await ctx.newPage()
let delay = 0
if (REHEARSE) await page.route('**/api/read', async (r) => { await wait(2000); r.fulfill({ json: { terms: grab(delay++ ? 'SAMPLE_CONTRACT_TERMS' : 'SAMPLE_PROMISE_TERMS'), found: 9 } }) })
const tap = async (loc) => {
  await loc.scrollIntoViewIfNeeded(); const b = await loc.boundingBox()
  await page.evaluate(([x, y]) => { const d = document.createElement('div'); d.style.cssText = `position:fixed;left:${x - 24}px;top:${y - 24}px;width:48px;height:48px;border-radius:50%;background:#ffc531;opacity:.75;z-index:99;pointer-events:none;border:2px solid #14213d`; document.body.append(d); setTimeout(() => d.remove(), 420) }, [b.x + b.width / 2, b.y + b.height / 2])
  await wait(320); await loc.click()
}
const glide = (y, ms) => page.evaluate(([to, t]) => new Promise((done) => { const from = scrollY, s = performance.now(); document.documentElement.style.scrollBehavior = 'auto'; const f = (n) => { const k = Math.min(1, (n - s) / t), e = k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2; scrollTo(0, from + (to - from) * e); k < 1 ? requestAnimationFrame(f) : done() }; requestAnimationFrame(f) }), [y, ms])
const top = (sel, gap = 90) => page.evaluate(([q, g]) => document.querySelector(q).getBoundingClientRect().top + scrollY - g, [sel, gap])
const main = page.locator('.row .main').first(), submit = page.locator('button[type=submit]')

const ACT = {
  home: async () => { await wait(5200); await tap(page.locator('.hero .main')) ; await page.locator('textarea').waitFor() },
  paste: async () => { await wait(700); await page.locator('textarea').fill(message); await wait(1700); await tap(main) },
  review: async (ms) => { await page.locator('.fields').waitFor({ timeout: 55000 }); await wait(1800); await glide(await page.evaluate(() => document.body.scrollHeight - 1500), ms - 4500) },
  seal: async () => { await tap(submit); await page.locator('.keep.loud').waitFor(); await glide(0, 300) },
  photo: async () => { await tap(page.locator('.next .main')); await page.locator('.switch').waitFor(); await wait(300); await page.locator('input[type=file]').setInputFiles(new URL('../public/examples/contract.jpg', import.meta.url).pathname); await page.locator('.pages img').waitFor(); await wait(1300); await tap(main); await page.locator('.fields').waitFor({ timeout: 55000 }) },
  result: async () => { await tap(submit); await page.locator('.verdict').waitFor(); await glide(0, 200) },
  lines: async (ms) => { await glide(await top('.ledger'), 900); await wait(700); await glide(await top('.ledger .warning', 420), ms - 3500) },
  rule: async (ms) => { await wait(1200); await glide(await top('.ledger .missing', 420), ms - 4500) },
  ask: async (ms) => { await glide(await top('.fee'), 1100); await wait(ms - 6000); await glide(await top('.ask', 20), 1000) },
  hindi: async () => { await glide(0, 900); await tap(page.locator('.langs button[lang=hi]')) ; await wait(2300); await tap(page.locator('.verdict .main')) },
}
await page.goto(BASE); await page.waitForLoadState('networkidle')
const cdp = await ctx.newCDPSession(page), frames = []
cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => { const f = `${TMP}f${String(frames.length).padStart(5, '0')}.jpg`; writeFileSync(f, Buffer.from(data, 'base64')); frames.push({ f, t: metadata.timestamp }); cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {}) })
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, maxWidth: 780, maxHeight: 1690 })
await wait(500)
for (const s of SCENES.filter((x) => !x.card)) {
  s.from = Date.now() / 1000
  await ACT[s.id](s.secs * 1000)
  await wait(s.secs * 1000 - (Date.now() / 1000 - s.from) * 1000)
  s.to = Date.now() / 1000; s.over = s.to - s.from - s.secs
  console.log(s.id, (s.to - s.from).toFixed(1), s.over > 0.15 ? `(${s.over.toFixed(1)} s longer than its words)` : '')
}
await cdp.send('Page.stopScreencast'); await browser.close()

// Join
const parts = []
for (const s of SCENES) {
  const out = `${TMP}${s.id}.mp4`, secs = s.card ? s.secs : s.to - s.from
  const enc = ['-c:v', 'libx264', '-crf', '17', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-r', '30', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', '-t', secs.toFixed(3)]
  if (s.card) ff('-loop', '1', '-framerate', '30', '-i', `${TMP}stage-${s.id}.png`, '-i', voice(s), '-filter_complex', '[1:a]adelay=250:all=1,apad[a]', '-map', '0:v', '-map', '[a]', ...enc, out)
  else {
    const last = frames.findLastIndex((x) => x.t <= s.from), mine = frames.filter((x, i) => i === Math.max(0, last) || (x.t > s.from && x.t < s.to))
    const list = mine.map((x, i) => `file '${x.f}'\nduration ${Math.max(0.001, (mine[i + 1]?.t ?? s.to) - Math.max(x.t, s.from)).toFixed(4)}`).join('\n') + `\nfile '${mine.at(-1).f}'\n`
    writeFileSync(`${TMP}${s.id}.txt`, list)
    ff('-loop', '1', '-framerate', '30', '-i', `${TMP}stage-${s.id}.png`, '-f', 'concat', '-safe', '0', '-i', `${TMP}${s.id}.txt`, '-i', voice(s), '-filter_complex', `[1:v]fps=30,scale=${W}:${H}:flags=lanczos,setsar=1,tpad=stop_mode=clone:stop_duration=5[p];[0:v][p]overlay=${X}:${Y}[v];[2:a]adelay=250:all=1,apad[a]`, '-map', '[v]', '-map', '[a]', ...enc, out)
  }
  parts.push(out)
}
const file = `${OUT}${REHEARSE ? 'rehearsal' : 'wahi-vaada'}.mp4`
// The clips differ in colour range, so they are made alike and encoded again rather than copied together.
const alike = parts.map((_, i) => `[${i}:v]scale=1920:1080:out_range=tv:out_color_matrix=bt709,format=yuv420p,setsar=1,fps=30,setparams=range=tv:colorspace=bt709:color_primaries=bt709:color_trc=bt709[v${i}]`).join(';')
ff(...parts.flatMap((p) => ['-i', p]), '-filter_complex', `${alike};${parts.map((_, i) => `[v${i}][${i}:a]`).join('')}concat=n=${parts.length}:v=1:a=1[v][s];[s]loudnorm=I=-16:TP=-1.5[a]`, '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', file)
console.log(file, len(file).toFixed(1), 's')
