# Quantle

A daily, Wordle-style quant math game. **Play: https://zzhaol.github.io/QUANTLE/**

- 7 chapters: general principles, brain teasers, calculus and linear algebra, probability, stochastic processes, finance, algorithms and numerical methods.
- Each chapter has 2 new questions every day at midnight Hong Kong time. All players get the same questions.
- You have 5 tries for each question. A wrong try shows "higher" or "lower", and the first 3 wrong tries each open a hint.
- The full solution shows at the end. You can copy your result to share it.

## How it works

The game is a static site with no server, no build step and no dependencies.

| File | Contents |
| --- | --- |
| `index.html` | Page layout |
| `style.css` | Styles, light and dark |
| `questions.js` | Question templates, seeded random generator, daily selection, answer check |
| `game.js` | Game state, screens, streaks |
| `tests/` | Checks on the daily questions |

The date is the seed of the random generator, so the same date always gives the same questions. Progress and streaks are saved in the browser (`localStorage`).

## Run it on your computer

Open `index.html` in a browser. To run the tests (Node.js 18 or later):

```
node --test
```
