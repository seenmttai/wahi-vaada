'use client'
import Link from 'next/link'
import { SAMPLE_CONTRACT_TERMS, SAMPLE_MESSAGE, SAMPLE_PROMISE_TERMS } from '@/lib/sample'
import { useLang } from './lang'
import { Result } from './result'

export function Example() {
  const { w } = useLang()
  return (
    <>
      <h1 className="sr">{w.seeExample}</h1>
      <p className="banner">{w.sampleNote}</p>
      <div className="two">
        <figure className="slip promise"><figcaption>{w.theMessage}</figcaption><p lang="hi" className="msg">{SAMPLE_MESSAGE}</p></figure>
        <figure className="slip contract"><figcaption>{w.theContract}</figcaption><img src="/examples/contract.jpg" width={1200} height={1600} alt={w.theContract} /></figure>
      </div>
      <Result promise={SAMPLE_PROMISE_TERMS} contract={SAMPLE_CONTRACT_TERMS} />
      <p className="next noprint"><Link className="main" href="/folder?sample">{w.tryLive}</Link></p>
    </>
  )
}
