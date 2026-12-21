(() => {
  "use strict";

  const { labData, labRules, labViews, makeAudio, setupTournament, makeReward } = globalThis.SadoXIII;
  const { rooms, gate, prologue, gateVoice, quotes, stats, voiced } = labData;
  const { node, action, edit } = labViews;
  const $ = id => document.getElementById(id);
  const path = $("lab-path");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const key = "sado-xiii-labyrinth-v1";
  const soundKey = "sado-xiii-labyrinth-sound-v1";
  const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

  function read(name) { try { return localStorage.getItem(name); } catch { return null; } }
  function write(name, value) { try { localStorage.setItem(name, value); } catch {} }
  const run = labRules.restore(read(key), rooms);
  const save = () => write(key, JSON.stringify({ version: 1, ...run }));
  let enabled = read(soundKey) !== "off";
  let entered = false;
  let transitioning = false;
  let dirty = false;
  let resetting = false;
  const narration = new Audio();
  let voiceVersion = 0;
  let current = null;
  let activeDialogue = $("prologue-subtitle");
  let gameOverlay;
  const audio = makeAudio({ sound: false, music: false }, () => {});
  const reward = makeReward(audio);
  activeDialogue.textContent = prologue;

  function speak(id, captions = activeDialogue) {
    if (captions && voiced[id]) captions.textContent = voiced[id];
    if (!entered || !enabled || !voiced[id]) return;
    voiceVersion += 1;
    narration.pause();
    narration.src = `./assets/lab-voice-${id}.mp3`;
    narration.play().catch(() => { /* The same line stays on screen as a caption. */ });
  }
  function speakAfter(id, captions) {
    if (!entered || !enabled) return;
    if (narration.paused || narration.ended) {
      speak(id, captions);
      return;
    }
    const version = voiceVersion;
    narration.addEventListener("ended", () => {
      if (voiceVersion === version) speak(id, captions);
    }, { once: true });
  }
  function applySound() {
    $("audio-toggle").setAttribute("aria-pressed", String(enabled));
    $("audio-state").textContent = enabled ? "Zvuk povolený" : "Zvuk vypnutý";
    if (!entered) return;
    audio.set("sound", enabled);
    audio.set("music", enabled);
    audio.story(enabled && (!gameOverlay || run.finished) && !document.hidden);
    if (!enabled) narration.pause();
  }
  $("audio-toggle").addEventListener("click", () => {
    enabled = !enabled;
    write(soundKey, enabled ? "on" : "off");
    applySound();
  });
  $("intro-replay").addEventListener("click", () => speak("prolog", $("prologue-subtitle")));
  applySound();

  function warn(event) {
    event.preventDefault();
    event.returnValue = "";
  }
  function watchExit() {
    if (!resetting && !run.finished && (dirty || gameOverlay?.hidden)) addEventListener("beforeunload", warn);
    else removeEventListener("beforeunload", warn);
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      narration.pause();
      audio.story(false);
    } else if (entered && enabled && (!gameOverlay || run.finished)) audio.story(true);
  });

  function jump(target, heading, block = "start") {
    target.scrollIntoView({ block, behavior: motion.matches ? "instant" : "smooth" });
    heading?.focus({ preventScroll: true });
  }
  function image(file, alt = "") {
    const img = node("img");
    img.src = `./assets/${file}`;
    img.alt = alt;
    img.decoding = "async";
    return img;
  }

  function updateRoute() {
    $("lab-progress").value = run.cleared;
    $("lab-letters").replaceChildren(...rooms.map((room, i) => {
      const tile = node("span", i < run.cleared ? "letter-found" : "", i < run.cleared ? room.letter : "·");
      tile.setAttribute("aria-label", i < run.cleared ? room.letter : "Zamknuté písmeno");
      return tile;
    }));
    const profile = $("lab-profile-body");
    const numbers = node("dl", "lab-stats");
    stats.forEach(([label, value], index) => {
      const stat = node("div");
      const number = node("dd", "", String(value));
      if (index === 0 && run.cleared >= 3) number.append(node("small", "", " +10"));
      stat.append(node("dt", "", label), number);
      numbers.append(stat);
    });
    const achievements = [...rooms.slice(0,run.cleared).map(room => room.achievement), ...(run.finished ? ["Legenda číslo XIII"] : [])];
    const awards = node("ul", "lab-badges");
    achievements.forEach(text => awards.append(node("li", "", text)));
    if (!achievements.length) awards.append(node("li", "", "Úspechy sa objavia po vyriešení miestností."));
    profile.replaceChildren(numbers, awards);
    $("start-mission").firstChild.textContent = run.started ? "Pokračovať do labyrintu " : "Vstúpiť do labyrintu ";
  }

  function makeDoor(style, name, opened) {
    const scene = node("div", "lab-door-scene");
    scene.dataset.door = style;
    scene.classList.toggle("door-open", opened);
    const light = node("div", "lab-door-glow");
    const frame = node("div", "lab-door-frame");
    frame.setAttribute("aria-hidden", "true");
    const opening = node("div", "lab-door-opening");
    opening.append(node("span", "lab-door-number", style === "stadium" ? "XIII" : name));
    const left = node("div", "lab-door-leaf left");
    const right = node("div", "lab-door-leaf right");
    left.append(node("i"));
    right.append(node("i"));
    frame.append(opening, left, right, node("span", "lab-door-lock", "✦"));
    const status = node("p", "lab-door-status", opened ? "Dvere otvorené" : "Dvere zamknuté");
    status.setAttribute("role", "status");
    scene.append(light, frame, status);
    return { scene, status };
  }

  function photoClues(clues) {
    const panel = node("div", "lab-photo-panel");
    const frames = node("div", "clue-strip");
    const clue = node("p", "clue-notes", "Otvor záber a prečítaj si indíciu.");
    clue.setAttribute("aria-live", "polite");
    const buttons = [];
    for (const [file, name, detail] of clues) {
      const b = action("", "clue-photo", () => {
        buttons.forEach(btn => btn.setAttribute("aria-pressed", String(btn === b)));
        clue.textContent = detail;
      });
      b.setAttribute("aria-pressed", "false");
      b.append(image(file), node("span", "", name), node("b", "", "✦"));
      buttons.push(b);
      frames.append(b);
    }
    panel.append(frames, clue);
    return panel;
  }

  function gag(index, parent) {
    if (index !== 4) return;
    const box = node("details", "story-quote-box");
    box.append(node("summary", "", "Hláškomat od Indiánov"));
    const output = node("p", "", quotes[0]);
    output.setAttribute("aria-live", "polite");
    box.append(output, action("Ďalšia hláška ↗", "mission-ghost", () => {
      const pool = quotes.filter(line => line !== output.textContent);
      output.textContent = pool[Math.floor(Math.random() * pool.length)];
    }));
    parent.append(box);
  }

  function result(board, room, special) {
    const proof = node("div", "lab-proof");
    proof.append(node("span", "lab-proof-letter", special ? "XIII" : room.letter));
    const detail = node("div");
    detail.append(node("h3", "", special ? "Heslo prijaté" : room.achievement),
      node("p", "", special ? gateVoice : room.outcome));
    if (room?.id === "garaz") {
      const ticket = node("div", "lab-ticket");
      ticket.append(node("b", "", "ŠALINA"), node("span", "", "13 · Jedna cesta"));
      detail.append(ticket);
    }
    if (room?.id === "podpora") detail.append(node("p", "lab-stats-update", "Samuelova inteligencia +10 · Jakubova bez zmeny · Zbytočné telefonáty +1"));
    proof.append(detail);
    if (room?.id === "podpora") {
      const photo = image("watch.webp", "Jakub a Samo na gauči");
      photo.className = "lab-saved-photo";
      proof.append(photo);
    }
    if (room?.id === "dovolenka") {
      const road = node("div", "lab-van-journey");
      road.setAttribute("aria-hidden", "true");
      road.append(node("span", "lab-window-patch"), node("span", "", "RÍM"), node("i"), node("span", "", "SLOVENSKO"));
      proof.append(road);
    }
    board.replaceChildren(proof);
  }

  function roomFrame(room, index, complete) {
    const section = node("section", `lab-room ${complete ? "lab-room-complete" : ""}`);
    section.id = `lab-${room.id}`;
    section.dataset.room = room.id;
    section.style.setProperty("--scene-accent", room.tint);
    const shell = node("div", "shell lab-room-shell");
    const grid = node("div", "lab-room-grid");
    const visual = node("article", "lab-scene");
    const backdrop = image(room.art);
    backdrop.className = "lab-scene-image";
    const sceneBody = node("div", "lab-scene-body");
    const title = node("h2", "", room.title);
    title.tabIndex = -1;
    title.id = `title-${room.id}`;
    section.setAttribute("aria-labelledby", title.id);
    sceneBody.append(node("p", "mission-kicker", `${index === rooms.length ? "BRÁNA" : String(index + 1).padStart(2,"0")} / ${room.tag}`), title);
    if (room.story) sceneBody.append(node("p", "lab-story", room.story));
    const dialogue = node("blockquote", "lab-dialogue", room.narration);
    dialogue.setAttribute("aria-live", "polite");
    const replay = action("▶ Rozprávač", "mission-ghost scene-replay", () => speak(room.id === "stadion" ? "gate" : room.id, dialogue));
    sceneBody.append(dialogue, replay);
    const credit = node("p", "lab-art-credit", room.art.startsWith("lab-") ? "Ilustračná rekonštrukcia" : "");
    credit.hidden = !credit.textContent;
    sceneBody.append(credit);
    if (room.clues?.length) sceneBody.append(photoClues(room.clues));
    gag(index, sceneBody);
    visual.append(backdrop, sceneBody);
    const board = node("div", "lab-board");
    const door = makeDoor(room.door, room.letter, complete);
    grid.append(visual, board);
    shell.append(grid, door.scene);
    section.append(shell);
    path.append(section);
    return { section, title, dialogue, board, door, backdrop, credit, room };
  }

  function showTask(record, task, step, count, onPass) {
    const { board, room, backdrop, credit } = record;
    if (task.art) {
      backdrop.src = `./assets/${task.art}`;
      credit.textContent = "Ilustračná rekonštrukcia";
      credit.hidden = false;
    }
    board.replaceChildren(node("p", "lab-board-kicker", count > 1 ? `Úloha ${step + 1} / ${count}` : "Úloha miestnosti"));
    const taskTitle = node("h3", "", task.title);
    taskTitle.tabIndex = -1;
    board.append(taskTitle, node("p", "lab-instruction", task.instruction));
    const form = node("form", "lab-form");
    const notice = node("p", "lab-feedback");
    notice.setAttribute("role", "status");
    const tip = node("p", "lab-hint");
    tip.hidden = true;
    tip.setAttribute("role", "status");
    const controls = node("div", "lab-task-actions");
    const submit = action("Overiť riešenie →", "mission-button");
    submit.type = "submit";
    let hintLevel = 0;
    let attempts = 0;
    const editing = () => { dirty = true; watchExit(); };
    const context = {
      edit: editing,
      notice: text => { notice.textContent = text; },
      effect: name => audio.effect(name),
      artifact() {
        if (form.classList.contains("lab-discovered")) return;
        form.classList.add("lab-discovered");
        notice.textContent = voiced.branik;
        audio.effect("lab-door");
        speak("branik", record.dialogue);
      },
    };
    const editor = edit(task, form, context);
    const hint = action("Nápoveda", "mission-ghost", () => showHint(hintLevel + 1));
    const helper = action("Vložiť riešenie", "mission-ghost", () => {
      editor.fill();
      editing();
      notice.textContent = "Riešenie je pripravené. Potvrď ho.";
      submit.focus();
    });
    helper.hidden = true;
    function showHint(level) {
      hintLevel = Math.min(level, 3);
      tip.hidden = false;
      tip.textContent = hintLevel < 3 ? task.hints[hintLevel - 1] : "Použi Vložiť riešenie. Dvere sa otvoria až po potvrdení.";
      hint.textContent = hintLevel === 1 ? "Konkrétnejšia indícia" : hintLevel === 2 ? "Posledná pomoc" : "Nápoveda";
      helper.hidden = hintLevel < 3;
    }
    controls.append(submit,hint,helper);
    form.append(controls,tip,notice);
    form.addEventListener("input", editing);
    form.addEventListener("submit", event => {
      event.preventDefault();
      if (transitioning || form.dataset.checked) return;
      if (!labRules.correct(task, editor.read())) {
        const reactions = ["Výborne, synak. Len trochu mimo.", "GÁBOR GÁBOR GÁBOR! Skús sa pozrieť na indíciu.", "V krbe sa niečo pohlo. Dvere zatiaľ stoja."];
        notice.textContent = task.miss || reactions[attempts % reactions.length];
        attempts += 1;
        audio.effect("puzzle-miss");
        if (attempts >= 2) showHint(Math.max(hintLevel, Math.min(3, attempts - 1)));
        return;
      }
      form.dataset.checked = "true";
      submit.disabled = true;
      dirty = false;
      watchExit();
      audio.effect("puzzle-success");
      onPass();
    });
    board.append(form);
    if (step > 0) jump(board, taskTitle);
  }

  async function openDoor(record, after, style) {
    transitioning = true;
    record.door.status.textContent = "Mechanizmus odomyká dvere…";
    record.door.scene.classList.add("door-unlocking");
    if (entered) audio.effect(style === "stadium" ? "lab-stadium" : "lab-door");
    if (!motion.matches) {
      jump(record.door.scene, null, "center");
      await pause(1200);
    }
    record.door.scene.classList.replace("door-unlocking","door-open");
    record.door.status.textContent = "Dvere otvorené";
    transitioning = false;
    after();
  }

  function appendRoom(index, complete = false, focus = false) {
    const room = rooms[index];
    const record = roomFrame(room, index, complete);
    if (complete) { result(record.board, room, false); return; }
    current = record;
    activeDialogue = record.dialogue;
    function activate(step) {
      showTask(record, room.tasks[step], step, room.tasks.length, () => {
        const nextStep = step + 1;
        if (nextStep < room.tasks.length) {
          run.step = nextStep;
          save();
          activate(nextStep);
          return;
        }
        run.cleared = index + 1;
        run.step = 0;
        save();
        updateRoute();
        record.section.classList.add("lab-room-complete");
        result(record.board, room, false);
        speak(`${room.id}-win`, record.dialogue);
        openDoor(record, () => {
          if (run.cleared === rooms.length) appendGate(false, true);
          else appendRoom(run.cleared, false, true);
        }, room.door);
      });
    }
    activate(run.step);
    if (focus) {
      jump(record.section, record.title);
      speakAfter(room.id, record.dialogue);
    }
  }

  function appendGate(complete, focus) {
    const room = { id: "stadion", tag: "VSTUP NA ŠTADIÓN", title: "Posledná brána", tint: "#f6ca7a", letter: "XIII",
      door: "stadium", art: "stadium.webp", narration: "Za touto bránou sa začína pohár. Najprv však ukáž, čo si priniesol z labyrintu.", story: "Všetkých šesť písmen máš pri sebe. Brána čaká na tvoju prezývku." };
    const record = roomFrame(room, rooms.length, complete);
    record.section.querySelector(".scene-replay").hidden = true;
    if (complete) { result(record.board, room, true); return; }
    current = record;
    activeDialogue = record.dialogue;
    showTask(record, gate, 0, 1, () => {
      run.gate = true;
      save();
      result(record.board, room, true);
      speak("gate", record.dialogue);
      openDoor(record, () => appendTournament(true), "stadium");
    });
    if (focus) {
      jump(record.section, record.title);
    }
  }

  function finalPhotos() {
    const photos = ["watch.webp","sofa.webp","karaoke.webp","camp.webp"];
    const frame = document.querySelector(".final-memories > img");
    if (!frame) return;
    let currentIndex = 0;
    frame.src = `./assets/${photos[currentIndex]}`;
    frame.alt = "Spoločná spomienka z archívu kamarátov";
    const button = action("Ďalšia spomienka →", "mission-ghost", next);
    frame.after(button);
    function next() {
      currentIndex = (currentIndex + 1) % photos.length;
      frame.src = `./assets/${photos[currentIndex]}`;
      if (!motion.matches) frame.animate([{ opacity: .35 }, { opacity: 1 }], 540);
    }
    if (!motion.matches) {
      let rotations = 0;
      const timer = setInterval(() => {
        if (document.hidden || motion.matches) return;
        next();
        if (++rotations === photos.length - 1) clearInterval(timer);
      }, 5400);
    }
  }

  function appendTournament(focus) {
    if (gameOverlay) return;
    path.append($("lab-arena-template").content.cloneNode(true));
    const arena = $("turnaj");
    const heading = $("tournament-title");
    heading.tabIndex = -1;
    current = { section: arena, title: heading };
    gameOverlay = $("game-overlay");
    new MutationObserver(watchExit).observe(gameOverlay, { attributes: true, attributeFilter: ["hidden"] });
    audio.story(false);
    const storage = {
      getItem: () => JSON.stringify(run.rounds),
      setItem(_key, value) {
        run.rounds = JSON.parse(value);
        run.finished = run.rounds.filter(round => round.score?.[0] === 3).length === 10;
        save();
      },
    };
    setupTournament(audio, wins => {
      $("gift-wins").textContent = `${wins} / 10`;
    }, () => {
      run.finished = true;
      save();
      watchExit();
      updateRoute();
      reward.showGift(10);
      reward.celebrate();
      finalPhotos();
      const captions = node("p", "final-status", voiced.finale);
      $("gift-open-title").after(captions);
      if (entered && enabled) { audio.story(true); speak("finale", captions); }
      requestAnimationFrame(() => jump($("darcek"), $("gift-open-title")));
    }, storage);
    if (focus) jump(arena, heading);
  }

  function renderPath() {
    $("lab-route").hidden = false;
    $("route-link").hidden = false;
    $("reset-mission").hidden = false;
    for (let i = 0; i < run.cleared; i += 1) appendRoom(i, true);
    if (run.cleared < rooms.length) appendRoom(run.cleared);
    else {
      appendGate(run.gate);
      if (run.gate) appendTournament(false);
    }
  }

  $("start-mission").addEventListener("click", () => {
    if (transitioning) return;
    const first = !run.started;
    if (first) {
      run.started = true;
      save();
      renderPath();
    }
    entered = true;
    applySound();
    if (first) {
      $("lab-prologue").open = true;
      const transcript = $("prologue-subtitle");
      speak("prolog", transcript);
      if (current?.dialogue) {
        current.dialogue.textContent = prologue;
        if (enabled) speakAfter(rooms[0].id, current.dialogue);
      }
    } else if (enabled && current?.room && current.room.id !== "stadion") {
      speak(current.room.id, current.dialogue);
    }
    updateRoute();
    if (current) jump(current.section, current.title);
  });
  $("reset-mission").addEventListener("click", () => $("reset-dialog").showModal());
  $("confirm-reset").addEventListener("click", event => {
    event.preventDefault();
    resetting = true;
    watchExit();
    try { localStorage.removeItem(key); } catch {}
    location.reload();
  });
  if (run.started) renderPath();
  updateRoute();
  $("start-mission").disabled = false;

  const landscapePointer = matchMedia("(min-width: 760px) and (pointer: fine)");
  let heroFrame = 0;
  addEventListener("scroll", () => {
    if (motion.matches || !landscapePointer.matches || heroFrame || scrollY > $("uvod").offsetHeight + 70) return;
    heroFrame = requestAnimationFrame(() => {
      heroFrame = 0;
      $("uvod").style.setProperty("--lab-parallax", `${Math.min(18, scrollY * .035)}px`);
    });
  }, { passive: true });
})();
