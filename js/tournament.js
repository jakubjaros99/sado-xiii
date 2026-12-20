(() => {
  "use strict";

  const { teams, Match, makePitch } = globalThis.SadoXIII;

  const STORAGE_KEY = "sado-xiii-tournament-v1";
  const STEP = 1 / 120;
  const controls = new Map([
    ["KeyW", "up"], ["ArrowUp", "up"], ["KeyS", "down"], ["ArrowDown", "down"],
    ["KeyA", "left"], ["ArrowLeft", "left"], ["KeyD", "right"], ["ArrowRight", "right"],
  ]);

  function readProgress(storage) {
    let saved;
    try { saved = JSON.parse(storage.getItem(STORAGE_KEY)); } catch {}
    const rounds = teams.map((_, i) => {
      const data = saved?.[i];
      const losses = Number.isSafeInteger(data?.losses) && data.losses >= 0 ? data.losses : 0;
      const score = data?.score;
      const valid = Array.isArray(score) && score.length === 2 && score.every(n => Number.isInteger(n) && n >= 0 && n <= 3) && ((score[0] === 3) !== (score[1] === 3));
      return { losses, score: valid ? score : null };
    });
    let completed = true;
    for (const round of rounds) {
      if (!completed) Object.assign(round, { losses: 0, score: null });
      completed = round.score?.[0] === 3;
    }
    return rounds;
  }

  function setupTournament(audio, onProgress, onChampion, storage = {
    getItem: key => localStorage.getItem(key),
    setItem: (key, value) => localStorage.setItem(key, value),
  }) {
    const $ = (id) => document.getElementById(id);
    const game = $("game");
    const canvas = $("pitch");
    const draw = makePitch(canvas);
    const overlay = $("game-overlay");
    const primary = $("match-action");
    if (!draw) {
      $("match-copy").textContent = "Ihrisko sa nepodarilo vykresliť. Skús stránku znova načítať.";
      primary.textContent = "Načítať znova";
      primary.addEventListener("click", () => location.reload());
      primary.disabled = false;
      return;
    }
    const goalFlash = $("goal-flash");
    const restartBtn = $("restart");
    const overlayRestart = $("overlay-restart");
    const pauseBtn = $("pause");
    const shootBtn = $("shoot");
    const joystick = $("joystick");
    const stickHandle = joystick.querySelector("span");
    const keys = new Set();
    const input = { x: 0, y: 0, shoot: false };
    const stick = { pointer: null, x: 0, y: 0 };
    const rounds = readProgress(storage);
    let wins = rounds.filter(round => round.score?.[0] === 3).length;
    let index = Math.min(wins, teams.length - 1);
    let mode = "ready";
    let match;
    let raf = 0;
    let previousTime = 0;
    let accumulator = 0;

    function showScores() {
      $("home-score").textContent = match.score.home;
      $("away-score").textContent = match.score.away;
    }

    function showTeam() {
      const { short, name, color, symbol } = teams[index];
      $("away-short").textContent = short;
      $("away-short").title = name;
      $("away-crest").textContent = symbol;
      $("away-crest").style.setProperty("--team-color", color);
    }

    function showRounds() {
      $("progress").value = wins;
      $("wins").textContent = wins;
      $("rounds").replaceChildren(...teams.map((team, i) => {
        const { score, losses } = rounds[i];
        const li = document.createElement("li");
        if (i === wins) li.setAttribute("aria-current", "step");
        const number = document.createElement("span");
        number.className = "round-num";
        number.textContent = String(i + 1).padStart(2, "0");
        const badge = document.createElement("span");
        badge.className = "crest";
        badge.style.setProperty("--team-color", team.color);
        badge.textContent = team.symbol;
        badge.setAttribute("aria-hidden", "true");
        const name = document.createElement("span");
        name.textContent = team.name;
        const result = document.createElement("span");
        result.className = "round-result";
        result.textContent = score ? score.join(" : ") : "·";
        if (score) {
          li.classList.add(score[0] === 3 ? "round-won" : "round-loss");
          result.setAttribute("aria-label", `${score[0] === 3 ? "Výhra" : "Prehra"} ${score.join(" : ")}`);
        }
        if (losses) li.title = `Predošlé prehry: ${losses}`;
        li.append(number, badge, name, result);
        return li;
      }));
      onProgress(wins);
    }

    function screen(title, copy, action, label) {
      $("match-round").textContent = label;
      $("match-title").textContent = title;
      $("match-copy").textContent = copy;
      primary.textContent = action;
      overlay.hidden = false;
      overlayRestart.hidden = mode !== "paused";
      pauseBtn.disabled = mode !== "paused";
      shootBtn.disabled = true;
      restartBtn.disabled = mode !== "paused";
      pauseBtn.title = mode === "paused" ? "Pokračovať v zápase" : "Pozastaviť zápas";
      pauseBtn.setAttribute("aria-label", pauseBtn.title);
      pauseBtn.textContent = mode === "paused" ? "▶" : "Ⅱ";
    }

    function label() {
      return `Zápas ${String(index + 1).padStart(2, "0")} / ${teams.length}`;
    }

    function event(type, side) {
      if (type === "goal") {
        showScores();
        goalFlash.textContent = side === "home" ? "GÓL! SADO XIII" : "GÓL SÚPERA";
        goalFlash.hidden = false;
        if (match.score[side] === 3) recordResult(side);
      }
      if (type === "kickoff" || type === "finish") goalFlash.hidden = true;
      if (type === "kickoff") audio.effect("whistle");
      else audio.effect(type, side);
      if (type === "finish") finish(side);
    }

    function makeMatch() {
      return new Match({ round: index, losses: rounds[index].losses, onEvent: event });
    }

    function prepare() {
      mode = "ready";
      match = makeMatch();
      showScores();
      showTeam();
      draw(match, teams[index]);
      screen(teams[index].name, "Vyhráva prvý tím, ktorý strelí tri góly.", "Výkop ▶", label());
    }

    function begin() {
      match = makeMatch();
      showScores();
      showTeam();
      goalFlash.hidden = true;
      run();
      audio.effect("whistle");
    }

    function run() {
      game.scrollIntoView({ block: "nearest", behavior: "instant" });
      audio.unlock();
      audio.play(true);
      mode = "playing";
      primary.blur();
      game.focus({ preventScroll: true });
      overlay.hidden = true;
      pauseBtn.disabled = false;
      restartBtn.disabled = false;
      shootBtn.disabled = false;
      pauseBtn.setAttribute("aria-label", "Pozastaviť zápas");
      pauseBtn.title = "Pozastaviť zápas";
      pauseBtn.textContent = "Ⅱ";
      previousTime = 0;
      accumulator = 0;
      if (!raf) raf = requestAnimationFrame(frame);
    }

    function pause(reason = "Keď budeš pripravený, pokračuj v zápase.", focus = false) {
      if (mode !== "playing") return;
      mode = "paused";
      stop();
      screen("Polčas", reason, "Pokračovať ▶", label());
      if (focus) primary.focus({ preventScroll: true });
    }

    function stop() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      keys.clear();
      resetStick();
      input.shoot = false;
      audio.play(false);
    }

    function recordResult(side) {
      rounds[index].score = [match.score.home, match.score.away];
      if (side === "home") wins += 1;
      else rounds[index].losses += 1;
      try { storage.setItem(STORAGE_KEY, JSON.stringify(rounds)); } catch {}
      showRounds();
    }

    function finish(side) {
      const wasPlaying = game.contains(document.activeElement);
      mode = "result";
      stop();
      if (wins === teams.length) {
        mode = "done";
        screen("Víťaz turnaja!", "Desať výhier. Trofej s číslom 13 je tvoja.", "K odmene ↓", "SADO XIII – MISSION COMPLETE");
        onChampion();
      } else if (side === "home") {
        screen("Výhra pre Sada!", `Ďalší súper · ${teams[wins].name}`, "Ďalší zápas →", label());
      } else {
        const help = rounds[index].losses >= 2 ? " Tréner pre ďalší pokus trochu spomalil súpera." : "";
        screen("Tesne vedľa", `Tvoje výhry sú uložené.${help}`, "Odveta ▶", label());
      }
      if (wasPlaying) primary.focus({ preventScroll: true });
    }

    function frame(time) {
      raf = 0;
      if (mode !== "playing") return;
      if (previousTime) accumulator += Math.min(.05, (time - previousTime) / 1000);
      previousTime = time;
      const directions = new Set([...keys].map(code => controls.get(code)));
      const horizontal = Number(directions.has("right")) - Number(directions.has("left"));
      const vertical = Number(directions.has("down")) - Number(directions.has("up"));
      input.x = horizontal || stick.x;
      input.y = vertical || stick.y;
      while (accumulator >= STEP && mode === "playing") {
        match.tick(STEP, input);
        input.shoot = false;
        accumulator -= STEP;
      }
      draw(match, teams[index]);
      if (mode === "playing") raf = requestAnimationFrame(frame);
    }

    function resetStick() {
      const pointer = stick.pointer;
      stick.pointer = null;
      stick.x = 0;
      stick.y = 0;
      if (pointer !== null && joystick.hasPointerCapture(pointer)) joystick.releasePointerCapture(pointer);
      stickHandle.style.transform = "";
    }

    function pointStick(event) {
      const rect = joystick.getBoundingClientRect();
      const radius = rect.width * .32;
      const x = event.clientX - rect.left - rect.width / 2;
      const y = event.clientY - rect.top - rect.height / 2;
      const length = Math.hypot(x, y);
      const distance = length < 4 ? 0 : Math.min(radius, length);
      stick.x = distance ? x / length * distance / radius : 0;
      stick.y = distance ? y / length * distance / radius : 0;
      stickHandle.style.transform = `translate(${stick.x * radius}px, ${stick.y * radius}px)`;
    }

    joystick.addEventListener("pointerdown", (event) => {
      if (mode !== "playing" || stick.pointer !== null) return;
      event.preventDefault();
      stick.pointer = event.pointerId;
      joystick.setPointerCapture(event.pointerId);
      pointStick(event);
    });
    joystick.addEventListener("pointermove", (event) => {
      if (event.pointerId === stick.pointer) pointStick(event);
    });
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
      joystick.addEventListener(type, (event) => {
        if (event.pointerId === stick.pointer) resetStick();
      });
    }
    shootBtn.addEventListener("pointerdown", (event) => {
      if (mode !== "playing") return;
      event.preventDefault();
      input.shoot = true;
    });
    shootBtn.addEventListener("click", (event) => {
      if (event.detail === 0 && mode === "playing") input.shoot = true;
    });

    game.addEventListener("keydown", (event) => {
      if (document.activeElement?.tagName === "BUTTON" && event.code === "Space") return;
      if (mode === "playing" && ["Escape", "KeyP"].includes(event.code)) {
        event.preventDefault();
        pause(undefined, true);
      } else if (mode === "playing" && (controls.has(event.code) || event.code === "Space")) {
        event.preventDefault();
        if (event.code === "Space" && !event.repeat) input.shoot = true;
        else if (controls.has(event.code)) keys.add(event.code);
      }
    });
    window.addEventListener("keyup", (event) => keys.delete(event.code));
    window.addEventListener("blur", () => pause());
    window.addEventListener("pagehide", () => pause());
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) pause();
    });
    const orientation = window.matchMedia("(orientation: portrait)");
    function onRotate() {
      pause("Ihrisko je pripravené aj po otočení telefónu.");
    }
    if (orientation.addEventListener) orientation.addEventListener("change", onRotate);
    else orientation.addListener(onRotate);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting || mode !== "playing") return;
        const bounds = canvas.getBoundingClientRect();
        if (bounds.bottom <= 0 || bounds.top >= window.innerHeight) pause();
      }).observe(canvas);
    }

    primary.addEventListener("click", () => {
      if (mode === "done") {
        $("gift-open-title").focus({ preventScroll: true });
        $("darcek").scrollIntoView({ block: "start" });
        return;
      }
      if (mode === "paused") run();
      else {
        index = wins;
        begin();
      }
    });
    const restart = () => {
      if (match.phase === "goal" && match.score[match.lastGoal] === 3) {
        goalFlash.hidden = true;
        finish(match.lastGoal);
        return;
      }
      stop();
      begin();
    };
    restartBtn.addEventListener("click", restart);
    overlayRestart.addEventListener("click", restart);
    pauseBtn.addEventListener("click", () => mode === "paused" ? run() : pause(undefined, true));

    showRounds();
    prepare();
    if (wins === teams.length) {
      mode = "done";
      match.score.home = rounds[index].score[0];
      match.score.away = rounds[index].score[1];
      showScores();
      screen("Víťaz turnaja!", "Odmena je odomknutá.", "K odmene ↓", "SADO XIII – MISSION COMPLETE");
    }
    primary.disabled = false;
  }

  Object.assign(globalThis.SadoXIII, { readProgress, setupTournament });
})();
