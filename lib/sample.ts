import type { Terms } from './terms'

/** Fictional papers. No real person, agent or company. */
export const SAMPLE_MESSAGE = `नमस्ते रमेश भाई, दुबई में इलेक्ट्रीशियन का काम है, Sample Star Contracting कंपनी में।
तनख्वाह 1800 दिरहम महीना। खाना और कमरा कंपनी का।
ड्यूटी 8 घंटे, हफ्ते में 6 दिन, ओवरटाइम अलग से मिलेगा।
कॉन्ट्रैक्ट 2 साल का है। वीज़ा और टिकट कंपनी देगी।
एजेंट फीस 80,000 रुपये। जल्दी पासपोर्ट भेजो।`

export const SAMPLE_CONTRACT_LINES: [string, string][] = [
  ['Employer', 'Sample Star Contracting LLC, Dubai, U.A.E.'],
  ['Job title', 'General Helper'],
  ['Basic salary', 'AED 1,000 per month'],
  ['Allowances', 'AED 200 per month'],
  ['Total salary', 'AED 1,200 per month'],
  ['Working hours', '10 hours per day, 6 days per week'],
  ['Accommodation', 'Provided by the employer'],
  ['Food', 'At the employee’s own cost'],
  ['Contract period', '24 months'],
  ['Probation', '6 months'],
  ['Visa cost', 'AED 150 per month will be deducted from salary until recovered'],
  ['Air ticket', 'Provided by the employer'],
  ['Passport', 'To be kept with the employer'],
  ['Annual leave', '30 days per year'],
]
export const SAMPLE_CONTRACT = SAMPLE_CONTRACT_LINES.map(([a, b]) => `${a}: ${b}`).join('\n')

/** A stored reading, so the example page opens at once and costs nothing. tests/sample.test.ts checks it against the papers. */
export const SAMPLE_PROMISE_TERMS: Terms = {
  jobTitle: { value: 'Electrician', quote: 'इलेक्ट्रीशियन का काम' },
  employer: { value: 'Sample Star Contracting', quote: 'Sample Star Contracting कंपनी' },
  country: { value: 'AE', quote: 'दुबई' },
  payAmount: { value: 1800, quote: 'तनख्वाह 1800 दिरहम महीना' },
  currency: { value: 'AED', quote: 'दिरहम' },
  payPeriod: { value: 'month', quote: 'महीना' },
  hoursPerDay: { value: 8, quote: 'ड्यूटी 8 घंटे' },
  daysPerWeek: { value: 6, quote: 'हफ्ते में 6 दिन' },
  overtime: { value: 'paid', quote: 'ओवरटाइम अलग से मिलेगा' },
  contractMonths: { value: 24, quote: 'कॉन्ट्रैक्ट 2 साल का है' },
  food: { value: 'employer', quote: 'खाना और कमरा कंपनी का' },
  housing: { value: 'employer', quote: 'खाना और कमरा कंपनी का' },
  ticket: { value: 'employer', quote: 'वीज़ा और टिकट कंपनी देगी' },
  visaCost: { value: 'employer', quote: 'वीज़ा और टिकट कंपनी देगी' },
  agentFee: { value: 80000, quote: 'एजेंट फीस 80,000 रुपये' },
}
export const SAMPLE_CONTRACT_TERMS: Terms = {
  jobTitle: { value: 'General Helper', quote: 'General Helper' },
  employer: { value: 'Sample Star Contracting LLC', quote: 'Sample Star Contracting LLC' },
  country: { value: 'AE', quote: 'Dubai, U.A.E.' },
  payAmount: { value: 1200, quote: 'Total salary: AED 1,200 per month' },
  basicPay: { value: 1000, quote: 'Basic salary: AED 1,000 per month' },
  currency: { value: 'AED', quote: 'AED' },
  payPeriod: { value: 'month', quote: 'per month' },
  hoursPerDay: { value: 10, quote: '10 hours per day' },
  daysPerWeek: { value: 6, quote: '6 days per week' },
  contractMonths: { value: 24, quote: '24 months' },
  food: { value: 'worker', quote: 'At the employee’s own cost' },
  housing: { value: 'employer', quote: 'Accommodation: Provided by the employer' },
  ticket: { value: 'employer', quote: 'Air ticket: Provided by the employer' },
  visaCost: { value: 'worker', quote: 'Visa cost: AED 150 per month will be deducted from salary' },
  leaveDays: { value: 30, quote: '30 days per year' },
  probationMonths: { value: 6, quote: 'Probation: 6 months' },
  deductions: { value: 150, quote: 'AED 150 per month will be deducted from salary' },
  passport: { value: 'employer', quote: 'To be kept with the employer' },
}
