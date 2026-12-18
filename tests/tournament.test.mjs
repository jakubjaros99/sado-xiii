import test from "node:test";
import assert from "node:assert/strict";
import "../js/config.js";
import "../js/match.js";
import "../js/pitch.js";
import "../js/tournament.js";

const { Match, field, teams, readProgress } = globalThis.SadoXIII;

const step = 1 / 120;
const random = () => .4;

function playRound(round, inputForMatch = () => ({}), duration = 100) {
  const events = [];
  const match = new Match({ round, random, onEvent: (...event) => events.push(event) });
  for (let frame = 0; frame < duration / step && match.phase !== "done"; frame += 1) {
    match.tick(step, inputForMatch(match));
  }
  return { match, events };
}

function attack({ players, ball }) {
  const { home, away } = players;
  let dx = ball.x - home.x - (ball.owner === "away" ? 19 : 0);
  let dy = ball.y - home.y;
  if (ball.owner === "home") {
    const lane = field.centerY + (away.y > home.y ? -95 : 95);
    dx = 1;
    dy = Math.max(-.8, Math.min(.8, (lane - home.y) / 95));
  }
  const length = Math.max(1, Math.hypot(dx, dy));
  return { x: dx / length, y: dy / length, shoot: ball.owner === "home" && home.x > 511 };
}

for (const [round, opponent] of teams.entries()) {
  test(`Dá sa vyhrať ${round + 1}. zápas · ${opponent.name}`, () => {
    const { match, events } = playRound(round, attack);
    assert.equal(match.phase, "done");
    assert.equal(match.score.home, 3);
    assert.equal(events.filter(([type]) => type === "finish").length, 1);
    assert.ok(events.some(([type]) => type === "kickoff"));
    assert.ok(events.some(([type, side]) => type === "kick" && side === "home"));
  });
}

test("Súper strieľa, môže vyhrať a opakované prehry upravujú jeho obtiažnosť", () => {
  const { match, events } = playRound(9);
  assert.equal(match.phase, "done");
  assert.equal(match.score.away, 3);
  assert.ok(events.some(([type, side]) => type === "kick" && side === "away"));
  assert.ok(events.some(([type, side]) => type === "save" && side === "home"));
  const rematch = new Match({ round: 9, losses: 3 });
  assert.ok(rematch.speed.away < match.speed.away);
  assert.deepEqual(rematch.score, { home: 0, away: 0 });
});

test("Brankár zachytí dosiahnuteľnú strelu a lopta sa odrazí aj od čiary", () => {
  const events = [];
  const match = new Match({ round: 3, random, onEvent: (...event) => events.push(event) });
  const { ball, keepers } = match;
  Object.assign(ball, { x: keepers.away.x - 19, y: keepers.away.y, vx: 300, vy: 0 });
  match.tick(step);
  assert.ok(ball.vx < 0);
  assert.deepEqual(events[0], ["save", "away"]);
  Object.assign(ball, { x: field.centerX, y: field.top + 6, vx: 0, vy: -200 });
  match.tick(step);
  assert.ok(ball.vy > 0);
});

test("Opätovné načítanie zachová výhry a prehry a odmietne poškodené údaje", () => {
  const previous = [{ score: [3, 0], losses: 0 }, { score: [2, 3], losses: 2 }];
  const storage = { getItem: () => JSON.stringify(previous) };
  const rounds = readProgress(storage);
  assert.deepEqual(rounds.slice(0, 3), [...previous, { score: null, losses: 0 }]);
  assert.equal(rounds.length, 10);
  assert.ok(readProgress({ getItem: () => "broken" }).every(round => round.score === null));
  assert.equal(readProgress({ getItem: () => JSON.stringify([null, previous[0]]) })[1].score, null);
});
