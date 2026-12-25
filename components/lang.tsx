'use client'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { WORDS, type Lang, type Words } from '@/lib/i18n'

const Ctx = createContext<{ lang: Lang; w: Words; setLang: (l: Lang) => void }>({ lang: 'en', w: WORDS.en, setLang: () => {} })
export const useLang = () => useContext(Ctx)

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, set] = useState<Lang>('en')
  useEffect(() => {
    let saved: string | null = null
    try { saved = localStorage.getItem('wv-lang') } catch { /* private mode */ }
    const asked = new URLSearchParams(location.search).get('lang')
    const pick = asked ?? saved ?? (navigator.languages?.some((l) => l.startsWith('hi')) ? 'hi' : 'en')
    if (pick === 'hi') set('hi')
  }, [])
  useEffect(() => { document.documentElement.lang = lang }, [lang])
  const setLang = (l: Lang) => {
    set(l)
    try { localStorage.setItem('wv-lang', l) } catch { /* private mode */ }
  }
  return <Ctx.Provider value={{ lang, w: WORDS[lang], setLang }}>{children}</Ctx.Provider>
}
