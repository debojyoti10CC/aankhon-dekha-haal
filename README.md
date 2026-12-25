# आँखों देखा हाल · Aankhon Dekha Haal

**Do push-ups. Two live commentators lose their minds over every single one.**

**[aankhon.djyo.tech](https://aankhon.djyo.tech)** shows it off, and you can [play right away](https://aankhon.djyo.tech/play/). Press *Watch a demo set* if you have no room to exercise.

Built for the Sarvam AI Year-End Hackathon, "Hit the Gym" track.

Most fitness apps coach you. This one gives you an audience. Tell the commentators how you feel in any Indian language, get on the floor, and hear your own excuse come back at you mid push-up. Afterwards they give a spoken verdict, and you get a clip to send to your friends.

## What happens in a set

1. **The interview.** "How are you feeling about today?" Answer out loud in any Indian language. If it sounds like you are hurt or ill, the app tells you to rest.
2. **The set.** The camera counts full push-ups. Half ones are refused: "That was a polite nod, not a push-up!" Slow down and they notice. Get close and the crowd gets louder.
3. **The referee.** Turn it on and complain as you go. An excuse is overruled, a real request to stop is respected, and pain ends the set at once.
4. **The verdict.** A closing speech about what you just did, built from what the camera measured.

You race yourself (the app remembers when each push-up came) or a friend, through a link that holds your score and pace. Everything in that link sits after the `#`, so no server stores it. It also means scores are on trust.

## How Sarvam is used

| Product | Job |
| --- | --- |
| **Saaras v4** | Hears the interview and works out the language by itself. Hears what you say between push-ups |
| **Sarvam Prism** | Before the set: is this person hurt or ill? During it: is that pain, a request to stop, an excuse, or background talk? |
| **Sarvam 105B** | Writes seven fresh lines for each set from your name, target, history and interview, then the closing verdict. It also wrote the Tamil, Telugu, Bengali and Marathi stock commentary |
| **Bulbul v4 Flash** | Twelve voices: two commentators in each of six languages |

A reaction to a push-up must be instant, so the common lines are recorded once and shipped as files. The lines about *you* are written and voiced while you get into position. Two safeguards sit around the models: words such as "dard" or "pain" are caught by a plain word check first, and any line that mixes alphabets is dropped, because it would be mispronounced.

The Hindi and English stock lines are written by hand. The other four languages are machine-written and have not been checked by native speakers. Corrections are welcome.

## Run it

You need [Node.js](https://nodejs.org) 20 or newer. There is nothing to install.

```
git clone https://github.com/debojyoti10CC/aankhon-dekha-haal
cd aankhon-dekha-haal
cp .env.example .env
```

Paste your Sarvam key into `.env`, then:

```
npm run smoke     # one call to each Sarvam product, to check the key
npm start         # http://localhost:5173
```

The recorded voices are already in the repository. `npm run voices` records any line you change. Without a key the app still works, minus the interview, the referee, the verdict and the personal lines.

## Put it online

`wrangler.jsonc` and `worker/index.js` run the same pages and the same API on Cloudflare. Change the address in `wrangler.jsonc`, then `npm run deploy` and `npm run site-key`, which copies the key from your `.env` into Cloudflare's secret store.

## Spending limits

The cost of each call is set aside *before* the call is sent, and a call that would cross the limit is refused. Totals are estimates from Sarvam's published prices.

- On your computer: `CREDIT_CAP` in `.env`, 100 by default
- On the public site: 300 in total, 90 a day, and a daily allowance per visitor. Visitors are told apart by a hash of their address that changes every day

## How the counting works

[MediaPipe](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker) finds your joints in the browser. The elbow angle is measured in 3D, and a push-up needs the arm to go below 105° and then back above 145°. With a gap between the two, camera jitter cannot count one push-up twice. Your body must also be roughly horizontal, so bending your arms while standing scores nothing.

It has been checked on one real video of six push-ups, where it counts six, and on the same video looped. Very dark rooms, loose sleeves and a camera facing you head-on will make it less accurate.

## Privacy

Camera frames are processed on your device and are never uploaded. The clip shows you in blocks about 5 pixels wide, so your face is hard to make out. Your interview answer, and what the referee hears if you turn it on, go to Sarvam to be turned into text. Your name, scores and answer are sent to Sarvam to write your lines. This app stores none of it on a server.

## Code map

- `public/js/counter.js` turns joints into reps, `match.js` holds the rules, `lines.js` the stock commentary and voices
- `public/js/pixel.js` draws the athlete and scenery, `broadcast.js` the picture that gets recorded, `sound.js` mixes voices and crowd
- `lib/api.js` is the whole API, shared by `server.js` (your computer) and `worker/index.js` (Cloudflare)
- `lib/script.js` holds the prompts, `lib/sarvam.js` the four Sarvam calls, `lib/budget.js` the spending limit
- `npm test` runs the tests, with a stand-in for Sarvam

## Credits

Demo footage: [Interval Push-ups](https://commons.wikimedia.org/wiki/File:Interval_Push-ups.webm) by Taco Fleur, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), cropped and trimmed; `public/demo.mp4` stays under that licence. The two-threshold counting idea follows [Luís Condados' write-up](https://condados.ai/blog/rep-counting-jitter-filters-state-machine). Code is MIT licensed.

This is a game, not medical or training advice. Stop if anything hurts.
