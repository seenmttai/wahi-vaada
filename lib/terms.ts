import { z } from 'zod'

/**
 * The terms a worker is promised, and the terms a contract gives.
 * Every term keeps the exact words it was read from, so a person can check it.
 */

export const COUNTRIES = ['AE', 'SA', 'QA', 'KW', 'OM', 'BH', 'MY', 'SG', 'OTHER'] as const
export const PERIODS = ['month', 'week', 'day', 'hour', 'year'] as const

export type TermKind = 'text' | 'number' | 'choice'

export interface TermSpec {
  kind: TermKind
  choices?: readonly string[]
  min?: number
  max?: number
  /** How the reader model is told to find it. */
  ask: string
}

export const TERMS = {
  jobTitle: { kind: 'text', ask: 'The job or trade, in English, e.g. "Electrician"' },
  employer: { kind: 'text', ask: 'The company the person will work for (never the recruiting agent)' },
  country: { kind: 'choice', choices: COUNTRIES, ask: 'Country of work as a code: AE for UAE/Dubai/Abu Dhabi/Sharjah, SA Saudi Arabia, QA Qatar, KW Kuwait, OM Oman, BH Bahrain, MY Malaysia, SG Singapore, else OTHER' },
  payAmount: { kind: 'number', min: 1, max: 100000000, ask: 'The pay for one pay period. If a total is written, the total; else the salary figure. Never add figures up, never include overtime' },
  basicPay: { kind: 'number', min: 1, max: 100000000, ask: 'Basic pay for one pay period, only if the word "basic" or its translation is used' },
  currency: { kind: 'text', ask: 'Three-letter currency code of the pay, e.g. AED, SAR, QAR, INR' },
  payPeriod: { kind: 'choice', choices: PERIODS, ask: 'What one payment covers' },
  hoursPerDay: { kind: 'number', min: 1, max: 24, ask: 'Normal working hours in one day' },
  daysPerWeek: { kind: 'number', min: 1, max: 7, ask: 'Working days in one week' },
  overtime: { kind: 'choice', choices: ['paid', 'not_paid'], ask: 'Whether overtime is paid extra' },
  contractMonths: { kind: 'number', min: 1, max: 120, ask: 'Length of the contract in months (2 years = 24)' },
  food: { kind: 'choice', choices: ['employer', 'worker'], ask: 'Who provides or pays for food. A food allowance counts as employer' },
  housing: { kind: 'choice', choices: ['employer', 'worker'], ask: 'Who provides or pays for the room. A housing allowance counts as employer' },
  ticket: { kind: 'choice', choices: ['employer', 'worker'], ask: 'Who pays for the air ticket to go there' },
  visaCost: { kind: 'choice', choices: ['employer', 'worker'], ask: 'Who pays for the visa and work permit' },
  leaveDays: { kind: 'number', min: 0, max: 120, ask: 'Paid leave days for each year worked' },
  probationMonths: { kind: 'number', min: 0, max: 24, ask: 'Probation in months (90 days = 3)' },
  deductions: { kind: 'number', min: 0, max: 100000000, ask: 'Money cut from pay each period for any reason (food, room, visa recovery), in the pay currency' },
  passport: { kind: 'choice', choices: ['worker', 'employer'], ask: 'Who keeps the passport' },
  agentFee: { kind: 'number', min: 0, max: 100000000, ask: 'Money the worker pays the recruiting agent, also called service charge or processing fee, in Indian rupees (1 lakh = 100000)' },
} as const satisfies Record<string, TermSpec>

export type TermKey = keyof typeof TERMS
export const TERM_KEYS = Object.keys(TERMS) as TermKey[]

export interface Term {
  value: string | number
  /** The exact words in the paper or message. Empty when the person typed the value. */
  quote: string
  /** True when the value could not be found in its own quote, so a person must look. */
  check?: boolean
}
export type Terms = Partial<Record<TermKey, Term>>

const termSchema = z.object({
  value: z.union([z.string().max(120), z.number().finite()]),
  quote: z.string().max(400),
  check: z.boolean().optional(),
})

export function cleanValue(key: TermKey, raw: unknown): string | number | null {
  const spec: TermSpec = TERMS[key]
  if (raw === null || raw === undefined || raw === '') return null
  if (spec.kind === 'number') {
    const n = typeof raw === 'number' ? raw : Number(toLatinDigits(String(raw)).replace(/[,\s]/g, ''))
    if (!Number.isFinite(n) || n < (spec.min ?? -Infinity) || n > (spec.max ?? Infinity)) return null
    return n
  }
  const s = String(raw).replace(/\s+/g, ' ').trim().slice(0, 120)
  if (!s) return null
  if (spec.kind === 'choice') return spec.choices!.includes(s) ? s : null
  if (key === 'currency') return /^[A-Za-z]{3}$/.test(s) ? s.toUpperCase() : null
  return s
}

/** Accepts anything, returns only terms that are known, in range and well formed. */
export function parseTerms(input: unknown): Terms {
  const out: Terms = {}
  if (!input || typeof input !== 'object') return out
  for (const key of TERM_KEYS) {
    const parsed = termSchema.safeParse((input as Record<string, unknown>)[key])
    if (!parsed.success) continue
    const value = cleanValue(key, parsed.data.value)
    if (value === null) continue
    out[key] = { value, quote: redact(parsed.data.quote), ...(parsed.data.check ? { check: true } : {}) }
  }
  return out
}

const DIGIT_ZEROES = [0x0966, 0x09e6, 0x0ae6, 0x0a66, 0x0b66, 0x0be6, 0x0c66, 0x0ce6, 0x0d66, 0x0660, 0x06f0]
export function toLatinDigits(s: string): string {
  return s.replace(/\p{Nd}/gu, (ch) => {
    const c = ch.codePointAt(0)!
    for (const z0 of DIGIT_ZEROES) if (c >= z0 && c <= z0 + 9) return String(c - z0)
    return ch
  })
}

/** Passport, Aadhaar, phone and email have no use here, so they are never kept. */
export function redact(s: string): string {
  return s
    .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, '[email]')
    .replace(/\b[A-PR-WY][0-9]{7}\b/gi, '[passport]')
    .replace(/\b\d{4}[ -]\d{4}[ -]\d{4}\b/g, '[id]')
    .replace(/(?:\+|\b)\d(?:[ -]?\d){9,14}\b/g, '[phone]')
}
