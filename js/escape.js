(() => {
  "use strict";

  const { story, escapeRules, makeAudio, setupTournament, makeReward } = globalThis.SadoXIII;
  const { chapters, prologue } = story;
  const { isCorrect, readMission } = escapeRules;
  const $ = id => document.getElementById(id);
  const sessionKey = "sado-xiii-escape-v1";
  const preferencesKey = "sado-xiii-escape-audio-v1";
  const stage = $("chapters");
  const arena = $("turnaj");
  const gameOverlay = $("game-overlay");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  function localRead(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  function save() {
    try { localStorage.setItem(sessionKey, JSON.stringify({ version: 1, ...run })); } catch {}
  }
  const run = readMission(localRead(sessionKey), chapters.length);
  let audioEnabled = false;
  let narration;
  let dirty = false;
  let leaving = false;
  let started = run.cleared > 0;
  let tournamentReady = false;
  let current = null;
  const audio = makeAudio({ sound: audioEnabled, music: audioEnabled }, () => {});
  const reward = makeReward(audio);
  $("prologue-subtitle").textContent = prologue;

  function stopNarration() {
    narration?.pause();
    narration = null;
    globalThis.speechSynthesis?.cancel();
  }

  function setAudio(enabled) {
    audioEnabled = enabled;
    audio.set("sound", enabled);
    audio.set("music", enabled);
    audio.story(enabled && arena.hidden);
    if (!enabled) stopNarration();
    $("audio-toggle").setAttribute("aria-pressed", String(enabled));
    $("audio-state").textContent = enabled ? "Zvuk zapnutý" : "Zvuk vypnutý";
    try { localStorage.setItem(preferencesKey, enabled ? "on" : "off"); } catch {}
  }

  function speak(text) {
    if (!audioEnabled || !globalThis.speechSynthesis) return;
    const voice = speechSynthesis.getVoices().find(entry => entry.lang.toLowerCase().startsWith("sk"));
    if (!voice) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "sk-SK";
    utterance.voice = voice;
    utterance.rate = .94;
    speechSynthesis.speak(utterance);
  }

  function say(id, text) {
    if (!audioEnabled) setAudio(true);
    stopNarration();
    if (!story.voiced?.includes(id)) {
      speak(text);
      return;
    }
    const clip = new Audio(`./assets/voice-${id}.mp3`);
    clip.volume = .92;
    narration = clip;
    clip.play().catch(() => {
      if (narration === clip) speak(text);
    });
  }

  $("audio-toggle").addEventListener("click", () => setAudio(!audioEnabled));
  $("prologue-narrate").addEventListener("click", () => say("prolog", prologue));
  if ("speechSynthesis" in window) speechSynthesis.getVoices();

  function warnBeforeExit(event) {
    event.preventDefault();
    event.returnValue = "";
  }
  function trackUnsaved() {
    const unsaved = !leaving && !run.finished && (dirty || gameOverlay.hidden);
    if (unsaved) addEventListener("beforeunload", warnBeforeExit);
    else removeEventListener("beforeunload", warnBeforeExit);
  }
  new MutationObserver(trackUnsaved).observe(gameOverlay, { attributes: true, attributeFilter: ["hidden"] });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopNarration();
      audio.story(false);
    } else audio.story(audioEnabled && arena.hidden);
  });

  function jumpTo(element, focus) {
    element.scrollIntoView({ block: "start", behavior: reducedMotion.matches ? "instant" : "smooth" });
    focus?.focus({ preventScroll: true });
  }

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function button(text, className) {
    const control = element("button", text, className);
    control.type = "button";
    return control;
  }
  function photo(src, alt = "") {
    const image = element("img");
    image.alt = alt;
    image.decoding = "async";
    image.src = `./assets/${src}`;
    return image;
  }

  function renderMap() {
    $("chapter-count").textContent = `${run.cleared} / ${chapters.length}`;
    $("chapter-progress").value = run.cleared;
    $("reset-mission").hidden = !started;
    $("start-mission").firstChild.textContent = run.cleared ? "Pokračovať v misii " : "Spustiť misiu ";
    $("chapter-nav").replaceChildren(...[...chapters, { short: "Pohár" }].map((chapter, i) => {
      const item = element("li");
      const solved = i < run.cleared || (i === chapters.length && run.finished);
      const control = button("", "chapter-nav-button");
      control.append(
        element("span", solved ? "✓" : (i === chapters.length ? "✦" : String(i + 1).padStart(2, "0")), "chapter-index"),
        element("span", chapter.short),
      );
      control.disabled = !started || i > run.cleared;
      if (i === current) control.setAttribute("aria-current", "step");
      control.classList.toggle("chapter-done", solved);
      control.setAttribute("aria-label", `${chapter.short}${solved ? ", splnené" : (control.disabled ? ", zamknuté" : "")}`);
      control.addEventListener("click", () => navigate(i));
      item.append(control);
      return item;
    }));
  }

  function renderClues(host, chapter) {
    const photoFrames = [];
    const clue = element("p", "Pozri si fotky a otvor indície.", "clue-notes");
    clue.setAttribute("aria-live", "polite");
    const strip = element("div", "", "clue-strip");
    chapter.clues.forEach((detail, index) => {
      const frame = button("", "clue-photo");
      const image = photo(detail.image);
      image.style.objectPosition = detail.position;
      frame.append(image, element("span", detail.label), element("b", "✦"));
      frame.setAttribute("aria-pressed", "false");
      frame.addEventListener("click", () => {
        photoFrames.forEach((entry, i) => entry.setAttribute("aria-pressed", String(i === index)));
        clue.textContent = detail.detail;
      });
      photoFrames.push(frame);
      strip.append(frame);
    });
    host.append(strip, clue);
  }

  function timeline(chapter, host) {
    const order = [];
    const picked = element("ol", "", "timeline-order");
    picked.setAttribute("aria-label", "Zoradené udalosti");
    const remaining = element("div", "", "evidence-choices");
    host.append(picked, remaining);
    function render(focusId) {
      picked.replaceChildren();
      remaining.replaceChildren();
      for (const id of order) {
        const label = chapter.options.find(([key]) => key === id)[1];
        const item = element("li");
        const control = button(label, "evidence-choice");
        control.dataset.answer = id;
        control.setAttribute("aria-label", `Vrátiť udalosť ${label}`);
        control.addEventListener("click", () => {
          order.splice(order.indexOf(id), 1);
          render(id);
        });
        item.append(control);
        picked.append(item);
      }
      for (const [id, label] of chapter.options.filter(([id]) => !order.includes(id))) {
        const control = button(label, "evidence-choice");
        control.dataset.answer = id;
        control.addEventListener("click", () => {
          order.push(id);
          render(id);
        });
        remaining.append(control);
      }
      if (focusId) host.querySelector(`[data-answer="${focusId}"]`)?.focus({ preventScroll: true });
    }
    render();
    return {
      read: () => [...order],
      fill: () => { order.splice(0, order.length, ...chapter.answer); render(); },
    };
  }

  function choice(chapter, host) {
    const controls = new Map();
    const list = element("div", "", `evidence-choices ${chapter.kind === "single" ? "code-choices" : ""}`);
    for (const [id, label] of chapter.options) {
      const wrapper = element("label", "", "evidence-option");
      const input = element("input");
      input.type = chapter.kind === "kit" ? "checkbox" : "radio";
      input.name = "evidence";
      input.value = id;
      const text = element("span", label);
      wrapper.append(input, text);
      list.append(wrapper);
      controls.set(id, input);
    }
    host.append(list);
    return {
      read() {
        const values = [...controls].filter(([, input]) => input.checked).map(([id]) => id);
        return chapter.kind === "single" ? values[0] : values;
      },
      fill() {
        const answer = Array.isArray(chapter.answer) ? chapter.answer : [chapter.answer];
        controls.forEach((input, id) => { input.checked = answer.includes(id); });
      },
    };
  }

  function fields(chapter, host) {
    const controls = new Map();
    const list = element("div", "", "evidence-fields");
    for (const field of chapter.fields) {
      const wrapper = element("label");
      wrapper.append(element("span", field.label));
      const control = element(field.numeric ? "input" : "select");
      control.name = field.id;
      if (field.numeric) {
        control.type = "text";
        control.inputMode = "numeric";
        control.maxLength = 4;
        control.autocomplete = "off";
      } else {
        const first = element("option", "Vyber možnosť");
        first.value = "";
        control.append(first);
        for (const [id, label] of field.options) {
          const option = element("option", label);
          option.value = id;
          control.append(option);
        }
      }
      controls.set(field.id, control);
      wrapper.append(control);
      list.append(wrapper);
    }
    host.append(list);
    return {
      read: () => Object.fromEntries([...controls].map(([id, input]) => [id, input.value])),
      fill: () => controls.forEach((input, id) => { input.value = chapter.answer[id]; }),
    };
  }

  function captions(host, reviewNext) {
    const label = reviewNext === chapters.length ? "Vstúpiť na ihrisko" : "Ďalšia kapitola";
    const next = button(`${label} →`, "mission-button");
    next.addEventListener("click", () => navigate(reviewNext));
    host.append(next);
  }

  function archive(host) {
    const details = element("details", "", "story-quote-box");
    const summary = element("summary", "Hláškomat zo starej partie");
    const quote = element("p", story.quotes[0]);
    quote.setAttribute("aria-live", "polite");
    const next = button("Ďalšia hláška ↗", "mission-ghost");
    next.addEventListener("click", () => {
      const options = story.quotes.filter(line => line !== quote.textContent);
      quote.textContent = options[Math.floor(Math.random() * options.length)];
    });
    details.append(summary, quote, next);
    host.append(details);
  }

  function unlock(index, chapter, form, board) {
    run.cleared = index + 1;
    dirty = false;
    save();
    trackUnsaved();
    renderMap();
    audio.effect("puzzle-success");
    stage.classList.add("chapter-resolved");
    const outcome = element("div", "", "chapter-outcome");
    outcome.setAttribute("aria-live", "polite");
    outcome.append(element("p", "Dôkaz získaný", "mission-kicker"), element("h3", chapter.item), element("p", chapter.win));
    captions(outcome, index + 1);
    form.replaceWith(outcome);
    if (audioEnabled) say(`${chapter.id}-win`, chapter.win);
    board.querySelector(".chapter-outcome button").focus({ preventScroll: true });
  }

  function renderChapter(index) {
    const chapter = chapters[index];
    const solved = index < run.cleared;
    stage.hidden = false;
    stage.classList.toggle("chapter-resolved", solved);
    stage.dataset.chapter = chapter.id;
    stage.style.setProperty("--scene-accent", chapter.accent);
    stage.style.setProperty("--scene-color", chapter.atmosphere);
    stage.innerHTML = `
      <div class="shell chapter-grid">
        <article class="chapter-scene">
          <div class="scene-copy">
            <p class="mission-kicker"><span></span> ${String(index + 1).padStart(2, "0")} / ${chapter.place}</p>
            <h2 tabindex="-1">${chapter.title}</h2>
            <p>${chapter.story}</p>
            <blockquote class="scene-subtitle">${chapter.narration}</blockquote>
            <button type="button" class="mission-ghost scene-narrate"><span aria-hidden="true">▶</span> Rozprávač</button>
          </div>
          <div class="scene-clues"></div>
        </article>
        <article class="puzzle-board">
          <p class="mission-kicker"><span></span> ${solved ? "DÔKAZ ULOŽENÝ" : "ÚLOHA KAPITOLY"}</p>
          <h3>${chapter.task}</h3>
          <p class="puzzle-instruction">${chapter.instruction}</p>
        </article>
      </div>`;
    const scene = stage.querySelector(".chapter-scene");
    const backdrop = photo(chapter.backdrop);
    backdrop.className = "chapter-backdrop";
    scene.prepend(backdrop);
    if (chapter.illustration) {
      const credit = element("small", "Ilustračná rekonštrukcia", "scene-credit");
      scene.querySelector(".scene-copy").append(credit);
    }
    scene.querySelector(".scene-narrate").addEventListener("click", () => say(chapter.id, chapter.narration));
    renderClues(scene.querySelector(".scene-clues"), chapter);
    const board = stage.querySelector(".puzzle-board");
    if (chapter.id === "indiani") archive(scene.querySelector(".scene-clues"));
    if (chapter.terminal) board.append(element("pre", chapter.terminal.join("\n"), "chapter-terminal"));
    if (chapter.id === "brno") board.append(element("p", "Parodický účet · Úver evidovaný · Garáž zamknutá", "garage-status"));
    if (solved) {
      const result = element("div", "", "chapter-outcome");
      result.append(element("p", chapter.win), element("h4", chapter.item));
      captions(result, index + 1);
      board.append(result);
      return;
    }

    const form = element("form", "", "puzzle-form");
    const editor = chapter.kind === "fields" ? fields(chapter, form)
      : chapter.kind === "timeline" ? timeline(chapter, form)
      : choice(chapter, form);
    const feedback = element("p", "", "puzzle-feedback");
    feedback.setAttribute("role", "status");
    const hintText = element("p", "", "hint-text");
    hintText.setAttribute("role", "status");
    hintText.hidden = true;
    const submit = button("Overiť riešenie →", "mission-button");
    submit.type = "submit";
    const hint = button("Nápoveda", "mission-ghost");
    const assist = button("Vložiť riešenie", "mission-ghost");
    assist.hidden = true;
    const toolbar = element("div", "", "puzzle-actions");
    toolbar.append(submit, hint, assist);
    form.append(toolbar, hintText, feedback);
    board.append(form);

    let attempts = 0;
    let hints = 0;
    function markEditing() {
      dirty = true;
      trackUnsaved();
    }
    function showHint(level) {
      hints = level;
      hintText.hidden = false;
      hintText.textContent = chapter.hints[level - 1];
      hint.textContent = level === 1 ? "Priamejšia pomoc" : "Zopakovať nápovedu";
      assist.hidden = level < 2;
    }
    form.addEventListener("input", markEditing);
    form.addEventListener("click", event => {
      if (event.target.closest("[data-answer]")) markEditing();
    });
    hint.addEventListener("click", () => showHint(Math.min(2, hints + 1)));
    assist.addEventListener("click", () => {
      editor.fill();
      markEditing();
      feedback.textContent = "Riešenie je vložené. Potvrď ho tlačidlom Overiť riešenie.";
      submit.focus();
    });
    form.addEventListener("submit", event => {
      event.preventDefault();
      if (isCorrect(chapter, editor.read())) {
        unlock(index, chapter, form, board);
        return;
      }
      attempts += 1;
      feedback.textContent = chapter.miss;
      audio.effect("puzzle-miss");
      if (audioEnabled) say(`${chapter.id}-miss`, chapter.miss);
      if (attempts >= 2) showHint(2);
    });
  }

  function openArena() {
    arena.hidden = false;
    audio.story(false);
    if (!tournamentReady) {
      tournamentReady = true;
      const matchStorage = {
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
        trackUnsaved();
        renderMap();
        reward.showGift(10);
        reward.celebrate();
        requestAnimationFrame(() => jumpTo($("darcek"), $("gift-open-title")));
      }, matchStorage);
    }
    jumpTo(arena, $("tournament-title"));
  }

  function navigate(index) {
    if (index > run.cleared || index < 0 || index > chapters.length) return;
    if (index === current) {
      jumpTo(index === chapters.length ? arena : stage, index === chapters.length ? $("tournament-title") : stage.querySelector("h2"));
      return;
    }
    if (gameOverlay.hidden && !arena.hidden) $("pause").click();
    current = index;
    started = true;
    dirty = false;
    stopNarration();
    trackUnsaved();
    renderMap();
    if (index === chapters.length) {
      stage.hidden = true;
      openArena();
    } else {
      arena.hidden = true;
      audio.story(audioEnabled);
      renderChapter(index);
      jumpTo(stage, stage.querySelector("h2"));
      if (audioEnabled) say(chapters[index].id, chapters[index].narration);
    }
  }

  $("start-mission").addEventListener("click", () => {
    if (localRead(preferencesKey) === "on" && !audioEnabled) setAudio(true);
    navigate(run.cleared);
  });
  $("reset-mission").addEventListener("click", () => $("reset-dialog").showModal());
  $("confirm-reset").addEventListener("click", event => {
    event.preventDefault();
    leaving = true;
    trackUnsaved();
    try { localStorage.removeItem(sessionKey); } catch {}
    location.reload();
  });
  $("tournament-title").tabIndex = -1;
  renderMap();
  $("start-mission").disabled = false;
})();
