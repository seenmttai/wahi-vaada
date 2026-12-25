import type { Comparison, Row } from './compare'
import { put, WORDS, type Lang } from './i18n'
import type { TermKey, Terms } from './terms'

const nf = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 })
export const money = (n: number, currency?: string) => (currency === 'INR' ? `₹${nf.format(n)}` : `${nf.format(n)}${currency ? ` ${currency}` : ''}`)

/** A term's value in plain words, in the reader's language. */
export function sayValue(key: TermKey, value: string | number, lang: Lang, terms: Terms): string {
  const w = WORDS[lang]
  const currency = terms.currency ? String(terms.currency.value) : undefined
  const period = terms.payPeriod ? String(terms.payPeriod.value) : undefined
  switch (key) {
    case 'payAmount': case 'basicPay': case 'deductions': {
      const a = money(Number(value), currency)
      return period ? put(w.every, { a, p: w.unit[period] ?? period }) : a
    }
    case 'agentFee': return money(Number(value), 'INR')
    case 'contractMonths': case 'probationMonths': return put(w.months, { n: value })
    case 'hoursPerDay': return put(w.hours, { n: value })
    case 'daysPerWeek': case 'leaveDays': return put(w.days, { n: value })
    case 'passport': return w.keeps[String(value)] ?? String(value)
    default: return w.choice[String(value)] ?? String(value)
  }
}

/** The official figures disagree (see lib/facts.ts), so anything between them is "check", not "wrong". */
export function feeCheck(fee: unknown): 'over' | 'check' | null {
  if (typeof fee !== 'number' || fee <= 20_000) return null
  return fee > 35_400 ? 'over' : 'check'
}

const NEEDS_ASKING: Row['status'][] = ['worse', 'warning', 'changed', 'missing']
export const toAsk = (c: Comparison) => c.rows.filter((r) => NEEDS_ASKING.includes(r.status) && r.key !== 'agentFee')

/** "You pay" is right on the worker's screen and wrong in a message to the agent, where it must be "I pay". */
function sayToAgent(key: TermKey, value: string | number, lang: Lang, terms: Terms): string {
  const w = WORDS[lang]
  return (key === 'passport' ? w.mineKeeps : w.payer)[String(value)] ?? sayValue(key, value, lang, terms)
}

function line(r: Row, lang: Lang, promise: Terms, contract: Terms, to: 'agent' | 'worker'): string {
  const w = WORDS[lang]
  const say = to === 'agent' ? sayToAgent : sayValue
  const [worse, missing, warning] = to === 'agent' ? [w.askWorse, w.askMissing, w.askWarning] : [w.hearWorse, w.hearMissing, w.hearWarning]
  return put(r.promised === undefined ? warning : r.written === undefined ? missing : worse, {
    t: w.terms[r.key],
    p: r.promised === undefined ? '' : say(r.key, r.promised, lang, promise),
    w: r.written === undefined ? '' : say(r.key, r.written, lang, contract),
  })
}

export const askedFee = (promise: Terms, contract: Terms) => contract.agentFee?.value ?? promise.agentFee?.value

/** The message to the agent, or null when there is nothing to ask. */
export function agentMessage(c: Comparison, lang: Lang, promise: Terms, contract: Terms): string | null {
  const w = WORDS[lang]
  const points = toAsk(c).map((r) => line(r, lang, promise, contract, 'agent'))
  const fee = askedFee(promise, contract)
  if (feeCheck(fee)) points.push(put(w.askFee, { p: money(Number(fee), 'INR') }))
  return points.length ? [w.msgStart, '', ...points.map((p, i) => `${i + 1}. ${p}`), '', w.msgEnd].join('\n') : null
}

/** What "Listen" reads aloud. */
export function spoken(c: Comparison, lang: Lang, promise: Terms, contract: Terms): string[] {
  const w = WORDS[lang]
  const out = [w.verdict[c.verdict], w.verdictText[c.verdict]]
  if (c.money && c.money.lostPerMonth > 0) out.push(`${money(c.money.lostPerMonth, c.money.currency)} ${w.lessMonth}`)
  const fee = feeCheck(askedFee(promise, contract))
  return [...out, ...toAsk(c).map((r) => line(r, lang, promise, contract, 'worker')), ...(fee ? [fee === 'over' ? w.feeOver : w.feeCheck] : []), ...(c.verdict === 'worse' || c.verdict === 'unclear' ? [w.beforeSign] : [])]
}
