'use client'
import { useLang } from './lang'

const TEXT = {
  en: [
    ['What it does', 'You save what you were promised. Later you add the contract. A reader, Amazon Nova on Amazon Bedrock, copies the terms out of each paper together with the exact words. Ordinary code, not the reader, checks that those words are in what you gave, compares the two papers and does the sums.'],
    ['What it does not do', 'It is not legal advice and it does not know whether an agent is honest. It never signs, pays or applies for anything. The reader can make mistakes, so you check every line before it is saved.'],
    ['What is kept', 'The job terms you confirm, the few words they came from, the time, and a code made from your file. Your photos and the full message are read and then dropped. We never ask for your name or number. If a passport, Aadhaar or phone number, or an email address, is in those words, the app covers the ones it recognises before saving.'],
    ['Who can open it', 'Only someone with your link. We keep a one-way code of the link, not the link, so we cannot open your folder or send you the link again. The family link can look, but not change or delete.'],
    ['The seal', 'When you save, our server adds the time and a code worked out from the whole paper. The database refuses changes to a saved paper. If anyone changed one anyway, the code would stop matching and the folder would say so. It proves what you saved here and when. It does not prove who wrote the message.'],
    ['Deleting', 'Open your folder and press “Delete this folder”. The promise and every contract are removed at once.'],
    ['Who made this', 'Built in India by Padam Bhansali as an open-source project. It is not a government service.'],
  ],
  hi: [
    ['यह क्या करता है', 'आप वादा सेव करते हैं। बाद में कॉन्ट्रैक्ट जोड़ते हैं। एक मशीन (Amazon Bedrock पर Amazon Nova) हर काग़ज़ से शर्तें और उनके असली शब्द निकालती है। फिर साधारण कोड, मशीन नहीं, यह जाँचता है कि वे शब्द सच में आपके काग़ज़ में हैं, दोनों काग़ज़ मिलाता है और हिसाब लगाता है।'],
    ['यह क्या नहीं करता', 'यह क़ानूनी सलाह नहीं है, और यह नहीं बता सकता कि एजेंट ईमानदार है या नहीं। यह कभी साइन, पेमेंट या आवेदन नहीं करता। मशीन ग़लती कर सकती है, इसलिए सेव होने से पहले हर लाइन आप ख़ुद देखते हैं।'],
    ['क्या रखा जाता है', 'आपकी पक्की की हुई शर्तें, उनके कुछ शब्द, समय, और आपकी फ़ाइल से बना एक कोड। फ़ोटो और पूरा मैसेज पढ़कर छोड़ दिए जाते हैं। हम आपका नाम या नंबर नहीं माँगते। उन शब्दों में पासपोर्ट, आधार, फ़ोन नंबर या ईमेल हो और ऐप उसे पहचान ले, तो सेव होने से पहले उसे ढक देता है।'],
    ['कौन खोल सकता है', 'सिर्फ़ वही जिसके पास आपका लिंक है। हम लिंक नहीं, उसका एकतरफ़ा कोड रखते हैं, इसलिए हम आपका फ़ोल्डर नहीं खोल सकते और लिंक दोबारा नहीं भेज सकते। परिवार वाला लिंक देख सकता है, बदल या मिटा नहीं सकता।'],
    ['सील क्या है', 'सेव करते समय हमारा सर्वर समय और पूरे काग़ज़ से बना एक कोड जोड़ता है। डेटाबेस सेव हुए काग़ज़ को बदलने नहीं देता। फिर भी कोई बदले तो कोड मेल नहीं खाएगा और फ़ोल्डर बता देगा। इससे साबित होता है कि आपने यहाँ क्या और कब सेव किया। यह साबित नहीं होता कि मैसेज किसने लिखा।'],
    ['मिटाना', 'अपना फ़ोल्डर खोलें और “यह फ़ोल्डर मिटाएँ” दबाएँ। वादा और सारे कॉन्ट्रैक्ट तुरंत मिट जाते हैं।'],
    ['किसने बनाया', 'पदम भंसाली ने भारत में बनाया। कोड सबके लिए खुला है। यह सरकारी सेवा नहीं है।'],
  ],
}

export function About() {
  const { lang, w } = useLang()
  return <div className="narrow prose"><h1>{w.about}</h1>{TEXT[lang].map(([h, p]) => <section key={h}><h2>{h}</h2><p>{p}</p></section>)}</div>
}
