// What is said (the name is spelled the way the voice should say it), and what is on screen while it is said. The people and the company are fictional.
import { createHash } from 'node:crypto'

export const SCENES = [
  { id: 'problem', card: 'problem', say: 'Meet Ramesh. He is an example we made up. An agent messages him about a job in Dubai. Electrician. Eighteen hundred dirhams a month, food and room free. Weeks later, the contract arrives in English. It says helper. Twelve hundred dirhams. And he pays for his own food. Would he see that before he signs?' },
  { id: 'home', title: 'Wahi Vaada', text: 'It means “the same promise”.', say: 'This is Vahee Vaadaa. In Hindi it means, the same promise. It does one thing. It checks the contract against the promise.' },
  { id: 'paste', title: 'Save the promise', text: 'Typed, pasted or photographed. In your own language.', say: 'First, Ramesh adds the agent’s message, just as it came.' },
  { id: 'review', title: 'The AI only copies', text: 'A vision model on Amazon Bedrock picks out each term and the exact words it came from.', say: 'A vision model on Amazon Bedrock copies out each term, with the exact words it came from. Ramesh checks every line, and fixes anything that is wrong.' },
  { id: 'seal', title: 'Then it is sealed', text: 'With the time. The database refuses any edit.', say: 'Then it is sealed with the time. After that, the app will not let anyone edit it. Not even him.' },
  { id: 'photo', title: 'Photograph the contract', text: 'The photo is read, then dropped. It is never stored.', say: 'When the contract comes, he adds a photo. It is read, and then dropped. The app never stores it.' },
  { id: 'result', title: '14,400 dirhams less', text: 'That is over two years.', say: 'And here is the answer. Six hundred dirhams less every month. Fourteen thousand, four hundred, over two years.' },
  { id: 'lines', title: 'Every line has its proof', text: 'The words from both papers, side by side.', say: 'Longer days. Food is now his cost. And his passport would be kept by the company, which nobody had told him. Every line shows the words from both papers.' },
  { id: 'rule', title: 'Code decides, not the AI', text: 'Plain rules with tests. If it is not written, the app says “not written”.', say: 'This was our aha moment. The AI should read, but never judge. Ordinary code, with tests, compares the papers and does the sums. If something is not written, it says so.' },
  { id: 'ask', title: 'What to do next', text: 'A message for the agent, ready to send.', say: 'It writes the message to send back to the agent, and warns him when the agent’s fee is above the official limit.' },
  { id: 'hindi', title: 'Hindi and English', text: 'And it can be read aloud.', say: 'One tap, and it is all in Hindi. It can also read the answer aloud. A second link lets his family look, but not change anything.' },
  { id: 'built', card: 'built', say: 'Vahee Vaadaa runs on A W S Amplify. The app, its database, and the link to Bedrock. We built it with the A W S Agent Toolkit, for the Amplify Your Ideas Competition.' },
  { id: 'end', card: 'end', say: 'Vahee Vaadaa. Check the promise, before you sign.' },
]

export const VOICE = process.env.VOICE ?? 'cgSgspJ2msm6clMCkdW9'
const kind = process.env.REHEARSE ? 'mac' : VOICE
export const voiceFile = (s) => new URL(`./out/${s.id}-${createHash('sha256').update(kind + s.say).digest('hex').slice(0, 8)}.mp3`, import.meta.url).pathname
