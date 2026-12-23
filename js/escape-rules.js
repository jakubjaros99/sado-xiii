(() => {
  "use strict";

  function isCorrect(chapter, value) {
    const { kind, answer } = chapter;
    if (kind === "single") return value === answer;
    if (kind === "fields") {
      return Object.entries(answer).every(([key, target]) => String(value?.[key] ?? "").trim() === target);
    }
    if (!Array.isArray(value) || value.length !== answer.length) return false;
    return kind === "kit"
      ? answer.every(item => value.includes(item))
      : answer.every((item, index) => value[index] === item);
  }

  function readMission(raw, total) {
    let data;
    try { data = JSON.parse(raw); } catch {}
    if (data?.version !== 1 || !Number.isInteger(data.cleared) || data.cleared < 0 || data.cleared > total || data.finished) {
      return { cleared: 0, rounds: null, finished: false };
    }
    return {
      cleared: data.cleared,
      rounds: data.cleared === total && Array.isArray(data.rounds) ? data.rounds : null,
      finished: false,
    };
  }

  globalThis.SadoXIII.escapeRules = { isCorrect, readMission };
})();
