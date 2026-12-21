import test from "node:test";
import assert from "node:assert/strict";
import { stat } from "node:fs/promises";
import "../js/config.js";
import "../js/lab-data.js";
import "../js/lab-rules.js";

const { labData, labRules } = globalThis.SadoXIII;
const { rooms, gate } = labData;
for (const room of rooms) {
  test(`${room.title}: správne a chybné riešenia všetkých úloh`, () => {
    for (const task of room.tasks) {
      assert.equal(labRules.correct(task, task.answer), true);
      assert.equal(labRules.correct(task, null), false);
      assert.equal(task.hints.length, 2);
      if (["parking", "order"].includes(task.kind)) {
        assert.equal(labRules.correct(task, [...task.answer].reverse()), false);
      }
      if (["objects", "queue"].includes(task.kind)) {
        assert.equal(labRules.correct(task, [...task.answer].reverse()), true);
        assert.equal(labRules.correct(task, [...task.answer, "extra"]), false);
      }
    }
  });
}
test("Mačka a heslo znášajú diakritiku, medzery, pomlčky a veľké písmená", () => {
  const cat = rooms[0].tasks[1];
  assert.ok(labRules.correct(cat, " KUNG—FU   Prčo "));
  assert.ok(labRules.correct(gate, " Š T R K A C "));
  assert.ok(labRules.correct(gate, "strkac"));
  assert.equal(rooms.map(room => room.letter).join(""), "ŠTRKAC");
  assert.equal(labRules.correct(gate, "STRKA"), false);
});
test("Obnova nepustí hráča do pohára bez hesla a nový pokus po triumfe je prázdny", () => {
  const load = state => labRules.restore(JSON.stringify({version:1,started:true,...state}), rooms);
  const rounds = [{score:[3,0],losses:1}];
  assert.equal(load({cleared:2,step:3,gate:true,rounds}).gate, false);
  assert.equal(load({cleared:1,step:2}).step, 2);
  assert.equal(load({cleared:6,step:0,rounds}).rounds, null);
  assert.deepEqual(load({cleared:6,gate:true,rounds}).rounds, rounds);
  assert.equal(load({cleared:6,gate:true,rounds,finished:true}).started, false);
});
test("Vizuálne scény a hlasové podklady sú súčasťou statického webu", async () => {
  const assets = new Set(rooms.flatMap(room => [room.art, ...room.clues.map(clue => clue[0]), ...room.tasks.flatMap(task => task.art ? [task.art] : [])]));
  Object.keys(labData.voiced).forEach(id => assets.add(`lab-voice-${id}.mp3`));
  await Promise.all([...assets].map(async name => assert.ok((await stat(new URL(`../assets/${name}`,import.meta.url))).size > 0, name)));
});
