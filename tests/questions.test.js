// Run with: node --test
const test = require('node:test');
const assert = require('node:assert');
const { CHAPTERS, dailyQuestions, checkAnswer, parseGuess } = require('../questions.js');

const dates = ['2026-01-01', '2026-10-11', '2026-12-31'];
for (let i = 0; i < 60; i++) dates.push(new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10));

test('there are 7 chapters', () => assert.equal(CHAPTERS.length, 7));

for (const c of CHAPTERS) {
  test(`${c.name}: daily questions are valid`, () => {
    for (const d of dates) {
      const qs = dailyQuestions(c.id, d);
      assert.equal(qs.length, 2);
      for (const q of qs) {
        const where = `${d} ${q.tid}`;
        assert.ok(Number.isFinite(q.answer), where);
        assert.equal(q.hints.length, 3, where);
        assert.doesNotMatch([q.text, q.sol, q.show, ...q.hints].join(' '), /NaN|undefined|Infinity/, where);
        // The answer shown to the player must be accepted when the player types it.
        for (const part of q.show.split(' ≈ ')) assert.ok(checkAnswer(parseGuess(part), q.answer), `${where}: ${q.show}`);
      }
    }
  });
}

test('guess parser', () => {
  assert.equal(parseGuess('3/8'), 0.375);
  assert.equal(parseGuess('1,000'), 1000);
  assert.equal(parseGuess(''), null);
  assert.ok(Number.isNaN(parseGuess('abc')));
});
