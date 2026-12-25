import { TERM_KEYS, type TermKey, type Terms } from './terms'

export type Status = 'worse' | 'changed' | 'missing' | 'warning' | 'better' | 'same' | 'extra'

export interface Row {
  key: TermKey
  status: Status
  promised?: string | number
  written?: string | number
  promisedQuote?: string
  writtenQuote?: string
}

export interface Money {
  currency: string
  promisedMonthly: number
  writtenMonthly: number
  /** Positive when the contract pays less. */
  lostPerMonth: number
  months: number | null
  lostTotal: number | null
}

export interface Comparison {
  rows: Row[]
  money: Money | null
  /** What a person should take away, in one word. */
  verdict: 'worse' | 'unclear' | 'same' | 'better'
}

const ORDER: Record<Status, number> = { worse: 0, warning: 1, changed: 2, missing: 3, better: 4, extra: 5, same: 6 }

/** The terms that matter most come first inside each group. */
const WEIGHT: TermKey[] = [
  'payAmount', 'jobTitle', 'employer', 'country', 'passport', 'agentFee', 'deductions', 'hoursPerDay', 'daysPerWeek', 'overtime',
  'basicPay', 'contractMonths', 'food', 'housing', 'visaCost', 'ticket', 'leaveDays', 'probationMonths', 'currency', 'payPeriod',
]

const HIGHER_IS_BETTER: Partial<Record<TermKey, boolean>> = {
  basicPay: true, leaveDays: true, hoursPerDay: false, daysPerWeek: false, probationMonths: false, deductions: false, agentFee: false,
}
const GOOD_CHOICE: Partial<Record<TermKey, string>> = {
  overtime: 'paid', food: 'employer', housing: 'employer', ticket: 'employer', visaCost: 'employer', passport: 'worker',
}

const num = (t: Terms, k: TermKey) => (typeof t[k]?.value === 'number' ? (t[k]!.value as number) : null)
const str = (t: Terms, k: TermKey) => (t[k] ? String(t[k]!.value) : null)

/** Monthly pay, or null when the paper does not give enough to work it out. Never guesses. */
export function monthlyPay(t: Terms): number | null {
  const amount = num(t, 'payAmount')
  if (amount === null) return null
  const days = num(t, 'daysPerWeek')
  const hours = num(t, 'hoursPerDay')
  switch (str(t, 'payPeriod')) {
    case 'month': return amount
    case 'year': return amount / 12
    case 'week': return (amount * 52) / 12
    case 'day': return days === null ? null : (amount * days * 52) / 12
    case 'hour': return days === null || hours === null ? null : (amount * hours * days * 52) / 12
    default: return null
  }
}

const words = (s: string) => new Set(s.normalize('NFKC').toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter((w) => w.length > 1 && !NOISE.has(w)))
const NOISE = new Set(['the', 'and', 'of', 'for', 'llc', 'ltd', 'co', 'company', 'pvt', 'private', 'limited', 'wll', 'est', 'group', 'fze', 'fzco'])

/** Same when every meaningful word of the shorter one is in the longer one. */
export function sameText(a: string, b: string): boolean {
  const x = words(a), y = words(b)
  if (x.size === 0 || y.size === 0) return a.trim().toLowerCase() === b.trim().toLowerCase()
  const [small, big] = x.size <= y.size ? [x, y] : [y, x]
  return [...small].every((w) => big.has(w))
}

export function compareTerms(promise: Terms, contract: Terms): Comparison {
  const rows: Row[] = []
  const pay = comparePay(promise, contract)

  for (const key of TERM_KEYS) {
    if (key === 'currency' || key === 'payPeriod') continue // shown as part of pay
    const p = promise[key], c = contract[key]
    if (!p && !c) continue
    const row: Row = {
      key, status: 'same', promised: p?.value, written: c?.value, promisedQuote: p?.quote, writtenQuote: c?.quote,
    }
    if (p && !c) {
      // A fee or deduction nobody wrote down is not a loss; a benefit nobody wrote down is a risk.
      row.status = key === 'deductions' || key === 'probationMonths' ? 'extra' : key === 'agentFee' || key === 'basicPay' ? 'same' : 'missing'
      if (row.status === 'same') continue
    } else if (!p && c) {
      row.status = isHarmful(key, c.value) ? 'warning' : 'extra'
    } else if (p && c) {
      row.status = key === 'payAmount' ? pay.status : compareOne(key, p.value, c.value, promise, contract)
    }
    rows.push(row)
  }

  rows.sort((a, b) => ORDER[a.status] - ORDER[b.status] || WEIGHT.indexOf(a.key) - WEIGHT.indexOf(b.key))
  const has = (s: Status) => rows.some((r) => r.status === s)
  const verdict = has('worse') || has('warning') ? 'worse'
    : has('changed') || has('missing') || !rows.some((r) => r.promised !== undefined && r.written !== undefined) ? 'unclear'
    : has('better') ? 'better' : 'same'
  return { rows, money: pay.money, verdict }
}

function isHarmful(key: TermKey, value: string | number): boolean {
  if (key === 'deductions' || key === 'agentFee') return Number(value) > 0
  const good = GOOD_CHOICE[key]
  return good !== undefined && value !== good
}

function compareOne(key: TermKey, p: string | number, c: string | number, promise: Terms, contract: Terms): Status {
  if (key === 'jobTitle' || key === 'employer') return sameText(String(p), String(c)) ? 'same' : 'changed'
  if (key === 'basicPay' || key === 'deductions') {
    const same = str(promise, 'currency') === str(contract, 'currency') && str(promise, 'payPeriod') === str(contract, 'payPeriod')
    if (!same) return 'changed'
  }
  if (p === c) return 'same'
  const higher = HIGHER_IS_BETTER[key]
  if (higher !== undefined) return Number(c) > Number(p) === higher ? 'better' : 'worse'
  const good = GOOD_CHOICE[key]
  if (good !== undefined) return c === good ? 'better' : 'worse'
  return 'changed'
}

function comparePay(promise: Terms, contract: Terms): { status: Status; money: Money | null } {
  const p = promise.payAmount, c = contract.payAmount
  if (!p || !c) return { status: 'changed', money: null }
  const pc = str(promise, 'currency'), cc = str(contract, 'currency')
  const pm = monthlyPay(promise), cm = monthlyPay(contract)
  if (!pc || !cc || pc !== cc || pm === null || cm === null) {
    const identical = p.value === c.value && pc === cc && str(promise, 'payPeriod') === str(contract, 'payPeriod')
    return { status: identical ? 'same' : 'changed', money: null }
  }
  const lost = Math.round((pm - cm) * 100) / 100
  const months = num(contract, 'contractMonths') ?? num(promise, 'contractMonths')
  const status: Status = Math.abs(lost) < 0.5 ? 'same' : lost > 0 ? 'worse' : 'better'
  return {
    status,
    money: {
      currency: pc, promisedMonthly: Math.round(pm * 100) / 100, writtenMonthly: Math.round(cm * 100) / 100,
      lostPerMonth: lost, months, lostTotal: months === null ? null : Math.round(lost * months * 100) / 100,
    },
  }
}
