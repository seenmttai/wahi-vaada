'use client'
import { useEffect, useId, useRef, useState } from 'react'
import { ApiError, readPaper, shrink } from '@/lib/client'
import { hex256 } from '@/lib/link'
import { SAMPLE_MESSAGE } from '@/lib/sample'
import type { Terms } from '@/lib/terms'
import { useLang } from './lang'

export interface Captured { terms: Terms; sourceHash: string | null; byHand: boolean }

export function Capture({ kind, sample, onDone }: { kind: 'promise' | 'contract'; sample: boolean; onDone: (c: Captured) => void }) {
  const { w } = useLang()
  const id = useId()
  const [mode, setMode] = useState<'text' | 'photo'>(kind === 'promise' ? 'text' : 'photo')
  const [text, setText] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const picker = useRef<HTMLInputElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => { title.current?.focus() }, [])

  const say = (e: unknown) => setError(e instanceof ApiError ? e.code : 'other')

  async function add(list: Iterable<File>) {
    setError(null)
    try {
      const next = [...files]
      for (const f of list) next.push(await shrink(f))
      if (next.length > 4) { setError('too_big'); return }
      setFiles(next)
    } catch (e) { say(e) }
    if (picker.current) picker.current.value = ''
  }

  async function read() {
    setBusy(true); setError(null)
    try {
      const useText = mode === 'text'
      const sourceHash = useText ? await hex256(text.trim()) : await hex256(await new Blob(files).arrayBuffer())
      const r = await readPaper(kind, useText ? text : '', useText ? [] : files)
      onDone({ terms: r.terms, sourceHash, byHand: false })
    } catch (e) { say(e); setBusy(false) }
  }

  async function loadSample() {
    if (kind === 'promise') { setMode('text'); setText(SAMPLE_MESSAGE); return }
    setMode('photo')
    try {
      const res = await fetch('/examples/contract.jpg')
      await add([new File([await res.blob()], 'contract.jpg', { type: 'image/jpeg' })])
    } catch { setError('network') }
  }

  const ready = mode === 'text' ? text.trim().length >= 8 : files.length > 0
  return (
    <section className={`card slip ${kind}`} aria-busy={busy}>
      <h1 ref={title} tabIndex={-1}>{kind === 'promise' ? w.promiseTitle : w.contractTitle}</h1>
      <p className="soft">{kind === 'promise' ? w.promiseHint : w.contractHint}</p>

      <div className="switch" role="group" aria-label={kind === 'promise' ? w.promiseTitle : w.contractTitle}>
        <button type="button" aria-pressed={mode === 'text'} onClick={() => setMode('text')} disabled={busy}>{w.write}</button>
        <button type="button" aria-pressed={mode === 'photo'} onClick={() => setMode('photo')} disabled={busy}>{w.photo}</button>
      </div>

      {mode === 'text' ? (
        <>
          <label className="sr" htmlFor={id}>{w.write}</label>
          <textarea id={id} rows={7} maxLength={12000} value={text} disabled={busy} placeholder={w.placeholder} onChange={(e) => setText(e.target.value)} />
          <p className="soft small">{w.micTip}</p>
        </>
      ) : (
        <>
          <input ref={picker} id={id} className="sr" type="file" accept="image/*,application/pdf" multiple disabled={busy} onChange={(e) => add(e.target.files ?? [])} />
          <Pages files={files} busy={busy} onRemove={(i) => setFiles(files.filter((_, n) => n !== i))} />
          {files.length < 4 && <label className="drop" htmlFor={id}>{files.length ? w.addMore : w.addPhoto}</label>}
        </>
      )}

      {error && <p className="error" role="alert">{w.errors[error as keyof typeof w.errors] ?? w.errors.other}</p>}
      <div className="row">
        <button type="button" className="main" disabled={!ready || busy} onClick={read}>{busy ? w.reading : w.read}</button>
        <button type="button" className="plain" disabled={busy} onClick={() => onDone({ terms: {}, sourceHash: null, byHand: true })}>{w.byHand}</button>
      </div>
      <p className="sr" role="status">{busy ? w.reading : ''}</p>
      {sample && <p className="sample"><button type="button" className="plain" disabled={busy} onClick={loadSample}>{kind === 'promise' ? w.sampleText : w.samplePhoto}</button></p>}
    </section>
  )
}

function Pages({ files, busy, onRemove }: { files: File[]; busy: boolean; onRemove: (i: number) => void }) {
  const { w } = useLang()
  const [urls, setUrls] = useState<string[]>([])
  useEffect(() => {
    const made = files.map((f) => (f.type === 'application/pdf' ? '' : URL.createObjectURL(f)))
    setUrls(made)
    return () => made.forEach((u) => u && URL.revokeObjectURL(u))
  }, [files])
  if (!files.length) return null
  return (
    <ul className="pages">
      {files.map((f, i) => (
        <li key={`${f.size}-${i}`}>
          {urls[i] ? <img src={urls[i]} alt={`${i + 1}`} /> : <span className="pdf">PDF</span>}
          <button type="button" disabled={busy} onClick={() => onRemove(i)} aria-label={`${w.remove} ${i + 1}`}>×</button>
        </li>
      ))}
    </ul>
  )
}
