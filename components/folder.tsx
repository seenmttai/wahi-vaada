'use client'
import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { ApiError, deleteRecord, folderLink, forget, keep, openRecord, savePaper, type SavedPaper } from '@/lib/client'
import { familyKey, newSecret } from '@/lib/link'
import type { Terms } from '@/lib/terms'
import { Capture, type Captured } from './capture'
import { useLang } from './lang'
import { Papers } from './papers'
import { Copy, Result, Share } from './result'
import { Review } from './review'

type Paper = Pick<SavedPaper, 'kind' | 'terms'> & Partial<SavedPaper>
type Step = { at: 'opening' } | { at: 'gone'; code: string } | { at: 'deleted' } | { at: 'folder' }
  | { at: 'capture'; kind: 'promise' | 'contract' } | { at: 'review'; kind: 'promise' | 'contract'; captured: Captured }

export function Folder() {
  const { w } = useLang()
  const [step, setStep] = useState<Step>({ at: 'opening' })
  const [key, setKey] = useState<string | null>(null)
  const [papers, setPapers] = useState<Paper[]>([])
  const [canEdit, setCanEdit] = useState(true)
  const [sample, setSample] = useState(false)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const [fresh, setFresh] = useState(false)

  const open = useCallback(async (k: string) => {
    setStep({ at: 'opening' }); setKey(k)
    try {
      const rec = await openRecord(k)
      setPapers(rec.papers); setCanEdit(rec.canEdit); setStep({ at: 'folder' })
    } catch (e) { setStep({ at: 'gone', code: e instanceof ApiError ? e.code : 'other' }) }
  }, [])

  useEffect(() => {
    const start = () => {
      setSample(new URLSearchParams(location.search).has('sample'))
      const k = new URLSearchParams(location.hash.slice(1)).get('k')
      if (k) void open(k)
      else { setKey(null); setPapers([]); setCanEdit(true); setStep({ at: 'capture', kind: 'promise' }) }
    }
    start()
    window.addEventListener('hashchange', start)
    return () => window.removeEventListener('hashchange', start)
  }, [open])

  const words = (e: unknown) => {
    const code = e instanceof ApiError ? e.code : 'other'
    return code === 'offline' ? w.saveFailed : w.errors[code as keyof typeof w.errors] ?? w.errors.other
  }

  async function save(kind: 'promise' | 'contract', terms: Terms, sourceHash: string | null) {
    // A folder that was never saved stays on this page only.
    if (kind === 'contract' && !key) { setPapers([...papers, { kind, terms }]); setStep({ at: 'folder' }); return }
    setBusy(true); setNote(null)
    const k = key ?? newSecret()
    try {
      const saved = await savePaper(k, kind, terms, sourceHash)
      const paper: Paper = { kind, terms, sourceHash, ...saved, intact: true }
      setPapers(kind === 'promise' ? [paper] : [...papers, paper])
      if (kind === 'promise') {
        setKey(k); setFresh(true)
        keep({ key: k, at: saved.savedAt, title: String(terms.jobTitle?.value ?? '') })
        // replaceState, not location.hash: the folder is already on screen and need not load again.
        history.replaceState(null, '', `${location.pathname}${location.search}#k=${k}`)
      }
      setStep({ at: 'folder' })
    } catch (e) { setNote(words(e)) } finally { setBusy(false) }
  }
  const skip = (kind: 'promise' | 'contract', terms: Terms) => {
    setNote(null)
    setPapers([...papers, { kind, terms }])
    setStep(kind === 'promise' ? { at: 'capture', kind: 'contract' } : { at: 'folder' })
  }

  async function remove() {
    if (!key) return
    setBusy(true); setNote(null)
    try {
      await deleteRecord(key)
      forget(key); history.replaceState(null, '', location.pathname)
      setPapers([]); setStep({ at: 'deleted' })
    } catch (e) { setNote(words(e)) } finally { setBusy(false) }
  }

  if (step.at === 'opening') return <p className="wait" role="status">{w.opening}</p>
  if (step.at === 'deleted') return <div className="card center"><h1>{w.deleted}</h1><Link className="main" href="/">{w.home}</Link></div>
  if (step.at === 'gone') {
    return (
      <div className="card center" role="alert">
        <h1>{w.errors[step.code as keyof typeof w.errors] ?? w.errors.other}</h1>
        <div className="row">
          {step.code !== 'not_found' && <button type="button" className="main" onClick={() => key && open(key)}>{w.tryAgain}</button>}
          <Link className="plain" href="/">{w.home}</Link>
        </div>
      </div>
    )
  }
  if (step.at === 'capture' || step.at === 'review') {
    const { kind } = step
    return (
      <div className="narrow">
        <Steps now={kind === 'promise' ? 0 : 1} />
        {step.at === 'capture'
          ? <Capture key={kind} kind={kind} sample={sample} onDone={(captured) => { setNote(null); setStep({ at: 'review', kind, captured }) }} />
          : <Review kind={kind} captured={step.captured} busy={busy} note={note} onBack={() => setStep({ at: 'capture', kind })}
              onSave={(t) => save(kind, t, step.captured.sourceHash)}
              onSkip={kind === 'promise' || (key && note) ? (t) => skip(kind, t) : undefined} />}
      </div>
    )
  }

  const promise = papers.find((p) => p.kind === 'promise')
  const contracts = papers.filter((p) => p.kind === 'contract')
  const latest = contracts.at(-1)
  return (
    <div className="folder">
      <h1 className="sr">{w.name}</h1>
      {!canEdit && <p className="banner">{w.readOnly}</p>}
      {!key && <p className="banner">{w.notSaved}</p>}
      {fresh && !latest && key && <KeepLink k={key} />}
      {promise && latest && <Result key={contracts.length} promise={promise.terms} contract={latest.terms} focus={!!latest.savedAt} />}
      {canEdit && (
        <div className="next noprint">
          {!latest && <p>{w.waitContract}</p>}
          <button type="button" className={latest ? 'plain' : 'main'} onClick={() => { setNote(null); setStep({ at: 'capture', kind: 'contract' }) }}>{latest ? w.addAnother : w.addContract}</button>
        </div>
      )}
      <Papers papers={papers} />
      {canEdit && key && (!fresh || latest) && <KeepLink k={key} quiet />}
      {note && <p className="error" role="alert">{note}</p>}
      {canEdit && key && <Delete busy={busy} onDelete={remove} />}
    </div>
  )
}

function Steps({ now }: { now: number }) {
  const { w } = useLang()
  return <ol className="steps">{w.steps.map((s, i) => <li key={s} aria-current={i === now ? 'step' : undefined} className={i < now ? 'done' : ''}>{s}</li>)}</ol>
}

function KeepLink({ k, quiet = false }: { k: string; quiet?: boolean }) {
  const { w } = useLang()
  const [family, setFamily] = useState('')
  useEffect(() => { void familyKey(k).then((f) => setFamily(folderLink(f))) }, [k])
  return (
    <section className={`card keep noprint ${quiet ? '' : 'loud'}`}>
      {quiet ? <h2>{w.links}</h2> : <h1>✓ {w.savedTitle}</h1>}
      {!quiet && <p>{w.savedText}</p>}
      <div className="row"><Copy text={folderLink(k)} label={w.copyLink} main={!quiet} /><Share url={folderLink(k)} /></div>
      {family && <><p className="soft">{w.familyText}</p><div className="row"><Copy text={family} label={w.familyLink} /><Share url={family} /></div></>}
    </section>
  )
}

function Delete({ busy, onDelete }: { busy: boolean; onDelete: () => void }) {
  const { w } = useLang()
  const [sure, setSure] = useState(false)
  if (!sure) return <p className="noprint"><button type="button" className="danger" onClick={() => setSure(true)}>{w.del}</button></p>
  return (
    <div className="card noprint" role="alertdialog" aria-label={w.del}>
      <p>{w.delSure}</p>
      <div className="row">
        <button type="button" className="danger solid" disabled={busy} onClick={onDelete}>{w.yesDelete}</button>
        <button type="button" className="plain" autoFocus disabled={busy} onClick={() => setSure(false)}>{w.cancel}</button>
      </div>
    </div>
  )
}
