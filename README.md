# आँखों देखा हाल · Aankhon Dekha Haal

**Do push-ups. Two cricket commentators call every one like the last over of a final.**

**[aankhon.djyo.tech](https://aankhon.djyo.tech)** shows it off, and you can [play right away](https://aankhon.djyo.tech/play/). Press *Watch a demo match* if you have no room to exercise.

Built for the Sarvam AI Year-End Hackathon, "Hit the Gym" track.

Most fitness apps coach you. This one gives you a match to win. Yesterday's score is today's target, one push-up is one run, and the commentary follows the chase: "Three needed! Three runs from history!" When it ends you get a scorecard and a video clip to send to your friends.

## What happens in a match

1. Put your phone or laptop on the floor, side-on, about two metres away.
2. The camera counts full push-ups. Half ones are refused: "Went halfway and came back! No run there!"
3. Slow down and the commentators notice. Get close and the crowd gets louder.
4. Complain out loud and the third umpire rules on your excuse. Say it hurts, and the match stops at once.
5. Share the clip. Come back tomorrow to beat your own score by one.

## Two ways to have an opponent

**Your last innings.** The app remembers when each push-up came, so you race it live. The board says "2 behind last time", the commentators react when the race turns, and the scorecard draws both innings as a worm chart.

**A friend.** *Challenge a friend* makes a link holding your score and your pace. They chase it on their own phone. Everything sits after the `#` in the link, so there is no account and no server storing it. It also means scores are on trust.

## How Sarvam is used

| Product | Job |
| --- | --- |
| **Bulbul v4 Flash** | The voices of both commentators, in Hindi and English |
| **Sarvam 105B** | Writes seven fresh lines for each match using your name, target, last score and streak |
| **Saaras v4** | Hears what you say between push-ups |
| **Sarvam Prism** | The third umpire: is this pain, a request to stop, an excuse, or background talk? |

Speech for every rep must be instant, so the common lines are recorded once and shipped as files. The lines about *you* are written and voiced while you get into position. Words such as "dard" or "pain" are caught by a plain word check first, so stopping never waits for a model to decide.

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
npm run voices    # records the stock lines, about 7 credits, only needed once
npm start         # http://localhost:5173
```

Without a key or recorded voices the app still works, using your browser's built-in voice. That stand-in voice is not captured in the shared clip; the recorded commentators are.

The public web page has no key behind it, so personal lines and the third umpire only run when you start the app yourself.

## Spending limit

`CREDIT_CAP` in `.env` (400 by default) is a hard limit. The cost of each call is set aside and saved *before* the call is sent, and any call that would cross the limit is refused. The running total is an estimate from Sarvam's published prices, kept in `data/credits.json`.

## How the counting works

[MediaPipe](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker) finds your joints in the browser. The elbow angle is measured in 3D, and a rep needs the arm to go below 105° and then back above 145°. With a gap between the two lines, camera jitter cannot count one push-up twice. Your body must also be roughly horizontal, so bending your arms while standing scores nothing.

It has been checked on one real video of six push-ups, where it counts six, and on the same video looped. Very dark rooms, loose sleeves and a camera facing you head-on will make it less accurate.

## Privacy

Camera frames are processed on your device and are never uploaded. If you tick the third-umpire box, short clips of your voice go to Sarvam to be transcribed. Your scores stay in your browser.

## Code map

- `public/js/counter.js` turns joints into reps, `match.js` holds the rules, `lines.js` the stock commentary
- `public/js/rival.js` holds the innings you chase, and packs one into a link
- `public/js/sound.js` mixes voices with a crowd generated in code, `broadcast.js` paints the picture that gets recorded
- `lib/budget.js` is the spending limit, `lib/sarvam.js` the four Sarvam calls, `server.js` keeps the key off the page
- `npm test` runs the tests, with a stand-in for Sarvam

## Credits

Demo footage: [Interval Push-ups](https://commons.wikimedia.org/wiki/File:Interval_Push-ups.webm) by Taco Fleur, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), cropped and trimmed; `public/demo.mp4` stays under that licence. The two-threshold counting idea follows [Luís Condados' write-up](https://condados.ai/blog/rep-counting-jitter-filters-state-machine). Code is MIT licensed.

This is a game, not medical or training advice. Stop if anything hurts.
