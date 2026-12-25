import { TERMS, TERM_KEYS, toLatinDigits, type Term, type TermKey, type TermSpec, type Terms } from './terms'

const squash = (s: string) => toLatinDigits(s).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim()

const WORD_NUMBERS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  एक: 1, दो: 2, तीन: 3, चार: 4, पांच: 5, पाँच: 5, छह: 6, छः: 6, सात: 7, आठ: 8, नौ: 9, दस: 10, ग्यारह: 11, बारह: 12,
  ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, che: 6, saat: 7, aath: 8, nau: 9, das: 10, barah: 12,
}

/** Every number a phrase can stand for: "1,800", "1.5 lakh", "80k", "two years", "१८००". */
export function numbersIn(text: string): number[] {
  const t = toLatinDigits(text).normalize('NFKC').toLowerCase()
  const found: number[] = []
  for (const m of t.matchAll(/(\d[\d,]*(?:\.\d+)?)\s*(lakhs?|lacs?|लाख|k\b|thousand|hazaa?r|हज़ार|हजार)?/gu)) {
    const n = Number(m[1]!.replace(/,/g, ''))
    if (!Number.isFinite(n)) continue
    const unit = m[2] ?? ''
    found.push(/^(la|लाख)/u.test(unit) ? n * 100000 : unit ? n * 1000 : n)
  }
  for (const w of t.split(/[^\p{L}\p{M}]+/u)) if (Object.hasOwn(WORD_NUMBERS, w)) found.push(WORD_NUMBERS[w]!)
  return found
}

function numberIsInQuote(key: TermKey, value: number, quote: string): boolean {
  const ns = numbersIn(quote)
  if (ns.some((n) => Math.abs(n - value) < 0.01)) return true
  if (key === 'contractMonths' || key === 'probationMonths') return ns.some((n) => n * 12 === value || Math.round(n / 30) === value)
  // Total pay is often written as basic + allowances.
  if (key === 'payAmount' && ns.length > 1 && ns.length <= 8) return sumsTo(ns, value)
  if (key === 'daysPerWeek') return ns.some((n) => 7 - n === value) // "Friday off", "1 day off"
  if (key === 'hoursPerDay') return ns.some((n) => n % value === 0 && n / value >= 5 && n / value <= 7) // "48 hours a week"
  return false
}

function sumsTo(ns: number[], target: number): boolean {
  for (let mask = 3; mask < 1 << ns.length; mask++) {
    let sum = 0
    for (let i = 0; i < ns.length; i++) if (mask & (1 << i)) sum += ns[i]!
    if (Math.abs(sum - target) < 0.01) return true
  }
  return false
}

/**
 * The model reads. This decides whether to believe it.
 *  - a term with no quote is thrown away
 *  - a quote that is not in the source text is flagged for the person to check
 *  - a number that is not in its own quote is flagged too
 */
export function verifyTerms(terms: Terms, source: string): Terms {
  const hay = squash(source)
  const out: Terms = {}
  for (const key of TERM_KEYS) {
    const term = terms[key]
    if (!term) continue
    const quote = squash(term.quote)
    if (!quote) continue
    const spec: TermSpec = TERMS[key]
    let ok = hay.includes(quote)
    if (ok && spec.kind === 'number') ok = numberIsInQuote(key, Number(term.value), term.quote)
    const next: Term = { value: term.value, quote: term.quote }
    if (!ok) next.check = true
    out[key] = next
  }
  return out
}
