(() => {
  "use strict";

  const normalize = value => String(value ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]/g, "");

  function correct(puzzle, value) {
    const { answer, kind } = puzzle;
    if (kind === "text" || kind === "password") return normalize(value) === normalize(answer);
    if (kind === "keypad" || kind === "discover") return value === answer;
    if (kind === "identity") return Object.keys(answer).every(id =>
      id === "nick" ? normalize(value?.[id]) === normalize(answer[id]) : value?.[id] === answer[id]);
    if (!Array.isArray(value) || value.length !== answer.length) return false;
    if (kind === "objects" || kind === "queue") return answer.every(item => value.includes(item));
    return answer.every((item, index) => item === value[index]);
  }

  const newRun = () => ({ started: false, cleared: 0, step: 0, gate: false, rounds: null, finished: false });

  function restore(raw, rooms) {
    let data;
    try { data = JSON.parse(raw); } catch {}
    if (data?.version !== 1 || data.finished || !data.started || !Number.isInteger(data.cleared)
      || data.cleared < 0 || data.cleared > rooms.length) return newRun();
    const step = data.cleared < rooms.length && Number.isInteger(data.step) && data.step >= 0
      && data.step < rooms[data.cleared].tasks.length ? data.step : 0;
    const gate = data.cleared === rooms.length && data.gate === true;
    return { started: true, cleared: data.cleared, step, gate, rounds: gate && Array.isArray(data.rounds) ? data.rounds : null, finished: false };
  }

  globalThis.SadoXIII.labRules = { correct, normalize, restore };
})();
