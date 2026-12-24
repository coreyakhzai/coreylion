# Coreylion

A trivia game about Corey. You get 25 seconds for each question. The harder an answer is to know, the deeper you fall through a broken fantasy world, down to 7,000 m.

## Play it

Open `index.html` in a browser. There is nothing to install or build.

## Change the questions

The questions and answers live in `questions.js`. To change them:

1. Open `edit.html`.
2. Write the questions and sort the answers by how hard they are to know. Your draft saves in that browser as you type.
3. Press **Play my draft** to try it.
4. Press **Download questions.js** and replace `questions.js` in this folder with the new file.

Every question is played, in the same order for everyone on the same day. A perfect game always lands at 7,000 m, so the fall per point depends on how many questions there are.

## How answers are matched

Typos, sound-alike spellings, extra words, and English or Indonesian wording all count. To teach the game another word, add it to the list at the top of `match.js`, then run `node test/match.test.js`.

## Rarities

| Rarity | In Krillion | Points |
| --- | --- | --- |
| Passerby | Plankton | 10 |
| Jester's Guess | Too Clever | -15, a trap |
| Manor Guest | Schooler | 30 |
| Spirit Pact | Rare | 60 |
| Witch's Secret | Deep Cut | 85 |
| One in a Coreylion | One in a Krillion | 100 |

## Before you share it

The answers sit in `questions.js`, so anyone who opens the page source can read them. Don't put anything private in there.

## Credits

A fan project inspired by [Krillion](https://krillion.io) and Re:Zero. All the art is original and drawn in code. It is not affiliated with or endorsed by either.
