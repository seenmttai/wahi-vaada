'use client'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { HELPLINE } from '@/lib/facts'
import { useLang } from './lang'

export function Shell({ children }: { children: ReactNode }) {
  const { lang, w, setLang } = useLang()
  return (
    <>
      <a className="skip" href="#main">{lang === 'hi' ? 'सीधे पेज पर जाएँ' : 'Skip to the page'}</a>
      <header className="top noprint">
        <Link href="/" className="brand"><Mark /> <span>{w.name}</span></Link>
        <nav aria-label={w.home}>
          <Link href="/rights">{w.rights}</Link>
          <Link href="/about" className="wide">{w.about}</Link>
          <span className="langs" role="group" aria-label={w.language}>
            <button type="button" lang="hi" aria-pressed={lang === 'hi'} onClick={() => setLang('hi')}>हिन्दी</button>
            <button type="button" lang="en" aria-pressed={lang === 'en'} onClick={() => setLang('en')}>English</button>
          </span>
        </nav>
      </header>
      <main id="main">{children}</main>
      <Help />
      <footer className="foot noprint">
        <Link href="/about">{w.about}</Link>
        <Link href="/rights">{w.rights}</Link>
        <a href="https://github.com/seenmttai/wahi-vaada">{lang === 'hi' ? 'कोड (ओपन सोर्स)' : 'Source code'}</a>
      </footer>
    </>
  )
}

/** Two slips of paper that should line up. */
export function Mark() {
  return (
    <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
      <rect x="2" y="4" width="13" height="24" rx="2.5" fill="var(--promise)" />
      <rect x="17" y="4" width="13" height="24" rx="2.5" fill="var(--ink)" />
      <path d="M5.5 11h6M5.5 16h6M5.5 21h6" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" />
      <path d="M20.500 11h6M20.500 16h3M20.500 21h6" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

function Help() {
  const { w } = useLang()
  return (
    <aside className="help" aria-labelledby="help-title">
      <div>
        <h2 id="help-title">{w.helpTitle}</h2>
        <p>{w.helpText}</p>
      </div>
      <ul>
        <li><span>{w.callFree}</span><a href={`tel:${HELPLINE.free}`}>{HELPLINE.freeText}</a></li>
        <li><span>{w.callAbroad}</span><a href={`tel:${HELPLINE.abroad}`}>{HELPLINE.abroadText}</a></li>
        <li><span>{w.whatsapp}</span><a href={`https://wa.me/${HELPLINE.whatsapp}`} rel="noreferrer">{HELPLINE.whatsappText}</a></li>
      </ul>
    </aside>
  )
}
