'use client'
import type { SavedPaper } from '@/lib/client'
import { sayValue } from '@/lib/say'
import { TERM_KEYS } from '@/lib/terms'
import { useLang } from './lang'

export function when(iso: string, lang: 'hi' | 'en') {
  return new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Asia/Kolkata' }).format(new Date(iso)) + ' IST'
}

/** Every saved paper, with its words and its seal. */
export function Papers({ papers }: { papers: (Pick<SavedPaper, 'kind' | 'terms'> & Partial<SavedPaper>)[] }) {
  const { lang, w } = useLang()
  return (
    <div className="papers">
      {papers.map((p, i) => (
        <details key={i} className={`slip ${p.kind}`} open={papers.length === 1}>
          <summary>
            <strong>{p.kind === 'promise' ? w.thePromise : w.theContract}</strong>
            {p.savedAt && <span className="soft">{w.sealed}: {when(p.savedAt, lang)}</span>}
          </summary>
          <dl>
            {TERM_KEYS.filter((k) => p.terms[k] && !(p.terms.payAmount && (k === 'currency' || k === 'payPeriod'))).map((k) => (
              <div key={k}><dt>{w.terms[k]}</dt><dd>{sayValue(k, p.terms[k]!.value, lang, p.terms)}{p.terms[k]!.quote && <q>{p.terms[k]!.quote}</q>}</dd></div>
            ))}
          </dl>
          {p.seal && (
            <p className={p.intact ? 'seal' : 'seal broken'}>
              <strong>{p.intact ? `✓ ${w.sealOk}` : w.sealBad}</strong>
              <span>{w.sealCode} <code>{p.seal.slice(0, 16)}</code></span>
            </p>
          )}
        </details>
      ))}
    </div>
  )
}
