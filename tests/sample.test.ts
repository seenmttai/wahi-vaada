import { describe, expect, it } from 'vitest'
import { compareTerms } from '@/lib/compare'
import { FACTS } from '@/lib/facts'
import { WORDS } from '@/lib/i18n'
import { SAMPLE_CONTRACT, SAMPLE_CONTRACT_TERMS, SAMPLE_MESSAGE, SAMPLE_PROMISE_TERMS } from '@/lib/sample'
import { agentMessage, feeCheck, spoken } from '@/lib/say'
import { verifyTerms } from '@/lib/verify'

const flagged = (t: ReturnType<typeof verifyTerms>) => Object.entries(t).filter(([, v]) => v.check).map(([k]) => k)
const c = compareTerms(SAMPLE_PROMISE_TERMS, SAMPLE_CONTRACT_TERMS)

describe('the example', () => {
  it('quotes only words that are in the sample papers', () => {
    expect(flagged(verifyTerms(SAMPLE_PROMISE_TERMS, SAMPLE_MESSAGE))).toEqual([])
    expect(flagged(verifyTerms(SAMPLE_CONTRACT_TERMS, SAMPLE_CONTRACT))).toEqual([])
  })
  it('finds the pay cut: 600 a month, 14,400 over two years', () => expect(c.money).toMatchObject({ lostPerMonth: 600, lostTotal: 14400, months: 24 }))
  it('writes a complete message in both languages, with no gaps', () => {
    for (const lang of ['en', 'hi'] as const) {
      const all = agentMessage(c, lang, SAMPLE_PROMISE_TERMS, SAMPLE_CONTRACT_TERMS) + spoken(c, lang, SAMPLE_PROMISE_TERMS, SAMPLE_CONTRACT_TERMS).join(' ')
      expect(all).not.toMatch(/undefined|null|\{|\}|NaN/); expect(all).toContain('1,200 AED'); expect(all).toContain('₹80,000')
    }
    const en = agentMessage(c, 'en', SAMPLE_PROMISE_TERMS, SAMPLE_CONTRACT_TERMS)!
    expect(en).toContain('Food: you said the company pays. The contract says I pay.')
    expect(en).not.toMatch(/you pay|company pays\. The contract says you/i)
    expect(agentMessage(compareTerms(SAMPLE_CONTRACT_TERMS, SAMPLE_CONTRACT_TERMS), 'en', SAMPLE_CONTRACT_TERMS, SAMPLE_CONTRACT_TERMS)).toBeNull()
  })
  it('judges the agent fee by the official limits', () => {
    expect(feeCheck(80_000)).toBe('over'); expect(feeCheck(35_401)).toBe('over'); expect(feeCheck(35_400)).toBe('check'); expect(feeCheck(20_000)).toBeNull(); expect(feeCheck(undefined)).toBeNull()
  })
})

describe('words', () => {
  const shape = (o: unknown): unknown => (typeof o === 'object' && o ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, shape(v)])) : typeof o === 'string' && o.trim() ? (o.match(/\{\w+\}/g) ?? []).sort() : 'EMPTY')
  it('Hindi has every sentence English has, with the same blanks', () => expect(shape(WORDS.hi)).toEqual(shape(WORDS.en)))
  it('every rule has both languages and a source', () => {
    for (const f of FACTS.flatMap((g) => g.facts)) { expect(f.en && f.hi).toBeTruthy(); expect(f.sources.length).toBeGreaterThan(0); for (const s of f.sources) expect(s.url).toMatch(/^https:\/\//) }
  })
})
