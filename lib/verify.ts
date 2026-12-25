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

/**
 * What a quote has to talk about before it can prove a term. A model asked for the ticket sometimes answers
 * with a sentence about something else; the sentence is real, so only its subject gives the mistake away.
 * Hindi and English (also Hindi typed in English letters). Papers in other scripts are left to the person,
 * except for basic pay, where the total is always there as well.
 */
const ABOUT: Partial<Record<TermKey, RegExp>> = {
  basicPay: /basic|basik|मूल|बेसिक|মূল|বেসিক|அடிப்படை|بنیادی|أساسي|اساسي|ప్రాథమిక|അടിസ്ഥാന|ਮੂਲ|મૂળ/,
  hoursPerDay: /hour|\bhrs?\b|ghant|घंट|घण्ट|घन्ट/,
  daysPerWeek: /day|week|\boff\b|\bdin\b|haft|chh?ut|दिन|हफ|सप्ताह|साप्ताहिक|छुट|वार/,
  overtime: /over ?time|\bo ?t\b|extra|ओवर ?टाइम|अतिरिक्त/,
  contractMonths: /month|year|\byrs?\b|day|mahin|\bsaa?l\b|महीन|माह|मास|साल|वर्ष|दिन/,
  food: /food|meal|mess|board|khaa?n|खान|भोजन|मेस/,
  housing: /accomm?od|hous|room|hostel|camp|lodg|quarter|stay|kamr|reh|rah|makaa?n|कमर|आवास|रहन|रहना|रूम|मकान/,
  ticket: /ticket|tikk?[ae]?t|flight|passage|fare|travel|टिकट|हवाई|किराय/,
  visaCost: /visa|viza|veeza|permit|वीजा|विजा|परमिट/,
  leaveDays: /leave|vacation|holiday|chh?ut|अवकाश|छुट/,
  probationMonths: /probation|trial|परिवीक्षा|प्रोबेशन|ट्रायल/,
  deductions: /deduct|recover|withh|\bcut|\bkat|कट|काट/,
  passport: /pass ?port|पासपोर्ट/,
  agentFee: /fee|charge|agent|commission|कमीशन|फीस|शुल्क|एजेंट|चार्ज|खर्च/,
}
const plain = (s: string) => squash(s).replace(/\u093c/g, '').replace(/ँ/g, 'ं')
const otherScript = /[^\p{Script=Latin}\p{Script=Devanagari}\p{Script=Common}\p{Script=Inherited}]/u

export function isAbout(key: TermKey, quote: string): boolean {
  const want = ABOUT[key]
  return !want || (key !== 'basicPay' && otherScript.test(quote)) || want.test(plain(quote))
}

const RIYAL: Record<string, string> = { QA: 'QAR', SA: 'SAR', OM: 'OMR' }
/** "90 KD", "1000 riyal" in Doha: the currency is in the words, so code can name it when the model does not. */
export function currencyIn(quote: string, country?: string): string | null {
  const q = plain(quote)
  const code = /\b(aed|sar|qar|kwd|omr|bhd|myr|sgd|inr|usd)\b/.exec(q)?.[1]
  if (code) return code.toUpperCase()
  if (/\bk ?d\b/.test(q)) return 'KWD'
  if (/\bb ?d\b/.test(q)) return 'BHD'
  if (/dirh?am|\bdhs?\b|दिरहम/.test(q)) return 'AED'
  if (/ringgit|\brm\b|रिंगिट/.test(q)) return 'MYR'
  if (/riyal|\brial|रियाल/.test(q)) return RIYAL[country ?? ''] ?? null
  if (/dinar|दीनार/.test(q)) return country === 'KW' ? 'KWD' : country === 'BH' ? 'BHD' : null
  return null
}

const DAY_OFF = /\b(sun|mon|tues|wednes|thurs|fri|satur)day\b.*\b(off|holiday|rest)\b|(रवि|सोम|मंगल|बुध|गुरु|शुक्र|शनि)वार.*छुट/

function numberIsInQuote(key: TermKey, value: number, quote: string): boolean {
  const ns = numbersIn(quote)
  if (ns.some((n) => Math.abs(n - value) < 0.01)) return true
  if (key === 'contractMonths' || key === 'probationMonths') return ns.some((n) => n * 12 === value || Math.round(n / 30) === value)
  // Total pay is often written as basic + allowances.
  if (key === 'payAmount' && ns.length > 1 && ns.length <= 8) return sumsTo(ns, value)
  if (key === 'daysPerWeek') return ns.some((n) => 7 - n === value) || (value === 6 && DAY_OFF.test(plain(quote))) // "1 day off", "Friday off"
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
 *  - a term whose quote is about something else is thrown away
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
    if (!quote || !isAbout(key, term.quote)) continue
    const spec: TermSpec = TERMS[key]
    let ok = hay.includes(quote)
    if (ok && spec.kind === 'number') ok = numberIsInQuote(key, Number(term.value), term.quote)
    const next: Term = { value: term.value, quote: term.quote }
    if (!ok) next.check = true
    out[key] = next
  }
  if (out.payAmount && !out.currency) {
    const code = currencyIn(out.payAmount.quote, out.country?.value as string | undefined)
    if (code) out.currency = { value: code, quote: out.payAmount.quote, ...(out.payAmount.check ? { check: true } : {}) }
  }
  return out
}
