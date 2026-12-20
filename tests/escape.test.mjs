import test from "node:test";
import assert from "node:assert/strict";
import { stat } from "node:fs/promises";
import "../js/config.js";
import "../js/escape-content.js";
import "../js/escape-rules.js";

const { story, escapeRules } = globalThis.SadoXIII;

for (const chapter of story.chapters) {
  test(`${chapter.title} má platné riešenie aj záskok`, () => {
    assert.ok(escapeRules.isCorrect(chapter, chapter.answer));
    assert.equal(escapeRules.isCorrect(chapter, null), false);
    assert.equal(chapter.hints.length, 2);
    if (chapter.kind === "timeline") {
      assert.equal(escapeRules.isCorrect(chapter, [...chapter.answer].reverse()), false);
    }
    if (chapter.kind === "kit") {
      assert.ok(escapeRules.isCorrect(chapter, [...chapter.answer].reverse()));
      assert.equal(escapeRules.isCorrect(chapter, [...chapter.answer, "burger"]), false);
    }
  });
}

test("Obnova misie rešpektuje bránu turnaja a reset po odomknutí", () => {
  const load = (data) => escapeRules.readMission(JSON.stringify({ version: 1, ...data }), story.chapters.length);
  const rounds = [{ score: [3, 0], losses: 0 }];
  assert.deepEqual(load({ cleared: 2, rounds }), { cleared: 2, rounds: null, finished: false });
  assert.deepEqual(load({ cleared: 6, rounds }), { cleared: 6, rounds, finished: false });
  assert.equal(load({ cleared: 6, rounds, finished: true }).cleared, 0);
  assert.equal(load({ cleared: 9 }).cleared, 0);
});

test("Ilustrácie, fotky a slovenský dabing sú súčasťou statického buildu", async () => {
  const files = new Set(story.chapters.flatMap(chapter => [
    chapter.backdrop, ...chapter.clues.map(clue => clue.image),
  ]));
  story.voiced.forEach(id => files.add(`voice-${id}.mp3`));
  await Promise.all([...files].map(async name => {
    const file = await stat(new URL(`../assets/${name}`, import.meta.url));
    assert.ok(file.size > 0, name);
  }));
});
