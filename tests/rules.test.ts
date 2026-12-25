import { describe, expect, it } from 'vitest'
import { compareTerms, monthlyPay, sameText, type Comparison } from '@/lib/compare'
import { parseTerms, redact, toLatinDigits, type TermKey, type Terms } from '@/lib/terms'
import { numbersIn, verifyTerms, addAllowances, currencyIn, isAbout, sentenceAround } from '@/lib/verify'

const t = (o: Partial<Record<TermKey, string | number>>): Terms =>
  Object.fromEntries(Object.entries(o).map(([k, value]) => [k, { value, quote: String(value) }]))
const status = (c: Comparison, k: TermKey) => c.rows.find((r) => r.key === k)?.status

describe('reading numbers', () => {
  it.each([
    ['AED 1,800 per month', 1800], ['१८०० दिरहम', 1800], ['1.5 lakh', 150000], ['80k', 80000], ['80 हज़ार', 80000],
    ['two years', 2], ['दो साल', 2], ['٢٤ شهر', 24], ['₹1,20,000', 120000],
  ])('%s', (s, n) => expect(numbersIn(s)).toContain(n))
  it('does not read a number out of an ordinary word', () => expect(numbersIn('someone will call often')).toEqual([]))
  it('turns every script into plain digits', () => expect(toLatinDigits('१२ ৩৪ ٥٦')).toBe('12 34 56'))
})

describe('believing the model', () => {
  const src = 'Salary 1,800 dirham per month. Food and room free. Duty 8 hours. Contract 2 years.'
  it('accepts a quote that is in the text', () => {
    expect(verifyTerms({ payAmount: { value: 1800, quote: '1,800 dirham per month' } }, src).payAmount).toEqual({ value: 1800, quote: '1,800 dirham per month' })
  })
  it('drops a term with no quote', () => expect(verifyTerms({ leaveDays: { value: 30, quote: '' } }, src)).toEqual({}))
  it('flags a quote that is not in the text', () => {
    expect(verifyTerms({ leaveDays: { value: 30, quote: '30 days leave' } }, src).leaveDays?.check).toBe(true)
  })
  it('flags a number that is not in its own quote', () => {
    expect(verifyTerms({ payAmount: { value: 2800, quote: '1,800 dirham per month' } }, src).payAmount?.check).toBe(true)
  })
  it('reads years as months', () => expect(verifyTerms({ contractMonths: { value: 24, quote: 'Contract 2 years' } }, src).contractMonths?.check).toBeUndefined())
  it('accepts basic plus allowances as total pay', () => {
    const s = 'Basic 1000, food 300, other 200'
    expect(verifyTerms({ payAmount: { value: 1500, quote: s } }, s).payAmount?.check).toBeUndefined()
    expect(verifyTerms({ payAmount: { value: 1600, quote: s } }, s).payAmount?.check).toBe(true)
  })
  it('accepts a day off as six days', () => {
    const s = 'Friday off, 1 day off every week'
    expect(verifyTerms({ daysPerWeek: { value: 6, quote: '1 day off every week' } }, s).daysPerWeek?.check).toBeUndefined()
  })
  it('throws away unknown, broken and impossible values', () => {
    expect(parseTerms({ payAmount: { value: -5, quote: 'x' }, food: { value: 'maybe', quote: 'x' }, hack: { value: 1, quote: 'x' }, hoursPerDay: { value: 30, quote: 'x' }, currency: { value: 'aed', quote: 'AED' } }))
      .toEqual({ currency: { value: 'AED', quote: 'AED' } })
    expect(parseTerms(null)).toEqual({})
  })
  it('keeps no passport, Aadhaar, phone or email, and leaves pay alone', () => {
    expect(redact('Passport K1234567 Aadhaar 1234 5678 9012 call +91 98765 43210 a@b.com pay 1,800')).toBe('Passport [passport] Aadhaar [id] call [phone] [email] pay 1,800')
  })
})

describe('comparing', () => {
  const promise = t({ jobTitle: 'Electrician', payAmount: 1800, currency: 'AED', payPeriod: 'month', hoursPerDay: 8, daysPerWeek: 6, contractMonths: 24, food: 'employer', housing: 'employer', overtime: 'paid', ticket: 'employer' })
  const contract = t({ jobTitle: 'Helper', payAmount: 1200, currency: 'AED', payPeriod: 'month', hoursPerDay: 10, daysPerWeek: 6, contractMonths: 24, food: 'worker', housing: 'employer', passport: 'employer' })
  const c = compareTerms(promise, contract)
  it('works out what the pay cut costs', () => expect(c.money).toEqual({ currency: 'AED', promisedMonthly: 1800, writtenMonthly: 1200, lostPerMonth: 600, months: 24, lostTotal: 14400 }))
  it('marks each term', () => {
    expect(status(c, 'payAmount')).toBe('worse'); expect(status(c, 'jobTitle')).toBe('changed'); expect(status(c, 'hoursPerDay')).toBe('worse')
    expect(status(c, 'food')).toBe('worse'); expect(status(c, 'housing')).toBe('same'); expect(status(c, 'overtime')).toBe('missing')
    expect(status(c, 'passport')).toBe('warning'); expect(c.verdict).toBe('worse')
  })
  it('puts pay first and what matches last', () => { expect(c.rows[0]!.key).toBe('payAmount'); expect(c.rows.at(-1)!.status).toBe('same') })
  it('says same only when everything promised is written', () => {
    expect(compareTerms(promise, promise).verdict).toBe('same')
    const { ticket: _, ...less } = promise
    expect(compareTerms(promise, less).verdict).toBe('unclear')
  })
  it('never compares two currencies or a pay period it cannot work out', () => {
    const a = compareTerms(t({ payAmount: 40000, currency: 'INR', payPeriod: 'month' }), t({ payAmount: 1800, currency: 'AED', payPeriod: 'month' }))
    expect(a.money).toBeNull(); expect(status(a, 'payAmount')).toBe('changed')
    expect(monthlyPay(t({ payAmount: 60, payPeriod: 'day' }))).toBeNull()
    expect(monthlyPay(t({ payAmount: 60, payPeriod: 'day', daysPerWeek: 6 }))).toBe(1560)
  })
  it('does not call an unstated fee a loss, but does call a new one a warning', () => {
    expect(status(compareTerms(t({ agentFee: 30000, jobTitle: 'Cook' }), t({ jobTitle: 'Cook' })), 'agentFee')).toBeUndefined()
    expect(status(compareTerms(t({ jobTitle: 'Cook' }), t({ jobTitle: 'Cook', deductions: 200 })), 'deductions')).toBe('warning')
  })
  it('is unclear, not same, when nothing can be compared', () => expect(compareTerms(t({ food: 'employer' }), {}).verdict).toBe('unclear'))
  it('matches names written differently', () => {
    expect(sameText('Al Noor Contracting LLC', 'AL NOOR CONTRACTING')).toBe(true); expect(sameText('Electrician', 'Helper')).toBe(false)
    expect(sameText('इलेक्ट्रीशियन', 'इलेक्ट्रीशियन')).toBe(true)
  })
})

describe('a quote has to be about its term', () => {
  const s = 'Kuwait helper job, 90 KD, jaldi bolo. Visa free. पासपोर्ट: कर्मचारी के पास रहेगा. மாத சம்பளம்: 1,700 ரிங்கிட்'
  it('throws away a real sentence that says nothing about the term', () => {
    const out = verifyTerms({ ticket: { value: 'employer', quote: 'Kuwait helper job, 90 KD, jaldi bolo' }, passport: { value: 'worker', quote: 'Visa free' }, basicPay: { value: 90, quote: '90 KD' } }, s)
    expect(out).toEqual({})
  })
  it('keeps one that does, in Hindi and English', () => {
    const out = verifyTerms({ visaCost: { value: 'employer', quote: 'Visa free' }, passport: { value: 'worker', quote: 'पासपोर्ट: कर्मचारी के पास रहेगा' } }, s)
    expect(Object.keys(out)).toEqual(['visaCost', 'passport'])
  })
  it('knows 80 फ़ीस with and without the dot under the letter', () => {
    for (const q of ['एजेंट फ़ीस', 'फीस', 'फ़ीस']) expect(isAbout('agentFee', q)).toBe(true)
  })
  it('names the currency from the words when the model did not', () => {
    expect(verifyTerms({ payAmount: { value: 90, quote: '90 KD' } }, s).currency?.value).toBe('KWD')
    expect(currencyIn('160 रियाल महीना', 'OM')).toBe('OMR')
    expect(currencyIn('1000 riyal', undefined)).toBeNull()
  })
  it('counts a named day off', () => {
    const t = 'eight hours per day, with Friday off'
    expect(verifyTerms({ daysPerWeek: { value: 6, quote: 'with Friday off' } }, t).daysPerWeek?.check).toBeUndefined()
    expect(verifyTerms({ daysPerWeek: { value: 5, quote: 'with Friday off' } }, t).daysPerWeek?.check).toBe(true)
  })
})

describe('pay with allowances', () => {
  const s = 'Basic wage SAR 1,100 per month plus food allowance SAR 200 per month and transport SAR 50. Total salary AED 1,200 including food 200.'
  const basic = { value: 1100, quote: 'Basic wage SAR 1,100 per month' }, food = { value: 200, quote: 'food allowance SAR 200 per month' }
  it('adds each allowance once', () => {
    const out = addAllowances({ payAmount: basic, basicPay: basic }, [food, food, { value: 50, quote: 'transport SAR 50' }], s)
    expect(out.payAmount).toEqual({ value: 1350, quote: 'Basic wage SAR 1,100 per month + food allowance SAR 200 per month + transport SAR 50' })
    expect(out.basicPay?.value).toBe(1100)
  })
  it('leaves a written total alone', () => {
    const total = { value: 1200, quote: 'Total salary AED 1,200' }
    expect(addAllowances({ payAmount: total }, [{ value: 200, quote: 'including food 200' }], s).payAmount).toEqual(total)
    expect(addAllowances({ payAmount: total, basicPay: { value: 1000, quote: 'x' } }, [food], s).payAmount).toEqual(total)
  })
  it('ignores an allowance the paper does not have', () => {
    expect(addAllowances({ payAmount: basic }, [{ value: 300, quote: 'housing 300' }, { value: 999, quote: 'food allowance SAR 200 per month' }], s).payAmount).toEqual(basic)
  })
  it('accepts a shortened quote and 48 hours a week at 8 a day', () => {
    const t = 'The First Party shall bear the cost of the visa and the air ticket. 48 hours per week, 8 hours per day'
    const out = verifyTerms({ ticket: { value: 'employer', quote: 'The First Party shall bear the cost of the ... air ticket' }, hoursPerDay: { value: 8, quote: '8 hours per day' }, daysPerWeek: { value: 6, quote: '48 hours per week' } }, t)
    expect(Object.values(out).some((x) => x.check)).toBe(false)
  })
})

describe('short quotes', () => {
  const paper = '12. Position: Steel Fixer. Basic salary QAR 1,200 per month and food allowance QAR 300 per month.\n13. The contract is for 24 months with probation of\n3 months. The passport stays with the employee.\nपासपोर्ट कर्मचारी के पास रहेगा'
  it('are read with the sentence they sit in', () => {
    const out = verifyTerms({ basicPay: { value: 1200, quote: 'QAR 1,200' }, probationMonths: { value: 3, quote: '3 months' }, passport: { value: 'worker', quote: 'stays with the employee' } }, paper)
    expect(out.basicPay).toEqual({ value: 1200, quote: 'Basic salary QAR 1,200 per month and food allowance QAR 300 per month.' })
    expect(out.probationMonths?.quote).toContain('probation of 3 months')
    expect(out.passport).toEqual({ value: 'worker', quote: 'The passport stays with the employee.' })
    expect(verifyTerms({ passport: { value: 'worker', quote: 'कर्मचारी के पास रहेगा' } }, paper).passport?.quote).toBe('पासपोर्ट कर्मचारी के पास रहेगा')
  })
  it('still prove nothing when their sentence is about something else', () => {
    expect(verifyTerms({ ticket: { value: 'worker', quote: 'stays with the employee' }, leaveDays: { value: 24, quote: '24 months' } }, paper)).toEqual({})
    expect(sentenceAround('200', 'QAR 1,200 food', () => true)).toBeNull()
  })
  it('an allowance adds to the pay and shows who pays for food', () => {
    const out = addAllowances({ basicPay: { value: 1200, quote: 'Basic salary QAR 1,200' } }, [{ value: 300, quote: 'QAR 300 per month' }], paper)
    expect(out.payAmount?.value).toBe(1500); expect(out.food?.value).toBe('employer')
  })
  it('money cut for food is not an allowance', () => {
    const s = 'Salary AED 1,000. AED 200 is deducted for food.'
    const t = { payAmount: { value: 1000, quote: 'Salary AED 1,000' } }
    expect(addAllowances(t, [{ value: 200, quote: 'AED 200' }], s)).toEqual(t)
  })
})
