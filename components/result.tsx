'use client'
import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import { compareTerms, type Row } from '@/lib/compare'
import { put } from '@/lib/i18n'
import { agentMessage, askedFee, feeCheck, money, sayValue, spoken } from '@/lib/say'
import type { Terms } from '@/lib/terms'
import { useLang } from './lang'

export function Result({ promise, contract, focus = false }: { promise: Terms; contract: Terms; focus?: boolean }) {
  const { lang, w } = useLang()
  const c = useMemo(() => compareTerms(promise, contract), [promise, contract])
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => { if (focus) title.current?.focus() }, [focus])
  const message = agentMessage(c, lang, promise, contract)
  const lost = c.money && c.money.lostPerMonth > 0 ? c.money : null
  const fee = askedFee(promise, contract)
  const feeSays = feeCheck(fee)
  const uae = contract.country?.value === 'AE' || promise.country?.value === 'AE'

  return (
    <section className={`result ${c.verdict}`}>
      <div className="verdict">
        <h2 ref={title} tabIndex={-1}>{w.verdict[c.verdict]}</h2>
        <p>{w.verdictText[c.verdict]}</p>
        {lost && (
          <dl className="lost">
            <div><dd>{money(lost.lostPerMonth, lost.currency)}</dd><dt>{w.lessMonth}</dt></div>
            {lost.lostTotal !== null && <div><dd>{money(lost.lostTotal, lost.currency)}</dd><dt>{put(w.lessTotal, { n: lost.months! })}</dt></div>}
          </dl>
        )}
        <div className="row noprint">
          <Listen lines={spoken(c, lang, promise, contract)} />
          <button type="button" className="plain" onClick={() => window.print()}>{w.print}</button>
        </div>
      </div>

      <div className="ledger" role="table" aria-label={w.steps[2]}>
        <div className="lhead" role="row"><span role="columnheader" className="sr">{w.steps[2]}</span><span role="columnheader">{w.promised}</span><span role="columnheader">{w.written}</span></div>
        {c.rows.map((r) => <Line key={r.key} r={r} promise={promise} contract={contract} uae={uae} />)}
      </div>

      {feeSays && (
        <div className="card fee">
          <h2>{w.terms.agentFee}: {money(Number(fee), 'INR')}</h2>
          <p>{feeSays === 'over' ? w.feeOver : w.feeCheck} <Link href="/rights#fee">{w.seeRules}</Link></p>
        </div>
      )}

      {message && (
        <div className="card ask">
          <h2>{w.ask}</h2>
          <p className="soft">{w.askText}</p>
          <pre>{message}</pre>
          <div className="row noprint">
            <Copy text={message} label={w.copyMessage} main />
            <a className="plain" href={`https://wa.me/?text=${encodeURIComponent(message)}`} rel="noreferrer" target="_blank">{w.send} ({w.whatsapp})</a>
          </div>
          <p className="stop">{w.beforeSign}</p>
        </div>
      )}
    </section>
  )
}

function Line({ r, promise, contract, uae }: { r: Row; promise: Terms; contract: Terms; uae: boolean }) {
  const { lang, w } = useLang()
  const passport = r.key === 'passport' && r.written === 'employer'
  const note = passport ? w.passportNote : uae && r.key === 'payAmount' && r.status === 'worse' ? w.uaeNote : null
  return (
    <div className={`line ${r.status}`} role="row">
      <div role="rowheader"><strong>{w.terms[r.key]}</strong><span className="tag">{w.status[r.status]}</span></div>
      <Cell label={w.promised} none={w.notSaid} text={r.promised === undefined ? null : sayValue(r.key, r.promised, lang, promise)} quote={r.promisedQuote} />
      <Cell label={w.written} none={w.notWritten} text={r.written === undefined ? null : sayValue(r.key, r.written, lang, contract)} quote={r.writtenQuote} />
      {note && <p className="note" role="cell">{note} {uae && <Link href={passport ? '/rights#passport' : '/rights#consistent'}>{w.seeRules}</Link>}</p>}
    </div>
  )
}

function Cell({ label, none, text, quote }: { label: string; none: string; text: string | null; quote?: string }) {
  return (
    <div role="cell" className="cell">
      <span className="lbl" aria-hidden="true">{label}</span>
      {text === null ? <span className="none">{none}</span> : <span className="val">{text}</span>}
      {text !== null && quote && <q>{quote}</q>}
    </div>
  )
}

export function Copy({ text, label, main = false }: { text: string; label: string; main?: boolean }) {
  const { w } = useLang()
  const [state, setState] = useState<'idle' | 'done' | 'manual'>('idle')
  async function copy() {
    try { await navigator.clipboard.writeText(text); setState('done'); setTimeout(() => setState('idle'), 2500) } catch { setState('manual') }
  }
  return (
    <>
      <button type="button" className={main ? 'main' : 'plain'} onClick={copy}><span aria-live="polite">{state === 'done' ? `✓ ${w.copied}` : label}</span></button>
      {state === 'manual' && <input className="manual" readOnly value={text} aria-label={label} onFocus={(e) => e.target.select()} autoFocus />}
    </>
  )
}

/** The phone's own share sheet, where there is one. */
export function Share({ url }: { url: string }) {
  const { w } = useLang()
  const [can, setCan] = useState(false)
  useEffect(() => setCan(typeof navigator.share === 'function'), [])
  if (!can) return null
  return <button type="button" className="plain" onClick={() => { navigator.share({ title: w.name, url }).catch(() => { /* closed without sharing */ }) }}>{w.share}</button>
}

/** Reads the answer aloud with the phone's own voice. Hidden when the phone has none for this language. */
function Listen({ lines }: { lines: string[] }) {
  const { lang, w } = useLang()
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null)
  const [on, setOn] = useState(false)
  useEffect(() => {
    const synth = window.speechSynthesis
    if (!synth) return
    const pick = () => {
      const all = synth.getVoices().filter((v) => v.lang.toLowerCase().startsWith(lang))
      setVoice(all.find((v) => v.lang.endsWith('IN')) ?? all[0] ?? null)
    }
    pick()
    synth.addEventListener('voiceschanged', pick)
    return () => { synth.removeEventListener('voiceschanged', pick); synth.cancel(); setOn(false) }
  }, [lang])
  if (!voice) return null
  function toggle() {
    const synth = window.speechSynthesis
    synth.cancel()
    if (on) { setOn(false); return }
    setOn(true)
    lines.forEach((line, i) => {
      const u = new SpeechSynthesisUtterance(line)
      u.voice = voice; u.lang = voice!.lang; u.rate = 0.92
      if (i === lines.length - 1) u.onend = () => setOn(false)
      synth.speak(u)
    })
  }
  return <button type="button" className="main" onClick={toggle} aria-pressed={on}>{on ? `■ ${w.stop}` : `▶ ${w.listen}`}</button>
}
