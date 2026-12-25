/** Official rules shown in the app. Each one was read at its source on the date below. */
export const CHECKED_ON = '2026-12-25'

export const HELPLINE = { free: '1800113090', freeText: '1800 11 3090', abroad: '+911126885021', abroadText: '+91 11 2688 5021', whatsapp: '917428321144', whatsappText: '+91 74283 21144', email: 'helpline@mea.gov.in' }

const GOA = 'https://www.goa.gov.in/wp-content/uploads/2024/08/ADVISORY-ON-OVERCHARGING.pdf'
const MEA_FEE = 'https://www.mea.gov.in/complaints-against-recruiting-agents'
const MEA_WORK = 'https://www.mea.gov.in/images/pdf/01-Overview-of-work-of-Overseas-Employment-21-04-2026.pdf'
const UAE_RIGHTS = 'https://u.ae/en/information-and-services/jobs/Sector-of-employment/employment-in-the-private-sector/labour-rights'
const UAE_OFFER = 'https://u.ae/en/information-and-services/jobs/sector-of-employment/employment-in-the-private-sector/job-offers-and-the-employment-process'

export interface Fact { id: string; en: string; hi: string; sources: { name: string; url: string }[] }

export const FACTS: { id: string; en: string; hi: string; facts: Fact[] }[] = [
  {
    id: 'before', en: 'Before you leave India', hi: 'भारत से निकलने से पहले', facts: [
      { id: 'offer', en: 'A valid job offer comes with an employment contract signed by the foreign employer, the agent and you. It states your salary and terms.', hi: 'सही जॉब ऑफ़र के साथ एक कॉन्ट्रैक्ट होता है जिस पर विदेशी कंपनी, एजेंट और आपके साइन होते हैं। उसमें आपकी तनख़्वाह और शर्तें लिखी होती हैं।', sources: [{ name: 'Government of Goa advisory, quoting MEA (2024)', url: GOA }] },
      { id: 'visa', en: 'Travel on a work visa, not a tourist visa.', hi: 'काम के वीज़ा पर जाएँ, टूरिस्ट वीज़ा पर नहीं।', sources: [{ name: 'Government of Goa advisory, quoting MEA (2024)', url: GOA }] },
      { id: 'agent', en: 'A registered agent has a licence number. Look for the agent in the “List of active RA” on emigrate.gov.in.', hi: 'रजिस्टर्ड एजेंट के पास लाइसेंस नंबर होता है। emigrate.gov.in पर “List of active RA” में एजेंट का नाम देखें।', sources: [{ name: 'Government of Goa advisory, quoting MEA (2024)', url: GOA }, { name: 'eMigrate', url: 'https://www.emigrate.gov.in' }] },
      { id: 'fee', en: 'There is a limit on the agent’s fee, and you must get a receipt. Official pages give two figures: ₹30,000 plus 18% GST (₹35,400), and ₹20,000. If you are asked for more, call the helpline.', hi: 'एजेंट की फ़ीस की सीमा तय है, और रसीद मिलनी चाहिए। सरकारी पन्नों पर दो रकम लिखी हैं: ₹30,000 और 18% GST (₹35,400), और ₹20,000। इससे ज़्यादा माँगें तो हेल्पलाइन पर कॉल करें।', sources: [{ name: 'Government of Goa advisory (₹30,000 + GST)', url: GOA }, { name: 'Ministry of External Affairs (₹20,000)', url: MEA_FEE }] },
      { id: 'pbby', en: 'Pravasi Bharatiya Bima Yojana insurance is compulsory for workers who need emigration clearance: ₹10 lakh cover, ₹275 for two years or ₹375 for three.', hi: 'जिन्हें इमिग्रेशन क्लियरेंस चाहिए, उनके लिए प्रवासी भारतीय बीमा योजना ज़रूरी है: ₹10 लाख का बीमा, दो साल के ₹275 या तीन साल के ₹375।', sources: [{ name: 'Government of Goa advisory, quoting MEA (2024)', url: GOA }] },
    ],
  },
  {
    id: 'uae', en: 'If you are going to the UAE', hi: 'अगर आप UAE जा रहे हैं', facts: [
      { id: 'consistent', en: 'The terms of your contract must be consistent with the job offer you signed in your country. Keep a copy of that offer.', hi: 'कॉन्ट्रैक्ट की शर्तें उसी जॉब ऑफ़र के अनुसार होनी चाहिए जिस पर आपने अपने देश में साइन किया। उस ऑफ़र की कॉपी रखें।', sources: [{ name: 'UAE Government: know your rights', url: UAE_RIGHTS }] },
      { id: 'costs', en: 'The employer pays for recruitment, travel and the residence permit.', hi: 'भर्ती, यात्रा और रेज़िडेंस परमिट का ख़र्च कंपनी देती है।', sources: [{ name: 'UAE Government: know your rights', url: UAE_RIGHTS }] },
      { id: 'passport', en: 'Keep your own identity documents, such as your passport, safe with you.', hi: 'अपने पहचान के काग़ज़, जैसे पासपोर्ट, ख़ुद संभालकर रखें।', sources: [{ name: 'UAE Government: know your rights', url: UAE_RIGHTS }] },
      { id: 'language', en: 'The job offer must be in Arabic, English and a third language you understand. Hindi is one of the choices.', hi: 'जॉब ऑफ़र अरबी, अंग्रेज़ी और एक तीसरी भाषा में होना चाहिए जो आप समझते हैं। हिन्दी चुनी जा सकती है।', sources: [{ name: 'UAE Government: job offers', url: UAE_OFFER }] },
      { id: 'mohre', en: 'If the job is not what was agreed, or your pay is short or late, call the UAE labour ministry free on 80084.', hi: 'अगर काम वह नहीं है जो तय हुआ था, या तनख़्वाह कम या देर से मिले, तो UAE के श्रम मंत्रालय को 80084 पर मुफ़्त कॉल करें।', sources: [{ name: 'UAE Government: know your rights', url: UAE_RIGHTS }] },
    ],
  },
  {
    id: 'help', en: 'Help from the Government of India', hi: 'भारत सरकार से मदद', facts: [
      { id: 'pbsk', en: 'Pravasi Bharatiya Sahayata Kendra answers 24 hours a day, in 11 languages, free of charge from India.', hi: 'प्रवासी भारतीय सहायता केंद्र 24 घंटे, 11 भाषाओं में जवाब देता है। भारत से कॉल मुफ़्त है।', sources: [{ name: 'Ministry of External Affairs, April 2026', url: MEA_WORK }] },
    ],
  },
]
