'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { compareTerms } from '@/lib/compare'
import { forget, kept, type Kept } from '@/lib/client'
import { put } from '@/lib/i18n'
import { SAMPLE_CONTRACT_TERMS as C, SAMPLE_PROMISE_TERMS as P } from '@/lib/sample'
import { money, sayValue } from '@/lib/say'
import type { TermKey } from '@/lib/terms'
import { useLang } from './lang'
import { when } from './papers'

const SHOW: TermKey[] = ['jobTitle', 'payAmount', 'hoursPerDay', 'food', 'housing']

export function Home() {
  const { lang, w } = useLang()
  const [mine, setMine] = useState<Kept[]>([])
  useEffect(() => setMine(kept()), [])
  const m = compareTerms(P, C).money!
  return (
    <>
      <section className="hero">
        <div>
          <h1>{w.tagline}</h1>
          <p className="lead">{w.lead}</p>
          <div className="row">
            <Link className="main" href="/folder">{w.start}</Link>
            <Link className="plain" href="/example">{w.seeExample}</Link>
          </div>
          <p className="soft small">{w.free}</p>
        </div>
        <Link href="/example" className="pair" aria-label={w.seeExample}>
          <div className="slip promise">
            <b>{w.promised}</b>
            <ul>{SHOW.map((k) => <li key={k}><span>{w.terms[k]}</span>{sayValue(k, P[k]!.value, lang, P)}</li>)}</ul>
          </div>
          <div className="slip contract">
            <b>{w.written}</b>
            <ul>{SHOW.map((k) => <li key={k} className={k === 'housing' ? '' : 'off'}><span>{w.terms[k]}</span>{sayValue(k, C[k]!.value, lang, C)}</li>)}</ul>
          </div>
          <p>{money(m.lostTotal!, m.currency)} {put(w.lessTotal, { n: m.months! })}</p>
        </Link>
      </section>

      {mine.length > 0 && (
        <section className="mine card">
          <h2>{w.mine}</h2>
          <ul>
            {mine.map((k) => (
              <li key={k.key}>
                <Link href={`/folder#k=${k.key}`}><strong>{k.title || w.thePromise}</strong> <span className="soft">{w.savedOn} {when(k.at, lang)}</span></Link>
                <button type="button" className="plain" onClick={() => { forget(k.key); setMine(kept()) }}>{w.forget}</button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ol className="how">{w.steps.map((s, i) => <li key={s}><h2>{s}</h2><p>{w.stepText[i]}</p></li>)}</ol>
      <p className="row"><Link className="plain" href="/rights">{w.rights}</Link></p>
    </>
  )
}
