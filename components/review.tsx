'use client'
import { useEffect, useId, useRef, useState } from 'react'
import { cleanValue, TERMS, TERM_KEYS, type TermKey, type Terms, type TermSpec } from '@/lib/terms'
import type { Captured } from './capture'
import { useLang } from './lang'

const FIRST: TermKey[] = ['jobTitle', 'payAmount', 'currency', 'payPeriod', 'hoursPerDay', 'daysPerWeek', 'food', 'housing', 'contractMonths']

interface Props { kind: 'promise' | 'contract'; captured: Captured; busy: boolean; note?: string | null; onBack: () => void; onSave: (t: Terms) => void; onSkip?: (t: Terms) => void }

export function Review({ kind, captured, busy, note, onBack, onSave, onSkip }: Props) {
  const { w } = useLang()
  const [draft, setDraft] = useState<Partial<Record<TermKey, string>>>(() =>
    Object.fromEntries(TERM_KEYS.filter((k) => captured.terms[k]).map((k) => [k, String(captured.terms[k]!.value)])))
  const [shown, setShown] = useState<TermKey[]>(() => {
    const found = TERM_KEYS.filter((k) => captured.terms[k])
    return found.length ? found : FIRST
  })
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => { title.current?.focus() }, [])
  const rest = TERM_KEYS.filter((k) => !shown.includes(k))

  const bad = shown.filter((k) => draft[k]?.trim() && cleanValue(k, draft[k]) === null)
  const terms: Terms = {}
  for (const k of shown) {
    const value = cleanValue(k, draft[k])
    if (value === null) continue
    const was = captured.terms[k]
    // Words from the paper stay only while the value is still the one that was read from them.
    terms[k] = was && was.value === value ? { value, quote: was.quote } : { value, quote: '' }
  }
  const ready = Object.keys(terms).length > 0 && bad.length === 0

  return (
    <section className={`card slip ${kind}`} aria-busy={busy}>
      <h1 ref={title} tabIndex={-1}>{captured.byHand ? w.handTitle : w.reviewTitle}</h1>
      <p className="soft">{captured.byHand ? w.handText : Object.keys(captured.terms).length ? w.reviewText : w.nothingFound}</p>
      <form onSubmit={(e) => { e.preventDefault(); if (ready) onSave(terms) }}>
        <ul className="fields">
          {shown.map((k) => (
            <Field key={k} k={k} value={draft[k] ?? ''} bad={bad.includes(k)} was={captured.terms[k]} busy={busy} onChange={(v) => setDraft({ ...draft, [k]: v })} />
          ))}
        </ul>
        {rest.length > 0 && (
          <label className="add">
            <span className="sr">{w.addTerm}</span>
            <select value="" disabled={busy} onChange={(e) => setShown([...shown, e.target.value as TermKey])}>
              <option value="">＋ {w.addTerm}</option>
              {rest.map((k) => <option key={k} value={k}>{w.terms[k]}</option>)}
            </select>
          </label>
        )}
        {kind === 'promise' && <p className="soft small">{w.sealOnce}</p>}
        {note && <p className="error" role="alert">{note}</p>}
        <div className="row">
          <button type="submit" className="main" disabled={!ready || busy}>{busy ? w.saving : kind === 'promise' ? w.savePromise : w.saveContract}</button>
          {onSkip && <button type="button" className="plain" disabled={!ready || busy} onClick={() => onSkip(terms)}>{w.noSave}</button>}
          <button type="button" className="plain" disabled={busy} onClick={onBack}>{w.back}</button>
        </div>
      </form>
    </section>
  )
}

function Field({ k, value, bad, was, busy, onChange }: { k: TermKey; value: string; bad: boolean; was: Terms[TermKey]; busy: boolean; onChange: (v: string) => void }) {
  const { w } = useLang()
  const id = useId()
  const spec: TermSpec = TERMS[k]
  const read = was && String(was.value) === value
  const unit = k === 'contractMonths' || k === 'probationMonths' ? w.monthsUnit : k === 'hoursPerDay' ? w.hoursUnit : k === 'daysPerWeek' || k === 'leaveDays' ? w.daysUnit : k === 'agentFee' ? '₹' : null
  const hint = read && was.quote ? <><span className="soft">{w.fromWords}:</span> <q>{was.quote}</q></> : value.trim() ? <span className="soft">{w.youTyped}</span> : null
  return (
    <li className={bad || (read && was.check) ? 'flag' : ''}>
      <label htmlFor={id}>{w.terms[k]}</label>
      <span className="input">
        {spec.choices ? (
          <select id={id} value={value} disabled={busy} aria-describedby={`${id}-h`} onChange={(e) => onChange(e.target.value)}>
            <option value="">{w.choose}</option>
            {spec.choices.map((c) => <option key={c} value={c}>{k === 'passport' ? w.keeps[c] : w.choice[c]}</option>)}
          </select>
        ) : (
          <input id={id} value={value} disabled={busy} aria-invalid={bad} aria-describedby={`${id}-h`} maxLength={120} autoComplete="off"
            inputMode={spec.kind === 'number' ? 'decimal' : 'text'} placeholder={k === 'currency' ? 'AED' : undefined} onChange={(e) => onChange(e.target.value)} />
        )}
        {unit && <span className="unit">{unit}</span>}
      </span>
      <p id={`${id}-h`} className="quote">{hint}{read && was.check && <strong>{w.checkThis}</strong>}</p>
    </li>
  )
}
