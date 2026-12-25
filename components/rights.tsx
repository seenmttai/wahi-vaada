'use client'
import { CHECKED_ON, FACTS } from '@/lib/facts'
import { useLang } from './lang'

export function Rights() {
  const { lang, w } = useLang()
  return (
    <div className="narrow">
      <h1>{w.rights}</h1>
      {FACTS.map((g) => (
        <section key={g.id} className="facts">
          <h2>{g[lang]}</h2>
          <ul>{g.facts.map((f) => (
            <li key={f.id} id={f.id}><p>{f[lang]}</p>
              <p className="soft small">{f.sources.map((s) => <a key={s.url} href={s.url} rel="noreferrer" lang="en">{s.name}</a>)}</p></li>
          ))}</ul>
        </section>
      ))}
      <p className="soft small">{lang === 'hi' ? 'हर नियम उसके सरकारी पन्ने पर पढ़ा गया' : 'Every rule was read on its official page on'} {lang === 'hi' ? `(${CHECKED_ON})। नियम बदल सकते हैं, इसलिए हेल्पलाइन से पूछ लें।` : `${CHECKED_ON}. Rules change, so ask the helpline before you decide.`}</p>
    </div>
  )
}
