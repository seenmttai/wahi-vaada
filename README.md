# Wahi Vaada (वही वादा, "the same promise")

**Is the contract the same as the promise?** Try it: https://wahi-vaada.amplify.app · Watch the 2-minute video: https://youtu.be/Bg8JZ-ZsfMo

A worker in India is promised a job abroad on WhatsApp: electrician, 1,800 dirhams, food and room free. Weeks later a contract arrives in English. It says helper, 1,200 dirhams, food not included. Wahi Vaada puts the two side by side before anyone signs.

1. **Save the promise.** Type it, paste the message, or add a photo. It is sealed with the time and cannot be edited afterwards.
2. **Photograph the contract.** Any language, photo or PDF.
3. **See what changed.** Line by line, with the exact words from each paper, the money lost per month and in total, a message to send the agent, and the Government of India helpline.

Hindi and English. No account, no name, no phone number.

## How it decides

The AI does one small job, and ordinary code does the rest.

| Step | Who does it | Where |
| --- | --- | --- |
| Copy the words off a photographed page | Qwen3-VL on Amazon Bedrock | `lib/server/reader.ts` |
| List the terms in those words, each with the sentence that states it | The same model, in a second call that sees only text | `lib/server/reader.ts` |
| Check that the sentence and the number are really there and are about that term; add up allowances | Code | `lib/verify.ts` |
| Confirm or correct every line | The worker | `components/review.tsx` |
| Compare the two papers | Code | `lib/compare.ts` |

It never compares two currencies, and it says "not written" instead of guessing. For a photo, the quote is checked against the model's own copy of the page, and that copy can be wrong. So the worker's check matters most there.

### How well it reads

`scripts/readings.mjs` sends 14 made-up papers to the real reader and compares the answers with what the papers say: English, Hindi, Tamil and Bengali photos, two of them tilted and dim, a crowded page, chat messages in Hindi and Hinglish, a shopping list, and a message with a planted order to the AI. On 25 December 2026, on the live site: 127 terms right, 0 missed, 2 wrong. One was a job title misread from a Bengali photo. The other was already marked for the person to check. A photo takes 10 to 18 seconds, and a very dense four-page contract took 37.

## Privacy

- Photos and full messages are read and dropped. Only the confirmed terms, their short quotes, the time and a SHA-256 of the source are stored.
- The key to a folder sits after the `#` in its link, which browsers do not send when they load a page. The app sends it to its own server in the request body, and the database keeps only a hash of it.
- The family link is a one-way hash of the key: it opens the folder and cannot change it.
- Recognisable passport, Aadhaar and phone numbers and e-mail addresses are covered before saving.
- Tables have row level security on and no grants to the public. Only the server role can call the functions.

## The seal

Each paper gets a SHA-256 made from its contents, the database's time and the seal before it (`migrations/`). A trigger refuses updates to saved papers. Opening a folder works the seals out again and says so if one does not match. This shows what was saved here and when. It does not show who wrote the message, and it is not legal advice.

## Run it

Needs Node 22 or later. Without a cloud backend the app runs the real migrations in an in-memory Postgres (PGlite), so saving works at once and is wiped on restart.

```bash
npm ci
npm run dev        # http://localhost:3000
npm test           # rules, server routes, database permissions and seals
npm run typecheck
```

Reading papers needs AWS credentials with access to the Bedrock model. Without them, everything else works and terms can be filled in by hand.

The browser walk (`npm run e2e`) needs `playwright-core` and a Chromium. It covers phone and desktop, both languages, the family link, deletion, and the server being away. Its reader is a stand-in; see the note at the top of `scripts/e2e.mjs`.

## Deploy on AWS Amplify

Built with the AWS Agent Toolkit's Amplify skill; the terminal output is in `docs/toolkit-proof/`.

```bash
aws login
aws amplifygen3 create --app wahi-vaada
aws amplifygen3 integration connect bedrock --help
aws amplifygen3 deploy
```

| Variable | What it does | Default |
| --- | --- | --- |
| `VISITOR_SALT` | Secret. Makes the daily reading counter anonymous | none, set one |
| `BEDROCK_MODEL_ID` | Which model reads | `qwen.qwen3-vl-235b-a22b` |
| `READS_PER_VISITOR` / `READS_PER_DAY` | Daily limits that cap the bill | 40 / 500 |

## Known limits

- The reader makes mistakes. The test papers are printed samples; handwriting and real contracts have not been tested yet. That is why nothing is saved until the worker has checked it.
- Rules shown in the app were read on official pages on 25 December 2026 (`lib/facts.ts`). Official Indian pages give two different limits for the agent's fee, and the app says so. Only the UAE's own rules are covered so far.
- `npm audit` reports alerts in `better-auth`, a package inside the AWS SDK, about phone-number sign-up. This app has no sign-up.

The people, agent and company in the example are fictional. This is not a government service.

MIT licence.
